"""Deterministic document maintenance. Run from the repository root."""
import argparse
from contextlib import contextmanager
from hashlib import sha256
from collections import Counter
from datetime import date
from functools import lru_cache
from html import unescape
import os
from pathlib import Path
import re
import subprocess
import tempfile
from urllib.parse import quote, unquote

CASE_ROOT = Path("04_bad_case")
MEDIA = {"文本": "TXT", "图片": "IMG", "音频": "AUD", "视频": "VID"}
CASE = re.compile(r"^#{2,6} ((?:TXT|IMG|AUD|VID)-\d{8}-\d+) (.+)$")
LINK = re.compile(r'!?\[[^\]\n]*\]\((?P<href><[^>\n]+>|[^ \t)\n]+)(?:[ \t]+"[^"\n]*")?\)')
VERSION = re.compile(r"版本：v(\d+)\.(\d+)(?![\d.])")
DATE = re.compile(r"更新日期：\d{4}-\d{2}-\d{2}")
BEGIN = "<!-- generated: cases -->"
END = "<!-- /generated: cases -->"


def git(*args):
    return subprocess.check_output(["git", *args]).decode("utf-8")


def write(path, text):
    return write_bytes(path, text.encode())


def write_bytes(path, data):
    if path.exists() and path.read_bytes() == data:
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as temporary:
        temporary.write(data)
        temporary.flush()
        os.fsync(temporary.fileno())
    if path.exists():
        os.chmod(temporary.name, path.stat().st_mode & 0o777)
    os.replace(temporary.name, path)


def visible_lines(text):
    fence = None
    for line in text.splitlines(keepends=True):
        marker = re.match(r"^ {0,3}([~\x60]{3,})", line)
        if marker:
            token = marker[1]
            if fence is None:
                fence = token
            elif token[0] == fence[0] and len(token) >= len(fence) and not line[marker.end():].strip():
                fence = None
            yield line, False
        else:
            yield line, fence is None


def md_files():
    return [Path(p) for p in git("ls-files", "-z", "--", "*.md").split("\0") if p and Path(p).is_file()]


def cases():
    found = {}
    for medium, prefix in MEDIA.items():
        for path in sorted((CASE_ROOT / medium).glob("*/*.md")):
            for line, active in visible_lines(path.read_text()):
                match = CASE.match(line.rstrip()) if active else None
                if not match:
                    continue
                identifier, title = match.groups()
                if not identifier.startswith(prefix + "-") or identifier in found:
                    raise ValueError(f"案例编号错误或重复 {identifier} {path}")
                found[identifier] = (path, title)
    return found


def indexes(found):
    counts = Counter(path for path, _ in found.values())
    for folder in [CASE_ROOT, *(CASE_ROOT / medium for medium in MEDIA)]:
        index = folder / "00_索引.md"
        parts = index.read_text().split(BEGIN)
        if len(parts) > 2 or (len(parts) == 2 and parts[1].count(END) != 1):
            raise ValueError(f"生成区标记错误 {index}")
        output = ["## 案例目录", "", "| 位置 | 记录数 |", "|---|---|"]
        for location in sorted(counts if folder != CASE_ROOT else (CASE_ROOT / m for m in MEDIA)):
            if folder != CASE_ROOT and folder not in location.parents:
                continue
            name = location.relative_to(folder).with_suffix("").as_posix()
            target = location if location.suffix else location / "00_索引.md"
            count = counts[location] if location.suffix else sum(v for p, v in counts.items() if location in p.parents)
            output.append(f"| [{name}]({quote(target.relative_to(folder).as_posix(), safe='/')}) | {count} |")
        if len(output) == 4:
            output.append("| 暂无记录 | 0 |")
        output.extend(["", END])
        tail = parts[1].split(END, 1)[1] if len(parts) == 2 else "\n"
        write(index, parts[0].rstrip() + "\n\n" + BEGIN + "\n" + "\n".join(output) + tail)


def paths_from_diff(base):
    changes = iter(git("diff", "--cached", "-M", "--name-status", "-z", base).rstrip("\0").split("\0"))
    renamed, touched = {}, set()
    for status in filter(None, changes):
        source = Path(next(changes))
        if status.startswith("R"):
            target = Path(next(changes))
            renamed[source] = target
            touched.add(target)
        elif status[0] in "AMT":
            touched.add(source)
    return renamed, touched


def local_target(href):
    value = href.removeprefix("<").removesuffix(">")
    target, anchor, fragment = value.partition("#")
    if (not target and not anchor) or target.startswith("/") or re.match(r"^[a-zA-Z][\w+.-]*:", target):
        return None
    return unquote(target), anchor + fragment


@lru_cache(maxsize=None)
def anchors(path):
    explicit = set()
    slugs = Counter()
    used = set()
    preceding = ""
    for line, active in visible_lines(path.read_text()):
        if not active:
            preceding = ""
            continue
        explicit.update(re.findall(r"""<(?:a|\w+)\b[^>]*\bid=["']([^"']+)["']""", line, re.I))
        heading = re.match(r"^ {0,3}#{1,6}\s+(.+?)\s*#*\s*$", line)
        text = heading[1] if heading else preceding if re.match(r"^ {0,3}(?:=+|-+)\s*$", line) else ""
        if text:
            text = LINK.sub(lambda match: match[0].split("](", 1)[0].lstrip("!["), text)
            text = unescape(re.sub(r"<[^>]+>", "", text))
            base = re.sub(r"[^\w\- ]", "", text.lower()).replace(" ", "-")
            slug = base
            while slug in used:
                slugs[base] += 1
                slug = f"{base}-{slugs[base]}"
            used.add(slug)
        preceding = line.strip()
    return explicit | used


def fix_links(files, renamed, repair):
    errors = []
    moved_from = {target: source for source, target in renamed.items()}
    for path in files:
        if path.parts[0] == str(CASE_ROOT) and "原稿" in path.parts:
            continue
        original = path.read_text()
        source = moved_from.get(path, path)
        output = []
        for number, (line, active) in enumerate(visible_lines(original), 1):
            def replace(match):
                href = match["href"]
                parsed = local_target(href)
                if not parsed:
                    return match[0]
                ref, fragment = parsed
                old = Path(os.path.normpath(source.parent / ref)) if ref else source
                current = path.parent / ref if ref else path
                target = renamed.get(old, old)
                rewritten = None
                if ref and repair and old != target and (not current.exists() or current.resolve() == old.resolve()):
                    rewritten = target
                elif ref and repair and source != path and not current.exists() and target.exists():
                    rewritten = target
                destination = rewritten or current
                if destination.suffix.lower() == ".md":
                    if not destination.is_file() or (fragment[1:] and unquote(fragment[1:]) not in anchors(destination)):
                        errors.append(f"{path}:{number} {href}")
                if rewritten:
                    current_ref = quote(os.path.relpath(rewritten, path.parent), safe="/")
                    offset = match.start("href") - match.start()
                    return match[0][:offset] + current_ref + fragment + match[0][offset + len(href):]
                return match[0]
            if active:
                # Inline code often records deliberately broken or historical examples.
                segments = re.split(r"(\x60+[^\x60\n]+\x60+)", line)
                line = "".join(LINK.sub(replace, part) if i % 2 == 0 else part for i, part in enumerate(segments))
            output.append(line)
        if "".join(output) != original:
            write(path, "".join(output))
    return errors


def metadata(base, touched, renamed):
    old_paths = {dst: src for src, dst in renamed.items()}
    for path in sorted(touched):
        if path.suffix != ".md" or not path.is_file() or path.parts[:3] != ("02_作品", "风物志", "制作规范"):
            continue
        old_path = old_paths.get(path, path)
        old = subprocess.run(["git", "show", f"{base}:{old_path}"], capture_output=True)
        new = path.read_text().splitlines(keepends=True)
        if old.returncode or not new:
            continue
        baseline = old.stdout.decode().splitlines(keepends=True)
        for i, line in enumerate(new[:8]):
            version = VERSION.search(line)
            if not line.startswith(">") or not version or not DATE.search(line):
                continue
            normalize = lambda body: DATE.sub("", VERSION.sub("", body))
            if normalize("".join(new)) == normalize("".join(baseline)):
                break
            previous = next((VERSION.search(item) for item in baseline[:8] if DATE.search(item)), None)
            if previous and version[0] == previous[0]:
                line = VERSION.sub(f"版本：v{version[1]}.{int(version[2]) + 1}", line, count=1)
            new[i] = DATE.sub(f"更新日期：{date.today().isoformat()}", line, count=1)
            write(path, "".join(new))
            break


@contextmanager
def archive_lock():
    import fcntl
    path = Path(git("rev-parse", "--absolute-git-dir").strip()) / "agent-push.lock"
    with path.open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        yield


def archive(args, found):
    if Path(args.domain).name != args.domain or Path(args.kind).name != args.kind or any(
        value in {"", ".", ".."} for value in (args.domain, args.kind)
    ) or "\n" in args.title:
        raise ValueError("领域、失败类型和标题必须是单行名称")
    source = args.original.read_bytes()
    draft = args.notes.read_text()
    prefix = MEDIA[args.medium] + "-" + date.today().strftime("%Y%m%d") + "-"
    target = CASE_ROOT / args.medium / args.domain / (args.kind + ".md")
    existing = target.read_text().rstrip() if target.exists() else f"# {args.domain} · {args.kind}"
    digest = sha256(source).hexdigest()
    operation = sha256((args.title + "\0" + digest).encode()).hexdigest()
    marker = f"<!-- archive-operation: {operation} -->"
    notes_marker = f"<!-- archive-notes: {sha256(draft.strip().encode()).hexdigest()} -->"
    matches = list(re.finditer(r"^### (\S+) .*\n\n" + re.escape(marker) + r"$", existing, re.M))
    snapshot = target.parent / "原稿" / (digest + ".md")
    if args.original.resolve() == target.resolve() or (snapshot.exists() and snapshot.read_bytes() != source):
        raise ValueError("原稿路径冲突")
    write_bytes(snapshot, source)
    if matches:
        if not existing[matches[0].end():].lstrip().startswith(notes_marker):
            raise ValueError(f"已存在案例 {matches[0][1]}，请把新复盘续记到原案 {target}")
        indexes(cases())
        print(matches[0][1])
        return
    number = max((int(key.rsplit("-", 1)[1]) for key in found if key.startswith(prefix)), default=0) + 1
    identifier = f"{prefix}{number:02d}"
    write(target, f"{existing}\n\n### {identifier} {args.title}\n\n{marker}\n{notes_marker}\n"
                  f"\n[原稿](原稿/{digest}.md)\n\n{draft.rstrip()}\n")
    indexes(cases())
    print(identifier)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    check = commands.add_parser("check")
    check.add_argument("--base")
    check.add_argument("--indexes-only", action="store_true")
    new = commands.add_parser("archive")
    new.add_argument("medium", choices=MEDIA)
    new.add_argument("domain")
    new.add_argument("kind")
    new.add_argument("title")
    new.add_argument("original", type=Path)
    new.add_argument("notes", type=Path)
    snapshot = commands.add_parser("snapshot")
    snapshot.add_argument("source", type=Path)
    args = parser.parse_args()
    for field in ("source", "original", "notes"):
        if hasattr(args, field):
            setattr(args, field, getattr(args, field).resolve())
    os.chdir(Path(__file__).resolve().parents[1])
    if args.command == "snapshot":
        original = args.source.resolve(strict=True)
        data = original.read_bytes()
        directory = Path(git("rev-parse", "--absolute-git-dir").strip()) / "originals" / sha256(data).hexdigest()
        directory.mkdir(parents=True, exist_ok=True)
        copy = directory / original.name
        if copy.exists() and copy.read_bytes() != data:
            raise ValueError(f"快照与原稿不一致 {copy}")
        write_bytes(copy, data)
        print(copy)
        return
    if args.command == "archive":
        with archive_lock():
            archive(args, cases())
        return
    indexes(cases())
    if not args.indexes_only:
        renamed, touched = paths_from_diff(args.base) if args.base else ({}, set())
        if args.base:
            metadata(args.base, touched, renamed)
        errors = fix_links(md_files(), renamed, repair=bool(args.base))
        if errors:
            raise ValueError("Markdown 引用待修复\n" + "\n".join(errors))


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, subprocess.CalledProcessError) as error:
        raise SystemExit(str(error))
