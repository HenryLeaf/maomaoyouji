"""Create and verify mm's separate post-reading records. Never infer merit."""
import argparse
from hashlib import sha256
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
GUIDE = ROOT / '05_寻道/mm读后评分.md'
REVIEWS = ROOT / 'tools/mm_lab/读后评分'


def versions():
    result = {}
    for line in GUIDE.read_text(encoding='utf-8').splitlines():
        if re.fullmatch(r'## v[0-9]+', line):
            version = line[3:]
            if version in result:
                raise ValueError(f'评分版本重复 {version}')
            result[version] = []
        elif line.startswith('| ') and not line.startswith('| 项目 |'):
            result[version].append(line.split('|')[1].strip())
    if not result or any(not names or len(names) != len(set(names)) for names in result.values()):
        raise ValueError('评分项目为空或重复')
    return result


def story_key(path):
    return f'{path.as_posix()} · {sha256(path.read_bytes()).hexdigest()[:16]}'


def check_delivery(touched):
    stories = {p for p in touched if p.parts[:2] == ('02_作品', '风物志')
               and p.suffix == '.md' and (p.parent.name == '候选' or p.name == '剧情卡.md')}
    if not stories:
        return
    current = next(reversed(versions()))
    titles = set()
    for path in REVIEWS.glob('*.md'):
        body = path.read_text(encoding='utf-8')
        check(body)
        titles.update(body.splitlines())
    for path in sorted(stories):
        if f'## {current} · {story_key(path)}' not in titles:
            raise ValueError(f'请用 python3 tools/mm_review.py --new "{path}" 生成这版的读后表，'
                             '填好后将 tools/mm_lab/读后评分/ 下的记录一同交付。分数高低不影响交付。')


def blank(title):
    tables = versions()
    v = next(reversed(tables))
    return '\n'.join([f'## {v} · {title}', '', '| 项目 | 读感 | 依据 |', '|---|---|---|',
                      *(f'| {name} |  |  |' for name in tables[v])])


def check(text):
    tables = versions()
    seen = set()
    for section in re.split(r'^## ', text, flags=re.M)[1:]:
        title, _, body = section.partition('\n')
        version, _, work = title.partition(' · ')
        if version not in tables or not work.strip() or title in seen:
            raise ValueError(f'缺版本、稿名或重复记录 {title}')
        seen.add(title)
        found = []
        for row in body.splitlines():
            if not row.startswith('|') or row in ('| 项目 | 读感 | 依据 |', '|---|---|---|'):
                continue
            cells = [s.strip() for s in row.strip().strip('|').split('|')]
            if len(cells) != 3:
                raise ValueError(f'{title} 格式有误 {row}')
            name, value, reason = cells
            if not re.fullmatch(r'[1-5]|待证|不适用', value) or reason in ('', '-', '…', '待填'):
                raise ValueError(f'{title} {name} 需填写档位和依据')
            found.append(name)
        expected = tables[version]
        if sorted(found) != sorted(expected):
            raise ValueError(f'{title} 请核对遗漏、增项或重复 {set(expected)^set(found)}')
    if not seen:
        raise ValueError('未找到读后评分')
    return len(seen)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--new', metavar='TITLE')
    parser.add_argument('files', nargs='*', type=Path)
    args = parser.parse_args()
    if args.new:
        path = Path(args.new)
        title = story_key(path.resolve().relative_to(ROOT)) if path.is_file() else args.new
        print(blank(title))
    else:
        for path in args.files or sorted(REVIEWS.glob('*.md')):
            try:
                print(path.name, check(path.read_text(encoding='utf-8')), '份，项目齐全')
            except ValueError as error:
                parser.error(f'{path} {error}')
