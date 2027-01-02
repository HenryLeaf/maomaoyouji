"""Smoke tests: only placeholder text, local clones and temporary Git commits."""
import contextlib
import io
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

import r06 as lab


class Handoff(unittest.TestCase):
    def setUp(self):
        stack = contextlib.ExitStack()
        self.addCleanup(stack.close)
        self.root = Path(stack.enter_context(tempfile.TemporaryDirectory())).resolve()
        self.local = self.root/'private'
        self.public = self.root/'submissions'
        self.log = stack.enter_context(contextlib.redirect_stdout(io.StringIO()))
        stack.enter_context(patch.multiple(lab, LOCAL=self.local, RESULTS=self.public))
        self.books = self.root/'books'
        lab.build(self.books)
        def copy_books(dest):
            import shutil
            shutil.copytree(self.books,dest)
        stack.enter_context(patch.object(lab,'build',copy_books))
        for s in lab.SLOTS:
            lab.prepare(s)
            lab.page(s,1)
            lab.put(lab.local(s)/'首稿.txt', '占位测试 '+s+'\n')
            lab.seal(s)
            lab.put(lab.local(s)/'复核.txt', '技术测试\n')
        stack.enter_context(patch.object(lab,'ROOT',self.root))
        def git(*args):
            return subprocess.check_output(['git', '-C', str(self.root), *args])
        self.git = git
        stack.enter_context(patch.object(lab,'git',git))
        git('init','-q')
        git('config','user.name','Offline fixture')
        git('config','user.email','fixture@example.invalid')
        git('config','commit.gpgsign','false')
        git('commit','--allow-empty','-qm','fixture')
        stack.enter_context(patch.object(lab,'remote',lambda:git('rev-parse','HEAD').decode().strip()))
        self.calls=0
        def fake_push(cmd, **kwargs):
            self.assertEqual(cmd[:2],['bash','tools/push.sh'])
            paths=cmd[cmd.index('--')+1:]
            self.assertEqual(len(paths),3)
            self.assertEqual(len({str(Path(p).parent) for p in paths}),1)
            git('add','--',*paths)
            git('commit','-qm','mock push')
            self.calls+=1
        stack.enter_context(patch.object(lab, 'subprocess',type('Local', (), {'run':staticmethod(fake_push)})))

    def test_whole_run(self):
        from itertools import product
        self.assertEqual(set(map(lab.pair,lab.SLOTS)),set(product(lab.QUESTIONS,lab.BOOKS)))
        for slot in lab.SLOTS:
            self.assertIsNone(lab.submitted('HEAD',slot))
            with self.assertRaises(ValueError):
                lab.blind('HEAD')
            lab.publish(slot)
            lab.publish(slot)
        self.assertEqual(self.calls,4)
        lab.blind(lab.remote())
        with self.assertRaises(FileExistsError):
            lab.blind(lab.remote())
        with self.assertRaises(ValueError):
            lab.reveal(False)
        lab.reveal(True)
        folder=self.local/'r06'/'初读'/'作品'
        self.assertEqual(len(list(folder.iterdir())),4)
        next(folder.iterdir()).write_text('changed')
        with self.assertRaises(ValueError):
            lab.reveal(True)

    def test_fail_closed(self):
        (lab.local('M2')/'编剧卷.md').write_text('changed')
        (lab.local('M3')/'首稿.txt').write_text('changed')
        for s in ('M2','M3'):
            with self.assertRaises(ValueError):
                lab.publish(s)
        lab.publish('M1')
        (lab.local('M1')/'复核.txt').write_text('changed')
        with self.assertRaises(ValueError):
            lab.publish('M1')
        for f in ('story.txt','receipt.json'):
            lab.put(lab.target('M4')/f,'test')
            self.git('add','submissions')
            self.git('commit','-qm','incomplete')
            with self.assertRaises(ValueError):
                lab.publish('M4')
        (lab.target('M1')/'story.txt').write_text('modified')
        self.git('add','submissions')
        self.git('commit','-qm','modified')
        with self.assertRaises(ValueError):
            lab.submitted('HEAD','M1')
        self.assertEqual(self.calls,1)


if __name__=='__main__':
    unittest.main()
