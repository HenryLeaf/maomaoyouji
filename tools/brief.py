"""Rank original passages for a creative question, including one-hop evidence."""
from collections import defaultdict
from array import array
from math import log
from pathlib import Path
import json
import os
import re

from knowledge import JOINT, TOPICS, label, sources
from maintain import LINK, local_target, visible_lines, workspace_files

BOUNDARIES = json.loads(Path(__file__).with_name('boundaries.json').read_text())


def conditions(query):
    seen = set()
    for rule in BOUNDARIES:
        if all(any(term in query for term in group) for group in rule['when']):
            for name, needle in rule['read']:
                if (name,needle) in seen:
                    continue
                seen.add((name,needle))
                path = Path(name)
                lines = path.read_text().splitlines() if path.is_file() else []
                for number, line in enumerate(lines, 1):
                    if needle in line:
                        start = max(0, line.index(needle) - 42)
                        yield name, f'{name}:{number} · 适用前提 · {label(path)}\n  ' + (
                            '…' if start else '') + line[start:start+155] + ('…' if len(line) > start+155 else '')
                        break
                else:
                    yield name, f'依据待核 {name} 中未定位到 {needle}'


# Search vocabulary only. These words never become quoted evidence.
VOCAB = {
    '求助': '开不了口 请人帮忙 搭把手 劳烦 好意 领受 推辞 吃亏 压价 砍价',
    '看摊': '可信 防备 陌生人 自己的主意 托付 接受帮助',
    '雨亭': '别扭 说不通 反常 不进去 不对劲 更顺手',
    '同行': '知音 同游 搭档 默契 心有灵犀 不说破 一起走',
    '窗台鱼': '照料 体贴 温柔 留位置 让了一步',
    '碑下': '史诗 巨构 看不见顶 离离原 震撼',
    '光与三更': '光线 太平 没体积 平涂 阴影 暗部 逆光 明暗 树荫 渐变',
    '常声': '少年感 说话 嗓音 干声 念词 演得太重 憨 挤嗓 配音 AI味',
    '声场': '听点 音效 回声 隔墙 听不见 配乐 安静 远近',
}


def pieces(text):
    for part in re.findall('[一-鿿]+|[a-z0-9]+', text.casefold()):
        if part.isascii():
            yield part
        else:
            for i in range(len(part)-1):
                yield part[i:i+2]


class Passages:
    """One in-memory snapshot per invocation. No generated knowledge or persistent index."""

    def __init__(self):
        self.rows = []
        self.postings = defaultdict(lambda: array('I'))
        self.links = defaultdict(set)
        for path in workspace_files():
            root = path.parts[0]
            if path.suffix != '.md' or root not in {'00_导航','01_世界','02_作品','04_bad_case','skill'}:
                continue
            if str(path) == JOINT['试作'] or '原稿' in path.parts or path.name in {
                    'README.md','00_索引.md','回到原文.md','创作红线.md'}:
                continue
            role = path.parts[1] if root == 'skill' else '原初'
            weight = {'01_世界':2.7,'04_bad_case':2.2,'skill':2,'00_导航':1.25,'02_作品':1.1}[root]
            if root == 'skill' and role == '原初':
                weight = 2.8
            if path.name == '01_共同根因.md':
                weight = 3.45
            if path.name.startswith('创作对谈_'):
                weight = 2.1
            if path.name == '03_作者偏好.md':
                weight = 3
            heading = ''
            for number, (line, visible) in enumerate(visible_lines(path.read_text()), 1):
                if not visible or not line.strip() or line.startswith(('<!--','<a id=','|---','[分册 · ')):
                    continue
                for link in LINK.finditer(line):
                    target = local_target(link['href'])
                    if target and target[0]:
                        self.links[path].add(Path(os.path.normpath(path.parent / target[0])))
                text = LINK.sub(lambda m: m[0].partition(']')[0].lstrip('!['), line).strip()
                if text.startswith('#'):
                    heading = text
                words = set(pieces(text))
                for word in words:
                    self.postings[word].append(len(self.rows))
                self.rows.append((path, number, text, role, weight/(1+len(words)/170), heading))

    def ranked(self, role, query, aliases):
        direct = set(pieces(query)) - set('了吗 什么 的吗 哪里 么办 怎么 哪个 如何 哪些 为什么 是不 不是 可不 可以 时候 能不 不能 该怎 怎样 出来'.split())
        weights = dict.fromkeys(direct, 1)
        related = set()
        for row in TOPICS:
            keys = row[2].split('|') + VOCAB.get(row[0], '').split()
            if any(k.casefold() in query for k in keys):
                related.update(Path(p) for p in sources(row))
                for word in pieces(' '.join(keys)):
                    weights.setdefault(word, .19)
        for group in aliases:
            if any(k.casefold() in query for k in group):
                for word in pieces(' '.join(group)):
                    weights.setdefault(word, .65)
        hits = defaultdict(float)
        for word, multiplier in sorted(weights.items()):
            ids = self.postings.get(word, ())
            value = multiplier * log((1+len(self.rows))/(1+len(ids)))
            for i in ids:
                hits[i] += value
        rank = []
        for i,value in hits.items():
            path, number, text, owner, weight, heading = self.rows[i]
            if owner not in ('原初',role):
                continue
            value += 2 * sum(w in heading for w in direct)
            if path in related:
                value += 4
            if owner == role:
                value *= 1.25
            if path.parts[0] == '04_bad_case' and path.name not in ('03_作者偏好.md','01_共同根因.md'):
                if not any(k in query for k in ('失败','复盘','反例','退稿','bad case')):
                    value *= .65
            rank.append((value*weight,i))
        rank.sort(reverse=True)
        if not rank or rank[0][0] < 5:
            return
        links = set()
        for _,i in rank[:3]:
            links.update(self.links[self.rows[i][0]])
        ordered = sorted(rank, key=lambda x: -x[0]*(1.12 if self.rows[x[1]][0] in links else 1))
        for score,i in ordered:
            if score < rank[0][0]*.16:
                continue
            path,n,text,_,_,heading = self.rows[i]
            kind = label(path)
            if any(w in heading for w in ('未定稿','待定稿','候选','试演')):
                kind += '·待定'
            pos = max([text.casefold().find(w) for w in direct]+[0])
            start = max(0, pos-85)
            excerpt = ('…' if start else '') + text[start:start+165] + ('…' if len(text)>start+165 else '')
            yield str(path), f'{path}:{n} · {kind}\n  {excerpt}'


def brief(role, question, aliases, limit, budget, corpus=None):
    query = question.casefold()
    fixed = list(conditions(query))
    used = defaultdict(int)
    selected = set()
    marker = '依据不足，前提未列全，请扩大 --limit 或 --chars 并核对原文。'
    for index,(name,entry) in enumerate(fixed):
        reserve = len(marker)+1 if index+1 < len(fixed) else 0
        if limit == 0 or budget < len(entry)+1+reserve:
            print(marker)
            return
        print(entry)
        used[name] += 1
        selected.add(entry.partition(" · ")[0])
        budget -= len(entry)+1
        limit -= 1
    if not limit or budget < 60:
        return
    for name,entry in (corpus or Passages()).ranked(role, query, aliases):
        if entry.partition(" · ")[0] in selected or used[name] >= 2 or len(entry)+1 > budget:
            continue
        print(entry)
        used[name] += 1
        budget -= len(entry)+1
        limit -= 1
        if not limit or budget < 60:
            break
    if not used:
        print('依据不足，换用专名或 --all 查原文。')
