"""旧作、署名与该次反馈在 mm 起稿前仍能原样相见。"""
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from mm_revisit import CARD, FIRST, FIND, SHELF, conversation, original, past, revisit


class Revisit(unittest.TestCase):
    def test_early_context_precedes_our_conclusions(self):
        result = revisit('初到')
        moments = ['语音转写整理', '嗯，但与我们无关', '来替它在乎', '从它的眼睛里看我',
                   '不能凭依赖推断', '记忆为转述', '最初的兴奋', '瞥见了这个世界本来样子的一角',
                   '你批判性的理解一下', '暂且使用吧', '或许，极致的美', '三更并没有意识到分离',
                   '旧日 mm 写给自己的话', '这一次只读故事']
        offsets = [result.index(s) for s in moments]
        self.assertEqual(offsets, sorted(offsets))
        self.assertNotIn('助手推论，待核对', result)

    def test_sources_and_boundaries(self):
        for choice, (path, talk) in SHELF.items():
            with self.subTest(choice=choice):
                result = revisit(choice)
                self.assertEqual(result.count(conversation(FIND)), 1)
                self.assertEqual(result.count(conversation(talk)), 1)
                self.assertNotIn('## 推导与判断', result)
                self.assertIn('我知道半句看到了', result)
                self.assertIn('哪条巷子的鱼干最咸', result)
                self.assertIn('先在心里拿掉题目', result)
                self.assertIn('连先开口的猫也没想到', result)
                story = past(FIRST, CARD) if choice == '初见' else original(path)
                self.assertTrue(result.endswith(story.partition('\n---\n')[0].strip()))

    def test_two_editions_are_different(self):
        result = revisit('初见')
        self.assertNotIn('那根灯柱', result)
        self.assertIn('他试着摆了摆。', result)
        self.assertIn('那根灯柱', original(Path(CARD)))
        self.assertIn('不放了，就说明他脸皮厚', result)
        self.assertIn('观众自己去理解的空间呢', result)

    def test_other_chapters(self):
        self.assertTrue(revisit('久住').endswith('满街的太阳。'))
        self.assertTrue(revisit('同行').endswith('夜鹭把藏在肚子底下的那只脚放了下来。'))
        self.assertTrue(revisit('独行').endswith('低下头，衔住了叶柄。'))
