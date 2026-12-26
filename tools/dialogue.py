"""Capture a supplied transcript and keep interpretations separate from quotations."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
import os

from vault import git, reference, snapshot, exclusive
import fcntl


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('--topic', required=True)
    parser.add_argument('--reason', required=True)
    parser.add_argument('--scene', required=True)
    parser.add_argument('--boundary', required=True)
    parser.add_argument('--status', choices=['探索', '准答案', '作者确认', '修正'], default='探索')
    parser.add_argument('--previous', type=Path)
    a = parser.parse_args()
    raw = a.source.read_bytes()
    if not raw.decode('utf-8').strip() or not re.fullmatch(r'[\w·-]{1,60}', a.topic):
        parser.error('原话不能为空，题名限 60 个字、数字、间隔号、连字符或下划线')
    os.chdir(Path(__file__).resolve().parents[1])
    root = Path('00_导航')
    meta = [a.topic, a.status, a.reason, a.scene, a.boundary]
    prior = ''
    if a.previous:
        if a.previous.parent != root or not a.previous.name.startswith('创作对谈_') or not a.previous.is_file():
            parser.error('前篇须为已有创作对谈的仓库相对路径')
        prior = f'\n[接续上次讨论]({a.previous.name})\n'
    if not all(item.strip() for item in meta):
        parser.error('推导、情境和边界均需保留')
    key = sha256(raw + json.dumps(meta + [prior]).encode()).hexdigest()
    dest = root / f'创作对谈_{a.topic}_{key[:16]}.md'
    header = (f'# {a.topic} · {a.status}\n{prior}\n## 推导与判断\n\n{a.reason}\n\n'
              f'## 具体情境\n\n{a.scene}\n\n## 可能不成立的地方与待问\n\n{a.boundary}\n\n'
              f'## 对谈原文\n\n<!-- sha256 {sha256(raw).hexdigest()} -->\n')
    data = header.encode() + raw
    directory = Path(os.fsdecode(git('rev-parse', '--absolute-git-dir').strip()))
    with (directory / 'vault.lock').open('a') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        if root.is_symlink() or dest.is_symlink():
            raise ValueError('请检查对谈目录和文件')
        root.mkdir(exist_ok=True)
        if not dest.exists():
            exclusive(dest, data)
        if dest.read_bytes() != data:
            raise ValueError('同名记录已变化，请保留原件')
        revision = snapshot(directory, reference(directory))
        if git('cat-file', 'blob', revision + b':' + os.fsencode(dest)) != data:
            raise ValueError('快照与原文不一致')
        print(dest, revision.decode())


if __name__ == '__main__':
    main()
