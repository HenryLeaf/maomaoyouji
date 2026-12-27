"""Offline retrieval benchmark. The production retriever never imports the suite."""
import argparse
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
import json
from pathlib import Path
import re
import subprocess
import sys
import time

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(ROOT / 'tools'))
from volumes import parts

ROLES = {'编':'mm', '画':'mm-dashi', '声':'mm-voice'}
COUNTS = dict(W=100, C=60, P=60, A=60, X=50, B=50, K=30)
PATHS = dict(W='01_世界/《猫猫游记》世界书.md', F='01_世界/《猫猫游记》风物志.md',
             S='01_世界/角色/三更.md', N='01_世界/角色/夜鹭.md',
             V='skill/mm-voice/references/一只猫的嗓子.md',
             D='skill/原初/创作哲学与求证.md', H='skill/原初/创作者之心.md',
             Q='skill/原初/七种感受.md', A='04_bad_case/03_作者偏好.md',
             B='04_bad_case/01_共同根因.md', J='skill/mm/references/猫的动作.md',
             M='skill/mm/SKILL.md', L='skill/mm-dashi/references/guide/光影之道.md',
             I='00_导航/创作对谈_隔岸·对面窗台上_646b4dbdbaf58faf.md',
             T='02_作品/风物志/山下镇手记.md')


def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT).decode().strip()


def lines(name):
    for row in (HERE/name).read_text().splitlines():
        if row and not row.startswith('#'):
            yield row


def bank():
    cases, scenes, refs = {}, {}, set()
    for line in lines('questions.txt'):
        group, role, anchors, body = line.split(' ', 3)
        keys = anchors.split('+')
        variants = body.split('|')
        if (not re.fullmatch('[WCPAXBK][0-9]{2}H?', group) or len(variants) != 5
                or len(set(keys)) != (2 if group.startswith('X') else 1)):
            raise ValueError(line)
        refs.update(keys)
        for i, question in enumerate(variants, 1):
            cases[f'{group}.{i}'] = (ROLES[role], question, keys)
    if Counter(k[0] for k in cases) != COUNTS or sum('H' in k for k in cases) != 80:
        raise ValueError('检索题数或留出划分变化')
    partitions = [{k for g, (_, _, keys) in cases.items() if ('H' in g) == held for k in keys}
                  for held in (True, False)]
    if partitions[0] & partitions[1]:
        raise ValueError('留出依据与开发集重合')
    for i, line in enumerate(lines('scenes.txt'), 1):
        role, body = line.split(' ', 1)
        question, rubric = body.split('|')
        scenes[f'R{i:02}' + role[1:]] = (ROLES[role[0]], question, rubric)
    if Counter((v[0], k.endswith('H')) for k, v in scenes.items()) != {
            (role, held): 2 if held else 8 for role in ROLES.values() for held in (True, False)}:
        raise ValueError('创作题分组变化')
    questions = [v[1].strip() for v in [*cases.values(), *scenes.values()]]
    if len(set(questions)) != 440 or '' in questions:
        raise ValueError('重复或缺少题面')
    return cases, scenes, refs


def digest(text):
    return sha256(text.encode()).hexdigest()


def references(refs):
    pins = json.loads((HERE/'pins.json').read_text())
    if pins.keys() != refs:
        raise ValueError('依据清单变化')
    targets = {}
    for prefix, path in PATHS.items():
        docs = [Path(path), *(p for _,p in parts(Path(path), (ROOT/path).read_bytes()))]
        lookup = {}
        for doc in docs:
            for i, line in enumerate((ROOT/doc).read_text().splitlines(), 1):
                lookup.setdefault(digest(line), []).append((str(doc), i))
        for key in refs:
            if key[0] == prefix:
                hits = lookup.get(pins[key], [])
                if len(hits) != 1:
                    raise ValueError(f'需复核依据 {key} {path} 命中 {hits}')
                targets[key] = hits[0]
    if targets.keys() != refs:
        raise ValueError('未登记的路径')
    return targets


def suite_id():
    return digest(json.dumps([PATHS, *( (HERE/f).read_text() for f in
                  ('questions.txt','scenes.txt','pins.json'))], sort_keys=True))


def score(text, targets):
    rows = [(p, int(n)) for p,n in re.findall(r'^([^\s].*?\.md):(\d+) · ', text, re.M)]
    if len(rows) > 5 or (not rows and '依据不足' not in text):
        raise ValueError('输出格式异常 ' + text[:150])
    def rank(path, line):
        return next((i for i,(p,n) in enumerate(rows,1)
                     if path == p and (line is None or n == line)), 0)
    return {'file':[rank(p, None) for p,n in targets],
            'line':[rank(p,n) for p,n in targets], 'chars':len(text)}


def measure(data, refs):
    role, question, keys = data
    output = subprocess.check_output([sys.executable, 'tools/context.py', role, question,
                                      '--brief','--limit','5','--chars','2400'],
                                     cwd=ROOT, text=True, timeout=60)
    return score(output, [refs[k] for k in keys])


def metrics(rows):
    return dict(n=len(rows), first=sum(1 in r['line'] for r in rows),
                files=sum(all(r['file']) for r in rows),
                any_line=sum(any(r['line']) for r in rows),
                complete=sum(all(r['line']) for r in rows),
                chars=sum(r['chars'] for r in rows))


def summary(rows):
    return {code:metrics([r for k,r in rows.items() if k.startswith(code)])
            for code in ['', *COUNTS]}


def run(cases, refs, scope, jobs):
    selected = {k:v for k,v in cases.items() if ('H' in k) == (scope == 'holdout')}
    started = time.monotonic()
    with ThreadPoolExecutor(max_workers=jobs) as pool:
        rows = dict(zip(selected, pool.map(lambda x: measure(x, refs), selected.values())))
    return dict(scope=scope, suite=suite_id(), revision=git('rev-parse','HEAD'),
                seconds=round(time.monotonic()-started,2), summary=summary(rows),
                rows=rows if scope == 'dev' else {})


def compare(before, after):
    for field in ('suite','scope'):
        if before[field] != after[field]:
            raise ValueError('不可比 ' + field)
    if before['rows'].keys() != after['rows'].keys():
        raise ValueError('缺测')
    for key, row in before['rows'].items():
        new = after['rows'][key]
        if row['line'] != new['line']:
            print(key, row['line'], '→', new['line'])
    for group in ('', *COUNTS):
        a, b = before['summary'][group], after['summary'][group]
        if a['n'] != b['n']:
            raise ValueError('分组数量变化 ' + group)
        print(group or '全部', a['complete'], '→', b['complete'], '/', a['n'])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group()
    group.add_argument('--run', choices=('dev','holdout'))
    group.add_argument('--inspect', help='开发题号，例如 A01.1')
    group.add_argument('--prompt')
    group.add_argument('--review')
    group.add_argument('--compare', nargs=2, type=Path)
    parser.add_argument('--out', type=Path)
    parser.add_argument('--jobs', type=int, choices=range(1,5), default=3)
    a = parser.parse_args()
    if a.compare:
        compare(*(json.loads(p.read_text()) for p in a.compare))
        return
    cases, scenes, keys = bank()
    if a.prompt or a.review:
        key = a.prompt or a.review
        if key not in scenes:
            parser.error('创作题号见 ' + ','.join(scenes))
        role, question, rubric = scenes[key]
        print(question)
        if a.review:
            print(role, rubric)
        return
    targets = references(keys)
    if a.inspect:
        if a.inspect not in cases or 'H' in a.inspect:
            parser.error('只能检查开发组题号')
        role, question, evidence = cases[a.inspect]
        print(role, question)
        for k in evidence:
            path, n = targets[k]
            print(f'{path}:{n}', (ROOT/path).read_text().splitlines()[n-1])
        print('当前检索', flush=True)
        subprocess.run([sys.executable, 'tools/context.py', role, question,
                        '--brief','--limit','5','--chars','2400'], cwd=ROOT, check=True)
        return
    if not a.run:
        print(len(cases),'检索题',len(scenes),'创作题',len(keys),'依据',suite_id())
        return
    if not a.out or a.out.exists():
        parser.error('--out 指定新文件，不覆盖旧成绩')
    result = run(cases, targets, a.run, a.jobs)
    with a.out.open('x') as f:
        json.dump(result, f, ensure_ascii=False, separators=(',',':'))
        f.write('\n')
    print(result['summary'], result['seconds'])


if __name__ == '__main__':
    main()
