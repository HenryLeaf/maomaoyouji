"""猫猫游记 · 登记查询与原文检索。默认列出命令，不必写 SQL。"""
import argparse
from contextlib import closing
import csv
import json
import os
from pathlib import Path
import sqlite3
import subprocess
import sys

from catalog import retrieval
from catalog.build import HERE, TABLES, build, locate
from maintain import workspace_files

ROOT = HERE.parents[1]
QUERIES = {p.stem: p.read_text(encoding='utf-8')
           for p in sorted((HERE / 'queries').glob('*.sql'))}
SPECIAL = {
    **retrieval.COMMANDS,
    '索引': '无参数 → 更新本地全文与共现索引，显示文件数及字节',
    '搜索': '短语 → 在 Git 已跟踪的 Markdown 中按字面查找，含历史资料',
    '对谈': '词或词+词 → 同一篇作者原文中全部出现的字面词',
    '结构': 'CSV 表名或“全部” → 字段、类型、主外键',
    '看表': 'CSV 表名 → 原始记录（含旧值和待核）',
    '批量': '命令=参数 命令=参数 … → 一次构建，逐项查询',
    '校验': '无参数 → 校验结构、指纹、作品组、依赖和命令模板',
    '指纹': '路径 锚点 → 定位单行，显示 SHA-256，不写回',
    '导出': '库外新文件路径 → 生成 SQLite 快照',
    'SQL': '一条只读 SQL → 自定义查询',
}
REPORTS = (*retrieval.COMMANDS, '结构', '看表', '搜索', '对谈')


def search(term, dialogue=False):
    tracked = subprocess.check_output(['git', 'ls-files', '-z', '--', '*.md'])
    files = set(workspace_files())
    terms = [w.strip() for w in term.split('+')]
    if dialogue and not all(terms):
        raise ValueError('对谈的每个词都须非空')
    for name in tracked.decode().split('\0'):
        path = Path(name)
        if path in files:
            if dialogue and (path.parts[0] != '00_导航' or not path.name.startswith('创作对谈_')):
                continue
            text = path.read_text(encoding='utf-8')
            if dialogue:
                turns = [(section, line) for _, section, line in retrieval.body_lines(path, text)
                         if section]
                if turns and all(any(word in line for _, line in turns) for word in terms):
                    yield (name, turns[0][0])
                continue
            for i, line in enumerate(text.splitlines(), 1):
                index = line.find(term)
                if index >= 0:
                    start = max(0, index - 40)
                    yield (name, i, line[start:index+len(term)+72])


def structure(db, table):
    if table != '全部' and table not in TABLES:
        raise ValueError('表名可选 全部、' + '、'.join(TABLES))
    for name in TABLES if table == '全部' else (table,):
        refs = {r[3]: r[2] for r in db.execute(f'PRAGMA foreign_key_list({name})')}
        for _, field, kind, required, _, pk in db.execute(f'PRAGMA table_info({name})'):
            yield name, field, kind, pk or None, refs.get(field), '是' if required else '条件或可空'


def readonly(action, arg1, arg2, dbname, source):
    if action in (sqlite3.SQLITE_SELECT, sqlite3.SQLITE_READ, sqlite3.SQLITE_RECURSIVE):
        return sqlite3.SQLITE_OK
    if action == sqlite3.SQLITE_FUNCTION and arg2 not in ('load_extension', 'writefile', 'readfile'):
        return sqlite3.SQLITE_OK
    return sqlite3.SQLITE_DENY


def select(db, sql, params):
    db.set_authorizer(readonly)
    try:
        cursor = db.execute(sql, params)
        if not cursor.description:
            raise ValueError('需要一条有结果列的查询')
        return [d[0] for d in cursor.description], cursor
    finally:
        db.set_authorizer(None)


def lookup(db, name, term):
    if name in QUERIES:
        return select(db, QUERIES[name], {'q': term})
    if name == '搜索':
        return ['路径','行号','字面命中（未判现行）'], search(term)
    if name == '对谈':
        return ['路径','原文小节行号'], search(term, dialogue=True)
    if name == '结构':
        return ['表','字段','SQLite类型','主键顺序','外键指向','必填'], structure(db, term)
    if name == '看表' and term in TABLES:
        return select(db, f'SELECT * FROM {term} ORDER BY rowid', ())
    if name == '看表':
        raise ValueError('表名可选 ' + '、'.join(TABLES))
    if name == 'SQL':
        return select(db, term, ())
    raise ValueError(f'未知查询 {name}，运行 python3 tools/query.py 查看命令')


def result(name, term, columns, rows, limit):
    data = []
    for row in rows:
        if limit and len(data) == limit:
            return dict(命令=name, 参数=term, 列=columns, 行=data, 已截断=True)
        data.append(tuple(row))
    return dict(命令=name, 参数=term, 列=columns, 行=data, 已截断=False)


def export(db, arg):
    path = Path(arg).resolve()
    if path.is_relative_to(ROOT) or path.suffix not in ('.sqlite', '.db', '.sqlite3'):
        raise ValueError('指定仓库外的新文件，以 .sqlite、.sqlite3 或 .db 结尾')
    with path.open('xb'):
        pass
    with closing(sqlite3.connect(path)) as snapshot:
        db.backup(snapshot)
    return str(path)


def execute(command, values, limit, source=None):
    filtered = ('找', '全文', '语义')
    if source and (command not in (*filtered, '批量') or source not in retrieval.SOURCES):
        raise ValueError('--source 仅用于找、全文、语义，来源见 --help')
    if command == '索引' and not values:
        index, stats = retrieval.open_index()
        index.close()
        return [result(command, '', ['文件','变化','片段','索引字节'], [stats], 0)]
    if not all(s.strip() for s in values):
        raise ValueError('参数不能为空')
    if command == '目录' and not values:
        info = [(key, sql.splitlines()[0].removeprefix('-- ')) for key, sql in QUERIES.items()]
        return [result(command, '', ['命令','参数和结果'], info + list(SPECIAL.items()), 0)]
    if command == '指纹' and len(values) == 2:
        line, digest = locate(*values, set(workspace_files()))
        return [result(command, values[0], ['行号','行指纹'], [(line,digest)], 0)]
    jobs = []
    if command == '批量' and values:
        for request in values:
            name, _, term = request.partition('=')
            if (name not in QUERIES and name not in REPORTS) or not term.strip():
                raise ValueError(f'批量格式为 命令=参数，无法识别 {request!r}')
            jobs.append((name, term))
    elif command in (*QUERIES, *REPORTS, 'SQL') and len(values) == 1:
        jobs.append((command, values[0]))
    elif not ((command == '校验' and not values) or (command == '导出' and len(values) == 1)):
        raise ValueError('命令或参数数目不符，运行 python3 tools/query.py 查看用法')

    if source and any(k not in filtered for k, _ in jobs):
        raise ValueError('批量使用 --source 时每一项都须支持来源筛选')
    # Keep raw evidence searchable even during a correction to the CSV or Markdown.
    if jobs and all(k in ('搜索', '对谈') for k, _ in jobs):
        return [result(k, q, *lookup(None, k, q), limit) for k, q in jobs]
    with closing(build()) as db:
        if command in ('校验','导出'):
            for name in QUERIES:
                lookup(db, name, 'E01')[1].fetchall()
            if command == '导出':
                return [result(command, values[0], ['快照路径'], [(export(db,values[0]),)], 0)]
            tables = ['对象','陈述','来源','作品组','稿件','涉旧引用']
            counts = [db.execute(f'SELECT count(*) FROM {t}').fetchone()[0] for t in tables]
            return [result(command, '', ['结果', *tables], [['OK', *counts]], 0)]
        index = None
        answers = []
        try:
            for name, term in jobs:
                if name in retrieval.COMMANDS:
                    if name != '模糊' and index is None:
                        index, _ = retrieval.open_index()
                    columns = retrieval.COLUMNS
                    rows = retrieval.retrieve(db, index, name, term, source)
                else:
                    columns, rows = lookup(db, name, term)
                answers.append(result(name, term, columns, rows, limit))
            return answers
        finally:
            if index is not None:
                index.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__,
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""在仓库根目录按需选一条
  查旧名和稿件状态    python3 tools/query.py 批量 查名=枕江州 接续=刨花 --json
  名字可能写错        python3 tools/query.py 模糊 云杉州
  只记得场景          python3 tools/query.py 找 "像砚台的江心小岛" --limit 3
  核对字面原话        python3 tools/query.py 对谈 "主动去麻烦别人"
  按意思找原话        python3 tools/query.py 语义 "热闹之中的孤独" --source 作者原话 --limit 3
  跨文档找创作依据    python3 tools/context.py mm "三更会推辞别猫的好意吗" --brief --limit 5

模糊和语义结果只作线索，请回读出处。完整用法见 tools/catalog/README.md。""",
        usage='python3 tools/query.py [命令] [参数 ...] [--source 来源] [--limit N] [--json | --csv | --md]')
    parser.add_argument('command', metavar='命令', nargs='?', default='目录', help='省略时列出全部命令',
                        choices=['目录', *QUERIES, *SPECIAL])
    parser.add_argument('values', metavar='参数', nargs='*', help='批量时每项写成 命令=参数，含空格时给整项加引号')
    formats = parser.add_mutually_exclusive_group()
    formats.add_argument('--json', action='store_true', help='输出 JSON 数组')
    formats.add_argument('--csv', action='store_true', help='单项查询输出 CSV')
    formats.add_argument('--md', action='store_true', help='输出 Markdown 表格')
    parser.add_argument('--source', choices=retrieval.SOURCES, help='找、全文、语义专用，只返回指定来源的原文')
    parser.add_argument('--limit', type=int, default=10, help='每项返回的行数上限，默认 10，0 为全部')
    args = parser.parse_args()
    if args.limit < 0:
        parser.error('--limit 必须大于等于 0')
    if args.csv and args.command == '批量':
        parser.error('批量请用 --json 或 --md，每项可能有不同的列')
    # Resolve the output relative to the caller, all input references relative to the repository.
    if args.command == '导出' and len(args.values) == 1:
        args.values[0] = str(Path(args.values[0]).resolve())
    os.chdir(ROOT)
    try:
        answers = execute(args.command, args.values, args.limit, args.source)
    except (ValueError, OSError, sqlite3.Error, csv.Error, subprocess.CalledProcessError) as exc:
        parser.exit(1, f'查询失败 · {exc}\n')
    if args.json:
        print(json.dumps(answers, ensure_ascii=False, allow_nan=False))
    elif args.csv:
        item = answers[0]
        writer = csv.writer(sys.stdout, lineterminator='\n')
        writer.writerows([item['列'], *item['行']])
        if item['已截断']:
            print('还有结果，--limit 0 查看全部', file=sys.stderr)
    else:
        for item in answers:
            if len(answers) > 1:
                print(f"【{item['命令']} · {item['参数']}】")
            if not item['行']:
                print('未命中 · 仅限本次查询范围，不能据此认定不存在')
                continue
            for i, row in enumerate([item['列'], *item['行']]):
                cells = ['—' if x is None else str(x) for x in row]
                if args.md:
                    print('| ' + ' | '.join(x.replace('|', r'\|').replace('\n', '<br>') for x in cells) + ' |')
                    if i == 0:
                        print('|' + '---|' * len(cells))
                else:
                    print(' | '.join(cells))
            if item['已截断']:
                print('还有结果，--limit 0 查看全部')
            if args.md:
                print()


if __name__ == '__main__':
    main()
