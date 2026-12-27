"""Rank original passages for a creative question, including one-hop evidence."""
from collections import Counter, defaultdict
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
                if name in seen:
                    continue
                seen.add(name)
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
    for part in re.findall(r'[一-鿿]+|[a-z0-9]+', text.casefold()):
        if part.isascii():
            yield part
        else:
            for size in (2, 3):
                for i in range(len(part) - size + 1):
                    yield part[i:i+size]


def brief(role, question, aliases, limit, budget):
    query = question.casefold()
    fixed = list(conditions(query))
    for name, entry in fixed:
        if budget <= 1 or not limit:
            return
        print(entry[:budget-1])
        budget -= len(entry) + 1
        limit -= 1
    if not limit or budget < 120:
        return
    words = set(pieces(query))
    anchors = {group[0] for group in aliases if any(w.casefold() in query for w in group)}
    routes = []
    for row in TOPICS:
        keys = row[2].split('|') + VOCAB.get(row[0], '').split()
        matches = [w for w in keys if w.casefold() in query]
        if matches:
            routes.append((sum(map(len, matches)), row))
    routes.sort(key=lambda pair: -pair[0])
    hints = defaultdict(set)
    for _, row in routes[:2]:
        for path in sources(row):
            hints[path].update([row[4], *row[2].split('|')])
    passages, frequency, links = [], Counter(), defaultdict(set)
    for path in workspace_files():
        if path.suffix != '.md' or path.parts[0] not in {
                '00_导航', '01_世界', '02_作品', '04_bad_case', 'skill'}:
            continue
        if str(path) in (JOINT['试作'], 'skill/原初/回到原文.md') or '原稿' in path.parts or path.name in ('README.md', '00_索引.md'):
            continue
        if path.parts[0] == 'skill' and path.parts[1] not in ('原初', role):
            continue
        name = str(path)
        if any(name == pinned for pinned, _ in fixed):
            continue
        heading = ''
        seen = set()
        for number, (line, visible) in enumerate(visible_lines(path.read_text()), 1):
            if not visible or not line.strip() or line.startswith(('<!--', '<a id=', '|---')):
                continue
            for link in LINK.finditer(line):
                parsed = local_target(link['href'])
                if parsed and parsed[0]:
                    dest = os.path.normpath(path.parent / parsed[0])
                    links[name].add(dest)
                    links[dest].add(name)
            text = LINK.sub(lambda m: m[0].partition(']')[0].lstrip('!['), line).strip()
            if text.startswith('#'):
                heading = text.lstrip('# ')
            indexed = (text + ' ' + heading).casefold()
            hits = {word for word in words if word in indexed}
            cue = sum(w.casefold() in indexed for w in hints.get(name, ()))
            entities = sum(w in indexed or w in path.stem for w in anchors)
            if hits or cue or entities:
                direct = sum(w in text.casefold() for w in hits)
                passages.append((name, number, line.strip(), hits, cue, entities, direct, heading))
                seen.update(hits)
        frequency.update(seen)
    best = {}
    for name, number, line, hits, cue, entities, direct, heading in passages:
        value = sum(log(1 + 100 / frequency[w]) for w in hits) + direct + 5*entities + 4*cue
        if name in hints:
            value += 9
        if name.startswith('skill/' + role + '/'):
            value += 3
        if line.startswith('#'):
            value *= .78
        if name not in best or value > best[name][0]:
            best[name] = (value, number, line, heading)
    if not best or (not anchors and not hints and max(v[0] for v in best.values()) < 5):
        if not fixed:
            print('依据不足，换用专名或 --all 查原文。')
        return
    seeds = sorted(best, key=lambda n: -best[n][0])[:3]
    ranked = sorted(best, key=lambda n: -(best[n][0] + 3*sum(n in links[s] for s in seeds)))
    groups = defaultdict(list)
    floor = max(5, best[ranked[0]][0] * .30)
    ranked = [name for name in ranked if best[name][0] >= floor or name in hints]
    for name in ranked:
        kind = label(Path(name))
        if kind == '反例与复盘':
            group = '反例'
        elif name.startswith('skill/' + role + '/'):
            group = '岗位'
        elif name.startswith('skill/原初/'):
            group = '原初'
        elif name.startswith('01_世界/'):
            group = '设定'
        elif name == '04_bad_case/03_作者偏好.md' or '创作对谈_' in name:
            group = '反馈'
        elif name.startswith('02_作品/'):
            group = '作品'
        else:
            group = '参考'
        groups[group].append(name)
    order = ['设定', '岗位', '反馈', '原初', '作品', '反例']
    if role != 'mm':
        order[:2] = ['岗位', '设定']
    if any(w in query for w in ('反例', '失败', 'bad case')):
        order.insert(0, order.pop())
    chosen = [groups[g][0] for g in order if groups[g]]
    if ranked and not any(w in query for w in ('反例', '失败', 'bad case')):
        lead = next((n for n in ranked if label(Path(n)) != '反例与复盘'), None)
        if lead and (not chosen or best[lead][0] > 1.5 * best[chosen[0]][0]):
            chosen = [lead] + [n for n in chosen if n != lead]
    chosen.extend(n for n in ranked if n not in chosen)
    used = 0
    for name in chosen[:limit]:
        _, number, line, heading = best[name]
        kind = label(Path(name))
        if any(w in heading for w in ('未定稿', '待定稿', '候选', '试演')):
            kind += '·待定'
        terms = sorted(words | anchors | hints.get(name, set()), key=lambda x: (-len(x), x))
        pos = next((line.casefold().index(w.casefold()) for w in terms if w.casefold() in line.casefold()), 0)
        start = max(0, pos - 45)
        snippet = ('…' if start else '') + line[start:start+165] + ('…' if len(line) > start+165 else '')
        entry = f'{name}:{number} · {kind} · {heading[:46]}\n  {snippet}'
        room = budget - used - 1
        if room < len(entry) and used:
            break
        print(entry[:room])
        used += len(entry) + 1
