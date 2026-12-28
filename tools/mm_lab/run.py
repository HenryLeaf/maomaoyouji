"""Offline mm experiment. No model calls, no writes in the project."""
import argparse
import hashlib
import json
import random
import re
import subprocess
import sys
import tempfile
from pathlib import Path
from unittest.mock import patch

from inputs import FACTS, METHOD, PRACTICE, PROBE, RUBRIC, SCOPE, STUDY, TASK

ROOT = Path(__file__).resolve().parents[2]

VERSION = '0b061b58720be8d016caa2fa16283b63c9d0d967'
SCENE = ['01_世界/地理/山下镇.md',
         '01_世界/风物志·香盏肆与南国饮馔.md']
OLD = '02_作品/风物志/山下镇/候选/旧篓.md'
EXAMPLES = ['00_导航/创作对谈_镜头之外与牵挂.md',
            '00_导航/创作对谈_隔岸·对面窗台上_646b4dbdbaf58faf.md',
            '00_导航/创作对谈_三更·行止与心境_aa10b1272457c405.md',
            '02_作品/风物志/片段卡/段-002_鱼市_看摊.md',
            '02_作品/风物志/片段卡/段-003_枕窗城_留一条鱼的地方.md', OLD]


def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def put(path, body):
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open('x', encoding='utf-8', newline='\n') as out:
        out.write(body)


def dump(path, data):
    put(path, json.dumps(data, ensure_ascii=False, indent=2))


def sources(version):
    sys.path.insert(0, str(ROOT / "tools"))
    import inherit
    # Read committed blobs only. Never use worktree text or run archived code.
    with tempfile.TemporaryDirectory() as tmp:
        base = Path(tmp).resolve()
        paths = set()
        for row in git('ls-tree', '-rz', version, '--', '00_导航', '01_世界',
                       '02_作品', '04_bad_case', 'skill').split(b'\0'):
            if not row.endswith(b'.md'):
                continue
            meta, name = row.decode().split('\t', 1)
            p = Path(name)
            if p.parts[0] == '01_世界' and name not in SCENE and p not in inherit.LIVING and name != '01_世界/角色/夜鹭.md':
                continue
            dest = (base / p).resolve()
            if base not in dest.parents or not meta.startswith('100'):
                raise ValueError(name)
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(git('cat-file', 'blob', meta.split()[-1]))
            paths.add(p)

        def tracked(roots):
            return {p for p in paths if any(r in p.parents for r in roots)}

        with patch.object(inherit, 'BASE', base), patch.object(inherit, 'tracked_files', tracked):
            def join(files):
                return ''.join(inherit.source(Path(p)) for p in files)
            core = ''.join(inherit.pages('mm', 'core'))
            full = ''.join(inherit.pages('mm', 'full'))
            scene = join(SCENE)
            return {'A': core + scene, 'B': full + scene + join([OLD]),
                    'F': join(EXAMPLES), 'D1': join(['skill/原初/创作者之心.md',
                    'skill/原初/创作哲学与求证.md', 'skill/原初/创作红线.md'])}


def inputs(group, materials):
    source = materials.get('B' if group in 'CD' else group, '')
    parts = [SCOPE, FACTS]
    if group == 'D1':
        parts.append(PRACTICE)
    else:
        parts.append(METHOD[group])
        if group in 'CD':
            parts.append(STUDY)
        parts.append(TASK)
    files = {}
    if source:
        for index, offset in enumerate(range(0, len(source), 12000), 1):
            files[f'阅读{index:03}.txt'] = source[offset:offset+12000]
        parts.insert(1, f'先按文件名顺序通读随附 {len(files)} 份阅读文件，文件边界可能在段落中。')
    files['输入.txt'] = '\n\n'.join(parts)
    return files


def prepare(dest, ref):
    version = git('rev-parse', '--verify', '--end-of-options', ref+'^{commit}').decode().strip()
    materials = sources(version)
    dest.mkdir(parents=True, exist_ok=False)
    manifest = {'version': version, 'files': {}}
    for group in [*METHOD, 'D1']:
        for name, body in inputs(group, materials).items():
            path = dest/group/name
            put(path, body)
            manifest['files'][group+'/'+name] = digest(path.read_bytes())
    put(dest/'评阅.txt', RUBRIC)
    put(dest/'延迟题.txt', PROBE)
    put(dest/'说明.txt', (Path(__file__).parent/'guide.txt').read_text(encoding='utf-8'))
    dump(dest/'清单.json', manifest)
    print(dest, version)


def split(text):
    labels = ['作品一', '作品二', '作品三', '复核']
    chunks = re.split(r'(?m)^[ \t]*【(作品一|作品二|作品三|复核)】[ \t]*$', text)
    if chunks[1::2] != labels or not all(c.strip() for c in chunks[2::2]):
        raise ValueError('缺少正文、复核或分隔标记')
    return [c.strip() for c in chunks[2::2]]


def collect(dest, groups):
    manifest = json.loads((dest/'清单.json').read_text(encoding='utf-8'))
    for name, expected in manifest['files'].items():
        path = dest/name
        if path.is_symlink() or dest not in path.resolve().parents or digest(path.read_bytes()) != expected:
            raise ValueError('输入变化，停止混评 '+name)
    if len(set(groups)) != len(groups) or not groups or set(groups)-set(METHOD):
        raise ValueError('组别只允许 A 至 F，不能重复')
    works, records = [], {}
    for group in groups:
        folder = dest/group
        for item in (['首判', '回答'] if group == 'D' else ['回答']):
            path = folder/(item+'.txt')
            if path.is_symlink() or not path.is_file() or not path.read_bytes().strip():
                raise ValueError('缺失有效文件 '+str(path))
            raw = path.read_bytes()
            records[group+item] = digest(raw)
        try:
            parts = split(raw.decode('utf-8-sig').replace('\r\n', '\n'))
        except ValueError as exc:
            raise ValueError(group+str(exc)) from exc
        works.extend((i, group, piece) for i, piece in enumerate(parts[:3], 1))
        records[group+'复核'] = parts[3]
    out = Path(tempfile.mkdtemp(prefix='评阅-', dir=dest))
    rng = random.SystemRandom()
    mapping = {}
    for i in range(1, 4):
        same = [w for w in works if w[0] == i]
        rng.shuffle(same)
        for n, (_, group, piece) in enumerate(same, 1):
            key = f'题{i}-{n:02}'
            mapping[key] = group
            put(out/'盲稿'/(key+'.txt'), piece)
    dump(out/'揭盲后再读.json', dict(version=manifest['version'], mapping=mapping, records=records))
    print(out)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action', choices=['prepare', 'collect'])
    parser.add_argument('folder', type=Path)
    parser.add_argument('--ref', default=VERSION)
    parser.add_argument('--groups', default='ABCDEF')
    args = parser.parse_args()
    destination = args.folder.expanduser().resolve()
    if ROOT == destination or ROOT in destination.parents:
        parser.error('实验必须在仓库外')
    if args.action == 'prepare':
        prepare(destination, args.ref)
    else:
        collect(destination, args.groups)
