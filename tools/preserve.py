"""Compare creative text independently of layout, link targets and file moves."""
import argparse
from collections import Counter
from pathlib import Path
import re
import subprocess
import sys

from maintain import workspace_files

ROOTS = {'00_导航', '01_世界', '02_作品', '03_素材', '04_bad_case', '99_归档', 'skill'}


def protected(path):
    return path.parts[0] in ROOTS and path.suffix.lower() == '.md' and str(path) != '02_作品/README.md'


def lines(data):
    for raw in data.decode('utf-8').splitlines():
        text = re.sub(r'^#{1,6} ', '', raw).strip()
        text = re.sub(r'\]\([^)\n]*\)', ']', text)
        if text.startswith(">") and "更新日期：" in text:
            text = re.sub(r"版本：v\d+\.\d+|更新日期：\d{4}-\d{2}-\d{2}", "", text)
        if text:
            yield text


def previous(base):
    # Read historical blobs in one process. Never use a potentially stale working copy.
    revision = subprocess.check_output(['git', 'rev-parse', '--verify', '--end-of-options',
                                        base + '^{commit}']).strip()
    rows = subprocess.check_output(['git', 'ls-tree', '-rz', revision]).split(b'\0')
    objects = {}
    for row in filter(None, rows):
        meta, name = row.split(b'\t', 1)
        path = Path(name.decode())
        if protected(path):
            objects[path] = meta.split()[2]
    with subprocess.Popen(['git', 'cat-file', '--batch'], stdin=subprocess.PIPE,
                          stdout=subprocess.PIPE) as process:
        for path, oid in objects.items():
            process.stdin.write(oid + b'\n')
            process.stdin.flush()
            _, kind, length = process.stdout.readline().split()
            if kind != b'blob':
                raise ValueError(path)
            data = process.stdout.read(int(length))
            if process.stdout.read(1) != b'\n':
                raise ValueError('读取基准失败')
            yield path, data
        process.stdin.close()
        process.stdout.close()
        if process.wait():
            raise ValueError('读取基准失败')


def check(base):
    # Markdown may split across chapters. Other removed creative files
    # must still have an identical blob in the live tree.
    removed = subprocess.check_output(
        ['git', 'diff', '--no-renames', '--diff-filter=D', '--name-only', '-z', base, '--', *sorted(ROOTS)])
    for name in filter(None, removed.split(b'\0')):
        path = Path(name.decode())
        if path.suffix.lower() == '.md':
            continue
        blob = subprocess.check_output(['git', 'cat-file', 'blob', f'{base}:{path}'])
        if not any(p.parts[0] == path.parts[0] and p.stat().st_size == len(blob)
                   and p.read_bytes() == blob for p in workspace_files()):
            raise SystemExit(f'非 Markdown 原件缺失 {path}')
    old = dict(previous(base))
    new = {p: p.read_bytes() for p in workspace_files() if protected(p)}
    missing = Counter()
    extra = Counter()
    for path in old.keys() | new.keys():
        before, after = old.get(path, b''), new.get(path, b'')
        if before == after:
            continue
        a, b = Counter(lines(before)), Counter(lines(after))
        missing.update(a - b)
        # New archival copies, review evidence or code samples must not mask
        # a deletion from the active collection.
        if path.parts[0] not in {'04_bad_case', '99_归档'}:
            extra.update(b - a)
    loss = missing - extra
    print(f'创作 Markdown {len(old)} → {len(new)} · 未匹配原文行 {sum(loss.values())}')
    if loss:
        for path, data in old.items():
            for text in lines(data):
                if loss[text]:
                    print(f'{path} · {text[:100]}', file=sys.stderr)
                    loss[text] -= 1
        raise SystemExit(1)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('base')
    check(parser.parse_args().base)
