"""Task handoff via the repository. No model API or credential handling."""
import argparse
import json
import re
import subprocess
import tempfile
from datetime import datetime, timezone
from pathlib import Path

from run import EXAMPLES, ROOT, VERSION, METHOD, inputs, sources, put, dump, digest, split, git, collect

HERE = Path(__file__).resolve().parent
LOCAL = HERE/'_备份'
RESULTS = HERE/'results'
TYPES = {'首判': 'judgement.txt', '回答': 'scripts.txt', '未完成': 'incomplete.txt'}
SECRET = re.compile(r'-----BEGIN .*PRIVATE KEY|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_|sk-[A-Za-z0-9_-]{28,}|https?://[^/\s]+:[^/\s]+@', re.I)


def safe(base, *parts):
    path = base.joinpath(*parts)
    if path.resolve() != path:
        raise ValueError('路径含链接')
    return path


def read(path):
    if path.is_symlink() or not path.is_file():
        raise ValueError(str(path))
    text = path.read_text(encoding='utf-8-sig')
    if not text.strip() or SECRET.search(text) or '\0' in text:
        raise ValueError('空白或疑似敏感信息，请人工检查')
    return text


def now():
    return datetime.now(timezone.utc).isoformat()


def inputs_for_review(group, materials):
    files = inputs(group, materials)
    files['输入.txt'] += ('\n\n本轮采用 GitHub 交接。对话练习和平台指令均以本段的保存要求为准。'
                         '完成后在本组唯一工作目录新建 '+('首判' if group == 'D1' else '回答')+
                         '.txt，写入完整输出。无法完成时只写 未完成.txt，写明停止位置和实际原因。'
                         '后续由任务入口执行校验与交接。禁止附加密钥、私有对话、终端日志或材料全文。')
    return files


def start(run, group, verify=False):
    local = safe(LOCAL, run, group)
    if safe(RESULTS, run, group).exists() and not verify:
        raise ValueError('已有交付，请另开编号')
    if group == 'D':
        first = safe(LOCAL, run, 'D1', '首判.txt')
        first_hash = digest(read(first).encode())
    else:
        first_hash = None
    files = inputs_for_review(group, {} if group == 'E' else sources(VERSION))
    hashes = {k:digest(v.encode()) for k,v in files.items()}
    meta = dict(version=VERSION, group=group, run=run, first=first_hash, inputs=hashes)
    record = local/'start.json'
    if record.exists():
        saved = json.loads(read(record))
        if {k:saved[k] for k in meta} != meta:
            raise ValueError('输入或首判变化，请另开编号')
    else:
        local.mkdir(parents=True, exist_ok=False)
        for name, body in files.items():
            put(local/name, body)
        dump(record, dict(meta, started=now()))
    for name, h in hashes.items():
        if digest(read(local/name).encode()) != h:
            raise ValueError('输入被修改')
    print(local/'输入.txt')
    return local


def outputs(run, group):
    local = start(run, group, verify=True)
    meta = json.loads(read(local/'start.json'))
    files = {}
    if (local/'未完成.txt').exists():
        if (local/'回答.txt').exists():
            raise ValueError('不能同时交付未完成和成稿')
        files[TYPES['未完成']] = read(local/'未完成.txt')
    elif group == 'D1':
        raise ValueError('首判后在同一会话启动 D，首判与成稿一起交付')
    else:
        raw = read(local/'回答.txt')
        parts = split(raw)
        files[TYPES['回答']] = raw
        meta['lengths'] = [len(p) for p in parts]
    if group == 'D':
        files[TYPES['首判']] = read(local.parent/'D1/首判.txt')
    meta['outputs'] = {k:digest(v.encode()) for k,v in files.items()}
    return files, meta


def seal(run, group):
    files, meta = outputs(run, group)
    out = safe(RESULTS, run, group)
    out.mkdir(parents=True, exist_ok=True)
    receipt = out/'receipt.json'
    if receipt.exists():
        old = json.loads(read(receipt))
        if {k:old[k] for k in meta} != meta:
            raise ValueError('回执已存在且不匹配')
    for name, body in files.items():
        p = out/name
        if not p.exists():
            put(p, body)
        if read(p) != body:
            raise ValueError('同名旧稿不同，停止')
    if not receipt.exists():
        dump(receipt, dict(meta, sealed=now()))
    return [(out/n).relative_to(ROOT).as_posix() for n in [*files, 'receipt.json']]


def publish(run, group):
    paths = seal(run, group)
    subprocess.run(['bash','tools/push.sh','--',*paths], cwd=ROOT, check=True)
    subprocess.run(['git','fetch','--no-tags','origin','refs/heads/main:refs/remotes/origin/main'],
                   cwd=ROOT, check=True)
    tip = git('rev-parse','origin/main').decode().strip()
    for name in paths:
        if git('show',tip+':'+name).decode().replace('\r\n','\n') != read(ROOT/name):
            raise ValueError('远端回读不一致')
    print('OK', tip, *paths)


def check_inputs(group, materials, recorded):
    files = inputs_for_review(group, materials)
    if recorded == {k: digest(v.encode()) for k, v in files.items()}:
        return
    if group == 'F':
        # Historical Windows export formatted only the six source labels via Path.
        # Rebuild from committed originals, never normalize arbitrary submitted text.
        win = materials['F']
        for path in EXAMPLES:
            win = win.replace(f'来源 `{path}`', '来源 `' + path.replace('/', chr(92)) + '`')
        variant = inputs_for_review(group, {'F': win})
        if recorded == {k: digest(v.encode()) for k, v in variant.items()}:
            print('已核对 Windows 来源路径版本')
            return
    raise ValueError('实验输入不匹配')


def blind(run, groups, ref='origin/main'):
    tip = git('rev-parse','--verify','--end-of-options',ref+'^{commit}').decode().strip()
    base = safe(LOCAL,run)
    base.mkdir(parents=True, exist_ok=True)
    dest = Path(tempfile.mkdtemp(dir=base, prefix='blind-'))
    materials = sources(VERSION)
    for group in groups:
        prefix = f'{tip}:tools/mm_lab/results/{run}/{group}/'
        meta = json.loads(git('show',prefix+'receipt.json'))
        check_inputs(group, materials, meta['inputs'])
        if (meta['version'], meta['run'], meta['group']) != (VERSION, run, group):
            raise ValueError('实验条件不一致')
        for key in (['首判','回答'] if group == 'D' else ['回答']):
            name = TYPES[key]
            if name not in meta['outputs']:
                raise ValueError(group+' 未完成')
            raw = git('show',prefix+name).decode().replace('\r\n','\n')
            if digest(raw.encode()) != meta['outputs'][name] or (key=='首判' and digest(raw.encode()) != meta['first']):
                raise ValueError('回执不一致')
            put(dest/group/(key+'.txt'), raw)
    dump(dest/'清单.json',dict(version=VERSION,files={},tip=tip))
    collect(dest, groups)


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('action',choices=['start','seal','publish','blind'])
    p.add_argument('group')
    p.add_argument('run',nargs='?',default='r01')
    a = p.parse_args()
    if not re.fullmatch('r[0-9]{2,6}',a.run):
        p.error('轮次示例 r01')
    if a.action=='blind':
        if not a.group or set(a.group)-set(METHOD) or len(set(a.group))!=len(a.group):
            p.error('例如 EF')
        blind(a.run,a.group)
    elif a.group in [*METHOD,'D1']:
        result = {'start':start,'seal':seal,'publish':publish}[a.action](a.run,a.group)
        if a.action=='seal':
            print(*result)
    else:
        p.error('A B C D1 D E F')
