"""Local-only, append-only working tree history. No remote or real index writes."""
import argparse
import fcntl
import os
from pathlib import Path
import subprocess
import tempfile
import time

REF = 'refs/agent-backups/workspace'


def git(*args, data=None, env=None):
    return subprocess.check_output(['git', *args], input=data, env=env)


def files():
    names = git('ls-files', '--cached', '--others', '--exclude-standard', '-z')
    for name in sorted(set(names.split(b'\0')) - {b''}):
        p = Path(os.fsdecode(name))
        if p.is_symlink():
            yield name, '120000', os.fsencode(os.readlink(p))
        elif p.is_file():
            mode = '100755' if p.stat().st_mode & 0o111 else '100644'
            yield name, mode, p.read_bytes()
        elif p.exists():
            raise ValueError(f'非普通文件 {p}')


def snapshot(directory):
    # Raw bytes, including CRLF. The ref advances only after every blob is stored.
    with tempfile.TemporaryDirectory(dir=directory) as tmp:
        env = dict(os.environ, GIT_INDEX_FILE=tmp + '/index',
                   GIT_AUTHOR_NAME='Local backup', GIT_AUTHOR_EMAIL='backup@localhost',
                   GIT_COMMITTER_NAME='Local backup', GIT_COMMITTER_EMAIL='backup@localhost')
        entries = []
        for name, mode, data in files():
            oid = git('hash-object', '-w', '--stdin', data=data).strip()
            entries.append(mode.encode() + b' ' + oid + b'\t' + name + b'\0')
        if not entries:
            raise ValueError('工作区为空')
        git('update-index', '-z', '--index-info', data=b''.join(entries), env=env)
        tree = git('write-tree', env=env).strip()
        parent = git('for-each-ref', '--format=%(objectname)', REF).strip()
        if parent and git('rev-parse', REF + '^{tree}').strip() == tree:
            return parent
        args = ['-p', parent] if parent else []
        commit = git('commit-tree', tree, *args, '-m', '工作区本地快照', env=env).strip()
        git('update-ref', REF, commit, parent)
        return commit


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action', choices=['save', 'watch', 'status', 'restore'])
    parser.add_argument('params', nargs='*')
    args = parser.parse_args()
    directory = Path(os.fsdecode(git('rev-parse', '--absolute-git-dir').strip()))
    if args.action == 'restore':
        revision, source, target = args.params
        oid = git('rev-parse', '--verify', '--end-of-options', revision + '^{commit}').strip().decode()
        data = git('cat-file', 'blob', oid + ':' + source)
        with open(target, 'xb') as output:
            output.write(data)
            output.flush()
            os.fsync(output.fileno())
        if Path(target).read_bytes() != data:
            raise ValueError('恢复校验失败')
        print('OK')
        return
    if args.action == 'status':
        stamp = directory / 'vault.checked'
        if not stamp.exists() or time.time() - stamp.stat().st_mtime > 360:
            raise SystemExit('快照检查超过六分钟未完成')
        if stamp.read_bytes() != git('rev-parse', REF).strip():
            raise SystemExit('快照指针变化，需重检')
        with (directory / 'vault.watch').open('a') as lock:
            try:
                fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except BlockingIOError:
                print('OK')
                return
        raise SystemExit('快照监视已停止')
    if args.action == 'watch':
        watcher = (directory / 'vault.watch').open('a')
        try:
            fcntl.flock(watcher, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            return
    while True:
        with (directory / 'vault.lock').open('a') as lock:
            fcntl.flock(lock, fcntl.LOCK_EX)
            commit = snapshot(directory)
            (directory / 'vault.checked').write_bytes(commit)
        if args.action == 'save':
            print(commit.decode())
            return
        time.sleep(300)


if __name__ == '__main__':
    main()
