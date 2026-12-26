"""Local-only integration tests. A disposable bare origin never contacts GitHub."""
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]


class Workspace(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name) / 'repo'
        self.root.mkdir()
        self.origin = self.root.parent / 'origin.git'
        self.cmd('git', 'init', '-q', '-b', 'work')
        self.cmd('git', 'init', '-q', '--bare', str(self.origin))
        self.cmd('git', 'remote', 'add', 'origin', str(self.origin))
        # Deliberately omit tools/tests to avoid recursive discovery.
        (self.root / 'tools/tests').mkdir(parents=True)
        self.put('tools/tests/test_fixture.py', 'import unittest\nclass Smoke(unittest.TestCase):\n    def test_fixture(self): self.assertTrue(True)\n')
        for source in (ROOT / 'tools').iterdir():
            if source.is_file() and source.suffix != '.md':
                shutil.copyfile(source, self.root / 'tools' / source.name)
        script = self.root / 'tools/push.sh'
        script.write_text(script.read_text().replace('https://github.com/HenryLeaf/maomaoyouji.git',
                                                     '"' + str(self.origin) + '"'))
        self.put('skill/mm/SKILL.md', '初稿\n')
        self.put('01_世界/地理/小镇.md', '旧篓\n')
        for folder in ['', '文本/', '图片/', '视频/', '音频/']:
            self.put('04_bad_case/' + folder + '00_索引.md', '# 目录\n')
        self.cmd('python3', 'tools/maintain.py', 'check')
        self.cmd('git', 'add', '.')
        self.cmd('git', 'commit', '-qm', 'base')
        self.cmd('git', 'push', '-q', 'origin', 'HEAD:main')

    def put(self, path, text):
        dest = self.root / path
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(text.encode())
        return dest

    def cmd(self, *args, ok=True):
        env = {k: v for k, v in os.environ.items() if not k.startswith('GIT_')}
        env.update(GIT_AUTHOR_NAME='Test', GIT_AUTHOR_EMAIL='test@localhost',
                   GIT_COMMITTER_NAME='Test', GIT_COMMITTER_EMAIL='test@localhost',
                   GIT_ALLOW_PROTOCOL='file', PYTHONDONTWRITEBYTECODE='1')
        result = subprocess.run(args, cwd=self.root, env=env, capture_output=True, text=True)
        if ok and result.returncode and (self.root / ".git/agent-push.log").exists():
            print((self.root / ".git/agent-push.log").read_text()[-1200:])
        self.assertEqual(result.returncode == 0, ok, result.stdout + result.stderr)
        return result.stdout.strip()

    def test_snapshot_raw_bytes_and_exclusive_restore(self):
        self.put('未提交.md', '未发稿\r\n')
        first = self.cmd('python3', 'tools/vault.py', 'save')
        self.assertEqual(first, self.cmd('python3', 'tools/vault.py', 'save'))
        self.put('未提交.md', '二稿')
        self.cmd('python3', 'tools/vault.py', 'save')
        cmd = ['python3', 'tools/vault.py', 'restore', first, '未提交.md']
        self.cmd(*cmd, '未提交.md', ok=False)
        self.cmd(*cmd, '恢复.md')
        self.assertEqual((self.root / '恢复.md').read_bytes(), '未发稿\r\n'.encode())
        self.assertEqual((self.root / '未提交.md').read_text(), '二稿')
        self.assertEqual(self.cmd('git', 'diff', '--cached'), '')

    def test_pending_and_partial_staging(self):
        self.put('a.md', 'private')
        self.cmd('git', 'add', 'a.md')
        self.cmd('git', 'commit', '-qm', 'pending')
        self.put('b.md', 'b')
        self.cmd('bash', 'tools/push.sh', '--', 'b.md', ok=False)
        self.assertNotIn('a.md', self.cmd('git', 'ls-tree', 'origin/main'))
        self.cmd('git', 'add', 'b.md')
        self.put('b.md', 'another version')
        self.cmd('bash', 'tools/push.sh', '--include-pending', '--', 'b.md', ok=False)
        self.assertEqual(self.cmd('git', 'show', ':b.md'), 'b')

    def test_scoped_delivery_and_mirrors(self):
        self.cmd('node', 'tools/sync-skills.mjs')
        self.put('private.md', 'another task')
        self.cmd('git', 'add', 'private.md')
        self.put('skill/mm/SKILL.md', '新版\n')
        self.assertEqual(self.cmd('bash', 'tools/push.sh', '--', 'skill/mm/SKILL.md'), 'OK')
        self.assertNotIn('private.md', self.cmd('git', 'ls-tree', 'origin/main'))
        self.assertEqual(self.cmd('git', 'show', ':private.md'), 'another task')
        self.assertEqual(self.cmd('git', 'show', 'origin/main:skill/mm/SKILL.md'), '新版')
        self.assertEqual((self.root / '.agents/skills/mm/SKILL.md').read_text(), '新版\n')

    def test_recall_and_protection(self):
        draft = self.put('02_作品/风物志/山下镇/候选/旧篓.md', '# 旧篓\n正文\n')
        self.put('99_归档/原稿/old.md', '~~~\n旧篓\n旧篓\n~~~\n')
        self.put('03_素材/表.csv', '旧篓\n')
        cmd = ['python3', 'tools/context.py', 'mm', '旧篓']
        self.assertIn('候选/旧篓.md', self.cmd(*cmd, '--limit', '1'))
        self.assertIn('命中行 5 ', self.cmd(*cmd, '--count'))
        self.assertIn('old.md:3:旧篓', self.cmd(*cmd, '--all'))
        draft.write_text('# 新篓\n')
        self.assertIn('命中行 4 ', self.cmd(*cmd, '--count'))
        original = self.root / '01_世界/地理/小镇.md'
        original.rename(self.root / '01_世界/地理/新址.md')
        self.cmd('python3', 'tools/preserve.py', 'HEAD')
        self.put('01_世界/地理/新址.md', '删掉了一行')
        self.cmd('python3', 'tools/preserve.py', 'HEAD', ok=False)
