from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
import reread


class Reading(unittest.TestCase):
    def test_sources(self):
        rows = reread.entries()
        for key in '世界与三更 猫性与文明 身体与取舍 地方风物 可信 情与牵挂 无常与时间 留白与逻辑 清凉与临场 寂静与安住 温柔与视点 光与物 双主角 史诗与历史 存在与归来 光海组 初遇 常声与身体 平淡对白 听觉与空间 诗与知音 成长与反证 重构的边界'.split():
            self.assertIn(key, rows)
        for entry in rows.values():
            reread.excerpt(entry)
        for p in (ROOT/'skill').glob('*/SKILL.md'):
            self.assertIn('../原初/回到原文.md', p.read_text())

    def test_only_scene(self):
        scene = (ROOT/'tools/tests/隔岸.md').read_text()
        self.assertNotIn('首稿', reread.body(scene))
        self.assertIn('黄猫', reread.body(scene))
        for invalid in (scene + scene, '缺标记'):
            with self.assertRaises(ValueError):
                reread.body(invalid)

    def test_comparison(self):
        a = dict(题面='A', 结果='成立', 依据='动作')
        b = dict(a, 结果='偏差')
        changes = reread.compare(dict(x=a,y=a,z=a),dict(x=b,y=dict(b,题面='B')))
        self.assertIn('偏差', changes[0])
        self.assertIn('不可直接比较', changes[1])
        self.assertIn('缺测', changes[2])
