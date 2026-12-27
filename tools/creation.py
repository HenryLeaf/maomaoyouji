"""Mandatory reading precedes, and is never ranked against, topical evidence."""
from pathlib import Path
import re
import subprocess

ROOTS = tuple(Path('skill/原初') / (title+'.md') for title in
              ('创作者之心','创作哲学与求证','创作红线'))
FIRST = '3903b33a021e04b588af0c737e715e7c7ebd369f'
CARD = '02_作品/番外/夜鹭写作素材/07_光海组_头一回_剧情卡.md'


def is_first_meeting(query):
    return re.search(r'《头一回》|^头一回$|抢鱼|两次叼|夜鹭.{0,12}(初见|初遇|相遇|头一回)|'
                     r'(初遇|头一回|相遇).{0,12}夜鹭', query)


def scene_query(query):
    if is_first_meeting(query):
        return query + ' 《头一回》'
    return query.replace('头一回',' ').strip() or query


def reading(query):
    pages = []
    for path in ROOTS:
        if not path.is_file() or path.is_symlink() or not (body := path.read_text().strip()):
            raise SystemExit(f'创作暂停，缺少原初正文 {path}')
        pages.append(body)
    rule, separator, case = pages[-1].partition('## 《头一回》')
    if not separator:
        raise SystemExit('创作暂停，创作红线分节待核')
    pages[-1] = rule.strip()
    if is_first_meeting(query):
        pages.append(separator + case)
        try:
            draft = subprocess.check_output(['git','show', FIRST+':'+CARD], text=True)
        except subprocess.CalledProcessError:
            raise SystemExit('初遇原稿缺失，先核对创作红线中的存稿链接，暂停起稿')
        pages.append(f'## 最早可核存稿 {FIRST} · 不等同于作者指定版本\n{draft}')
    return '\n\n'.join(pages)


def audit():
    for role in ('mm','mm-dashi','mm-voice'):
        entry = Path('skill', role, 'SKILL.md').read_text()
        if not all(x in entry for x in ('不得动笔','空白起稿','创作红线.md',f'context.py {role} ', '--create')):
            raise SystemExit(f'{role} 缺创作红线入口')
    reading('')
