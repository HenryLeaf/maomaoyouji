"""Opt-in five-minute recovery copies of explicitly selected world documents."""
import fcntl
import hashlib
import io
import os
from pathlib import Path
import subprocess
import sys
import time
import traceback
import zipfile

from maintain import write_bytes

FILES = ('00_导航/三州定名核查.md', '00_导航/公开定稿记录.md',
         '01_世界/《猫猫游记》世界书.md', '01_世界/《猫猫游记》风物志.md',
         '01_世界/风物志·南国岁时记.md', '01_世界/风物志·顺水七州.md',
         '01_世界/十九州行旅核对.md', '01_世界/猫的文明.md')


def pack(root):
    data = io.BytesIO()
    with zipfile.ZipFile(data, 'w') as out:
        for name in FILES:
            path = root / name
            if path.parent.is_symlink() or path.is_symlink() or not path.is_file():
                raise ValueError('缺失或不安全的路径 ' + name)
            raw = path.read_bytes()
            if not raw.decode().strip() or b'\0' in raw or path.read_bytes() != raw:
                raise ValueError('空文件、二进制或写入中 ' + name)
            out.writestr(zipfile.ZipInfo(name), raw, compress_type=zipfile.ZIP_DEFLATED)
    return data.getvalue()


def check(folder):
    stamp = folder / 'verified'
    if not stamp.exists() or not 0 <= time.time() - stamp.stat().st_mtime < 420:
        raise SystemExit('远端核验过期')
    digest = stamp.read_text().strip()
    if list(folder.glob('*.zip')) or digest != hashlib.sha256(pack(Path.cwd())).hexdigest():
        raise SystemExit('有变更待备份')
    print(digest)


def save(folder):
    with (folder / 'lock').open('a') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        raw = pack(Path.cwd())
        digest = hashlib.sha256(raw).hexdigest()
        stamp = folder / 'verified'
        def upload(path):
            result = subprocess.check_output([sys.executable, 'tools/recovery.py', 'save', path],
                                             timeout=90, text=True).strip()
            if result != path.stem:
                raise ValueError('远端内容校验失败')
            path.unlink()
        target = folder / (digest + '.zip')
        if not stamp.exists() or stamp.read_text().strip() != digest:
            write_bytes(target, raw)
        else:
            ref = 'refs/heads/recovery/' + digest
            if not subprocess.check_output(['git', 'ls-remote', 'origin', ref], timeout=30):
                write_bytes(target, raw)
        for path in sorted(folder.glob('*.zip')):
            if hashlib.sha256(path.read_bytes()).hexdigest() != path.stem:
                raise ValueError('队列损坏，保留现场')
            upload(path)
        write_bytes(stamp, (digest + '\n').encode())
        stamp.touch()
        print(digest, flush=True)


def main():
    os.chdir(Path(__file__).resolve().parents[1])
    os.environ['GIT_TERMINAL_PROMPT'] = '0'
    folder = Path(subprocess.check_output(['git', 'rev-parse', '--absolute-git-dir'],
                                          text=True).strip()) / 'world-backup'
    folder.mkdir(exist_ok=True, mode=0o700)
    enabled = folder / 'enabled'
    action = sys.argv[1:]
    if action == ['disable']:
        enabled.unlink(missing_ok=True)
        return
    if action == ['enable']:
        enabled.touch()
    if not enabled.exists():
        raise SystemExit('未启用')
    if action in (['enable'], ['start']):
        with (folder / 'watch.log').open('ab') as log:
            subprocess.Popen([sys.executable, __file__, 'watch'], start_new_session=True,
                             stdin=subprocess.DEVNULL, stdout=log, stderr=log)
        return
    if action == ['once']:
        return save(folder)
    with (folder / 'watch').open('a') as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            if action == ['status']:
                return check(folder)
            if action == ['watch']:
                return
            raise
        if action != ['watch']:
            raise SystemExit('监视未运行或命令错误')
        while enabled.exists():
            start = time.monotonic()
            try:
                save(folder)
            except Exception:
                traceback.print_exc()
            time.sleep(max(1, 300 - (time.monotonic() - start)))


if __name__ == '__main__':
    main()
