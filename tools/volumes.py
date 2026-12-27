"""One-level Markdown volumes. Only byte-exact moves into new siblings qualify."""
from pathlib import Path
import re

BOOKS = {Path(f'01_世界/《猫猫游记》{title}.md') for title in ('世界书','风物志')}
PART = re.compile(r'^\[分册 · ([^\[\]/()\r\n]+)\]\(([^/\\()\r\n]+\.md)\)$')


def parts(book, data):
    if book not in BOOKS:
        return
    for number, line in enumerate(data.decode().splitlines(), 1):
        match = PART.fullmatch(line)
        if match:
            title, filename = match.groups()
            if filename != book.stem.split('》')[-1] + '·' + title + '.md':
                raise ValueError(f'分册名不符 {book}:{number}')
            yield number, book.with_name(filename)


def exact_split(book, before, after, additions):
    """Expand only newly inserted part links, retaining older links literally."""
    if book not in BOOKS or not after:
        return False
    lines = after.splitlines(keepends=True)
    used = set()
    for number, path in parts(book, after):
        if path not in additions:
            continue
        block = additions[path]
        if path in used or not block.startswith(b'## ') or not block.endswith(b'\n'):
            return False
        used.add(path)
        lines[number-1] = block
    return bool(used) and b''.join(lines) == before


def audit():
    for book in BOOKS:
        prefix = book.stem.split('》')[-1]
        files = set(book.parent.glob(prefix+'·*.md'))
        linked = [path for _,path in parts(book, book.read_bytes())]
        if len(linked) != len(set(linked)) or files != set(linked):
            raise SystemExit(f'分册重复、缺失或孤立 {book} {files.symmetric_difference(linked)}')
        for path in linked:
            title = path.stem[len(prefix)+1:]
            if path.is_symlink() or not path.read_text().startswith('## '+title+'\n'):
                raise SystemExit(f'分册标题或来源异常 {path}')
