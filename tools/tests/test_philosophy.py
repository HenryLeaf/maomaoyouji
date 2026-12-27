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

    def test_packet_cast(self):
        for variant in 'AB':
            facts = run('--packet', 'mm', '--variant', variant).splitlines()[3]
            for phrase in ('三更是家猫', '半句是一只夜鹭', '收帆题的两只猫是镇上的船家',
                           '听雨题的旅伴是三更与半句'):
                self.assertIn(phrase, facts)

    def test_blind_drafts(self):
        folder = ROOT / 'tools/tests/接手实测'
        actual = []
        for title in ('上岸听一回', '靠岸', '换题原稿'):
            raw = (folder / (title + '.md')).read_bytes()
            for part in raw.split('<!-- 作品 -->\n'.encode())[1:]:
                story, end, _ = part.partition('<!-- 作品结束 -->'.encode())
                self.assertTrue(end)
                actual.append(sha256(story).hexdigest())
        self.assertEqual(actual, [
            '502a32e4745a53ccf873127221356e3cbe6a6faee69fe726da6f138739fbf5fb',
            'e206a15143aff1660d1e6da7fca13ce0647c71fa55e9893b811327dc987f9605',
            '0ae39313b416cdaf7cfdbdb20dd927da5ee5daccd0ef0b64566fe11a3f536edc',
            'a4b98328d7ace76fd6e104a9d1ca776d963c1b08df0c4cbcd5fec9f8ddb66bb8',
            '5fc2debb8c234f6bb2d6de53c2360934ea2bdf4da67421365e8297bf56c4898e',
            '15603ce94238385de0593d8e4a98c05870250a64edca347482eb7f57c0e9df1d',
        ])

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
