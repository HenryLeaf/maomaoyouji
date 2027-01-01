"""Local passage search. Cache excerpts and FTS postings in the worktree's Git directory."""
from collections import Counter
from hashlib import sha256
import json
import math
from pathlib import Path
import re
import sqlite3
import subprocess
import unicodedata

from maintain import visible_lines, workspace_files

HERE = Path(__file__).resolve().parent
ROOTS = dict(zip('00_导航 01_世界 02_作品 03_素材 04_bad_case 05_寻道 06_灵光闪闪 99_归档 skill'.split(),
                 '导航 世界 作品 素材 复盘 寻道 灵感 归档 技能'.split()))
SOURCES = ('作者原话', *ROOTS.values())
COMMANDS = {
    '模糊': '字片段、近似名、无声调拼音 → 登记对象与稿件候选',
    '全文': '词句 → 中文双字索引与 BM25 排序',
    '语义': '描述 → 本库共现向量与相关原文',
    '找': '名称或问题 → 登记依据、近似候选及原文',
}
COLUMNS = ['匹配', '来源', '定位', '行号', '内容']
READING = {s[0]: s[1:] for s in (HERE / 'readings.txt').read_text(encoding='utf-8').split()}
# Related expressions for retrieval only. They never change the catalog or the quoted text.
GROUPS = json.loads((HERE.parent / 'context-aliases.json').read_text(encoding='utf-8')) + [
    s.split() for s in (
        '孤独 孤单 孤寂 寂寞 冷清 形单影只', '喧闹 热闹 繁华 人声鼎沸 熙熙攘攘',
        '清静 寂静 安静 静谧 宁静', '牵挂 惦念 惦记 挂念 思念', '不愿开口 难为情 不好意思 求助 麻烦别人',
        '同伴 伙伴 旅伴 同行 结伴', '相遇 初见 初遇 碰面', '江心岛 沙洲 小岛 岛屿',
        '砚台 砚石 黑砚 制砚', '取名 起名 命名', '话不投机 聊不来 说不到一块',
        '带剑 武器 佩剑 背剑 拿剑 携剑', '州府 州治 首府', '所在州 在哪个州 属于哪个州',
    )
]


def norm(value):
    return ''.join(c for c in unicodedata.normalize('NFKC', value).casefold() if c.isalnum())


def spell(text):
    return ''.join(READING.get(c, c) for c in text)


def distance(a, b):
    prev = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        cur = [i]
        for j, y in enumerate(b, 1):
            cur.append(min(cur[-1]+1, prev[j]+1, prev[j-1]+(x != y)))
        prev = cur
    return prev[-1]


def match(q, label):
    s = norm(label)
    if not s or not q:
        return 0, ''
    if q == s:
        return 100, '精确'
    if len(s) >= 2 and s in q:
        return 90 + min(9, len(s)), '包含'
    if q in s:
        return 75 + 10 * len(q)/len(s), '片段'
    if q.isascii() and len(q) >= 3:
        p = spell(s)
        if q in p:
            return (94 if q == p else 74), '拼音'
    if min(len(q), len(s)) >= 2 and abs(len(q)-len(s)) <= 1:
        if spell(q) == spell(s):
            return 88, '同音'
        if distance(q, s) == 1:
            return 60, '近似'
    return 0, ''


def names(db):
    for key, name, now, status, path, line in db.execute("""
        SELECT c.对象ID,c.检索名,c.现行名,c.身份,s.文件路径,p.行号 FROM 称呼 c
        JOIN 来源 s ON s.来源ID=c.最新依据 JOIN 定位 p USING(来源ID)"""):
        note = f'{key} {name} · {status}' + (f' → {now}' if now and name != now else '')
        yield key, name, status, ('名录', path, line, note)


def catalog(db, term):
    q = norm(term)
    hits = []
    for key, name, _, row in names(db):
        score, tag = match(q, name)
        if key.casefold() == term.casefold():
            score, tag = 100, '编号'
        if score:
            hits.append((score, (tag, *row)))
    for code, title, path, state, note, pending in db.execute(
            'SELECT 代号,稿名,路径,组状态,适用说明,依赖待核 FROM 作品接续'):
        # Keep numbered editions distinguishable, even when the unnumbered titles coincide.
        score, tag = match(q, title)
        bare = re.sub(r'^[0-9]+_', '', title)
        if bare != title:
            score, tag = max((score, tag), match(q, bare))
        if code.casefold() == term.casefold():
            score, tag = 100, '编号'
        if score:
            details = f'{code} {title} · 组状态{state} · {note}' + (' · 依赖待核' if pending else '')
            hits.append((score, (tag, '作品接续', path, None, details)))
    hits.sort(key=lambda x: (-x[0], x[1]))
    return [item for score, item in hits if score > 60 or hits[0][0] == 60]


def grams(text):
    for word in re.findall('[一-鿿]+|[a-z0-9]+', text.casefold()):
        if word.isascii() or len(word) == 1:
            yield word
        else:
            for i in range(len(word)-1):
                yield word[i:i+2]


SPEAKER = re.compile(
    r'^(?:\*\*)?(作者|用户|助手|猫猫大师|猫猫声控|猫猫编剧|AI)(?:\*\*)?'
    r'(?:[（(][^）)]*[）)]|前一轮.*|对.{1,24}的反馈)?(?:[：:](.*)|$)')


def body_lines(path, text):
    """The middle value is the original section's line number for author turns only."""
    dialogue = path.name.startswith('创作对谈_') and path.parts[0] == '00_导航'
    # dialogue.py appends the entire transcript, including speakers' Markdown headings.
    raw = text.partition('\n## 对谈原文\n')[2] if dialogue else ''
    marker = re.match(r'\s*<!-- sha256 ([0-9a-f]{64}) -->\n', raw)
    verified = marker and sha256(raw[marker.end():].encode()).hexdigest() == marker[1]
    section = 0
    author = comment = False
    for i, (raw, visible) in enumerate(visible_lines(text), 1):
        line = raw.strip()
        if not visible or not line:
            continue
        if comment or '<!--' in line:
            comment = '-->' not in line
            continue
        if re.match(r'^#{1,2}(?:\s|$)', line):
            if dialogue and not section and line == '## 对谈原文':
                section, author = i, True
            elif not verified:
                section = 0
        if line.startswith('#'):
            continue
        if section and (speaker := SPEAKER.match(line)):
            author = speaker[1] in ('作者', '用户')
            if not speaker[2]:
                continue
        yield i, section if author else 0, line


def passages(path, text):
    for i, quote, line in body_lines(path, text):
        kind = '作者原话' if quote else ROOTS[path.parts[0]]
        for start in range(0, len(line), 200):
            part = line[start:start+220]
            if len(part) >= 2:
                yield i, kind, part
            if start + 220 >= len(line):
                break


def tokens(text):
    clean = re.sub(r'\]\([^)]+\)|https?://\S+|[0-9a-f]{16,}', ' ', text)
    return ' '.join(grams(clean))


def refresh(db, files):
    """Apply changed/deleted files in one transaction, including the contentless FTS deletes."""
    if not db.execute("SELECT 1 FROM pragma_module_list WHERE name='fts5'").fetchone():
        raise ValueError('本机 SQLite 缺少 FTS5，仍可用模糊、搜索和对谈')
    db.executescript("""
        CREATE TABLE IF NOT EXISTS docs(file INTEGER PRIMARY KEY,path TEXT UNIQUE, digest BLOB);
        CREATE TABLE IF NOT EXISTS snippets(id INTEGER PRIMARY KEY, file INT, line INT, kind TEXT, body TEXT);
        CREATE INDEX IF NOT EXISTS by_file ON snippets(file);
        CREATE VIRTUAL TABLE IF NOT EXISTS words USING fts5(terms,content='');
        CREATE VIRTUAL TABLE IF NOT EXISTS frequency USING fts5vocab(words,'row');
    """)
    with db:
        db.execute('BEGIN IMMEDIATE')
        old = {k: (i,d) for i,k,d in db.execute('SELECT file,path,digest FROM docs')}
        paths = {str(p) for p in files}
        changed = 0
        for name in sorted(paths | old.keys()):
            raw = Path(name).read_bytes() if name in paths else None
            # Invalidate pre-speaker caches only for transcripts, even if the file hasn't changed.
            version = b'turns-v1\0' if Path(name).name.startswith('创作对谈_') else b''
            digest = sha256(version + raw).digest() if raw is not None else None
            file, before = old.get(name, (None,None))
            if before == digest:
                continue
            changed += 1
            for row, body in db.execute('SELECT id,body FROM snippets WHERE file=?', (file,)):
                db.execute("INSERT INTO words(words,rowid,terms) VALUES('delete',?,?)", (row,tokens(body)))
            db.execute('DELETE FROM snippets WHERE file=?', (file,))
            db.execute('DELETE FROM docs WHERE path=?', (name,))
            if raw is None:
                continue
            file = db.execute('INSERT INTO docs(path,digest) VALUES(?,?)', (name, digest)).lastrowid
            for i, kind, body in passages(Path(name), raw.decode('utf-8')):
                row = db.execute('INSERT INTO snippets(file,line,kind,body) VALUES(?,?,?,?)',
                                 (file, i, kind, body)).lastrowid
                db.execute('INSERT INTO words(rowid,terms) VALUES(?,?)', (row, tokens(body)))
    return changed


def open_index():
    gitdir = Path(subprocess.check_output(['git','rev-parse','--absolute-git-dir'], text=True).strip())
    path = gitdir / 'catalog-search-v1.sqlite'
    if path.is_symlink():
        raise ValueError('索引路径不可为符号链接')
    db = sqlite3.connect(path, timeout=30)
    try:
        tracked = set(subprocess.check_output(['git','ls-files','-z','--','*.md']).decode().split('\0'))
        files = [p for p in workspace_files() if str(p) in tracked and p.parts[0] in ROOTS
                 and '持续改进计划' not in p.parts and p.name != 'README.md']
        changed = refresh(db, files)
        count = db.execute('SELECT count(*) FROM snippets').fetchone()[0]
        return db, (len(files), changed, count, path.stat().st_size)
    except Exception:
        db.close()
        raise


def candidates(db, terms, source, count):
    if not terms:
        return []
    # Quoted tokens are produced by grams(), never raw user FTS expressions.
    expr = ' OR '.join(f'"{w}"' for w in sorted(terms))
    return db.execute("""
        SELECT path,line,kind,body,-rank FROM words JOIN snippets ON id=words.rowid
        JOIN docs USING(file) WHERE words MATCH ? AND (? IS NULL OR kind=?)
        ORDER BY rank,path,line,body LIMIT ?""", (expr, source, source, count))


def vector(db, seed, source):
    """Sparse term vectors, one coordinate per passage. Project the query to related terms."""
    # Query coordinates on the strongest matching passages. Weight each distinct context once.
    contexts = {}
    for _, _, _, body, rank in candidates(db, seed, source, 80):
        terms = frozenset(tokens(body).split())
        if terms:
            contexts[terms] = math.fsum(seed[w] for w in terms & seed.keys()) * math.sqrt(rank)
    length = math.sqrt(sum(x*x for x in contexts.values())) or 1
    dots, support = Counter(), Counter()
    for terms, weight in contexts.items():
        for w in sorted(terms - seed.keys()):
            if len(w) >= 2:
                dots[w] += weight / length
                support[w] += 1
    # A binary context vector's norm is sqrt(document frequency).
    related = {}
    for w, dot in dots.most_common(100):
        if support[w] < 2:
            continue
        df = db.execute('SELECT doc FROM frequency WHERE term=?', (w,)).fetchone()
        if df:
            related[w] = dot / math.sqrt(df[0])
    return dict(Counter(related).most_common(12))


def related_words(term):
    for group in GROUPS:
        if any(word.casefold() in term.casefold() for word in group):
            yield from group


def rank_text(db, term, source, semantic):
    direct = list(dict.fromkeys(grams(term)))[:48]
    if not direct:
        return []
    if not semantic:
        return candidates(db, direct, source, -1)
    stop = set('怎么 什么 哪里 哪个 的吗 了吗 还在 在吗 现在 么叫 有没 没有 是不 不是 时候 如何 这个 那个 为什'.split())
    weights = {w: (.2 if '的' in w else 1.) for w in direct if w not in stop}
    for word in related_words(term):
        for token in grams(word):
            weights.setdefault(token, .72)
    if not weights:
        return []
    neighbors = vector(db, weights, source)
    extras = {w: min(.45, score) for w, score in neighbors.items() if score >= .08}
    rows = candidates(db, weights.keys() | extras.keys(), source, -1)
    # Reward coverage of independent terms without letting repetition dominate.
    def score(row):
        words = set(tokens(row[3]).split())
        overlap = math.fsum(weights[w] for w in words & weights.keys())
        bonus = max((extras[w] for w in words & extras.keys()), default=0)
        return (overlap + bonus) / (1 + len(words)/100)**.25 + .12 * row[4]**.5
    return sorted(rows, key=score, reverse=True)


def facts(db, term):
    words = set(grams(term)).union(related_words(term))
    for scope, subject, label, value, unit, path, line in db.execute("""
        SELECT f.层次,f.主体,f.属性,f.值,f.单位,i.文件路径,i.行号 FROM 分域事实 f
        JOIN 引证 i USING(记录ID) WHERE i.用途='主据' AND 范围ID IN ('film','world')
        AND EXISTS (SELECT 1 FROM 查找键 k WHERE k.对象ID IN (f.主体ID,f.目标ID)
                    AND instr(?, k.关键词)) ORDER BY f.记录ID""", (term,)):
        # Require the property or its head, not just a modifier shared by unrelated facts.
        if label in term or label in words or label[-2:] in words:
            yield '已登记', scope, path, line, f'{subject} · {label} = {value}{unit or ""}'


def retrieve(db, index, command, term, source):
    if command == '模糊':
        yield from catalog(db, term)
        return
    combined = command == '找' and not source
    if combined:
        yield from facts(db, term)
        matches = catalog(db, term)
        yield from matches
    rows = rank_text(index, term, source, command != '全文')
    if combined and not matches:
        # A similar old picture or wording is a clue, never a reinstatement.
        clues = ' '.join(row[3] for row in rows[:5])
        changes = [(clues.index(name), row) for _, name, status, row in names(db)
                   if status in ('已撤销','曾用名') and name in clues]
        for _, row in sorted(changes):
            yield '相关修正·待辨认', *row
    states = dict(db.execute("SELECT 路径,组状态 FROM 作品接续"))
    seen = set()
    for path, line, kind, text, _ in rows:
        if (path,line) in seen:
            continue
        seen.add((path,line))
        if path in states:
            kind += '·组' + states[path]
        tag = '全文' if command == '全文' else '语义候选'
        yield tag, kind, path, line, text
