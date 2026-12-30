"""Read-only inventory and revision checks. No approval decisions or Git writes."""
import argparse
from hashlib import sha256
from graphlib import CycleError, TopologicalSorter
import os
from pathlib import Path
import re
import subprocess
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parents[1]
NAV = Path("00_导航")
BOARD = NAV / "作品接续.md"
DEPS = NAV / "版本依赖.md"
STATES = "资料 试作 候选 选入 在制 定稿 已发布 搁置 封存".split()
APPROVED = {"选入", "定稿", "已发布"}
LOCKED = APPROVED | {"封存"}
LINK = re.compile(r"\[[^\]]+\]\(([^)]+)\)")


def controlled(p):
    return p.suffix.lower() == ".md" and (
        (p.parts[0] == "02_作品" and p != Path("02_作品/README.md")
         and p.parts[:3] != ("02_作品", "风物志", "制作规范"))
        or p.parts[:2] == ("05_寻道", "实践"))


def fingerprint(p):
    return sha256(p.read_bytes()).hexdigest()[:16]


def ref(p):
    path = os.path.relpath(p, NAV)
    link = path.translate({ord(c): f"%{ord(c):02X}" for c in " %#?()|"})
    label = p.stem.replace("[", "［").replace("]", "］").replace("|", "｜")
    return f"[{label}]({link})"


def paths(cell, files):
    for href in LINK.findall(cell):
        path = Path(os.path.normpath(NAV / unquote(href.partition("#")[0])))
        if path not in files:
            raise ValueError(f"引用不在本次仓库文件中 {href}")
        yield path


def rows(page, files, text=None):
    if page not in files:
        raise ValueError(f"缺少台账 {page}")
    body = page.read_text() if text is None else text
    for i, line in enumerate(body.splitlines(), 1):
        if not line.startswith("|"):
            continue
        fields = [x.strip() for x in line[1:-1].split("|")]
        if fields[0] == "代号" or set(fields[0]) == {"-"}:
            continue
        if not line.endswith("|") or len(fields) != 5 or not all(fields):
            raise ValueError(f"{page}:{i} 需要五个非空栏")
        yield fields


def check_story(p, state):
    if p.parts[0] != "02_作品":
        return
    if p.parts[1] != "风物志":
        if state not in {"封存", "资料"} or (p.parts[1] == "旧稿对照" and state != "封存"):
            raise ValueError(f"{p} 只在风物志接续，旧稿只能封存")
        return
    if state == "封存" or p.name in {"04_选题与轻剧情库.md", "09_片段卡索引.md"}:
        return
    for n, line in enumerate(p.read_text().splitlines(), 1):
        if line.startswith("- **不出现**："):
            continue
        hit = re.search(r"剑|兵器|刀鞘|江湖|皇帝|朝廷|朝堂|政治|战争|厮杀|打斗|暴力", line)
        if hit:
            raise ValueError(f"{p}:{n} 风物志红线，请核对「{hit[0]}」，背景只入世界书")


def inventory(files, text=None):
    owners, items = {}, {}
    for key, state, sources, proof, note in rows(BOARD, files, text):
        if not re.fullmatch(r"[A-Z][A-Z0-9-]*", key) or key in items or state not in STATES:
            raise ValueError(f"{key} 代号重复、格式或状态错误")
        docs = list(paths(sources, files))
        if not docs or LINK.sub("", sources).strip(" 、"):
            raise ValueError(f"{key} 请用本地链接列出归属文件")
        for p in docs:
            if not controlled(p) or p in owners:
                raise ValueError(f"{key} 非作品或重复归属 {p} {owners.get(p, '')}")
            check_story(p, state)
            owners[p] = key
        evidence = list(paths(proof, files))
        if state in APPROVED and not any(
            (p.parent == NAV and (p.name.startswith("创作对谈_") or p.name == "公开定稿记录.md"))
            or (state == "选入" and p == Path("02_作品/风物志/09_片段卡索引.md"))
            for p in evidence
        ):
            raise ValueError(f"{key} {state} 须链接作者依据，另核授权范围")
        items[key] = (state, sources, proof, note)
    return owners, items


def dependencies(files, owners, items, text=None):
    seen, pending, edges = set(), set(), []
    locked = set()
    for key, source, digest, state, note in rows(DEPS, files, text):
        targets = list(paths(source, files))
        if (key not in items or len(targets) != 1 or state not in {"跟踪", "待核", "留版"}
                or not re.fullmatch("[0-9a-f]{16}", digest)):
            raise ValueError(f"{key} 依赖格式、代号或状态错误")
        p = targets[0]
        if state == "留版":
            if owners.get(p) != key or p in locked or digest != fingerprint(p):
                raise ValueError(f"{key} 留版不符 {p}，保留旧稿，另开版本或核对授权")
            locked.add(p)
            continue
        if (key, p) in seen or owners.get(p) == key or p.parts[0] not in {"01_世界", "02_作品", "05_寻道", "03_素材"}:
            raise ValueError(f"{key} 重复、自身或无效依赖 {p}")
        seen.add((key, p))
        edges.append((key, owners.get(p)))
        if state == "待核":
            pending.add(key)
        elif fingerprint(p) != digest:
            raise ValueError(f"{key} 上游已变 {p}，先保留旧指纹标待核，或复核后更新")
    for p, key in owners.items():
        if items[key][0] in LOCKED and p not in locked:
            raise ValueError(f"{key} 缺留版指纹 {p}")
    parents = {key: set() for key in items}
    has_source = set()
    for key, parent in edges:
        has_source.add(key)
        if parent:
            parents[key].add(parent)
    try:
        for key in TopologicalSorter(parents).static_order():
            if parents[key] & pending:
                pending.add(key)
    except CycleError as exc:
        raise ValueError(f"循环依赖 {exc.args[1]}，跨稿对读请写在接续栏") from exc
    for key, (state, *_) in items.items():
        if state in {"在制", "定稿", "已发布"} and key not in has_source:
            raise ValueError(f"{key} 缺少上游版本依据")
        if key in pending and state in {"定稿", "已发布"}:
            raise ValueError(f"{key} 依赖待核，历史交付留原凭据，当前转搁置")
    return pending


def audit(files):
    owners, items = inventory(files)
    missing = sorted(p for p in files if controlled(p) and p not in owners)
    if missing:
        raise ValueError(f"{BOARD} 缺归属 {missing[0]} 等 {len(missing)} 项，运行 python3 tools/flow.py missing")
    return items, dependencies(files, owners, items)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="action", required=True)
    commands.add_parser("check")
    commands.add_parser("missing")
    commands.add_parser("review").add_argument("--days", type=int, default=180)
    commands.add_parser("history").add_argument("path", type=Path)
    commands.add_parser("preview")
    commands.add_parser("list").add_argument("word", nargs="?", default="")
    commands.add_parser("impact").add_argument("terms", nargs="+")
    commands.add_parser("stamp").add_argument("path", type=Path)
    args = parser.parse_args()
    os.chdir(ROOT)
    from maintain import workspace_files
    files = set(workspace_files())
    if args.action == "preview":
        import difflib
        from lifecycle import plan
        for page, new in plan(files, "HEAD", None).items():
            print("".join(difflib.unified_diff(page.read_text().splitlines(True),
                          new.splitlines(True), str(page), "预览")), end="")
    elif args.action == "review":
        from lifecycle import review
        if args.days < 0:
            raise ValueError("天数不可为负")
        review(files, args.days)
    elif args.action == "history":
        if args.path not in files:
            raise ValueError("请给现存仓库相对路径")
        subprocess.run(["git", "--literal-pathspecs", "log", "--follow", "--format=%h %cs %s",
                        "--", str(args.path)], check=True)
    elif args.action == "stamp":
        p = args.path
        if p not in files:
            raise ValueError("请给仓库相对文件路径，忽略文件或链接不可用")
        print(ref(p), "|", fingerprint(p))
    elif args.action == "impact":
        if not all(t.strip() for t in args.terms):
            raise ValueError("关键词不能为空")
        for p in sorted(files):
            if p.suffix.lower() not in {".md", ".txt"}:
                continue
            matches = [str(i) for i, line in enumerate(p.read_text().splitlines(), 1)
                       if any(t in line for t in args.terms)]
            if matches:
                print(f"{p} 行 " + ",".join(matches))
    elif args.action == "missing":
        owners, _ = inventory(files)
        for p in sorted(files):
            if controlled(p) and p not in owners:
                print(ref(p))
    else:
        items, pending = audit(files)
        if args.action == "check":
            print(f"OK · {len(items)} 组 · 依赖待核 {len(pending)}")
        else:
            for key, fields in items.items():
                line = " | ".join((key, *fields)) + (" · 依赖待核" if key in pending else "")
                if args.word in line:
                    print(line)


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, subprocess.CalledProcessError) as exc:
        raise SystemExit(str(exc))
