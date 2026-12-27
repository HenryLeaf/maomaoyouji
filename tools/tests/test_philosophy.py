"""Check packet separation and reproducibility, never grade an artwork."""
from hashlib import sha256
import json
from pathlib import Path
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parents[2]


def run(*args):
    return subprocess.check_output([sys.executable, 'tools/philosophy.py', *args],
                                   cwd=ROOT, text=True)


class Transmission(unittest.TestCase):
    def test_same_questions_one_change(self):
        topics = json.loads((ROOT / 'tools/topics.json').read_text())
        for role in ('mm', 'mm-dashi', 'mm-voice'):
            a, b = [run('--packet', role, '--variant', v).splitlines() for v in 'AB']
            self.assertNotEqual(a[4], b[4])
            self.assertEqual(a[1:4] + a[5:], b[1:4] + b[5:])
            self.assertEqual(a[5:], [r[6] for r in topics if r[1] == role])
            for lines in (a, b):
                body = '\n'.join(lines[1:])
                self.assertEqual(lines[0], sha256(body.encode()).hexdigest())
                for row in topics:
                    self.assertNotIn(row[7], body)
                    self.assertNotIn(row[3], body)

    def test_census_includes_silent_sources(self):
        missed = run('未命中', '--path', '段-002_鱼市')
        found = ''.join(run(k, '--path', '段-002_鱼市') for k in ['自主', '视点'])
        self.assertIn('段-002_鱼市_看摊.md', missed + found)

    def test_preserved_first_attempt(self):
        data = (ROOT / 'tools/tests/三岗文字复核.md').read_bytes()
        first, rest = data.split('\n## 封存后复核'.encode(), 1)
        digest = subprocess.check_output(['git', 'hash-object', '--stdin'], input=first,
                                         cwd=ROOT).strip()
        self.assertIn(digest, rest)

    def test_shared_entry(self):
        for role in ('mm', 'mm-dashi', 'mm-voice'):
            guide = (ROOT / 'skill' / role / 'SKILL.md').read_text()
            self.assertIn('../原初/怎样认出这个世界.md', guide)
            self.assertIn('战事或复国', guide)
