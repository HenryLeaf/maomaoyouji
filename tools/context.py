"""从当前工作区定位有出处的资料。仅检索原文。"""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import re

from maintain import CASE_ROOT, git, md_files, visible_lines, write, workspace_files, category


def sections(path, text):
    heading, start, lines = path.stem, 1, []
    for number, (line, visible) in enumerate(visible_lines(text), 1):
        if not visible:
            continue
        if line.startswith("## 存稿全文"):
            break
        if re.match(r"^#{1,6} ", line):
            if lines:
                yield heading, start, lines
            heading, start, lines = line.lstrip("# ").strip(), number, []
        elif line.strip() and not line.startswith(("<!--", "<a id=", "|---")):
            lines.append((number, line.strip()))
    if lines:
        yield heading, start, lines


def query_groups(terms, aliases):
    lookup = {word.casefold(): tuple(value.casefold() for value in group)
              for group in aliases for word in group}
    return list(dict.fromkeys(lookup.get(term, (term,)) for term in terms))


def score(text, groups):
    return sum(any(word in text for word in group) for group in groups)


def exhaustive(groups, count_only):
    # Search original lines, including code, drafts, historical quotes and archives.
    scanned = hits = 0
    excluded = []
    for path in workspace_files():
        data = path.read_bytes()
        try:
            text = data.decode("utf-8")
        except UnicodeDecodeError:
            excluded.append(str(path))
            continue
        if "\x00" in text:
            excluded.append(str(path))
            continue
        scanned += 1
        for number, line in enumerate(text.splitlines(), 1):
            if score(line.casefold(), groups):
                hits += 1
                if not count_only:
                    print(f"{path}:{number}:{line}")
    print(f"文本 {scanned} · 命中行 {hits} · 非 UTF-8 或含 NUL {len(excluded)}")
    for name in excluded:
        print("跳过", name)


def priority(path, heading, groups):
    kind = category(path)
    if kind in ("目录", "旧版对照"):
        return -4
    if kind == "篇章入口" and score(path.stem.casefold(), groups):
        return 7
    if path.parts[0] == "02_作品" and score((path.stem + " " + path.parent.name + " " + heading).casefold(), groups):
        return 6 if kind not in ("片段卡", "制作规范") else 2
    if path.parts[0] == "01_世界" or path.name == "03_作者偏好.md":
        return 3
    return 0


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("role", choices=["mm", "mm-dashi", "mm-voice"])
    parser.add_argument("terms", nargs="+", help="人物、地点、作品或主题，可混合使用")
    parser.add_argument("--limit", type=int, default=6)
    parser.add_argument("--chars", type=int, default=2400)
    parser.add_argument("--all", action="store_true", help="全库逐行精确检索，不扩展别名")
    parser.add_argument("--count", action="store_true", help="只报全库覆盖与命中行数")
    parser.add_argument("--aliases", action="store_true", help="全库模式也展开别名")
    args = parser.parse_args()
    if args.limit < 1 or args.chars < 300:
        parser.error("--limit 至少为 1，--chars 至少为 300")
    import os
    os.chdir(Path(__file__).resolve().parents[1])
    terms = list(dict.fromkeys(term.strip().casefold() for term in args.terms if term.strip()))
    if not terms:
        parser.error("至少需要一个检索词")
    aliases = json.loads(Path("tools/context-aliases.json").read_text())
    if args.all or args.count:
        exact = [term.casefold() for term in args.terms if term]
        exhaustive(query_groups(exact, aliases if args.aliases else []), args.count)
        return
    groups = query_groups(terms, aliases)
    cache = Path(git("rev-parse", "--absolute-git-dir").strip()) / "context-index.json"
    try:
        previous = json.loads(cache.read_text())
    except (OSError, ValueError):
        previous = {}
    index = {}
    hits = []
    for path in md_files():
        if path.parts[0] not in {"00_导航", "01_世界", "02_作品", str(CASE_ROOT), "skill"}:
            continue
        if path.parts[0] == "skill" and path.parts[1] not in {args.role, "原初"}:
            continue
        if "原稿" in path.parts:
            continue
        content = path.read_bytes()
        digest = sha256(content).hexdigest()
        record = previous.get(str(path))
        if not record or record[0] != digest:
            record = [digest, list(sections(path, content.decode()))]
        index[str(path)] = record
        for heading, start, lines in record[1]:
            title = (str(path) + heading).casefold()
            combined = "\n".join(line for _, line in lines).casefold()
            matched = score(title + "\n" + combined, groups)
            if not matched:
                continue
            selected = sorted(lines, key=lambda pair: (
                -score(pair[1].casefold(), groups), pair[0]))[:2]
            weight = priority(path, heading.casefold(), groups)
            hits.append((-(matched * 20 + weight + score(title, groups)),
                         str(path), start, heading, selected))
    write(cache, json.dumps(index, ensure_ascii=False))
    used = 0
    count = 0
    for _, path, start, heading, selected in sorted(hits):
        entry = f"{path}:{start} · {category(Path(path))} · {heading}\n" + "\n".join(
            f"  {number} {line[:220]}" for number, line in selected)
        if used + len(entry) + 1 > args.chars:
            if count:
                continue
            entry = entry[:args.chars - 2] + "…"
        print(entry)
        used += len(entry) + 1
        count += 1
        if count >= args.limit:
            break
    if not count:
        print("无匹配摘录。可换用别名，或打开角色入口的相关引用。")


if __name__ == "__main__":
    main()
