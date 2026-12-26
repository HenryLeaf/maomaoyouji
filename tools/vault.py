"""One private history per worktree. Each revision links disk and index trees."""
import argparse
import fcntl
import os
from pathlib import Path
import subprocess
import tempfile
import time
import traceback
import uuid

from maintain import write_bytes


def git(*args, data=None, env=None):
    return subprocess.check_output(['git', *args], input=data, env=env)


def reference(directory):
    prefix = 'refs/agent-backups/v2/'
    with (directory / 'vault.identity.lock').open('a') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        paths = [directory / name for name in ('vault.id', 'vault.id.backup')]
        ids = {uuid.UUID(p.read_text().strip()).hex for p in paths if p.exists()}
        stamp = directory / 'vault-v2.checked'
        if not ids and stamp.exists():
            last = stamp.read_text().split()[0]
            refs = git('for-each-ref', '--contains', last, '--format=%(refname)', prefix)
            ids = {uuid.UUID(r.removeprefix(prefix)).hex for r in refs.decode().splitlines()}
            if len(ids) != 1:
                raise ValueError('无法唯一识别快照历史，请核对私有引用')
        if len(ids) > 1:
            raise ValueError('快照身份副本不一致，保留现场')
        identifier = next(iter(ids)) if ids else uuid.uuid4().hex
        for path in paths:
            if not path.exists():
                write_bytes(path, identifier.encode())
        return prefix + identifier


def bundle(directory, ref, destination):
    target = Path(destination).resolve()
    if target.is_relative_to(Path.cwd().resolve()):
        raise ValueError('私有备份必须放在仓库之外')
    with tempfile.TemporaryDirectory(dir=target.parent) as tmp:
        output = Path(tmp) / 'backup.bundle'
        with (directory / 'vault.lock').open('a') as lock:
            fcntl.flock(lock, fcntl.LOCK_EX)
            oid = snapshot(directory, ref)
            git('bundle', 'create', output, 'HEAD', ref)
        git('bundle', 'verify', output)
        if git('bundle', 'list-heads', output, ref).split()[0] != oid:
            raise ValueError('快照校验失败')
        output.chmod(0o600)
        os.link(output, target)
    print(oid.decode(), ref)


def files():
    names = git('ls-files', '--cached', '--others', '--exclude-standard', '-z')
    for name in sorted(set(names.split(b'\0')) - {b''}):
        p = Path(os.fsdecode(name))
        if any(d.is_symlink() for d in p.parents):
            continue
        if p.is_symlink():
            yield name, '120000', os.fsencode(os.readlink(p))
        elif p.is_file():
            stat = p.stat()
            raw = p.read_bytes()
            if stat.st_mtime_ns != p.stat().st_mtime_ns or stat.st_size != len(raw):
                raise ValueError(f'读取时发生写入 {p}')
            yield name, '100755' if stat.st_mode & 0o111 else '100644', raw
        elif p.exists():
            raise ValueError(f'非普通文件 {p}')


def tree(entries, directory):
    with tempfile.TemporaryDirectory(dir=directory) as tmp:
        env = dict(os.environ, GIT_INDEX_FILE=tmp + '/index')
        git('update-index', '-z', '--index-info', data=b''.join(entries), env=env)
        return git('write-tree', env=env).strip()


def snapshot(directory, ref):
    staged = git('ls-files', '--stage', '-z')
    entries = []
    for row in filter(None, staged.split(b'\0')):
        meta, name = row.split(b'\t', 1)
        mode, oid, stage = meta.split()
        if mode == b'160000':
            raise ValueError('子模块需独立备份')
        entries.append(mode + b' ' + oid + b'\t' + stage + b'/' + name + b'\0')
    index_tree = tree(entries, directory)
    entries = []
    for name, mode, raw in files():
        oid = git('hash-object', '-w', '--stdin', data=raw).strip()
        entries.append(mode.encode() + b' ' + oid + b'\t' + name + b'\0')
    disk_tree = tree(entries, directory)
    if staged != git('ls-files', '--stage', '-z'):
        raise ValueError('暂存区发生变化，请重试')
    parent = git('for-each-ref', '--format=%(objectname)', ref).strip()
    if parent:
        disk, *parents = git('show', '-s', '--format=%T %P', parent).split()
        if disk == disk_tree and git('rev-parse', parents[-1] + b'^{tree}').strip() == index_tree:
            return parent
    env = dict(os.environ, GIT_AUTHOR_NAME='Local backup', GIT_AUTHOR_EMAIL='backup@localhost',
               GIT_COMMITTER_NAME='Local backup', GIT_COMMITTER_EMAIL='backup@localhost')
    index = git('commit-tree', index_tree, '-m', 'index stages', env=env).strip()
    args = ['-p', parent] if parent else []
    commit = git('commit-tree', disk_tree, *args, '-p', index, '-m', 'vault-v2', env=env).strip()
    git('update-ref', ref, commit, parent)
    return commit


def exclusive(path, data):
    with path.open('xb') as output:
        output.write(data)
        output.flush()
        os.fsync(output.fileno())
    if path.read_bytes() != data:
        raise ValueError(f'恢复校验失败 {path}')


def restore(action, params):
    revision, *paths = params
    oid = git('rev-parse', '--verify', '--end-of-options', revision + '^{commit}').strip()
    details = git('show', '-s', '--format=%s%n%P', oid).splitlines()
    index = details[1].split()[-1] if details[0] == b'vault-v2' else None
    if action == 'export':
        target = Path(paths[0])
        target.mkdir(mode=0o700, exist_ok=False)
        layers = [('disk', oid)]
        if index:
            layers.append(('index', index))
        for layer, commit in layers:
            for row in filter(None, git('ls-tree', '-rz', commit).split(b'\0')):
                meta, raw = row.split(b'\t', 1)
                mode, kind, blob = meta.split()
                name = Path(os.fsdecode(raw))
                if name.is_absolute() or '..' in name.parts or '.git' in name.parts or kind != b'blob':
                    raise ValueError(f'不能导出 {name}')
                p = target / layer / name
                p.parent.mkdir(parents=True, exist_ok=True)
                exclusive(p, git('cat-file', 'blob', blob))
                if mode == b'100755':
                    p.chmod(0o700)
        exclusive(target / 'COMPLETE', oid + b'\n')
    else:
        source, target = paths
        if action == 'restore-index':
            if not index:
                raise ValueError('旧快照不含暂存区')
            oid, source = index, '0/' + source
        exclusive(Path(target), git('cat-file', 'blob', oid + b':' + os.fsencode(source)))
    print('OK')


def main():
    counts = {'bundle': 1, 'restore': 3, 'restore-index': 3, 'export': 2, 'save': 0,
              'watch': 0, 'status': 0, 'ref': 0, 'log': 0}
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action', choices=counts)
    parser.add_argument('params', nargs='*')
    args = parser.parse_args()
    if len(args.params) != counts[args.action]:
        parser.error('参数数量错误，详见 tools/README.md')
    directory = Path(os.fsdecode(git('rev-parse', '--absolute-git-dir').strip()))
    if args.action == "bundle":
        return bundle(directory, reference(directory), args.params[0])
    if args.params:
        return restore(args.action, args.params)
    ref = reference(directory)
    if args.action == 'ref':
        print(ref)
        return
    if args.action == 'log':
        print(git('log', '--first-parent', '--grep=^vault-v2$', '--format=%H %ci', ref).decode(), end='')
        return
    stamp = directory / 'vault-v2.checked'
    lockfile = directory / 'vault-v2.watch'
    if args.action == 'status':
        if not stamp.exists() or not 0 <= time.time() - stamp.stat().st_mtime <= 360:
            raise SystemExit('快照检查过期')
        last = stamp.read_bytes().split()[:1]
        if not last or subprocess.call(['git', 'merge-base', '--is-ancestor', last[0], ref]):
            raise SystemExit('快照指针变化，需重检')
        with lockfile.open('a') as lock:
            try:
                fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except BlockingIOError:
                print('OK')
                return
        raise SystemExit('监视已停止')
    watching = args.action == 'watch'
    if watching:
        watcher = lockfile.open('a')
        try:
            fcntl.flock(watcher, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            return
        stamp.unlink(missing_ok=True)
    job = None
    while True:
        try:
            with (directory / 'vault.lock').open('a') as lock:
                fcntl.flock(lock, fcntl.LOCK_EX)
                commit = snapshot(directory, ref)
                if watching:
                    write_bytes(stamp, commit + b' ' + str(time.time_ns()).encode())
            if not watching:
                print(commit.decode())
                return
            if (directory / 'safety.target').exists() and (job is None or job.poll() is not None):
                job = subprocess.Popen(['python3', 'tools/safety.py', 'due'])
            time.sleep(300)
        except (OSError, ValueError, subprocess.CalledProcessError):
            if not watching:
                raise
            traceback.print_exc()
            time.sleep(15)


if __name__ == '__main__':
    main()
