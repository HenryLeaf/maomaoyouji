"""给已通读 mm 的编剧找回原件。只读，正文与作者、编剧的说法分开。"""
import argparse
from pathlib import Path
import subprocess

from creation import CARD, FIRST
from inherit import BASE, FIRST as PRACTICE, NAV, TRAVEL, original


EARLY = '3f37da418932e27166a26fe6590c6c69688a0d61'
NOTES = 'skill/mm/references/guide/新故事.md'
ROOT = 'skill/mm/SKILL.md'
TOWN = TRAVEL / '山下镇'
PARTNER = Path(CARD).parent
FIND = '三更说不清的寻道与共同度过的时间_370011d33446bd6a'
# 选题名只是翻书的索引，不判定人物、视点、时序或稿件状态。
SHELF = {
    '独行': (PRACTICE / '相处-01.md', '门底下·风吹过亮处变化_702af566775a3c73'),
    '初到': (PRACTICE / 'mm-初到-01.md', '第一程初到·坐一会儿_094568ca39f45152'),
    '久住': (TOWN / '候选/日头下了两回山.md', '山下镇·日头下了两回山_fbf2f011ddc6aec9'),
    '热闹': (TOWN / '两顶篷子中间/剧情卡.md', '出山集·寂静里橘猫还在讲价_2ce999b54805ab4d'),
    '同行': (PARTNER / '09_光海组_念到哪儿了_剧情卡.md', FIND),
    '初见': (Path(CARD), '不放了_9a36110245ea0d97'),
    '相熟': (PRACTICE / '同在-02.md', '同在·简单的旅行日子与热闹里的寂静_2e8e312a5707b358'),
}


def past(rev, path):
    try:
        return subprocess.check_output(
            ['git', 'show', f'{rev}:{path}'], cwd=BASE, encoding='utf-8',
            stderr=subprocess.PIPE)
    except subprocess.CalledProcessError:
        raise SystemExit(f'缺少旧版 {rev}:{path}。请从带该历史的仓库取原件，不以新版替代。')


def conversation(key):
    path = NAV / f'创作对谈_{key}.md'
    text = original(path)  # 先核原有对谈指纹，只取有署名边界的原文区
    return f'### 对谈原文 · {path}\n\n' + text.split('## 对谈原文\n\n', 1)[1].split('-->\n', 1)[1]


def early_talks():
    # 两份早期手记没有逐字稿指纹。保留题名、原段落和当时的归属，勿把转述拼成作者发言。
    eyes = NAV / '创作对谈_镜头之外与牵挂.md'
    light = NAV / '创作对谈_一颗球上的世界.md'

    def passage(text, start, stop):
        _, begin, rest = text.partition('\n' + start)
        body, end, _ = rest.partition('\n' + stop)
        if not begin or not end or not body.strip():
            raise SystemExit(f'早期对谈分段变化，请核原件 {start}')
        return (start + body).rstrip()

    ties, sky = original(eyes), original(light)
    return '\n\n'.join((
        f'### 早期对谈 · 语音转写整理，引文以外为记录者叙述 · {eyes}',
        passage(ties, '## 与我们无关，为什么反而真实', '## 作者的两个场面'),
        passage(ties, '### 从猫的眼睛里看我', '助手推论，待核对'),
        f'### 早期对谈 · 记忆为转述，原话与暂用的提炼各有标注 · {light}',
        passage(sky, '### 三段记忆', '### 《鬼刀》五张'),
        passage(sky, '## 瞥见世界本来样子的一角', '对谈留底'),
        passage(sky, '## 无我与归来', '先前谈一颗球'),
    ))


def revisit(choice):
    path, talk = SHELF[choice]
    memory = past(EARLY, ROOT).splitlines()
    guide = past(FIRST, NOTES).splitlines()
    note = (f'### 旧日 mm 写给自己的话 · 编剧旧笔记，非作者原话或现行设定\n\n'
            f'{EARLY[:7]} · {ROOT} 第 9–10 行\n\n' + '\n'.join(memory[8:10]) +
            f'\n\n{FIRST[:7]} · {NOTES} 第 7、15 行\n\n{guide[6]}\n\n{guide[14]}')
    key = f'{FIRST}:' if choice == '初见' else ''
    text = past(FIRST, path) if key else original(path)
    story = text.partition('\n---\n')[0].strip()
    if not story:
        raise SystemExit(f'缺少正文 {path}')
    sections = [early_talks(), conversation(FIND), note]
    if talk != FIND:
        sections.append(conversation(talk))
    if key:
        sections.append(conversation('观众在树根的哪一边_aabe3df79c943df0'))
    sections.append(f'### 这一次只读故事 · 各版认可范围另核 · {key}{path}\n\n{story}')
    return '\n\n'.join(s.rstrip() for s in sections)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('chapter', choices=SHELF)
    print(revisit(parser.parse_args().chapter))
