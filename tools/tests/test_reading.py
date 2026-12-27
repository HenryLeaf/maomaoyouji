"""Safety and source delivery. These checks cannot decide creative quality."""
import contextlib
import io
from pathlib import Path
import subprocess
import sys
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT/'tools'))
import creation
from brief import brief
from volumes import audit, exact_split
from context import read_passage


class Reading(unittest.TestCase):
    def test_blank_page_all_roles(self):
        creation.audit()
        audit()
        for role in ('mm','mm-voice','mm-dashi'):
            output = subprocess.check_output([sys.executable,'tools/context.py',role,
                '头一回去一个陌生的港口','--create','--chars','300'], text=True)
            core, extra = output.split('## 场景补充',1)
            for path in creation.ROOTS[:2]:
                self.assertIn(path.read_text().strip(), core)
            self.assertIn('没有原稿，同样先遵从创作哲学', core)
            self.assertNotIn('最早可核存稿', core)
            self.assertNotIn('两次抢鱼才是相遇',extra)
            self.assertNotIn('头一回的寂静',extra)
            self.assertLessEqual(len(extra.split('\n',1)[1]),300)

    def test_two_sources_share_one_budget(self):
        packet = subprocess.check_output([sys.executable,'tools/context.py','mm',
            '三更还价','--brief','--also','猫的寿命','--limit','4','--chars','1050'], text=True)
        one, two = packet.split('—— 第二处依据 ——')
        self.assertIn('同场三更还价',one)
        self.assertIn('猫猫世界的年龄',two)
        self.assertLessEqual(len(packet),1050)

    def test_missing_source_stops_creation(self):
        with patch.object(creation,'ROOTS',(Path('missing-original.md'),)):
            with self.assertRaises(SystemExit):
                creation.reading('未有原稿')
        with patch.object(creation.subprocess,'check_output',
                          side_effect=subprocess.CalledProcessError(1,'git')):
            with self.assertRaises(SystemExit):
                creation.reading('夜鹭初遇')

    def test_revision_keeps_drafts_separate(self):
        with patch.object(creation.subprocess,'check_output',return_value='独立存稿') as git:
            packet = creation.reading('重写《头一回》')
            git.assert_called_once_with(['git','show',creation.FIRST+':'+creation.CARD],text=True)
            self.assertIn('静音看也可能演过头',packet)
            self.assertTrue(packet.endswith('独立存稿'))
        with contextlib.redirect_stdout(io.StringIO()) as buf:
            brief('mm','夜鹭抢鱼',[],5,2400)
        self.assertIn('能够让观众直接参与',buf.getvalue())
        self.assertIn('反例与复盘',buf.getvalue())

    def test_budget_and_exact_expansion(self):
        with contextlib.redirect_stdout(io.StringIO()) as buf:
            brief('mm','夜鹭抢鱼',[],1,300)
        self.assertIn('未列全',buf.getvalue())
        self.assertLessEqual(len(buf.getvalue()),300)
        with self.assertRaises(ValueError):
            read_passage('../README.md:1',300)
        with contextlib.redirect_stdout(io.StringIO()) as buf:
            read_passage('01_世界/角色/三更.md:7',500)
        self.assertIn('盘缠够不够',buf.getvalue())
        self.assertNotIn('短视频表现',buf.getvalue())

    def test_exact_sibling_migration(self):
        book = Path('01_世界/《猫猫游记》世界书.md')
        dest = book.with_name('世界书·山川.md')
        chunk = '## 山川\n\n原句。\n'.encode()
        before = b'# book\n'+chunk
        after = f'# book\n[分册 · 山川]({dest.name})\n'.encode()
        self.assertTrue(exact_split(book,before,after,{dest:chunk}))
        for fresh in ({}, {dest:chunk[:-1]}, {dest:chunk+chunk}, {dest:chunk.replace(b' ',b'  ')}):
            self.assertFalse(exact_split(book,before,after,fresh))
        self.assertFalse(exact_split(book,before,after+after,{dest:chunk}))
        self.assertFalse(exact_split(Path('skill/原初/创作者之心.md'),before,after,{dest:chunk}))
