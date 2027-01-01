"""Offline contract tests. Do not lock future authors to the trial catalog's examples."""
from contextlib import closing
import csv
from hashlib import sha256
import os
from pathlib import Path
import sqlite3
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import query
from catalog.build import build, HERE, TABLES


@unittest.skipIf(sqlite3.sqlite_version_info < (3, 37), 'query.py requires SQLite 3.37+')
class Catalog(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.addCleanup(os.chdir, Path.cwd())
        self.root = Path(tmp.name)
        os.chdir(self.root)
        subprocess.run(['git', 'init', '-q'], check=True)
        Path('00_导航').mkdir()
        Path('02_作品/风物志').mkdir(parents=True)
        Path('原件.md').write_text('首行\n证据\n', encoding='utf-8')
        nav = Path('00_导航')
        board, deps = [], []
        for item, parent in [('A', None), ('B', 'A'), ('C', 'B')]:
            path = Path('02_作品/风物志') / (item + '.md')
            path.write_text(item)
            board.append(f'| {item} | 试作 | [稿](../{path}) | 试 | 仅第一段 |')
            if parent:
                digest = sha256(parent.encode()).hexdigest()[:16]
                deps.append(f'| {item} | [稿](../02_作品/风物志/{parent}.md) | {digest} | 跟踪 | 试 |')
        (nav / '作品接续.md').write_text('\n'.join(board))
        (nav / '版本依赖.md').write_text('\n'.join(deps))
        for table in TABLES:
            p = table + '.csv'
            Path(p).write_text((HERE / p).read_text().splitlines()[0] + '\n')
        self.add('类型', 'town,镇')
        self.add('对象', 'A,town', 'B,town')
        self.add('属性', 'name,登记名,,文本,,单,', 'next,邻镇,town,引用,town,单,')
        self.add('范围', 'catalog,名录,,全库', 'world,世界,,地理', 'lore,传说,,民间')
        self.add('来源', 'S,原文,原件.md,证据,' + sha256('证据'.encode()).hexdigest())
        self.add('陈述', '2,A,name,catalog,确认,,新,1,S', '1,A,name,catalog,确认,,旧,,S',
                 '3,B,name,catalog,确认,,乙,,S', '4,A,next,world,确认,B,,,S')

    def add(self, name, *rows):
        with open(name + '.csv', 'a', newline='', encoding='utf-8') as stream:
            csv.writer(stream).writerows(row.split(',') for row in rows)

    def rows(self, db, name, term):
        return list(query.lookup(db, name, term)[1])

    def test_registry_and_dependencies(self):
        with closing(build(self.root)) as db:
            for name in query.QUERIES:
                self.rows(db, name, 'A')
            self.assertEqual(self.rows(db, '查名', '旧')[0][2], '新')
            self.assertEqual(self.rows(db, '世界', '旧')[0][3], '乙')
            self.assertEqual(self.rows(db, '查证', '1')[0][4], 2)
            self.assertEqual([r[1:3] for r in self.rows(db, '下游', 'A')],
                             [('B', '直接'), ('C', '间接')])
            self.assertEqual(self.rows(db, '接续', 'A')[0][3], '仅第一段')
            self.assertEqual(self.rows(db, '查名', "' OR 1=1 --"), [])
            for sql in ('DELETE FROM 陈述', 'PRAGMA query_only=off', "ATTACH ':memory:' AS temp2"):
                with self.assertRaises(sqlite3.Error):
                    self.rows(db, 'SQL', sql)

    def test_fuzzy_and_scope(self):
        self.add('陈述', '5,A,name,catalog,确认,,枕窗城,2,S', '6,B,name,catalog,确认,,松风镇,3,S')
        self.add('属性', 'house,山下住处,town,文本,,单,')
        self.add('陈述', '7,B,house,world,确认,,竹楼,,S')
        with patch.object(query, 'build', lambda: build(self.root)):
            results = query.execute('批量', ['模糊=' + s for s in
                ('枕窗成', 'Zhen Chuang Cheng', '松风村', '松风', '旧', '从未登记过')], 1)
            self.assertEqual([r['行'][0][0] for r in results[:-1]],
                             ['同音', '拼音', '近似', '片段', '精确'])
            self.assertIn('曾用名 → 枕窗城', results[4]['行'][0][-1])
            self.assertFalse(results[-1]['行'])
            self.assertFalse(list(Path('.git').glob('catalog-search*')))
            with self.assertRaises(ValueError):
                query.execute('批量', ['语义=松风', '查名=松风镇'], 1, '作者原话')
        with closing(build(self.root)) as db:
            self.assertEqual(next(query.retrieval.facts(db, '枕窗城的邻镇'))[-1],
                             '枕窗城 · 邻镇 = 松风镇')
            self.assertFalse(list(query.retrieval.facts(db, '松风镇山下的道路')))

    def index_files(self, *paths):
        with closing(sqlite3.connect(':memory:')) as db:
            if not db.execute("SELECT 1 FROM pragma_module_list WHERE name='fts5'").fetchone():
                self.skipTest('SQLite lacks FTS5')
        subprocess.run(['git', 'add', '--', *paths], check=True)
        return query.execute('索引', [], 0)[0]['行'][0][:2]

    def test_incremental_index_and_quotation_boundary(self):
        doc = Path('00_导航/创作对谈_样本.md')
        doc.write_text('推断松风\n## 对谈原文\n<!--\n松风注释\n-->\n松风拂面\n~~~\n松风代码\n~~~\n## 判断\n松风猜想')
        other = Path('00_导航/旁注.md')
        other.write_text('## 对谈原文\n松风仿写')
        Path('00_导航/未登记.md').write_text('松风草稿')
        self.assertEqual(self.index_files(doc, other), (2, 2))
        self.assertEqual(self.index_files(doc, other), (2, 0))
        with patch.object(query, 'build', lambda: build(self.root)):
            for answer in query.execute('批量', ['找=松风', '全文=松风', '语义=松风'], 0, '作者原话'):
                self.assertEqual([row[1:] for row in answer['行']],
                                 [('作者原话', str(doc), 6, '松风拂面')])
            doc.write_text('新词落雪')
            self.assertEqual(query.execute('索引', [], 0)[0]['行'][0][:2], (2, 1))
            self.assertEqual(query.execute('全文', ['落雪'], 1)[0]['行'][0][-1], '新词落雪')
            other.unlink()
            self.assertFalse(query.execute('全文', ['松风'], 0)[0]['行'])
            self.assertEqual(self.index_files(doc), (1, 0))

    def test_inspiration_is_a_separate_source(self):
        idea = Path('06_灵光闪闪/00_随手记.md')
        world = Path('01_世界/小镇.md')
        for page in (idea, world):
            page.parent.mkdir(exist_ok=True)
            page.write_text('小镇的松风')
        self.index_files(idea, world)
        with patch.object(query, 'build', lambda: build(self.root)):
            for source, page in [('灵感', idea), ('世界', world)]:
                rows = query.execute('全文', ['松风'], 0, source)[0]['行']
                self.assertEqual([(row[1], row[2]) for row in rows], [(source, str(page))])

    def test_semantic_neighbors_without_literal_overlap(self):
        doc = Path('00_导航/短章.md')
        doc.write_text('松风 纸舟 青色\n松风 纸舟 红色\n纸舟漂远\n孤寂无言\n')
        self.index_files(doc)
        with patch.object(query, 'build', lambda: build(self.root)):
            literal, semantic, synonym = query.execute('批量',
                ['全文=松风', '语义=松风', '语义=寂寞'], 0)
            self.assertEqual({r[3] for r in literal['行']}, {1, 2})
            self.assertEqual({r[3] for r in semantic['行']}, {1, 2, 3})
            self.assertEqual(synonym['行'][0][-1], '孤寂无言')

    def test_speaker_changes_and_embedded_headings(self):
        doc = Path('00_导航/创作对谈_混合.md')
        raw = ('作者（开场）：\n保留松风\n助手（节选）：\n试写纸舟\n作者：保留青山\n'
               '**猫猫大师**\n镜头推远\n## 画面\n试写深巷\n**作者**\n落叶很好\n'
               '助手前一轮候选摘录。\n弃用月色\n作者对这一组的反馈：\n保留渔火\n')
        header = '# 对谈\n## 对谈原文\n\n<!-- sha256 ' + sha256(raw.encode()).hexdigest() + ' -->\n'
        doc.write_text(header + raw)
        self.index_files(doc)
        self.assertEqual(list(query.search('松风+渔火', True)), [(str(doc), 2)])
        self.assertFalse(list(query.search('松风+纸舟', True)))
        with patch.object(query, 'build', lambda: build(self.root)):
            words = '松风 青山 落叶 渔火 纸舟 镜头 深巷 月色'.split()
            jobs = ['全文=' + w for w in words]
            answers = query.execute('批量', jobs, 0, '作者原话')
            self.assertEqual([bool(r['行']) for r in answers], [True]*4 + [False]*4)
            self.assertEqual(query.execute('全文', ['纸舟'], 1, '导航')[0]['行'][0][-1], '试写纸舟')
            doc.write_text(header + raw + '## 判断\n作者：推测\n')
            self.assertFalse(query.execute('语义', ['推测'], 1, '作者原话')[0]['行'])

    def test_numbered_editions_and_homophones(self):
        for group, title in [('A', '02_渡船'), ('B', '07_渡船')]:
            path = Path(f'02_作品/风物志/{group}.md')
            new = path.rename(path.with_name(title + '.md'))
            for doc in (Path('00_导航/作品接续.md'), Path('00_导航/版本依赖.md')):
                doc.write_text(doc.read_text().replace(str(path), str(new)))
        with closing(build(self.root)) as db:
            for term in ('07_渡船', '《07_渡船》是哪一稿'):
                self.assertTrue(query.retrieval.catalog(db, term)[0][-1].startswith('B '))
            self.assertEqual(len(query.retrieval.catalog(db, '渡船')), 2)
        self.assertEqual(query.retrieval.match('maomaoyouji', '猫猫游记')[1], '拼音')
        self.assertEqual(query.retrieval.match('叶路', '夜鹭')[1], '同音')

    def test_long_line_rename_and_duplicate_text(self):
        first = Path('00_导航/原名.md')
        second = Path('00_导航/副本.md')
        for doc in (first, second):
            doc.write_text('雨' * 199 + '青瓷' + '雨' * 20 + '青瓷\n')
        self.index_files(first, second)
        with patch.object(query, 'build', lambda: build(self.root)):
            one = query.execute('全文', ['青瓷'], 1)[0]
            self.assertTrue(one['已截断'])
            new = first.rename('00_导航/改名.md')
            self.assertEqual(self.index_files(new), (2, 2))
            rows = query.execute('全文', ['青瓷'], 0)[0]['行']
            self.assertEqual(sorted(r[2] for r in rows), sorted([str(new), str(second)]))
            self.assertTrue(all('青瓷' in row[-1] for row in rows))

    def test_extension_changes_only_csv(self):
        with closing(build(self.root)) as db:
            schema = list(db.execute('SELECT sql FROM sqlite_schema ORDER BY name'))
        self.add('类型', 'boat,渡船')
        self.add('对象', 'C,boat')
        self.add('属性', 'load,载客,boat,整数,,单,只', 'port,靠岸,boat,引用,town,多,')
        self.add('范围', 'morning,试航,A,晨间')
        self.add('陈述', '5,C,name,catalog,确认,,新,,S', '6,C,load,morning,确认,,12,,S',
                 '7,C,port,morning,确认,A,,,S', '8,C,port,morning,确认,B,,,S')
        with closing(build(self.root)) as db:
            self.assertEqual(schema, list(db.execute('SELECT sql FROM sqlite_schema ORDER BY name')))
            self.assertEqual(len(self.rows(db, '查名', '新')), 2)
            self.assertEqual([r[7] for r in self.rows(db, '分域', 'C')], [12, '新', '乙'])
            self.assertEqual(self.rows(db, '世界', 'C'), [])

    def test_scopes_pending_and_retirement(self):
        self.add('陈述', '5,B,next,lore,确认,A,,,S', '6,B,next,world,待核,A,,,S',
                 '7,B,name,catalog,撤回,,,3,S')
        with closing(build(self.root)) as db:
            self.assertEqual(self.rows(db, '查名', '乙')[0][3], '已撤销')
            self.assertEqual(self.rows(db, '待核', '全部')[0][0], '6')
            self.assertEqual(self.rows(db, '影响', '乙')[0][5], '涉旧')
            self.assertEqual(self.rows(db, '世界', '旧'), [])

    def test_source_drift_and_duplicate_anchor(self):
        for text in ('证据已改', '证据\n证据', '无匹配'):
            Path('原件.md').write_text(text)
            with self.assertRaises(ValueError):
                build(self.root)

    def test_rejects_invalid_records(self):
        self.add('属性', 'num,数量,,整数,,单,只', 'x,标记,,文本,,单,')
        before = Path('陈述.csv').read_bytes()
        for row in ('5,A,next,world,确认,X,,,S', '5,A,next,world,确认,A,,,S',
                    '5,A,next,lore,撤回,,,4,S', '5,A,next,world,确认,B,字,,S',
                    '5,A,num,world,确认,,abc,,S', '5,A,x,world,确认,,字,5,S',
                    '5,A,name,catalog,确认,,名,1,S', '5,A,x,world,确认,,字,,X'):
            with self.subTest(row=row), self.assertRaises((ValueError, sqlite3.Error)):
                Path('陈述.csv').write_bytes(before)
                self.add('陈述', row)
                build(self.root)
