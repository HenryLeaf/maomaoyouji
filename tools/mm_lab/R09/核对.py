"""只读复核 R09 材料。长度含题名和标点，不从反馈推断偏好。"""
import re
from collections import Counter
from pathlib import Path

HERE = Path(__file__).resolve().parent
SOURCES = {'02B': ('09', '12', '13', '15', '16', '19'),
           '07A': ('11', '14', '10', '17', '18', '20')}


def check(ok, issue):
    if not ok:
        raise ValueError(issue)


def text(code):
    if code.startswith('old'):
        path = HERE.parent / 'R08' / (code[3:] + '.txt')
    else:
        path = HERE / (code + '.txt')
    return path.read_text(encoding='utf-8').strip()


def normalized(code):
    return ''.join(text(code).split())


def cut(source, skip, omissions):
    # 按非空行从 0 起数。每行以句号为界，末段可能只有一个引号。
    parts = [x.strip() for x in text('old' + source).splitlines() if x.strip()]
    for i, indices in omissions.items():
        parts[i] = '。'.join(x for j, x in enumerate(parts[i].split('。')) if j not in indices)
    return '\n'.join(x for i, x in enumerate(parts) if i not in skip)


def reproduce():
    yield '15', cut('02B', range(51, 60), {50: [1, 2], 60: [0, 1]})
    yield '16', cut('02B', [23, 24, 25, 26, 27, 28, 49],
                    {22: [1, 2], 29: [0], 42: [2, 3], 64: [1, 2]})
    yield '17', cut('07A', [30, 46, 48, 51, 52, 53], {})
    yield '18', cut('07A', [27, 28, 29, 41], {})
    yield '19', cut('02B', [14, 15, 58, 59, 70],
                    {16: [2], 50: [2], 60: [0, 1], 67: [1], 71: [0], 75: [0],
                     81: [1], 88: [1], 95: [1]})
    yield '20', cut('07A', [23, 30, 43, 46, 48], {9: [2], 16: [1], 25: [1], 37: [1]})


def verify():
    first = [f'{i:02d}' for i in range(1, 9)]
    print('八份首稿的非空白字符数', [len(normalized(k)) for k in first])
    for source, editions in SOURCES.items():
        old = normalized('old' + source)
        for j, key in enumerate(editions):
            value = normalized(key)
            ratio = len(value) / len(old)
            if j < 3:
                lo, hi = (0.65, 0.75) if j == 0 else (0.90, 1.10)
                check(lo <= ratio <= hi, f'{key} 长度偏离')
            if j not in (1, 2):
                stream = iter(old)
                check(all(c in stream for c in value), f'{key} 并非仅删节')
            print(source, key, len(value), f'{ratio:.1%}')
    for key, result in reproduce():
        check(result == text(key), f'{key} 未重现')
    record = (HERE / '记录.md').read_text(encoding='utf-8')
    rows = {}
    for name, series in re.findall(r'^\| \[([A-D][1-4])\]\(初读/..\.txt\) \| (.+) \|$', record, re.M):
        rows[name] = series.split(' | ')
        check((HERE / '初读' / (name + '.txt')).stat().st_size > 0, name)
    check(len(rows) == 16, '阅读回执数')
    for letter in 'AB':
        for i in (1, 3):
            one = rows[letter + str(i)]
            check(len(set(one)) == 4 and one[::-1] == rows[letter + str(i+1)], '未倒序')
    check(sorted(rows['A1'] + rows['A3']) == first, '首稿阅读分组')
    for name, src in zip(('B1', 'B3'), SOURCES):
        check(set(rows[name]) == {'old'+src, *SOURCES[src][:3]}, name)
    for letter, codes in [('C', ['15', '16', '17', '18']), ('D', ['16', '19', '18', '20'])]:
        seq = [rows[letter + str(i)] for i in range(1, 5)]
        for group in seq:
            check(set(group[:2]) in (set(codes[:2]), set(codes[2:])), '同篇未相邻')
        for column in zip(*seq):
            check(Counter(column) == Counter(codes), letter + ' 位置分布')
    print('六份对照文本逐字重现，十六次阅读顺序核对通过。')


if __name__ == '__main__':
    verify()
