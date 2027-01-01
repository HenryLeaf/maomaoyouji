"""Diff the live collection against a commit. No archive can satisfy a live source."""
import argparse
from collections import Counter
from hashlib import sha256
from pathlib import Path
import os
import re
import subprocess

from maintain import workspace_files
from volumes import BOOKS, exact_split, parts

ROOTS = {'00_导航', '01_世界', '02_作品', '03_素材', '04_bad_case', '05_寻道', '06_灵光闪闪', '99_归档', 'skill'}


def core(path):
    return (path.parts[:2] == ('skill', '原初') or
            path.name.startswith('创作对谈_') or path.name == '03_作者偏好.md' or
            '原稿' in path.parts)


def normalized(data):
    # Keep links and literal whitespace. Ignore only generated version fields.
    return [re.sub(rb'v[0-9]+\.[0-9]+|[0-9]{4}-[0-9]{2}-[0-9]{2}', b'', line)
            if line.startswith(b'>') and '更新日期：'.encode() in line else line
            for line in data.splitlines() if line.strip()]


def ordered(old, new):
    remaining = iter(new)
    return all(item in remaining for item in old)


def previous(base):
    rev = subprocess.check_output(['git', 'rev-parse', '--verify', '--end-of-options',
                                   base + '^{tree}']).strip()
    rows = subprocess.check_output(['git', 'ls-tree', '-rz', rev]).split(b'\0')
    with subprocess.Popen(['git', 'cat-file', '--batch'], stdin=subprocess.PIPE,
                          stdout=subprocess.PIPE) as proc:
        for row in filter(None, rows):
            meta, name = row.split(b'\t', 1)
            mode, kind, oid = meta.split()
            if kind != b'blob':
                continue
            proc.stdin.write(oid + b'\n')
            proc.stdin.flush()
            header = proc.stdout.readline().split()
            if header[:2] != [oid, b'blob']:
                raise ValueError('基准对象读取失败')
            blob = proc.stdout.read(int(header[2]))
            if proc.stdout.read(1) != b'\n':
                raise ValueError('基准对象不完整')
            yield Path(os.fsdecode(name)), (mode == b'120000', blob)
        proc.stdin.close()
        proc.stdout.close()
        if proc.wait():
            raise ValueError('基准读取失败')


def reason(path, before, after, strict):
    if after is None:
        return '删除或迁移未匹配'
    if before.strip() and not after.strip():
        return '内容清空'
    if core(path):
        if strict or not after.startswith(before):
            return '核心原文改写'
        return
    if path.parts[0] not in ROOTS:
        return
    if path.suffix.lower() != '.md':
        if strict or b'\0' in before + after or path.suffix.lower() in {'.png', '.jpg', '.miora'}:
            return '非 Markdown 原件变化'
    old, new = normalized(before), normalized(after)
    if strict and not ordered(old, new):
        return '缺行、改写或顺序变化'
    if len(after.strip()) < 0.7 * len(before.strip()):
        return '大幅缩短'
    if len(old) >= 4 and len(new) < 0.7 * len(old):
        return '大量行消失'
    if path.parts[0] in {'01_世界', '02_作品', 'skill', '00_导航'}:
        common = Counter(old) & Counter(new)
        def retained(seq):
            left = common.copy()
            result = []
            for line in seq:
                if left[line]:
                    result.append(line)
                    left[line] -= 1
            return result
        if retained(old) != retained(new):
            return '既有行次序变化'


def check(base, strict=True, approval=None, staged=False):
    source = dict(previous(base))
    old = {p: data for p, (_, data) in source.items()}
    if staged:
        index = dict(previous(subprocess.check_output(['git', 'write-tree']).decode().strip()))
        new = {p: data for p, (_, data) in index.items()}
        links = {p for p, (link, _) in index.items() if link}
    else:
        new = {p: p.read_bytes() for p in workspace_files()}
        links = {Path(os.fsdecode(name)) for name in subprocess.check_output(
            ['git', 'ls-files', '-z', '--cached', '--others', '--exclude-standard']).split(b'\0') if name}
        links = {p for p in links if not any(d.is_symlink() for d in p.parents) and p.is_symlink()}
        new.update({p: os.fsencode(os.readlink(p)) for p in links})
    fresh = {p: data for p, data in new.items() if p not in old and p not in links}
    split = {p for p in BOOKS if p in old and p not in links
             and exact_split(p, old[p], new.get(p), fresh)}
    # Reserve split destinations so a deletion cannot reuse their bytes.
    reserved = {part for book in split for _, part in parts(book, new[book])}
    # A move consumes exactly one new destination, within the same collection.
    additions = Counter((p.parts[0], sha256(data).digest()) for p, data in fresh.items() if p not in reserved)
    changes = []
    for path, before in old.items():
        after = new.get(path)
        if source[path][0] or path in links:
            if path not in links or not source[path][0] or after != before:
                changes.append((path, '链接变化'))
            continue
        if after == before or path in split:
            continue
        if after is None and not core(path):
            k = (path.parts[0], sha256(before).digest())
            if additions[k]:
                additions[k] -= 1
                continue
        issue = reason(path, before, after, strict)
        if issue:
            changes.append((path, issue))
    if changes:
        digest = sha256()
        for path in sorted(old.keys() | new.keys()):
            if old.get(path) != new.get(path) or (path in links) != source.get(path, (False,))[0]:
                digest.update(bytes([path in links, source.get(path, (False,))[0]]))
                digest.update(os.fsencode(path) + b'\0')
                for tree in (old, new):
                    digest.update(b'-' if path not in tree else sha256(tree[path]).hexdigest().encode())
        token = digest.hexdigest()
        if strict or token != approval:
            for path, issue in changes:
                print(issue, path)
            raise SystemExit('需要核对本次变更 ' + token)
        print('已核对的变更', token)
    elif approval:
        raise SystemExit('核对码与当前风险不匹配')
    print(f'已比对 {len(old)} 份基准文件')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('base')
    parser.add_argument('--routine', action='store_true')
    parser.add_argument('--reviewed')
    parser.add_argument('--staged', action='store_true')
    args = parser.parse_args()
    check(args.base, not args.routine, args.reviewed, args.staged)
