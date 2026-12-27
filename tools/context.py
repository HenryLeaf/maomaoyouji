"""从当前工作区定位有出处的资料。仅检索原文。"""
import argparse
from knowledge import JOINT, TOPICS, sources, label
import json
from pathlib import Path
import re

from maintain import CASE_ROOT, visible_lines, workspace_files, category


def sections(path, text):
    heading, start, lines = None, 1, []
    for number, (line, visible) in enumerate(visible_lines(text), 1):
        if not visible:
            continue
        if re.match(r"^#{1,6} ", line):
            if lines or heading:
                yield heading or path.stem, start, lines
            heading, start, lines = line.lstrip("# ").strip(), number, []
        elif line.strip() and not line.startswith(("<!--", "<a id=", "|---")):
            lines.append((number, line.strip()))
    if lines or heading:
        yield heading or path.stem, start, lines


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


INTENTS = {"facts": "01_世界", "work": "02_作品", "research": "00_导航",
           "case": str(CASE_ROOT), "voice": "skill/mm-voice", "visual": "skill/mm-dashi"}


def priority(path, heading, groups, intent):
    kind = category(path)
    root = path.parts[0]
    if kind in ("目录", "旧版对照"):
        return -4
    if intent in INTENTS and path.is_relative_to(INTENTS[intent]):
        return 16
    words = {w for group in groups for w in group}
    if path.stem.casefold() in words and root in ("01_世界", "02_作品"):
        return 13
    if root == "01_世界":
        if heading in words:
            return 12
        if score(heading, groups):
            return 10 if "彩蛋" in path.name else 9
        return 3
    if path.name.startswith("创作对谈_"):
        return 6
    if path.name == "03_作者偏好.md":
        return 4
    if kind == "篇章入口" and score(path.stem.casefold(), groups):
        return 8
    if root == "02_作品":
        if kind in ("片段卡", "制作规范", "番外"):
            return 2
        return 7 if score((path.stem + " " + heading).casefold(), groups) else 5
    return 0


def excerpt(line, groups):
    if len(line) <= 220:
        return line
    found = [line.casefold().find(w) for group in groups for w in group]
    pos = min((i for i in found if i >= 0), default=0)
    left = max(0, pos - 50)
    return ("…" if left else "") + line[left:left+220] + ("…" if len(line) > left+220 else "")


def read_passage(location, budget):
    """Return intact source lines around an exact citation, within one heading."""
    name, _, raw = location.rpartition(':')
    path = Path(name)
    if not raw.isdecimal() or path.suffix != '.md' or path not in set(workspace_files()):
        raise ValueError('请使用当前仓库的 Markdown 路径:行号')
    body = path.read_text()
    lines = body.splitlines()
    index = int(raw)-1
    if not 0 <= index < len(lines):
        raise ValueError('行号越界，请重新检索')
    heads = [n for n, (line, visible) in enumerate(visible_lines(body))
             if visible and re.match(r'^#{1,6} ', line)]
    left = max([n for n in heads if n <= index], default=0)
    right = min([n for n in heads if n > index], default=len(lines))
    header = f'{path}:{index+1} · {label(path)} · 本节 {left+1}–{right}'
    start, end = index, index+1
    room = budget-len(header)-len(lines[index])-2
    if room < 0:
        raise ValueError('目标行超出预算，请提高 --chars')
    while start > left or end < right:
        previous = start > left and (end == right or index-start < end-index)
        cost = 1 + len(lines[start-1 if previous else end])
        if cost > room:
            break
        room -= cost
        if previous:
            start -= 1
        else:
            end += 1
    print(header, *lines[start:end], sep='\n')


def scene_brief(args, query, other, aliases):
    from brief import brief
    if other:
        from brief import Passages
        corpus = Passages()
        divider = '—— 第二处依据 ——'
        room = (args.chars - len(divider) - 1) // 2
        brief(args.role, query, aliases, (args.limit+1)//2, room, corpus)
        print(divider)
        return brief(args.role, other, aliases, args.limit//2, room, corpus)
    return brief(args.role, query, aliases, args.limit, args.chars)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("role", choices=["mm", "mm-dashi", "mm-voice"])
    parser.add_argument("terms", nargs="+", help="人物、地点、作品或主题，可混合使用")
    parser.add_argument("--intent", choices=["auto", *INTENTS], default="auto",
                        help="定位模式优先资料类别，不过滤全库结果")
    parser.add_argument("--also", metavar="问题", help="在总预算中另留一半查第二个问题")
    parser.add_argument("--read", action="store_true", help="按 路径:行号 展开原文，止于同节")
    parser.add_argument("--create", action="store_true", help="先读原初全文，再查场景。--chars 仅限制补充材料")
    parser.add_argument("--receipt", help="本次合卷末页回执，仅配 --create")
    parser.add_argument("--focus", action="append", help="本场关键原文 路径:行号，可重复，独立于检索排序")
    parser.add_argument("--part", type=int, help="按 4400 字分段回读 --create，从 1 开始")
    parser.add_argument("--brief", action="store_true", help="按问题找多类原文证据")
    parser.add_argument("--related", action="store_true", help="补充同题来源和反例")
    parser.add_argument("--limit", type=int, default=6)
    parser.add_argument("--chars", type=int, default=2400)
    parser.add_argument("--all", action="store_true", help="全库逐行精确检索，不扩展别名")
    parser.add_argument("--count", action="store_true", help="只报全库覆盖与命中行数")
    parser.add_argument("--aliases", action="store_true", help="全库模式也展开别名")
    args = parser.parse_args()
    if not args.create and (args.receipt is not None or args.focus or args.part is not None):
        parser.error('--receipt、--focus 和 --part 仅用于 --create')
    if args.part is not None and args.part < 1:
        parser.error('--part 从 1 开始')
    if args.limit < 1 or args.chars < 300:
        parser.error("--limit 至少为 1，--chars 至少为 300")
    import os
    os.chdir(Path(__file__).resolve().parents[1])
    terms = list(dict.fromkeys(term.strip().casefold() for term in args.terms if term.strip()))
    if not terms:
        parser.error("至少需要一个检索词")
    aliases = json.loads(Path("tools/context-aliases.json").read_text())
    other = args.also.strip().casefold() if args.also is not None else ''
    if args.also is not None and (not other or args.read or not (args.brief or args.create)
                                  or args.limit < 2 or args.chars < 660):
        parser.error('--also 需配 --brief 或 --create、非空问题、至少两条和 660 字')
    if args.read:
        if len(args.terms) != 1 or args.create or args.brief or args.all or args.count or args.aliases or args.related or args.intent != 'auto':
            parser.error('--read 只接一条出处')
        try:
            return read_passage(args.terms[0], args.chars)
        except ValueError as exc:
            parser.error(str(exc))
    if args.create:
        if args.all or args.count or args.aliases or args.related or args.intent != 'auto' or args.brief:
            parser.error('--create 单独用于创作')
        from contextlib import redirect_stdout
        from io import StringIO
        from creation import reading, scene_query
        from handoff import require_complete
        from inherit import START, contrast, edition
        query = ' '.join(terms)
        with redirect_stdout(StringIO()) as output:
            if args.receipt is None:
                print(f'仅预读 · 尚未核对通读进度。接手用 python3 tools/inherit.py --begin --role {args.role}，末页后加 --receipt 回读。')
            else:
                require_complete(args.receipt, args.role)
            print(START)
            print(reading(query + ("\n" + other if other else "")))
            print(contrast())
            for location in dict.fromkeys(args.focus or []):
                print('\n## 本场指定原文 · 另核角色能知道什么')
                try:
                    read_passage(location, max(2400, args.chars))
                except ValueError as exc:
                    parser.error(str(exc))
            print('\n## 场景补充 · 查不到仍须回到世界本身，未有发现不动笔')
            scene_brief(args, scene_query(query), scene_query(other) if other else '', aliases)
        body = output.getvalue()
        if args.part is None:
            print(body, end='')
        else:
            parts = [body[i:i+4400] for i in range(0, len(body), 4400)]
            if args.part > len(parts):
                parser.error(f'回读共 {len(parts)} 段')
            print(parts[args.part-1])
            print(f'回读 {edition(parts)} · 第 {args.part}/{len(parts)} 段完')
        return
    if args.brief and (args.all or args.count or args.aliases):
        parser.error('--brief 与全库查询选项分开使用')
    if args.all or args.count:
        exact = [term.casefold() for term in args.terms if term]
        exhaustive(query_groups(exact, aliases if args.aliases else []), args.count)
        return
    if args.brief:
        if args.related or args.intent != 'auto':
            parser.error('--brief 单独用于问题检索')
        return scene_brief(args, ' '.join(terms), other, aliases)
    intent = args.intent
    terms_text = ' '.join(terms)
    topics = [r for r in TOPICS if any(key in terms_text for key in r[2].split('|'))]
    if intent == 'auto' and any(k in terms_text for k in ('失败', '反例', 'bad case', 'badcase')):
        intent = 'case'
    if intent == 'auto' and any(r[1] == args.role for r in topics):
        intent = {'mm-voice': 'voice', 'mm-dashi': 'visual'}.get(args.role, 'auto')
    groups = query_groups(terms, aliases)
    if len(terms) == 1 and len(terms_text) > 5 and not args.all:
        keywords = [w for group in aliases for w in group if w.casefold() in terms_text]
        keywords += [k for r in topics for k in r[2].split('|') if k in terms_text]
        if keywords and terms_text not in (w.casefold() for w in keywords):
            groups += [g for g in query_groups([w.casefold() for w in keywords], aliases) if g not in groups]
    linked = {name for r in topics for name in sources(r)} if args.related else set()
    selected_role = {'voice': 'mm-voice', 'visual': 'mm-dashi'}.get(intent, args.role)
    primary = {r[3] for r in topics if r[1] == selected_role}
    hits = []
    for path in workspace_files():
        if path.suffix.lower() != '.md' or path.parts[0] not in {
                '00_导航', '01_世界', '02_作品', '03_素材', str(CASE_ROOT), 'skill'}:
            continue
        if path.parts[0] == 'skill' and path.parts[1] not in {selected_role, '原初'}:
            continue
        if '原稿' in path.parts or str(path) in (JOINT['试作'], 'skill/原初/回到原文.md'):
            continue
        name = str(path)
        try:
            content = path.read_text(encoding="utf-8")
        except UnicodeDecodeError:
            continue
        if name not in linked and not score((name + content).casefold(), groups):
            continue
        for heading, start, lines in sections(path, content):
            title = (str(path) + heading).casefold()
            combined = "\n".join(line for _, line in lines).casefold()
            matched = score(title + "\n" + combined, groups)
            if not matched and name not in linked:
                continue
            selected = sorted(lines, key=lambda pair: (
                -score(pair[1].casefold(), groups), pair[0]))[:2]
            weight = priority(path, heading.casefold(), groups, intent)
            source = label(path)
            negative = source == '反例与复盘'
            if negative and intent != 'case':
                weight -= 24
            if name in primary and intent in ('auto', 'visual', 'voice'):
                weight += 8
            if intent in ('voice', 'visual') and name in primary and score(heading.casefold(), groups):
                weight += 15
            if path.parts[0] == '03_素材':
                weight -= 12
            if path.name == '03_作者偏好.md' and intent == 'case':
                weight -= 4
            if intent == 'case' and negative:
                weight += 20
            if intent == 'auto' and path.stem.casefold() in terms and path.parts[0] in ('01_世界', '02_作品'):
                weight += 10
            if name in linked and name in primary and intent == 'auto':
                weight += 12
            if not matched:
                source += '·同题延伸'
            hits.append((-(matched * 20 + weight + score(title, groups) + score(heading.casefold(), groups)),
                         name, start, heading, selected, source))
    used = count = 0
    seen = set()
    ordered = sorted(hits)
    if args.related:
        ordered.sort(key=lambda h: h[1] not in linked)
    first, later = [], []
    for hit in ordered:
        (later if hit[1] in seen else first).append(hit)
        seen.add(hit[1])
    for _, path, start, heading, selected, source in first + later:
        entry = f"{path}:{start} · {source} · {heading}"
        for number, line in selected:
            entry += f"\n  {number} {excerpt(line, groups)}"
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
