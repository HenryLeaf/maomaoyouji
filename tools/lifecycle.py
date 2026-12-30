"""Derive routine ledger changes in memory. Only publish from the detached delivery tree."""
from collections import defaultdict
from hashlib import sha256
import os
from pathlib import Path
import re
import subprocess
from urllib.parse import unquote

import flow


def previous(commit, path):
    return subprocess.check_output(["git", "show", f"{commit}:{path}"])


def append(text, lines):
    return text + ("" if text.endswith("\n") else "\n") + "".join(line + "\n" for line in lines)


def initial_sources(path, files):
    # Only an explicit source declaration creates dependencies, never ordinary links.
    from maintain import visible_lines
    for raw, active in visible_lines(path.read_text()):
        line = raw.rstrip("\r\n")
        if active and line.startswith("<!-- 初版依据"):
            m = re.fullmatch(r"<!-- 初版依据 (.+) -->", line)
            if not m or Path(m[1]) not in files:
                raise ValueError(f"{path} 初版依据须逐行填写已交付的仓库相对路径")
            yield Path(m[1])


def plan(files, base, candidate):
    for page in (flow.BOARD, flow.DEPS):
        if page not in files:
            raise ValueError(f"缺少 {page}")
    board, deps = (p.read_bytes().decode() for p in (flow.BOARD, flow.DEPS))
    old_board, old_deps = (previous(base, p).decode() for p in (flow.BOARD, flow.DEPS))
    old_items = {r[0]: r for r in flow.rows(flow.BOARD, files, old_board)}
    old_links = {}
    # Archiving a retired series preserves the entire tree, including locked originals.
    archive = Path("02_作品/旧稿对照")
    retired = Path("02_作品/故事主线")
    names = subprocess.check_output(["git", "ls-tree", "-rz", "--name-only", base, "--", retired])
    moves = {}
    for name in filter(None, names.decode().split("\0")):
        src = Path(name)
        dst = archive / src.relative_to(retired)
        if src in files or dst not in files or previous(base, src) != dst.read_bytes():
            raise ValueError(f"封存须完整保留原件 {src}")
        moves[src] = dst
    protected = set()
    for key, source, digest, mode, _ in flow.rows(flow.DEPS, files, old_deps):
        if mode == "留版":
            for p in flow.paths(source, files | moves.keys()):
                p = moves.get(p, p)
                protected.add(p)
                if flow.fingerprint(p) != digest:
                    raise ValueError(f"{p} 已留版，请另开新稿，不允许覆盖后刷新指纹")
        old_links[key, source] = (digest, mode)
    owners, _ = flow.inventory(files)
    if candidate is None:
        known = subprocess.check_output(["git", "ls-tree", "-rz", "--name-only", base])
        added = set(map(str, files)) - set(known.decode().split("\0"))
    else:
        added = set(subprocess.check_output(
            ["git", "diff", "--name-only", "-z", "--no-renames", "--diff-filter=A", base, "HEAD"]
        ).decode().split("\0"))
    added.difference_update(map(str, moves.values()))
    extra = []
    for p in sorted(files):
        if not flow.controlled(p) or p in owners or str(p) not in added:
            continue
        if any(c in str(p) for c in "\r\n\\"):
            raise ValueError(f"路径含换行或反斜线 {p!r}")
        key = "D-" + sha256(str(p).encode()).hexdigest()[:12].upper()
        extra.append(f"| {key} | 试作 | {flow.ref(p)} | 首次收录 | 未审，按原稿接续 |")
    if extra:
        heading = "## 新收作品"
        if heading not in board.splitlines():
            extra[:0] = ["", heading, "", "| 代号 | 状态 | 归属文件 | 依据或反馈 | 接续与边界 |",
                         "|---|---|---|---|---|"]
        board = append(board, extra)
    owners, items = flow.inventory(files, board)
    lines = deps.splitlines(keepends=True)
    bound = set()
    locked = set()
    for i, line in enumerate(lines):
        if not line.startswith("|"):
            continue
        fields = list(flow.rows(flow.DEPS, files, line))
        if not fields:
            continue
        key, source, digest, mode, note = fields[0]
        targets = list(flow.paths(source, files))
        if len(targets) != 1:
            raise ValueError(f"无效依据 {source}")
        p = targets[0]
        bound.add((key, p))
        old = old_links.get((key, source))
        if mode == "留版":
            locked.add(p)
        if mode == "跟踪" and old == (digest, mode) and flow.fingerprint(p) != digest:
            lines[i] = f"| {key} | {source} | {digest} | 待核 | {note} |\n"
        elif mode == "已复核":
            if old != (digest, "待核") or not note.strip():
                raise ValueError(f"{key} 只能确认已提交的待核项")
            if candidate and previous(candidate, p) != p.read_bytes():
                raise ValueError(f"{p} 合并后与所审版本不同，请重新核实")
            lines[i] = f"| {key} | {source} | {flow.fingerprint(p)} | 跟踪 | {note} |\n"
    if protected - locked:
        raise ValueError(f"禁止丢弃历史留版 {sorted(protected - locked)[0]}")
    more = []
    for p, key in sorted(owners.items()):
        if str(p) in added:
            for upstream in initial_sources(p, files):
                if (key, upstream) not in bound:
                    if candidate and previous(candidate, upstream) != upstream.read_bytes():
                        raise ValueError(f"{upstream} 已被并行改动，请重新核实")
                    more.append(f"| {key} | {flow.ref(upstream)} | {flow.fingerprint(upstream)} | 跟踪 | 初版依据 |")
                    bound.add((key, upstream))
        if items[key][0] in flow.LOCKED and (key, p) not in bound:
            if key in old_items and old_items[key][1] in flow.LOCKED:
                raise ValueError(f"{key} 不可静默替换留版")
            if candidate and previous(candidate, p) != p.read_bytes():
                raise ValueError(f"{p} 合并后与确认版不同")
            more.append(f"| {key} | {flow.ref(p)} | {flow.fingerprint(p)} | 留版 | 状态见接续表，历史见 Git |")
    deps = append("".join(lines), more) if more else "".join(lines)
    flow.dependencies(files, owners, items, deps)
    for p in files:
        if flow.controlled(p) and p not in owners:
            raise ValueError(f"已有作品失去归属 {p}")
    return {flow.BOARD: board, flow.DEPS: deps}


def review(files, days):
    """Find candidates only. Reference counts are not a judgment of value."""
    from maintain import visible_lines
    docs = {p for p in files if p.suffix.lower() == ".md"}
    incoming, hashes = defaultdict(set), defaultdict(list)
    recent = set(subprocess.check_output(
        ["git", "log", "--format=", "--name-only", "-z", f"--since={days} days ago", "HEAD", "--", "*.md"]
    ).decode().split("\0"))
    scope = {p for p in docs if p.parts[0] in {"00_导航", "04_bad_case", "05_寻道", "99_归档"}
             and "原稿" not in p.parts and p.name != "README.md"}
    from inherit import groups
    required = {p for _, group in groups("all", "full") for p in group}
    states = {}
    for p in sorted(docs):
        raw = p.read_bytes()
        if p in scope:
            hashes[sha256(raw).digest()].append(str(p))
        if p in scope and p.parts[0] == "05_寻道":
            status = re.search(r"^<!-- 研究状态 (探索|复验|凝练|退出|重开) (.+) -->$", raw.decode(), re.M)
            if status:
                states[p] = status.groups()
        for line, active in visible_lines(raw.decode()):
            if active:
                for href in flow.LINK.findall(line):
                    dst = Path(os.path.normpath(p.parent / unquote(href.partition("#")[0])))
                    if dst in scope and dst != p:
                        incoming[dst].add(p)
    for paths in hashes.values():
        if len(paths) > 1:
            print("字节相同", *paths)
    for p in sorted(scope):
        if p in states:
            state, reason = states[p]
            print(state, p, reason)
            if state == "退出":
                if p in required:
                    print("仍在继承卷", p)
                for src in sorted(incoming[p]):
                    print("核对退出后的引用", src, "→", p)
        elif not incoming[p] and p not in required and str(p) not in recent:
            print("旧且无 Markdown 入链", p)
