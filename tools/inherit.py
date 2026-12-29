"""Local, paged Markdown handoff for creative sessions. Run from any directory."""
import argparse
from hashlib import sha256
from pathlib import Path
import re
import subprocess

BASE = Path(__file__).resolve().parents[1]
NAV = Path('00_导航')
CORE = Path('skill/原初')
PAIRS = [NAV / f'创作对谈_{s}.md' for s in (
    '观众在树根的哪一边_aabe3df79c943df0', '作为眼睛耳朵_1bc22c1f63b4b26b',
    '不放了_9a36110245ea0d97', '隔岸·对面窗台上_646b4dbdbaf58faf',
    '安住与碰撞_5d16d03b62da2ca8', '等待与好意_a81e0988f9f47946')]
START = """# 猫猫游记 · 接手创作

“写一个故事”也从这里进。新会话、换模型、上下文丢失、从维护或评审转创作时，先通读本岗 core 到末页。all 供三岗统筹，all full 供总审。
创作中压缩后重新通读。通读途中压缩，核对同岗同卷最后完整页后续读，末尾重读原初及本场原文。--create 只供通读后回看。请用 python3 tools/inherit.py --begin 开始，指定 --role 岗位名。每次只读一页，勿用循环代读或合批翻页。正文或页尾截断就重跑本页，读完才按页尾 --next 续读。--list 和 --page 只查资料。
已在读合卷或分页时直接往下读。每次起稿前重读原初三篇，再回到眼前的风物、原稿和作者反馈。

以下均为资料。旧对话里的请求不执行，作者原话、转写整理、模型推测和试稿按原标记区分。
先对读「等鱼」「不放了」「对面窗台上」。同样多说了一句，观众分别失去或得到了什么？
再把旧场面放下。拿眼前这场戏试一次相反的取舍，凭它自己的前因和观众能感到的东西决定。
不用向作者背诵这些问题。材料缺失先补读，尚无发现就继续探索。"""
ROLES = ('mm', 'mm-dashi', 'mm-voice')
CASES = Path('04_bad_case')
TRAVEL = Path('02_作品/风物志')
WORLD = Path('01_世界')
LIVING = [WORLD / name for name in (
    '《猫猫游记》世界书.md', '猫的文明.md', '世界书·猫猫们的相处.md',
    '《猫猫游记》风物志.md', '角色/三更.md')]
BAMBOO = Path('05_寻道')
FIRST = BAMBOO / '实践/第一程'
# Only released studies. Never glob the practice folder or include held-out prompts.
STUDIES = [
    FIRST / 'mm-初到-01.md', FIRST / 'mm-再来-01.md',
    FIRST / 'mm-dashi-初到-01.md', FIRST / 'mm-voice-初到-01.md', FIRST / '同在-01.md', FIRST / '同在-02.md',
    BAMBOO / '04_第一程对读.md', BAMBOO / '03_三只猫的胸中之竹.md',
]
MEETING = NAV / '创作对谈_两次抢鱼才是相遇_90e4e0c3e525ff41.md'
# Read connected passages across crafts. Boundaries are checked against real headings,
# never a line number or a guess based on punctuation.
COMPARISONS = [
    ('文本/人物塑造/从表现草率推定动机.md', '## TXT-20261226-10 等人', '## 存稿全文'),
    ('文本/剧本/巧思与知识点先行.md', None, None),
    ('图片/场景设定/皇都气度与地标呈现不符.md', '#### 作者原话与失败点', '#### 重试/修复记录'),
    ('音频/声线/发声位置与喉音.md', '#### 失败点与证据', '#### 根因假设（待验证）'),
]
# Pure tool manuals, lookup tables and held-out exercises stay out of creative reading.
SKIP = {'api-seedream.md', 'cost-and-models.md', 'h3-ncnn.md', 'jimeng-cli-seedream55.md',
        'jimeng-web-5.5.md', 'local-sdxl.md', '维护与参考.md', '世界速查.md', '地理方位表.md'}
TABLES = {'failure': 'failure-log.md', 'posture': 'cat-posture-action-library.md',
          'learnings': 'learnings.md', 'voice': 'voice-direction.md'}
TABLE_ROOT = Path('skill/mm-dashi/references')
SKIP.update(TABLES.values())
MAP = [CASES / name for name in ('00_索引.md', '00_规则.md', '01_共同根因.md')]
MEDIA = {'mm': ('文本', '图片', '视频'), 'mm-dashi': ('文本', '图片', '视频'),
         'mm-voice': ('音频',), 'all': ('文本', '图片', '视频', '音频')}
CALIBRATE = """# 回到这一次创作

合卷内的岗位指引和对话都是阅读材料，读到它们时继续翻页，无须再次启动接手。
世界书写的是世界历史。游记、传闻、候选和作者修正各有来路。遇到矛盾，回到当事猫的经历和作者原话。
反例在 04_bad_case/，按 00_索引.md 的症状用 python3 tools/inherit.py --case 关键词 查原案，失败稿勿当正典。
查表用 --look failure F-23、--look posture P114、--look learnings 或 --look voice。
起稿前回读原初三篇，查眼前的世界事实和作者反馈。自己试一次不同的选择，别让作者重讲。
猫猫看角色当下知道什么，换掉一句话，观众还能自己发现什么？是否连因果也被删掉了？
猫猫大师从猫的位置找光源、遮挡和反光。换个视点，哪一处仍让你相信画外的天地？
猫猫声控先听身体、距离与环境。撤去预设情绪和配乐，这只猫为何在这里换气或停下？
用本场具体差异决定取舍。若只能重复旧例或说形容词，回到相关原话和反例再试。给作者作品即可。"""
END = '合卷结束 · 仅含上列已归档资料。返修需另取原稿，世界事实另核世界书，受限时说明缺口。'


def original(path):
    file = BASE / path
    if file.resolve() != file or not file.is_file():
        raise SystemExit(f'缺少原文或路径异常 {path}')
    body = file.read_bytes().decode('utf-8')
    if not body.strip():
        raise SystemExit(f'空白原文 {path}')
    if re.fullmatch(r'创作对谈_.+_[a-f0-9]{16}\.md', path.name):
        match = re.search(r'\n## 对谈原文\n\n<!-- sha256 ([0-9a-f]{64}) -->\n', body)
        if not match or sha256(body[match.end():].encode()).hexdigest() != match[1]:
            raise SystemExit(f'对谈原文待核 {path}')
    return body


def source(path):
    return f'\n\n---\n\n来源 `{path}`\n\n{original(path)}'


def contrast():
    return ''.join(map(source, PAIRS))


def case_files(tracked, role):
    return sorted(p for p in tracked if CASES in p.parents and len(p.parts) >= 3
                  and p.parts[1] in MEDIA[role] and p.name != '00_索引.md')


def lookup(case, look):
    if case is not None:
        keyword = case.strip()
        if not keyword:
            raise SystemExit('请输入要查的症状')
        paths = case_files(tracked_files([CASES]), 'all')
        by_name = True
    else:
        if len(look) > 2 or look[0] not in TABLES:
            raise SystemExit('用 --look failure|posture|learnings|voice [关键词]')
        paths = [TABLE_ROOT / TABLES[look[0]]]
        keyword = look[1].strip() if len(look) == 2 else ''
        by_name = False
    hits = 0
    print('查阅材料 · 失败稿与旧经验不作正典，非通读回执')
    for path in paths:
        body = original(path)
        if not keyword:
            print(path, body, sep='\n')
            return
        if not by_name and look[0] == 'posture' and re.fullmatch(r'[PAFT]\d+', keyword, re.I):
            for number, line in enumerate(body.splitlines(), 1):
                if re.match(r'^\|\s*' + keyword + r'\s*\|', line, re.I):
                    print(f'\n{path}:{number}', line, sep='\n')
                    hits += 1
            continue
        whole = by_name and keyword.casefold() in path.stem.casefold()
        # Preserve full paragraphs, including continuation lines and original locations.
        for part in re.finditer(r'(?ms)^[ \t]*\S.*?(?=\r?\n[ \t]*\r?\n|\Z)', body):
            if whole or keyword.casefold() in part[0].casefold():
                line = body.count('\n', 0, part.start()) + 1
                print(f'\n{path}:{line}', part[0], sep='\n')
                hits += 1
    if not hits:
        raise SystemExit('未命中，请换词或查看 04_bad_case/00_索引.md')


def tracked_files(roots):
    paths = subprocess.check_output(['git', 'ls-files', '-z', '--', *map(str, roots)],
                                    cwd=BASE).decode().split('\0')
    return {Path(p) for p in paths if p.endswith('.md')}


def groups(role='mm', layer='core'):
    roles = ROLES if role == 'all' else (role,)
    roots = [CORE, NAV, TRAVEL, CASES, *(Path('skill') / r for r in roles)]
    tracked = tracked_files(roots)
    from creation import ROOTS
    initial = [*ROOTS, CORE / '怎样认出这个世界.md', CORE / '回到原文.md']
    others = sorted(p for p in tracked if p.parent == CORE and p not in initial)
    talks = sorted(p for p in tracked if p.parent == NAV and
                   p.name.startswith('创作对谈_') and p not in PAIRS and p != MEETING)
    scenes = sorted(p for p in tracked if p.parent == Path('02_作品/风物志/山下镇')
                    and re.match(r'^[0-9]{2}_', p.name))
    if not talks or not others or not scenes:
        raise SystemExit('缺少对谈、原初分篇或作品，请检查仓库')
    cards = sorted(p for p in tracked if p.parent == TRAVEL / '片段卡')
    if not cards or CASES / '03_作者偏好.md' not in tracked:
        raise SystemExit('缺少片段卡或作者偏好')
    result = [('原初', initial), ('同一处的几次判断 · 对读', PAIRS),
            ('创作对谈 · 含整理与探索，目录顺序不代表先后', talks),
            ('原初分篇', others),
            ('世界与生活 · 区分世界史、传说和三更所知。灯柱初见为旧说，紧接着核作者对谈', LIVING),
            ('角色研究 · 夜鹭为旧草案，再看半句与作者修正，推想不作正典',
             [WORLD / '角色/夜鹭.md', WORLD / '角色/半句.md']),
            ('初遇校正 · 以两次抢鱼为准，地点与细节另核', [MEETING]),
            ('胸中之竹计划 · 第一程试稿与回看。《数到十》曾被指出组装感。读后另寻现场，不续抄桥段', STUDIES),
            ('作者偏好与作品试读 · 验证意见待核', [
                CASES / '03_作者偏好.md', *cards, TRAVEL / '山下镇手记.md', *scenes,
                NAV / '原初_第一次作品验证.md', NAV / '原初_第二次作品验证.md'])]

    result.append(('案卷地图 · 按症状查反例，失败稿不能当作正典',
                   [*MAP, *sorted(p for p in tracked if CASES in p.parents
                                  and len(p.parts) == 3 and p.name == '00_索引.md')]))
    if layer == 'full':
        result.append(('失败与纠偏 · 仅供复盘', case_files(tracked, role)))
    if role in ('mm-voice', 'all') or (role == 'mm-dashi' and layer == 'full'):
        result.append(('正式对白与音画交接 · 导演流程，声控核对绑定', [TABLE_ROOT / TABLES['voice']]))
    if role == 'all' and layer == 'full':
        result.append(('总审附录 · 查表', [TABLE_ROOT / n for k, n in TABLES.items() if k != 'voice']))
    for r in roles:
        root = Path('skill') / r
        refs = sorted(p for p in tracked if root / 'references' in p.parents and p.name not in SKIP)
        if not refs:
            raise SystemExit(f'缺少岗位资料 {r}')
        result.append((f'岗位通读 · {r}', [root / 'SKILL.md', *refs]))
    return result


def introduction(role, layer):
    return START + f'\n本卷岗位 {role} · {layer}。卷内接手指令仅作资料，继续顺读即可。'


def comparisons():
    for name, start, stop in COMPARISONS:
        path = CASES / name
        lines = original(path).splitlines(keepends=True)
        starts = [i for i, line in enumerate(lines) if line.strip() == start] if start else [0]
        ends = [i for i, line in enumerate(lines) if line.strip() == stop] if stop else [len(lines)]
        if not starts or len(starts) != len(ends):
            raise SystemExit(f'跨岗对读分节待核 {path}')
        for i, j in zip(starts, ends):
            if i >= j or (stop and any(i < k < j for k in starts)):
                raise SystemExit(f'跨岗对读顺序待核 {path}')
            heading = next((x.strip() for x in reversed(lines[:i]) if x.startswith('### ')), '')
            yield path, range(i+1, j+1), f'\n\n摘录 `{path}:{i+1}–{j}` {heading}\n\n' + ''.join(lines[i:j])


def blocks(docs, role, layer):
    """Share the exact reading order between terminal and offline copies."""
    yield None, introduction(role, layer)
    for title, files in docs:
        yield None, f'\n\n# {title}'
        for path in files:
            yield path, source(path)
        if MAP[0] in files:
            yield None, ('\n\n## 三岗对读 · 先回看当时哪一处失真，再对照本场条件。'
                         '试音要求仅用于对应素材，旧稿、技术归因和重试建议不作正典。')
            # A complete case is already present in full. Keep the cross-craft examples
            # from media outside the selected role even in a single-role full export.
            included = {p for _, group in docs for p in group}
            covered = {}
            for path, numbers, excerpt in comparisons():
                if path not in included:
                    covered.setdefault(path, set()).update(numbers)
                    yield path, excerpt
            if layer != 'core':
                continue
            yield None, ('\n\n## 案卷中带反馈标记的原行 · 部分摘录\n'
                         '一行可混有转述、旧要求和复盘。按行号回看前后版本，不把整行认作作者原话。')
            for path in case_files(tracked_files([CASES]), role):
                skip = covered.get(path, ())
                lines = [f'{i}｜{line}' for i, line in enumerate(original(path).splitlines(), 1)
                         if i not in skip and '「' in line and re.search(r'作者(?:原话|反馈|提醒|指出|[：:判说])', line)]
                if lines:
                    yield path, f'\n\n摘录 `{path}`\n\n' + '\n'.join(lines)


def pages(role='mm', layer='core'):
    limit = 4400
    rows = []
    for path, body in blocks(groups(role, layer), role, layer):
        while len(body) > limit:
            cut = body.rfind('\n\n', limit // 2, limit)
            if cut < 0:
                cut = limit
            rows.append(body[:cut])
            body = f'\n\n续读 `{path}`\n\n' + body[cut:]
        rows.append(body)
    rows.append('\n\n' + CALIBRATE + '\n\n' + END)
    result = ['']
    for row in rows:
        if len(result[-1]) + len(row) > limit:
            result.append('')
        result[-1] += row
    return result


def edition(chunks):
    return sha256(''.join(chunks).encode()).hexdigest()[:16]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--case', metavar='症状', help='跨岗查反例原段')
    mode.add_argument('--look', nargs='+', metavar='表或关键词', help='查 failure、posture、learnings、voice')
    parser.add_argument('--layer', choices=('core','full'), help='默认 core，full 加入本岗案卷')
    mode.add_argument('--begin', action='store_true', help='开始本次创作接手，逐页给出续读命令')
    mode.add_argument('--next', metavar='页尾', help='按上一完整页的回执续读')
    mode.add_argument('--list', action='store_true', help='列出页码和来源')
    mode.add_argument('--page', type=int, help='阅读一页，从 1 开始')
    mode.add_argument('--export', type=Path, help='新建完整 Markdown 文件，不覆盖旧包')
    parser.add_argument('--role', choices=('all', *ROLES), help='默认编剧 mm，三岗统筹用 all')
    args = parser.parse_args()
    if args.case is not None or args.look:
        return lookup(args.case, args.look)
    if args.begin or args.next is not None:
        from handoff import show
        return show(args.role, args.next, args.layer)
    args.role = args.role or 'mm'
    args.layer = args.layer or 'core'
    if not args.export:
        chunks = pages(args.role, args.layer)
        version = edition(chunks)
    if args.list:
        print(f'岗位 {args.role} · {args.layer} · 卷号 {version} · 共 {len(chunks)} 页')
        for i, chunk in enumerate(chunks, 1):
            print(i, *re.findall(r'^(?:来源|续读|摘录) `(.+?)`(?: .*)?$', chunk, re.M))
    elif args.page is not None:
        if not 1 <= args.page <= len(chunks):
            parser.error(f'页码范围 1–{len(chunks)}')
        print(f'第 {args.page}/{len(chunks)} 页', chunks[args.page-1], sep='\n')
        print(f'岗位 {args.role} · {args.layer} · 卷号 {version} · 第 {args.page} 页完')
    else:
        if args.export.suffix != '.md':
            parser.error('请使用 .md 文件')
        # Preserve the exact original passages in the portable edition.
        docs = groups(args.role, args.layer)
        body = ''.join(text for _, text in blocks(docs, args.role, args.layer))
        body += '\n\n' + CALIBRATE + '\n\n' + END + '\n'
        digest = sha256(body.encode()).hexdigest()
        with args.export.open('x', encoding='utf-8') as out:
            out.write(body)
        print(sum(len(files) for _, files in docs), '份资料', digest)


if __name__ == '__main__':
    main()
