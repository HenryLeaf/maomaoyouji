"""Publish settled project edits through the normal scoped delivery gate."""
import fcntl
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess as sp
import sys
import time

from maintain import write_bytes

ROOT = Path(__file__).resolve().parents[1]
SUFFIXES = {'.py', '.sh', '.js', '.mjs', '.ts', '.tsx', '.jsx', '.css', '.html',
            '.md', '.txt', '.csv', '.json', '.toml', '.yaml', '.yml', '.bat', '.ps1'}
PRIVATE = re.compile(r'(^|[/._-])(secret[s]?|private|credentials?|tokens?|passwords?|auth|id_rsa|local)([/._-]|$)|私稿|私有|创作对谈_', re.I)
SECRET = re.compile(rb'-----BEGIN [A-Z ]*PRIVATE KEY-----|gh[pousr]_[a-zA-Z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|sk-[A-Za-z0-9_-]{28,}|AKIA[A-Z0-9]{16}|https?://[^/\s]+:[^/\s]+@', re.I)


def git(*args):
    return sp.check_output(['git', *args], timeout=30)


def inspect_file(name):
    p = Path(name)
    if (p.is_absolute() or '..' in p.parts or any(s.startswith('.') for s in p.parts)
            or PRIVATE.search(name) or p.suffix.lower() not in SUFFIXES
            or p.is_symlink() or any(d.is_symlink() for d in p.parents)
            or not p.is_file() or not 0 < p.stat().st_size <= 2_000_000):
        return None
    raw = p.read_bytes()
    if b'\0' in raw or SECRET.search(raw):
        return None
    try:
        raw.decode()
    except UnicodeError:
        return None
    return hashlib.sha256(raw).hexdigest()


def scan(folder):
    hold = set((folder/'hold').read_text().splitlines()) if (folder/'hold').exists() else set()
    entries = git('status', '--porcelain=v1', '--no-renames', '-z', '-uall').split(b'\0')
    ready, skipped = {}, []
    for row in filter(None, entries):
        name = os.fsdecode(row[3:])
        if name in hold:
            skipped.append(name)
            continue
        if row[:2] not in (b' M', b'??'):
            raise ValueError('暂存、删除或冲突需单独核对 ' + name)
        digest = inspect_file(name)
        if digest:
            ready[name] = digest
        else:
            skipped.append(name)
    return ready, skipped


def cycle(folder):
    if git('branch', '--show-current').strip() not in (b'work', b'main'):
        raise ValueError('仅允许 work 和 main')
    env = dict(os.environ, MM_AUTO_MAIN='1', GIT_TERMINAL_PROMPT='0')
    pending = folder/'pending'
    if pending.exists():
        tip = pending.read_text().strip()
        if tip != git('rev-parse', 'HEAD').decode().strip():
            raise ValueError('待推版本发生变化，需核对')
        sp.run(['bash', 'tools/push.sh', '--pending', tip], check=True, env=env)
        pending.unlink(missing_ok=True)
    batch, skipped = scan(folder)
    if batch:
        time.sleep(10)
        if not (folder/'enabled').exists() or scan(folder)[0] != batch:
            raise ValueError('修改尚未稳定')
        write_bytes(folder/'selected', json.dumps(batch).encode())
        sp.run(['bash', 'tools/push.sh', '--', *batch], check=True, env=env)
        pending.unlink(missing_ok=True)
        write_bytes(folder/'last', git('rev-parse', 'HEAD'))
    return f'已核验推送 {len(batch)} 项，保留 {len(skipped)} 项'


def verify(folder, paths):
    batch = json.loads((folder/'selected').read_text())
    if not (folder/'enabled').exists() or list(batch) != paths:
        raise ValueError('自动范围变化')
    for name, digest in batch.items():
        # Compare the exact indexed bytes, including any Git clean filters.
        if (inspect_file(name) != digest or
                hashlib.sha256(git('show', ':' + name)).hexdigest() != digest):
            raise ValueError('待交付内容变化 ' + name)


def main():
    os.chdir(ROOT)
    folder = Path(os.fsdecode(git('rev-parse', '--absolute-git-dir').strip()))/'auto-main'
    folder.mkdir(exist_ok=True, mode=0o700)
    flag = folder/'enabled'
    cmd = sys.argv[1]
    if cmd == 'verify':
        return verify(folder, sys.argv[2:])
    if cmd == 'disable':
        flag.unlink(missing_ok=True)
        return
    if cmd == 'enable':
        flag.touch()
    if not flag.exists():
        raise SystemExit('未启用')
    if cmd in ('enable', 'start'):
        with (folder/'log').open('ab') as log:
            sp.Popen([sys.executable, __file__, 'watch'], stdout=log, stderr=log,
                     stdin=sp.DEVNULL, start_new_session=True)
        return
    state = folder/'state'
    with (folder/'lock').open('a') as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            if cmd == 'watch':
                return
            if cmd == 'status' and state.exists() and 0 <= time.time()-state.stat().st_mtime < 600:
                print(state.read_text())
                if state.read_text().startswith('失败'):
                    raise SystemExit(1)
                return
            raise SystemExit('检查过期或命令错误')
        if cmd != 'watch':
            raise SystemExit('监视未运行')
        while flag.exists():
            start = time.monotonic()
            write_bytes(state, f'检查中 {time.time():.0f}'.encode())
            try:
                result = cycle(folder)
            except Exception as exc:
                result = '失败，下一轮重试 ' + str(exc)
                print(time.ctime(), result, flush=True)
            write_bytes(state, (result + time.strftime(' · %F %T UTC', time.gmtime())).encode())
            time.sleep(max(1, 300 - (time.monotonic() - start)))


if __name__ == '__main__':
    main()
