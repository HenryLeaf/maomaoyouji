import tempfile
import unittest
from pathlib import Path
import json
from run import prepare, collect, split

class Lab(unittest.TestCase):
    def test_round(self):
        with tempfile.TemporaryDirectory() as td:
            d = Path(td)/'round'
            from run import VERSION
            prepare(d, VERSION)
            def reading(g):
                return b''.join(p.read_bytes() for p in sorted((d/g).glob('阅读*.txt')))
            self.assertFalse(reading('E'))
            self.assertTrue(reading('A'))
            self.assertTrue(reading('F'))
            self.assertEqual(reading('B'), reading('C'))
            self.assertEqual(reading('D'), reading('C'))
            self.assertNotIn('六段', (d/'E/输入.txt').read_text(encoding='utf8'))
            self.assertNotIn('【作品一】', (d/'D1/输入.txt').read_text(encoding='utf8'))
            for g in 'ABCDEF':
                (d/g/'回答.txt').write_text('开头\n【作品一】\n甲\n【作品二】\n乙\n【作品三】\n丙\n【复核】\n私评',encoding='utf8')
            with self.assertRaises(ValueError):
                collect(d,'D')
            (d/'D/首判.txt').write_text('首判',encoding='utf8')
            collect(d,'ABCDEF')
            collect(d,'EF')
            dirs = list(d.glob('评阅-*'))
            sizes = []
            for folder in dirs:
                m = json.loads((folder/'揭盲后再读.json').read_text(encoding='utf8'))
                sizes.append(len(m['mapping']))
                for k in m['mapping']:
                    self.assertEqual((folder/'盲稿'/(k+'.txt')).read_text(encoding='utf8'),
                                     '甲乙丙'[int(k[1])-1])
            self.assertEqual(sorted(sizes), [6,18])
            (d/'F/输入.txt').write_text('changed',encoding='utf8')
            with self.assertRaises(ValueError):
                collect(d,'EF')

    def test_incomplete(self):
        with self.assertRaises(ValueError):
            split('【作品一】\n甲')

if __name__ == '__main__':
    unittest.main()
