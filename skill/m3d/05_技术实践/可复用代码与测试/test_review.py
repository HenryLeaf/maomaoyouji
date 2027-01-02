import hashlib
from pathlib import Path
import tempfile
import subprocess
import sys
import unittest

from review import changes

HERE = Path(__file__).resolve().parent
FORM = HERE.parents[1] / '06_三只猫猫试住' / '独立评分表.md'


class Audit(unittest.TestCase):
    def test_same_total_can_hide_a_regression(self):
        before = [{"甲": "9", "乙": "10"}, {"丙": "待验"}, {"丁": "9"}]
        after = [{"甲": "10", "乙": "9"}, {"丙": "9"}, {"丁": "待验"}]
        self.assertEqual(list(changes(before, after)), [
            "提高 mm 甲 9 → 10", "回落 mm 乙 10 → 9",
            "补证 mm-dashi 丙 待验 → 9", "待验 mm-voice 丁 9 → 待验",
        ])

    def test_audit(self):
        with tempfile.TemporaryDirectory() as tmp:
            dest = Path(tmp) / 'R1'
            dest.mkdir()
            page = dest / 'probe'
            page.write_bytes(b'fixture')
            digest = hashlib.sha256(page.read_bytes()).hexdigest()
            def result(*args):
                return subprocess.run([sys.executable, HERE/'review.py', page, dest, *args],
                                      capture_output=True).returncode
            self.assertEqual(result(), 2)
            form = FORM.read_text().split('\n| 项目')[1]
            for role in ('mm', 'mm-dashi', 'mm-voice'):
                path = dest / (role + '.md')
                sheet = f'# {role} · R1\n构建 {digest}\n程序测试\n| 项目' + form.replace(
                    '|  |  |  |', '| 10 | 测试输入 | 测试输入 |')
                path.write_text(sheet)
            self.assertEqual(result(), 0)
            def book():
                return subprocess.run([sys.executable, HERE/'scorebook.py', tmp,
                    Path(tmp)/'试住簿.html', '--city', '样城'], capture_output=True).returncode
            self.assertEqual(book(), 0)
            page_text = (Path(tmp)/'试住簿.html').read_text()
            self.assertIn('样城试住簿', page_text)
            self.assertIn(digest, page_text)
            self.assertIn('"full": 45', page_text)
            path.write_text(sheet.replace(digest, 'f'*64))
            self.assertEqual(book(), 2)
            for score,expected in [('待验',1),('8',1),('11',2),(' ',2)]:
                path.write_text(sheet.replace('| 10 |', f'| {score} |',1))
                self.assertEqual(result(), expected)
            for score, expected in [('待验', 1), ('8', 1), ('9', 0), ('10', 0)]:
                path.write_text(sheet.replace('| 10 |', f'| {score} |', 1))
                self.assertEqual(result('--minimum', '9'), expected)
                self.assertEqual(result(), 0 if score == '10' else 1)
            self.assertEqual(result('--minimum', '11'), 2)
            path.write_text(sheet.replace('· R1', '· R2'))
            self.assertEqual(result(), 2)
            path.write_text(sheet.replace('程序测试', '') + '\n迟交的日记')
            self.assertEqual(result(), 2)
            path.write_text(sheet.replace(digest, 'old'))
            self.assertEqual(result(), 2)
            path.write_text(sheet.replace('居民的生活气息', '视觉与光影'))
            self.assertEqual(result(), 2)


if __name__ == '__main__':
    unittest.main()
