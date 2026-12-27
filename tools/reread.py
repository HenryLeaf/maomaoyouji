"""Read one historical thread. Keep tests and evaluations outside everyday writing."""
import argparse
import json
import os
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
INDEX = Path('skill/原初/回到原文.md')


def entries():
    result = {}
    for row in INDEX.read_text().splitlines():
        if not row.startswith('| ') or row.startswith('| 入口 '):
            continue
        name, kind, source, needle, question = map(str.strip, row.strip('|').split('|'))
        if name in result or not all((name, kind, source, needle, question)):
            raise ValueError(row)
        result[name] = kind, Path(source), needle, question
    return result


def excerpt(entry):
    kind, source, needle, question = entry
    lines = source.read_text().splitlines()
    for i, line in enumerate(lines):
        if needle in line:
            return f'{source}:{i+1} · {kind}\n' + '\n'.join(lines[max(0,i-1):i+4])
    raise ValueError(f'原文待核 {source} {needle}')


def compare(old, new):
    issues = []
    for key in sorted(old.keys() | new.keys()):
        a, b = old.get(key), new.get(key)
        if not a or not b:
            issues.append(key + (' 缺测' if a else ' 新增'))
        elif a['题面'] != b['题面']:
            issues.append(key + ' 条件变化，不可直接比较')
        elif a['结果'] != b['结果']:
            issues.append(f"{key} {a['结果']} → {b['结果']} · {b['依据']}")
    return issues


def load(path):
    data = json.loads(path.read_text())
    if not isinstance(data, dict) or not data:
        raise ValueError('记录为空')
    for item in data.values():
        if (item['结果'] not in ('成立', '偏差', '待验', '分歧') or
                not all(item[k].strip() for k in ('题面','版本','评阅者','依据'))):
            raise ValueError('缺少评阅依据')
    return data


def body(text):
    lines = text.splitlines()
    start, end = '<!-- 作品 -->', '<!-- 作品结束 -->'
    if lines.count(start) != 1 or lines.count(end) != 1:
        raise ValueError('需要唯一一对作品标记')
    work = '\n'.join(lines[lines.index(start)+1:lines.index(end)]).strip()
    if not work:
        raise ValueError('标记错误或无正文')
    return work


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group()
    group.add_argument('--trace')
    group.add_argument('--compare', nargs=2, type=Path)
    group.add_argument('--blind', type=Path, help='只输出作品正文，只取独立标记之间的文字')
    group.add_argument('--seal', type=Path, help='将预测封存到本地 Git 目录，不提交')
    args = parser.parse_args()
    if args.compare:
        changes = compare(*map(load, args.compare))
        print('\n'.join(changes) or '所列结果相同，仍须看作品')
        return
    if args.blind or args.seal:
        data = (args.blind or args.seal).read_bytes()
        if not data.strip():
            parser.error('空文件')
        if args.blind:
            print(body(data.decode()))
            return
        from tempfile import mkstemp
        folder = subprocess.check_output(['git','rev-parse','--absolute-git-dir'], cwd=ROOT).decode().strip()
        fd, name = mkstemp(dir=folder, prefix='reading-')
        with os.fdopen(fd, 'wb') as f:
            f.write(data)
        print(name)
        return
    os.chdir(ROOT)
    rows = entries()
    if args.trace:
        names = [k for k in rows if args.trace in k]
        if not names:
            parser.error('可查 ' + '、'.join(rows))
        for name in names:
            print(excerpt(rows[name]), '\n换题推演 ·', rows[name][-1])
    else:
        for entry in rows.values():
            excerpt(entry)
        print(len(rows), '条原文可定位')


if __name__ == '__main__':
    main()
