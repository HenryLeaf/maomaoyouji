"""Preflight incoming Git trees before touching a local checkout."""
import os
from pathlib import Path
import subprocess
import sys
import unicodedata


def git(*args):
    return subprocess.check_output(['git', *args])


def key(name):
    return unicodedata.normalize('NFC', name).casefold()


def preflight(target, allowed=()):
    allowed = {os.fsencode(item) for item in allowed}
    revision = git('rev-parse', '--verify', '--end-of-options', target + '^{commit}').strip()
    tree = git('ls-tree', '-rz', '--name-only', revision).split(b'\0')
    known = set(git('ls-files', '-z').split(b'\0'))
    spelling = {}
    directories = {}
    for raw in filter(None, tree):
        name = os.fsdecode(raw)
        parent = Path('.')
        parts = Path(name).parts
        for i, part in enumerate(parts):
            path = parent / part
            prefix = key(str(path))
            identity = (str(path), i < len(parts)-1)
            if spelling.setdefault(prefix, identity) != identity:
                raise SystemExit(f'远端路径冲突 {path}')
            if parent not in directories:
                directories[parent] = {}
                if parent.is_dir():
                    for item in os.listdir(parent):
                        directories[parent].setdefault(key(item), set()).add(item)
            existing = directories[parent].get(key(part), set())
            if existing - {part}:
                raise SystemExit(f'大小写或 Unicode 路径冲突 {path}')
            if existing:
                if identity[1]:
                    if path.is_symlink() or not path.is_dir():
                        raise SystemExit(f'目录被占用 {path}')
                elif (raw not in known and raw not in allowed) or (path.is_dir() and not path.is_symlink()):
                    raise SystemExit(f'本地原件或目录与远端同名 {path}')
            parent = path


if __name__ == '__main__':
    preflight(sys.argv[1], sys.argv[2:])
