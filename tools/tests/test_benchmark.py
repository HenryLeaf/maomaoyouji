"""Test the offline measuring instrument without running a full evaluation."""
import contextlib
import importlib.util
import io
import json
from pathlib import Path
import subprocess
import sys
import unittest

path = Path(__file__).resolve().parents[1] / 'benchmark' / 'run.py'
spec = importlib.util.spec_from_file_location('benchmark_run', path)
bench = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bench)


class Benchmark(unittest.TestCase):
    def test_frozen_suite_and_counts(self):
        cases, scenes, anchors = bench.bank()
        self.assertEqual(len(anchors), 85)
        self.assertEqual((len(cases), len(scenes)), (410, 30))
        for scope in ('dev', 'holdout'):
            saved = json.loads((bench.HERE / (scope + '.json')).read_text())
            self.assertEqual(saved['suite'], bench.suite_id())
            self.assertEqual(saved['scope'], scope)
            if scope == 'dev':
                self.assertEqual(set(saved['rows']), {k for k in cases if 'H' not in k})
                self.assertEqual(bench.summary(saved['rows']), saved['summary'])
            else:
                self.assertEqual(saved['rows'], {})
                self.assertEqual(saved['summary']['']['n'], 80)

    def test_partial_is_not_complete(self):
        result = bench.score('甲.md:9 · 作品\n  乙.md:3 · 引用\n乙.md:2 · 设定',
                             [('甲.md', 9), ('乙.md', 3)])
        self.assertEqual(result['file'], [1, 2])
        self.assertEqual(result['line'], [1, 0])
        self.assertEqual(bench.metrics([result])['complete'], 0)
        self.assertEqual(bench.metrics([result])['any_line'], 1)
        with self.assertRaises(ValueError):
            bench.score('静默更换了格式', [('甲.md', 9)])

    def test_scene_does_not_reveal_review(self):
        for key in ('R01','R19H','R30H'):
            text = subprocess.check_output([sys.executable, str(path), '--prompt', key], text=True)
            self.assertEqual(text.strip(), bench.bank()[1][key][1])

    def test_missing_or_changed_bank_not_comparable(self):
        a = dict(scope='dev', suite='A', rows={'x': {}})
        with contextlib.redirect_stdout(io.StringIO()):
            for change in (dict(scope='holdout'), dict(suite='B'), dict(rows={})):
                with self.assertRaises(ValueError):
                    bench.compare(a, dict(a, **change))
