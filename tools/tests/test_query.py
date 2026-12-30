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
