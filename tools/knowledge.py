"""Local evidence map. No model, network or generated files in the worktree."""
import argparse
from collections import defaultdict
from hashlib import sha256
import json
import os
from pathlib import Path
import re
import subprocess
import sys

from maintain import git, workspace_files, visible_lines, LINK, local_target, write

TOPICS = json.loads(Path(__file__).with_name('topics.json').read_text())


JOINT = json.loads(Path(__file__).with_name('joint.json').read_text())


def sources(row):
    return [row[3], row[5], *row[8:]]


def label(p):
    root = p.parts[0]
    if p.name == '03_作者偏好.md':
        return '作者反馈与解读'
    if '原稿' in p.parts or root == '99_归档':
        return '存稿·仅供追溯'
    if root == '04_bad_case' or 'failure-log' in p.name:
        return '反例与复盘'
    if root == 'skill':
        return '原初理念与求证' if p.parts[1] == '原初' else '岗位指南'
    if root == '01_世界':
        if p.parent.name == '角色' and p.is_file() and '不是正典' in p.read_text()[:600]:
            return '角色研究·未入正典'
        if '草案' in p.stem or '踏勘' in p.stem:
            return '草案·待核'
        return '世界设定'
    if root == '02_作品':
        return '制作规范' if '制作规范' in p.parts else '作品·核对稿次'
    if p.name.startswith('创作对谈_'):
        return '对谈·区分原话与推演'
    return '素材记录' if root == '03_素材' else '参考'


def graph():
    records, incoming = {}, defaultdict(set)
    for path in workspace_files():
        name = str(path)
        data = path.read_bytes()
        links = set()
        if path.suffix.lower() == '.md':
            for line, visible in visible_lines(data.decode()):
                if visible:
                    for link in LINK.finditer(re.sub(r'\x60[^\x60]*\x60', '', line)):
                        parsed = local_target(link['href'])
                        if parsed and parsed[0]:
                            links.add(os.path.normpath(path.parent / parsed[0]))
        records[name] = dict(digest=sha256(data).hexdigest(), kind=label(path),
                             links=sorted(links), topics=[], moved_from=[], batch=None)
        for dest in links:
            incoming[dest].add(name)
    for row in TOPICS:
        for name in sources(row):
            if name in records:
                records[name]['topics'].append(row[0])
    history = git('log', '--format=', '--name-status', '-M', '--diff-filter=R', '-z').split('\0')
    for i, token in enumerate(history[:-2]):
        if re.fullmatch('R[0-9]+', token.strip()) and history[i+2] in records:
            records[history[i+2]]['moved_from'].append(history[i+1])
    for name in records:
        parts = Path(name).parts
        if len(parts) > 3 and parts[:2] == ('03_素材', '生成归档'):
            records[name]['batch'] = parts[2]
    for name, record in records.items():
        record['incoming'] = sorted(incoming[name])
    return records


def audit():
    for row in TOPICS:
        for name in sources(row):
            if not Path(name).is_file():
                raise SystemExit('缺少求证资料 ' + name)
        if row[4] not in Path(row[3]).read_text():
            raise SystemExit('求证锚点变化 ' + row[0])


    if not Path(JOINT['试作']).is_file():
        raise SystemExit('缺少共题试作')
    for rule in json.loads(Path('tools/boundaries.json').read_text()):
        for name, needle in rule['read']:
            if needle not in Path(name).read_text():
                raise SystemExit(f'前提依据变化 {name} {needle}')
    from creation import audit as audit_creation
    from volumes import audit as audit_volumes
    audit_creation()
    audit_volumes()
    queries = [
        (['mm','从夜鹭视角重写初遇','--brief'], '两次抢鱼才是相遇'),
        (['mm','山下镇第一天夜鹭能陪他进店吗','--brief'], '山下镇手记.md'),
        (['mm-voice','夜鹭说话怎么听着太用力','--brief'], '一只猫的嗓子.md'),
        (['mm-dashi','猫脸像平涂一样没体积','--brief'], '光影之道.md'),
        (['mm','岛上的小猫衣裳掉了一颗扣子去哪儿配','--brief'], '风物志.md'),
        (['mm','三更会不会把别猫递来的好意推辞掉','--brief'], '03_作者偏好.md'),
        (['mm','夜鹭'], '未入正典'),
        (['mm', '三更'], '01_世界/角色/三更.md'),
        (['mm', 'Night Heron'], '01_世界/角色/夜鹭.md'),
        (['mm', '旧篓'], '候选/旧篓.md'),
        (['mm', '那棵树后头'], '候选/那棵树后头.md'),
        (['mm', '雾月渡'], '世界书.md'),
        (['mm', '窗前雪'], '彩蛋.md'),
        (['mm-voice', '夜鹭', '声线'], '一只猫的嗓子.md'),
        (['mm-voice', '三更', '声线'], '一只猫的嗓子.md'),
        (['mm-voice', '夜鹭', '声线', '--intent', 'case'], '反例与复盘'),
        (['mm-dashi', '光影'], '光影之道.md'),
    ]
    for args, expected in queries:
        result = subprocess.check_output([sys.executable, 'tools/context.py', *args,
                                          '--limit', '1'], text=True)
        if expected not in result.splitlines()[0]:
            raise SystemExit(f'首条来源变化 {args} {result.splitlines()[0]}')
    print(f'{len(TOPICS)} 组求证来源，{len(queries)} 条检索检查通过')


def main():
    os.chdir(Path(__file__).resolve().parents[1])
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action', choices=['audit', 'challenge', 'review', 'map', 'related', 'orphans', 'conflicts'])
    parser.add_argument('term', nargs='?')
    args = parser.parse_args()
    if args.action == 'audit':
        audit()
        return
    if args.action in ('challenge', 'review'):
        blind = args.action == 'challenge'
        if args.term == 'joint':
            print(JOINT['题面'], JOINT['交付'], sep='\n')
            if not blind:
                print(*JOINT['复核'], JOINT['试作'], sep='\n')
            return
        matched = [r for r in TOPICS if not args.term or args.term in r[:2]]
        if not matched:
            parser.error('使用岗位名或题名')
        for i, row in enumerate(matched, 1):
            if blind:
                print(i, row[6])
                continue
            print(row[0], row[1], '\n', row[6], '\n', row[7], '\n', ' · '.join(sources(row)))
        return
    records = graph()
    if args.action == 'related':
        if args.term not in records:
            parser.error('请输入仓库相对路径')
        r = records[args.term]
        print(json.dumps(r, ensure_ascii=False, indent=2))
        if r['batch']:
            for name, other in records.items():
                if name != args.term and other['batch'] == r['batch']:
                    print('同批素材', name)
        for row in TOPICS:
            if row[0] in r['topics']:
                print(row[0], *sources(row))
        return
    if args.action == 'orphans':
        for name, r in records.items():
            if name.endswith('.md') and not r['incoming'] and not r['topics']:
                print(name)
        return
    if args.action == 'conflicts':
        groups = defaultdict(list)
        for name, r in records.items():
            if name.endswith('.md') and Path(name).name not in ('README.md', 'SKILL.md', '00_索引.md'):
                groups[Path(name).stem].append((name, r['digest']))
        for key, items in groups.items():
            if len({digest for _, digest in items}) > 1:
                print('同名异文待核对', key, *(name for name, _ in items))
        return
    dest = Path(git('rev-parse', '--absolute-git-dir').strip()) / 'knowledge.json'
    write(dest, json.dumps(records, ensure_ascii=False, sort_keys=True))
    print(len(records), dest)


if __name__ == '__main__':
    main()
