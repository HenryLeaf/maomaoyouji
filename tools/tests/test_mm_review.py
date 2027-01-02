from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import mm_review as review


class PostReading(unittest.TestCase):
    def test_frozen_names(self):
        self.assertEqual(review.versions()['v1'], '世界的独立存在 陌生猫的性格 寂静 自然的好奇心 观众存在的空间 三更的独特性格 感情与牵挂 光影与画面感 完整篇章 跨会话继承'.split())

    def test_no_cutoff(self):
        text = review.blank('测试').replace('|  |  |', '| 1 | 提前说明了 |')
        self.assertEqual(review.check(text), 1)
        self.assertEqual(review.check(text.replace('1 | 提前说明了', '待证 | 缺对读')), 1)
        last = text.splitlines()[-1]
        for broken in ('', review.blank('空表'), text.replace(last, ''), text+'\n'+last,
                       text.replace('提前说明了', ''), text.replace('| 1 |', '| 6 |')):
            with self.assertRaises(ValueError):
                review.check(broken)

    def test_archived_reviews(self):
        for path in review.REVIEWS.glob('*.md'):
            with self.subTest(path=path):
                review.check(path.read_text(encoding='utf-8'))

    def test_draft_needs_its_own_review(self):
        from tempfile import TemporaryDirectory
        from unittest.mock import patch
        import os
        with TemporaryDirectory() as tmp, patch.object(review, 'REVIEWS', Path(tmp)):
            previous = Path.cwd()
            try:
                os.chdir(tmp)
                path = Path('02_作品/风物志/小镇/候选/试写.md')
                path.parent.mkdir(parents=True)
                path.write_text('首稿')
                review.check_delivery({Path('01_世界/地理/小镇.md')})
                with self.assertRaises(ValueError):
                    review.check_delivery({path})
                table = review.blank(review.story_key(path)).replace('|  |  |', '| 1 | 太急了 |')
                Path('试读.md').write_text(table)
                review.check_delivery({path})
                path.write_text('复稿')
                with self.assertRaises(ValueError):
                    review.check_delivery({path})
            finally:
                os.chdir(previous)
