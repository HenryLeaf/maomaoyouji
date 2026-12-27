"""Verify delivery of evidence, never score art."""
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
import inherit


class Handoff(unittest.TestCase):
    def test_plain_request(self):
        for role in ('mm', 'mm-dashi', 'mm-voice'):
            output = subprocess.check_output([sys.executable, 'tools/context.py', role,
                                              '写一个故事', '--create', '--chars', '300'],
                                             text=True, cwd=ROOT)
            core = output.split('## 场景补充')[0]
            for path in inherit.PAIRS:
                self.assertIn((ROOT / path).read_text(), core)
            self.assertIn('从维护或评审转创作', core)
            self.assertIn('inherit.py --list', (ROOT / 'skill' / role / 'SKILL.md').read_text())

    def test_export(self):
        with tempfile.TemporaryDirectory() as folder:
            dest = Path(folder) / '合卷.md'
            cmd = [sys.executable, str(ROOT / 'tools/inherit.py'), '--export', str(dest)]
            subprocess.check_output(cmd, cwd=folder)
            body = dest.read_text()
            files = [p for _, paths in inherit.groups() for p in paths]
            self.assertEqual(len(files), len(set(files)))
            for p in files:
                self.assertIn((ROOT / p).read_text(), body)
            self.assertIn('后头那排昨日坐的前头', body)
            self.assertTrue(body.rstrip().endswith(inherit.END))
            self.assertNotEqual(subprocess.run(cmd, stderr=subprocess.PIPE).returncode, 0)
            self.assertEqual(dest.read_text(), body)
            pages = inherit.pages()
            self.assertTrue(all(0 < len(page) <= 4400 for page in pages))
            self.assertTrue(pages[-1].endswith(inherit.END))

    def test_missing_or_changed_quote(self):
        with tempfile.TemporaryDirectory() as folder, patch.object(inherit, 'BASE', Path(folder)):
            p = inherit.PAIRS[0]
            with self.assertRaises(SystemExit):
                inherit.source(p)
            (Path(folder) / p).parent.mkdir()
            (Path(folder) / p).write_bytes((ROOT / p).read_bytes() + b'wrong')
            with self.assertRaises(SystemExit):
                inherit.source(p)
