"""Build an ephemeral, validated SQL projection of the public catalog and work ledgers."""
import csv
from graphlib import TopologicalSorter
from hashlib import sha256
import math
from pathlib import Path
import sqlite3

import flow
from maintain import workspace_files

HERE = Path(__file__).resolve().parent
TABLES = ('类型', '对象', '属性', '范围', '来源', '陈述', '补证')


def locate(path, anchor, files):
    p = Path(path)
    if p not in files or p.suffix != '.md' or str(p) != path:
        raise ValueError(f'需要库内 Markdown 路径 {path}')
    matches = [(i, s) for i, s in enumerate(p.read_text(encoding='utf-8').splitlines(), 1)
               if anchor in s]
    if len(matches) != 1:
        raise ValueError(f'{path} 锚点「{anchor}」匹配 {len(matches)} 行，需要唯一一行')
    line, text = matches[0]
    return line, sha256(text.encode()).hexdigest()


def literal(value, kind):
    if kind == '文本':
        return value
    if kind == '布尔' and value in ('0', '1'):
        return int(value)
    if kind == '整数' and value.lstrip('-').isdecimal():
        return int(value)
    if kind == '实数' and math.isfinite(float(value)):
        return float(value)
    raise ValueError(f'无效的{kind}值 {value!r}')


def load_csv(db, folder):
    for table in TABLES:
        cols = [c[1] for c in db.execute(f'PRAGMA table_info({table})')]
        if table == '陈述':
            kinds = dict(db.execute('SELECT 属性码,值型 FROM 属性'))
        path = folder / (table + '.csv')
        with path.open(encoding='utf-8-sig', newline='') as stream:
            rows = csv.reader(stream, strict=True)
            if next(rows, None) != cols:
                raise ValueError(f'{path.name} 表头应为 {",".join(cols)}')
            for values in rows:
                try:
                    if len(values) != len(cols) or any(
                            s != s.strip() or '\0' in s or '\n' in s or '\r' in s for s in values):
                        raise ValueError('列数不符、首尾空白、空字符或跨行')
                    row = dict(zip(cols, (s or None for s in values)))
                    if table == '陈述' and row['字面值'] is not None:
                        row['字面值'] = literal(row['字面值'], kinds[row['属性码']])
                    marks = ','.join('?' for _ in cols)
                    db.execute(f'INSERT INTO {table} VALUES({marks})', tuple(row.values()))
                except (sqlite3.Error, KeyError, ValueError, OverflowError) as exc:
                    raise ValueError(f'{path.name}:{rows.line_num} {exc}') from exc


def validate(db):
    broken = db.execute('PRAGMA foreign_key_check').fetchone()
    if broken:
        raise ValueError(f'{broken[0]} 第 {broken[1]} 行引用了不存在的 {broken[2]}')
    edges = {key: [prev] if prev else [] for key, prev in
             db.execute('SELECT 记录ID,前项ID FROM 陈述')}
    tuple(TopologicalSorter(edges).static_order())
    checks = {
        '属性不适用或目标类型错误': """
            SELECT f.记录ID FROM 陈述 f JOIN 属性 a USING(属性码)
            JOIN 对象 s ON s.对象ID=f.主体ID LEFT JOIN 对象 t ON t.对象ID=f.目标ID
            WHERE a.主体类型<>s.类型码 OR a.目标类型<>t.类型码
               OR (动作<>'撤回' AND (a.值型='引用')<>(目标ID IS NOT NULL))""",
        '不能跨对象、属性或范围接续，不能重复撤回': """
            SELECT f.记录ID FROM 陈述 f JOIN 陈述 p ON f.前项ID=p.记录ID
            WHERE (f.主体ID,f.属性码,f.范围ID)<>(p.主体ID,p.属性码,p.范围ID)
            OR (p.动作='撤回' AND f.动作='撤回')""",
        '每个对象须有唯一登记链，名称不得待核': """
            SELECT 对象ID FROM 对象 LEFT JOIN 陈述 ON 主体ID=对象ID AND 属性码='name'
            GROUP BY 对象ID HAVING count(记录ID) FILTER(WHERE 前项ID IS NULL)<>1
            OR max(动作='待核')""",
        '单值冲突': """
            SELECT 主体ID,属性码,范围ID FROM 末项 JOIN 属性 USING(属性码)
            WHERE 动作='确认' AND 基数='单'
            GROUP BY 主体ID,属性码,范围ID HAVING count(*)>1""",
        '重复值': """
            SELECT 主体ID,属性码,范围ID FROM 末项 WHERE 动作='确认'
            GROUP BY 主体ID,属性码,范围ID,目标ID,字面值 HAVING count(*)>1""",
        '主据和补证重复': """
            SELECT 记录ID FROM 补证 JOIN 陈述 USING(记录ID)
            WHERE 来源ID=主据ID OR 用途='主据'""",
    }
    for msg, sql in checks.items():
        invalid = db.execute(sql).fetchone()
        if invalid:
            raise ValueError(f'{msg} {tuple(invalid)}')


def ledgers(db, files):
    owners, groups = flow.inventory(files)
    pending = flow.dependencies(files, owners, groups)
    db.executemany('INSERT INTO 作品组 VALUES(?,?,?,?,?)',
                   ((k, state, proof, note, k in pending)
                    for k, (state, _, proof, note) in groups.items()))
    db.executemany('INSERT INTO 稿件 VALUES(?,?,?)',
                   ((str(p), k, p.stem) for p, k in owners.items()))
    for line, text in enumerate(flow.BOARD.read_text(encoding='utf-8').splitlines(), 1):
        if '开篇读 [' in text:
            entry = text[text.index('开篇读 ['):]
            path = next(flow.paths(entry, files), None)
            if path not in owners:
                raise ValueError(f'{flow.BOARD}:{line} 开篇缺少稿件归属')
            db.execute('INSERT INTO 开篇入口 VALUES(?,?)', (str(path), line))
    for key, source, digest, state, note in flow.rows(flow.DEPS, files):
        path, = flow.paths(source, files)
        db.execute('INSERT INTO 版本依赖 VALUES(?,?,?,?,?)',
                   (key, str(path), digest, state, note))


def build(folder=HERE):
    if sqlite3.sqlite_version_info < (3, 37):
        raise ValueError('本查询工具需要 SQLite 3.37+，请检查 python3 的 sqlite3.sqlite_version')
    db = sqlite3.connect(':memory:')
    try:
        db.executescript((HERE / 'schema.sql').read_text(encoding='utf-8'))
        files = set(workspace_files())
        with db:
            db.execute('BEGIN')
            db.execute('PRAGMA defer_foreign_keys=ON')
            load_csv(db, folder)
            validate(db)
            for key, path, anchor, digest in db.execute(
                    'SELECT 来源ID,文件路径,原文锚点,行指纹 FROM 来源'):
                line, actual = locate(path, anchor, files)
                if actual != digest:
                    raise ValueError(f'{key} {path}:{line} 来源行已变，请核对陈述后再更新指纹')
                db.execute('INSERT INTO 定位 VALUES(?,?)', (key, line))
            ledgers(db, files)
        db.execute('PRAGMA query_only=ON')
        return db
    except Exception:
        db.close()
        raise
