import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import exchange as ex


class TestExchange(unittest.TestCase):
    def test_windows_source_labels_only(self):
        path = ex.EXAMPLES[0]
        source = f'来源 `{path}`{chr(10)}正文 {path}'
        def hashes(body):
            return {k: ex.digest(v.encode()) for k,v in
                    ex.inputs_for_review('F', {'F': body}).items()}
        win = path.replace('/', chr(92))
        ex.check_inputs('F', {'F': source}, hashes(source.replace(path, win, 1)))
        with self.assertRaises(ValueError):
            ex.check_inputs('F', {'F': source}, hashes(source.replace(path, win)))

    def test_handoff(self):
        with tempfile.TemporaryDirectory() as tmp:
            base = Path(tmp).resolve()
            with patch.multiple(ex, ROOT=base, LOCAL=base/'local', RESULTS=base/'results'), \
                    patch.object(ex, 'sources', return_value={'D1':'intro','B':'full','F':'cases'}):
                with self.assertRaises(ValueError):
                    ex.start('r01','D')
                first = ex.start('r01','D1')/'首判.txt'
                ex.put(first,'原判')
                remote = {}
                for group in 'DE':
                    d = ex.start('r01',group)
                    ex.put(d/'回答.txt','【作品一】\n甲\n【作品二】\n乙\n【作品三】\n丙\n【复核】\n私评')
                    files = ex.seal('r01',group)
                    self.assertEqual(files, ex.seal('r01',group))
                    for f in files:
                        remote['tip:tools/mm_lab/'+f] = (base/f).read_bytes()
                first.write_text('改写',encoding='utf8')
                with self.assertRaises(ValueError):
                    ex.seal('r01','D')

                def fake(*args):
                    return b'tip' if args[0]=='rev-parse' else remote[args[1]]
                with patch.object(ex,'git',side_effect=fake):
                    ex.blind('r01','DE')
                    self.assertEqual(len(list(base.rglob('盲稿/*.txt'))),6)
                    remote['tip:tools/mm_lab/results/r01/E/scripts.txt'] += b'!'
                    with self.assertRaises(ValueError):
                        ex.blind('r01','DE')

    def test_incomplete(self):
        with tempfile.TemporaryDirectory() as tmp:
            base = Path(tmp).resolve()
            with patch.multiple(ex, ROOT=base, LOCAL=base/'local', RESULTS=base/'results'):
                folder = ex.start('r01','E')
                ex.put(folder/'未完成.txt','输入容量不足')
                names = ex.seal('r01','E')
                self.assertEqual(len(names),2)
                self.assertIn('incomplete.txt',json.loads((base/names[1]).read_text(encoding='utf8'))['outputs'])


if __name__ == '__main__':
    unittest.main()
