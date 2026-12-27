"""Locate source lines for a human reading of creative decisions."""
from collections import Counter
import argparse
from hashlib import sha256
import json
from pathlib import Path
import os
import re

from maintain import git, workspace_files, write

CUES = {
    '自主': '自主|生活|猫性|选择|可信|动机|身体|工作|生计',
    '视点': '看见|听见|留白|视角|误解|知情|心有灵犀|牵挂',
    '安住': '寂静|安住|疲惫|清凉|温柔|无常|停留',
    '显现': '光影|渐变|明暗|显现|触感|归来|无我|石膏球',
    '尺度': '史诗|宏大|巨构|来历|往事|历史|世代',
    '声音': '声线|声场|听点|嗓子|常声|配乐|情绪|语调',
    '求证': '反馈|作者|原话|反例|待核|未解|不成立|准答案|推翻|待验',
}


def census():
    patterns = {key: re.compile(expr) for key, expr in CUES.items()}
    for path in workspace_files():
        if path.suffix.lower() != '.md':
            continue
        lines = path.read_text().splitlines()
        hits = {key: [i for i, line in enumerate(lines, 1) if pattern.search(line)]
                for key, pattern in patterns.items()}
        yield str(path), {k: v for k, v in hits.items() if v}


ROLES = ('mm', 'mm-dashi', 'mm-voice')


def packet(role, variant):
    """Self-contained text challenge. Never include review columns or sample answers."""
    topics = json.loads(Path('tools/topics.json').read_text())
    questions = [row[6] for row in topics if row[1] == role]
    if not questions:
        raise ValueError('岗位缺题 ' + role)
    facts = {
        'mm': '三更是家猫，同行的半句是一只夜鹭，保留各自真实的身体。两只各有兴趣，肯领情也有自己的分寸。无帆镇的湾口朝南，北风时湾内有山坡挡风，海猫常收帆划进镇。收帆题的两只猫是镇上的船家，听雨题的旅伴是三更与半句。',
        'mm-dashi': '三更是家猫，夜鹭是鸟。主线中的九命碑是高大的四面石柱，周围是冷清的草原。三更和夜鹭都在碑脚。另一题为写实胶片横幅，三更与光同为主角。',
        'mm-voice': '三更是一只十七岁的猫，清瘦少年，常声自然。试句用「明早开船」。允许只交干声和空间对照设计，写明尚未听到什么。',
    }
    changes = {
        'mm': '邻座那只猫与三更素未谋面。' if variant == 'A' else '素未谋面的邻座刚刚主动提出沿途有事尽管叫它。',
        'mm-dashi': '风从石柱东边吹来。' if variant == 'A' else '风从石柱西边吹来。',
        'mm-voice': '隔岸那只猫已经看着三更。' if variant == 'A' else '隔岸那只猫背向三更，尚未发现他。',
    }
    lines = [role, '各题独立。先交作品，再单列尚待验证之处。不向观众解释。', facts[role],
             changes[role], *questions]
    body = '\n'.join(lines)
    return sha256(body.encode()).hexdigest() + '\n' + body


def main():
    os.chdir(Path(__file__).resolve().parents[1])
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('topic', nargs='?', choices=[*CUES, '未命中'])
    parser.add_argument('--path', default='')
    parser.add_argument('--packet', choices=ROLES)
    parser.add_argument('--variant', choices=['A', 'B'])
    args = parser.parse_args()
    if args.packet:
        if args.topic or args.path:
            parser.error('取题与普查分开运行')
        print(packet(args.packet, args.variant or 'A'))
        return
    if args.variant:
        parser.error('--variant 仅用于 --packet')
    records = dict(census())
    if args.topic:
        for path, hits in records.items():
            if args.path in path and (args.topic in hits or (not hits and args.topic == '未命中')):
                print(path, *hits.get(args.topic, []))
        return
    dest = Path(git('rev-parse', '--absolute-git-dir').strip()) / 'philosophy.json'
    write(dest, json.dumps(records, ensure_ascii=False, indent=1))
    print(len(records), '份 Markdown，未命中', sum(not v for v in records.values()))
    print(dict(Counter(k for hits in records.values() for k in hits)))
    print(dest)


if __name__ == '__main__':
    main()
