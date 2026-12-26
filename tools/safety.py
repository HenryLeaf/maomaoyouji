"""Private recovery sets. All destinations are explicitly selected local directories."""
import argparse
import fcntl
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import time
import uuid

from vault import git, reference, bundle, exclusive
from maintain import write_bytes


def digest(path):
    h = hashlib.sha256()
    with path.open('rb') as f:
        for block in iter(lambda: f.read(1024 * 1024), b''):
            h.update(block)
    return h.hexdigest()


def media():
    names = git('ls-files', '--others', '--ignored', '--exclude-standard', '-z', '--', '03_素材')
    for raw in filter(None, names.split(b'\0')):
        p = Path(os.fsdecode(raw))
        if p.is_symlink() or any(d.is_symlink() for d in p.parents) or not p.is_file():
            raise ValueError(f'请单独核对素材链接或特殊文件 {p}')
        yield p


def copy_checked(src, dest, expected):
    dest.parent.mkdir(parents=True, exist_ok=True)
    with src.open('rb') as f, dest.open('xb') as out:
        shutil.copyfileobj(f, out)
        out.flush()
        os.fsync(out.fileno())
    if digest(dest) != expected:
        raise ValueError(f'副本校验失败 {dest}')


def health(directory):
    space = shutil.disk_usage(directory)
    stats = os.statvfs(directory)
    total = sum(p.stat().st_size for p in media())
    print(git('count-objects', '-vH').decode().strip())
    print('空闲字节', space.free, '本地素材字节', total, '可用 inode', stats.f_favail)
    report = directory / 'safety.report'
    if report.exists():
        print(report.read_text())
    if (directory / 'safety.target').exists():
        if (not report.exists() or not (Path(report.read_text()) / 'VERIFIED').is_file()
                or time.time() - report.stat().st_mtime > 26 * 3600):
            raise SystemExit('灾备不可用或超过 26 小时，请核对挂载和最近的恢复结果')
    if space.free < max(512 * 1024**2, space.total // 20) or (stats.f_files and stats.f_favail < 1000):
        raise SystemExit('存储空间或 inode 紧张，请先扩容，历史已保留')
    if (directory / 'safety.error').exists():
        raise SystemExit('最近的灾备失败，请检查 vault.log 并重新运行 safety.py run')


def restore(folder, dest):
    raw = (folder / 'manifest.json').read_bytes()
    if hashlib.sha256(raw).hexdigest() != (folder / 'COMPLETE').read_text():
        raise ValueError('备份未完成或清单已变化')
    info = json.loads(raw)
    pack = (folder / 'history.bundle').resolve()
    if digest(pack) != info['bundle']:
        raise ValueError('备份包校验失败')
    dest.mkdir(mode=0o700, exist_ok=False)
    with tempfile.TemporaryDirectory(dir=dest) as tmp:
        git('init', '-q', '--bare', tmp)
        git('-C', tmp, 'fetch', '-q', pack, info['ref'] + ':refs/recovered/vault', 'HEAD:refs/heads/recovered')
        git('-C', tmp, 'fsck', '--full', '--no-dangling')
        if git('-C', tmp, 'rev-parse', 'refs/recovered/vault').decode().strip() != info['snap']:
            raise ValueError('快照号不一致')
        subprocess.run(['python3', str(Path(__file__).with_name('vault.py').resolve()), 'export',
                        info['snap'], str((dest / 'snapshot').resolve())], cwd=tmp, check=True)
    for name, checksum in info['media'].items():
        path = Path(name)
        if not path.is_relative_to('03_素材') or '..' in path.parts:
            raise ValueError('素材路径异常')
        copy_checked(folder / 'media' / path, dest / 'media' / path, checksum)
    exclusive(dest / 'COMPLETE', info['snap'].encode())


def backup(directory, target):
    if target.is_relative_to(Path.cwd().resolve()) or not target.is_dir():
        raise ValueError('请指定仓库外已存在的私有目录')
    folder = target / (time.strftime('%Y%m%d-%H%M%S') + '-' + uuid.uuid4().hex[:8])
    folder.mkdir(mode=0o700)
    ref = reference(directory)
    pack = folder / 'history.bundle'
    bundle(directory, ref, pack)
    snap = git('bundle', 'list-heads', pack, ref).split()[0].decode()
    info = dict(snap=snap, ref=ref, bundle=digest(pack), media={})
    for p in media():
        checksum = digest(p)
        copy_checked(p, folder / 'media' / p, checksum)
        info['media'][str(p)] = checksum
    raw = json.dumps(info, ensure_ascii=False, indent=2).encode()
    exclusive(folder / 'manifest.json', raw)
    exclusive(folder / 'COMPLETE', hashlib.sha256(raw).hexdigest().encode())
    with tempfile.TemporaryDirectory(dir=target) as trial:
        restore(folder, Path(trial) / 'trial')
    exclusive(folder / 'VERIFIED', snap.encode())
    return folder


def main():
    os.umask(0o077)
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action', choices=['health', 'enable', 'disable', 'run', 'due', 'restore'])
    parser.add_argument('paths', nargs='*', type=lambda p: Path(p).resolve())
    a = parser.parse_args()
    if len(a.paths) != {'enable': 1, 'restore': 2}.get(a.action, 0):
        parser.error('enable 指定已有目录，restore 指定备份集和新目录')
    os.chdir(Path(__file__).resolve().parents[1])
    directory = Path(os.fsdecode(git('rev-parse', '--absolute-git-dir').strip()))
    config = directory / 'safety.target'
    report = directory / 'safety.report'
    error = directory / 'safety.error'
    if a.action == 'health':
        return health(directory)
    if a.action == 'restore':
        return restore(*a.paths)
    with (directory / 'safety.lock').open('a') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        if a.action == 'disable':
            config.unlink(missing_ok=True)
            return
        if a.action == 'due' and (not config.exists() or
                (report.exists() and 0 <= time.time() - report.stat().st_mtime < 86400)):
            return
        target = a.paths[0] if a.action == 'enable' else Path(config.read_text())
        try:
            free = shutil.disk_usage(target).free
            media_size = sum(p.stat().st_size for p in media())
            if free < 512 * 1024**2 + 2 * media_size:
                raise OSError('备份目录空间不足，保留现有备份')
            folder = backup(directory, target.resolve())
            if a.action == 'enable':
                write_bytes(config, os.fsencode(target))
            write_bytes(report, os.fsencode(folder))
            error.unlink(missing_ok=True)
            print(folder)
        except Exception:
            write_bytes(error, str(time.time()).encode())
            raise


if __name__ == '__main__':
    main()
