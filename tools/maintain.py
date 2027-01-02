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


VERIFY = False


def write(path, text):
    if VERIFY:
        if not path.is_file() or path.read_bytes() != text.encode():
            raise ValueError(f"索引或内容待更新 {path}")
        return
    return write_bytes(path, text.encode())


def write_bytes(path, data):
    if path.is_symlink() or any(d.is_symlink() for d in path.parents):
        raise ValueError(f"拒绝经符号链接写入 {path}")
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


def workspace_files():
    # Include new drafts, never follow mirrors or deleted paths.
    paths = git("ls-files", "-z", "--cached", "--others", "--exclude-standard")
    for name in sorted(set(paths.split("\0")) - {""}):
        path = Path(name)
        if not any(d.is_symlink() for d in path.parents) and not path.is_symlink() and path.is_file():
            yield path


def md_files():
    tracked = set(git("ls-files", "-z", "--", "*.md").split("\0"))
    return [p for p in workspace_files() if p.suffix.lower() == ".md"
            and (str(p) in tracked or p.parts[0] in {"00_导航", "01_世界", "02_作品", "04_bad_case", "05_寻道", "06_灵光闪闪", "skill"})]


def category(path):
    if path.name == "README.md":
        return "目录"
    if path.parts[0] != "02_作品":
        return path.parts[0]
    if path.parts[1] == "旧稿对照":
        return "历史封存"
    if path.parts[1] != "风物志":
        return path.parts[1]
    if path.name == "山下镇手记.md":
        return "篇章入口"
    if path.name == "剧情卡.md":
        return "剧情卡"
    if "制作规范" in path.parts or "片段卡" in path.parts:
        return path.parts[2]
    if "候选" in path.parts:
        return "候选另案"
    if "下山路示范" in path.parts:
        return "分镜示范"
    if path.parent.name == "山下镇":
        return "候选组稿"
    if path.name == "剧本与分镜.md" and path.with_name("同行稿.md").exists():
        return "旧版对照"
    return "试写" if len(path.parts) > 3 else "选题与索引"


# The six existing generated regions predate inline checksums.
LEGACY_GENERATED = {
    "650088f2c7e65ec3c8671ffc00d5cafc3981c563630c3d6c63e25547990688ed",
    "630a1750be0d5eb7a8d13c085f563c5266daa65899bcd63693901fe7f440746b",
    "7529ba22226ffcd6400138efc6e471151d6dbfd34debdd8828246a6ffad9ca72",
    "4b52e000dc6566caa1f865a351cbce55a555a9c73239b8212b225da502808d8f",
    "221b53ba5ca41c9414fa62a983e04b32e348f1b824271c1fd3cab629afda2ecd",
    "9d890626a1373cd5b543909475545f653bc314fb0530f81636dd09a9ebaac863",
}


def generated_region(path, old, new):
    if old == new:
        return old
    if old is not None and sha256(old.encode()).hexdigest() not in LEGACY_GENERATED:
        payload, sep, checksum = old.rpartition("<!-- generated-sha256: ")
        if not sep or checksum != sha256(payload.encode()).hexdigest() + " -->\n":
            raise ValueError(f"生成区含未识别的修改，保留原文 {path}")
        if payload == new:
            return old
    return new + "<!-- generated-sha256: " + sha256(new.encode()).hexdigest() + " -->\n"


def catalogue(files):
    root = Path("02_作品")
    index = root / "README.md"
    if not root.exists():
        return
    marker = "<!-- generated: works -->"
    if index.exists() and not index.read_text().startswith(marker):
        raise ValueError("作品索引含人工正文，拒绝覆盖")
    output = [marker, "# 作品总览", "",
              "《风物志》是唯一故事主线。下表按目录生成，分类不代表作者批准。"
              + ("接续先看[版本与状态](../00_导航/作品接续.md)，另查" if Path("00_导航/作品接续.md").is_file() else "试读结论见")
              + "[创作进度](../00_导航/创作进度.md)。", ""]
    previous = None
    for path in sorted(files):
        if root not in path.parents or path == index:
            continue
        group = path.parts[1]
        if group != previous:
            output.extend([f"## {group}" + ("" if group == "风物志" else "（仅存档与研究）"), ""])
            previous = group
        ref = path.relative_to(root).as_posix()
        label = ref.split("/", 1)[-1][:-3].replace("[", "［").replace("]", "］")
        link = ref.translate(str.maketrans({" ": "%20", "#": "%23", "(": "%28", ")": "%29", "%": "%25", "?": "%3F"}))
        output.append(f"- {category(path)} · [{label}]({link})")
    generated = "\n".join(output) + "\n"
    old = index.read_bytes().decode() if index.exists() else None
    write(index, generated_region(index, old, generated))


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
        parts = index.read_bytes().decode().split(BEGIN)
        if len(parts) > 2 or END in parts[0] or (len(parts) == 2 and parts[1].count(END) != 1):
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
        old, tail = parts[1].split(END) if len(parts) == 2 else (None, "\n")
        body = generated_region(index, old, "\n" + "\n".join(output) + "\n\n")
        prefix = parts[0] if old is not None else parts[0] + "\n"
        write(index, prefix + BEGIN + body + END + tail)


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
                elif not destination.exists() or (ref.endswith("/") and not destination.is_dir()):
                    if os.path.normpath(destination) not in {
                        "03_素材/参考原图", "03_素材/视频生成库", "03_素材/方块猫动作动画"
                    } or destination.exists():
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
    check.add_argument("--delivery", help=argparse.SUPPRESS)
    check.add_argument("--verify", action="store_true", help="只核对，不写入")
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
    global VERIFY
    VERIFY = args.verify
    indexes(cases())
    catalogue(md_files())
    if not args.indexes_only:
        renamed, touched = paths_from_diff(args.base) if args.base else ({}, set())
        if args.base:
            metadata(args.base, touched, renamed)
        errors = fix_links(md_files(), renamed, repair=bool(args.base))
        if Path("00_导航/创作SOP.md").exists():
            import flow
            files = set(workspace_files())
            if args.delivery:
                if not args.base or args.verify or git("branch", "--show-current").strip():
                    raise ValueError("仅供隔离交付使用")
                from lifecycle import plan
                from mm_review import check_delivery
                check_delivery(touched - set(renamed.values()))
                for page, text in plan(files, args.base, args.delivery).items():
                    write(page, text)
            flow.audit(files)
        if errors:
            raise ValueError("Markdown 引用待修复\n" + "\n".join(errors))


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, subprocess.CalledProcessError) as error:
        raise SystemExit(str(error))
