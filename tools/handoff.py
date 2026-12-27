"""Local reading receipts. A page was served, not necessarily understood."""
import hmac
from pathlib import Path
import re
import secrets
import subprocess
import tempfile

import inherit


def directory():
    git = subprocess.check_output(['git', 'rev-parse', '--absolute-git-dir'],
                                  cwd=inherit.BASE, text=True).strip()
    root = Path(git) / 'creative-reading'
    root.mkdir(mode=0o700, exist_ok=True)
    return root


def receipt(session, key, role, layer, version, number):
    data = f'{session}:{role}:{layer}:{version}:{number}'.encode()
    tag = hmac.digest(key, data, 'sha256').hex()[:24]
    return f'{session}.{role}.{layer}.{version}.{number}.{tag}'


def resume(token, requested=None):
    match = re.fullmatch(r'(read-[a-z0-9_]+)\.(all|mm|mm-dashi|mm-voice)\.(core|full)\.([a-f0-9]{16})\.([1-9][0-9]{0,5})\.([a-f0-9]{24})', token)
    if not match:
        raise SystemExit('页尾无效。请从完整页尾复制，或用 --begin 重新接手')
    session, role, layer, version, page, _ = match.groups()
    path = directory() / session
    if path.is_symlink() or not path.is_file() or path.stat().st_size != 32:
        raise SystemExit('本地接手记录缺失，请用 --begin 重新接手')
    key = path.read_bytes()
    if not hmac.compare_digest(receipt(session, key, role, layer, version, page), token):
        raise SystemExit('页尾与接手记录不符，请回到上一完整页')
    if requested and role not in ('all', requested):
        raise SystemExit('岗位不同，请用 --begin --role ' + requested + ' 重新接手')
    chunks = inherit.pages(role, layer)
    if inherit.edition(chunks) != version:
        raise SystemExit('卷号变化，请用 --begin 重新接手')
    return session, key, role, layer, chunks, int(page)


def show(role=None, token=None, layer=None):
    if token is None:
        role = role or 'mm'
        layer = layer or 'core'
        chunks = inherit.pages(role, layer)
        key = secrets.token_bytes(32)
        with tempfile.NamedTemporaryFile(dir=directory(), prefix='read-', delete=False) as out:
            out.write(key)
            session = Path(out.name).name
        previous = 0
    else:
        session, key, actual, scope, chunks, previous = resume(token)
        if (role and role != actual) or (layer and layer != scope):
            raise SystemExit('续读须保持同岗，直接沿用页尾命令')
        role, layer = actual, scope
    number = previous + 1
    if number > len(chunks):
        raise SystemExit('已到末页，用该页尾配合 --create --receipt 回读')
    version = inherit.edition(chunks)
    proof = receipt(session, key, role, layer, version, number)
    print(f'岗位 {role} · {layer} · 卷号 {version} · 第 {number}/{len(chunks)} 页', chunks[previous], sep='\n')
    if number == len(chunks):
        print('末页完 · 按本场问题回读，用 --create --receipt', proof)
    else:
        print('逐页阅读，勿用循环代读或合批翻页。截断就重跑本页。')
        print(f'第 {number} 页完 · python3 tools/inherit.py --next {proof}')


def require_complete(token, role):
    if not token:
        raise SystemExit(f'创作缺少末页回执。请用 python3 tools/inherit.py --begin --role {role}，逐页读到末页。只查资料用 --brief')
    _, _, _, _, chunks, number = resume(token, role)
    if number != len(chunks):
        raise SystemExit(f'只到第 {number}/{len(chunks)} 页，继续 python3 tools/inherit.py --next {token}')
