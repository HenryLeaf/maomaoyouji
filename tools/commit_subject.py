"""Describe the selected Git tree without reading file bodies or unrelated changes."""
from pathlib import PurePosixPath
import re
import subprocess
import sys


AREAS = {
    '00_导航': '导航', '01_世界': '世界设定', '02_作品': '作品', '03_素材': '素材',
    '04_bad_case': '复盘', '05_寻道': '寻道', '06_灵光闪闪': '灵感', '99_归档': '归档',
    'skill': '技能', 'tools': '工具',
}


def clean(text):
    return ' '.join(''.join(c if c.isprintable() else ' ' for c in text).split())


def label(path):
    name = path.stem if path.suffix == '.md' else path.name
    if name.startswith('创作对谈_'):
        name = re.sub(r'_[0-9a-f]{16}$', '', name)
    if name in {'README', 'SKILL', '剧本与分镜', '剧情卡', '分镜', '试写'} and path.parent.name:
        name = path.parent.name + '/' + name
    return clean(name) or '未命名文件'


def subject(base, tree):
    raw = subprocess.check_output(['git', 'diff', '--name-status', '-z', '-M', base, tree, '--'])
    fields = iter(raw.decode('utf-8', 'replace').rstrip('\0').split('\0'))
    changes = []
    for status in fields:
        if not status:
            continue
        if status[0] == 'R':
            next(fields)  # The new name identifies the destination.
        changes.append((status[0], PurePosixPath(next(fields))))
    if not changes:
        raise ValueError('没有可生成主题的变更')

    kinds = {kind for kind, _ in changes}
    kind = kinds.pop() if len(kinds) == 1 else ''
    action = {'A': '新增', 'D': '删除', 'R': '重命名', '': '调整'}.get(kind, '更新')
    areas = {AREAS.get(p.parts[0], '') for _, p in changes}
    area = areas.pop() if len(areas) == 1 else ''
    # Put the subject of the edit ahead of companion indexes and entry points.
    paths = sorted((p for _, p in changes), key=lambda p: p.stem in
                   {'README', 'AGENTS', '00_索引', '作品接续', '版本依赖'})
    names = list(dict.fromkeys(map(label, paths)))
    detail = '、'.join(names[:2])
    parent = paths[0].parent
    if len(paths) > 2 and len(parent.parts) >= 2 and all(p.parent == parent for p in paths):
        detail = clean('/'.join(parent.parts[1:] if area else parent.parts)) or detail
    count = f'（{len(paths)} 个文件）' if len(paths) > 2 or len(names) < len(paths) else ''
    prefix = action + (area + ' · ' if area else ' ')
    room = 72 - len(prefix) - len(count)
    return prefix + (detail if len(detail) <= room else detail[:room-1] + '…') + count


if __name__ == '__main__':
    print(subject(*sys.argv[1:]))
