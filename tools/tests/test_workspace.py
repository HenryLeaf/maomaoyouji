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

    def test_automatic_main(self):
        self.put('.git/auto-main/enabled', '')
        self.put('.git/auto-main/hold', 'draft.py\n')
        self.put('draft.py', 'draft')
        self.put('secret.json', 'no')
        self.put('.env', 'no')
        self.put('code.py', 'x = 1\n')
        cycle = ('python3', '-c', 'import sys; sys.path.insert(0,"tools"); import auto_main as a; '
                 'a.time.sleep=lambda _:None; a.cycle(a.Path(".git/auto-main"))')
        self.cmd(*cycle)
        tip = self.cmd('git', 'rev-parse', 'HEAD')
        self.assertEqual(self.cmd('git', 'log', '-1', '--format=%s', 'origin/main'), '新增 code.py')
        self.assertEqual(self.cmd('git', '--git-dir', str(self.origin), 'show', 'main:code.py'), 'x = 1')
        self.assertEqual(self.cmd('git', 'diff', '--name-only', 'HEAD^', 'HEAD'), 'code.py')
        self.cmd(*cycle)
        self.assertEqual(self.cmd('git', 'rev-parse', 'HEAD'), tip)
        for name in ['README.md', 'city.js', 'index.html']:
            self.put('03_素材/三维沙盘/衔蝉城/' + name, 'city\n')
        self.cmd(*cycle)
        self.assertEqual(self.cmd('git', 'log', '-1', '--format=%s', 'origin/main'),
                         '新增素材 · 三维沙盘/衔蝉城（3 个文件）')
        tip = self.cmd('git', 'rev-parse', 'HEAD')
        self.put('code.py', 'x = 2\n')
        self.cmd('git', 'add', 'code.py')
        self.cmd(*cycle, ok=False)
        self.assertEqual(self.cmd('git', 'rev-parse', 'HEAD'), tip)

    def test_subject_validation_and_scope(self):
        path = '01_世界/地理/小镇.md'
        self.put(path, '旧篓与新船\n')
        self.put('private.md', '无关修改\n')
        self.cmd('git', 'add', 'private.md')
        for bad in ('', '   ', '一行\n另一行', '标题\r换行'):
            self.cmd('bash', 'tools/push.sh', '--subject', bad, '--', path, ok=False)
        self.assertEqual(self.cmd('git', 'log', '-1', '--format=%s'), 'base')
        self.cmd('bash', 'tools/push.sh', '--', 'skill/mm/SKILL.md', path)
        self.assertEqual(self.cmd('git', 'log', '-1', '--format=%s', 'origin/main'), '更新世界设定 · 小镇')
        self.assertEqual(self.cmd('git', 'diff', '--cached', '--name-only'), 'private.md')

    def test_subject_survives_concurrent_push(self):
        self.cmd('git', 'clone', '-qb', 'main', str(self.origin), '../peer')
        (self.root.parent / 'peer/other.md').write_text('other')
        self.cmd('git', '-C', '../peer', 'add', 'other.md')
        self.cmd('git', '-C', '../peer', 'commit', '-qm', 'peer')
        # Advance the bare origin only after the first delivery has passed its checks.
        hook = self.put('.git/hooks/pre-push', '''#!/bin/sh
set -e
if ! test -e .git/peer-sent; then
    touch .git/peer-sent
    unset $(git rev-parse --local-env-vars)
    git -C ../peer push -q origin main
    exit 1
fi
''')
        hook.chmod(0o755)
        self.put('local.md', 'local')
        self.cmd('bash', 'tools/push.sh', '--', 'local.md')
        self.assertEqual(self.cmd('git', 'log', '-1', '--format=%s', 'origin/main'), '合并主线 · 新增 local')
        self.assertEqual(self.cmd('git', 'log', '-1', '--format=%s', 'origin/main^1'), '新增 local')
        self.assertEqual(self.cmd('git', 'show', 'origin/main:other.md'), 'other')
        self.assertEqual(self.cmd('git', 'show', 'origin/main:local.md'), 'local')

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
        self.cmd('bash', 'tools/push.sh', '--include-pending', self.cmd('git', 'rev-parse', 'HEAD'), '--', 'b.md', ok=False)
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
        count = int(self.cmd(*cmd, '--count').split('命中行 ')[1].split()[0])
        self.assertGreaterEqual(count, 5)
        self.assertIn('old.md:3:旧篓', self.cmd(*cmd, '--all'))
        draft.write_text('# 新篓\n')
        self.assertIn(f'命中行 {count - 1} ', self.cmd(*cmd, '--count'))
        original = self.root / '01_世界/地理/小镇.md'
        original.rename(self.root / '01_世界/地理/新址.md')
        self.cmd('python3', 'tools/preserve.py', 'HEAD')
        self.put('01_世界/地理/新址.md', '删掉了一行')
        self.cmd('python3', 'tools/preserve.py', 'HEAD', ok=False)

    def test_pending_requires_reviewed_tip(self):
        self.put('local.md', '未发布')
        self.cmd('git', 'add', 'local.md')
        self.cmd('git', 'commit', '-qm', 'pending')
        tip = self.cmd('git', 'rev-parse', 'HEAD')
        for args in [[], ['--'], ['--preserve'], ['--reviewed-removal'],
                     ['--include-pending', tip], ['--pending', 'HEAD'], ['--pending', '0'*40]]:
            self.cmd('bash', 'tools/push.sh', *args, ok=False)
        self.assertNotIn('local.md', self.cmd('git', 'ls-tree', 'origin/main'))
        self.cmd('bash', 'tools/push.sh', '--pending', tip)
        self.assertEqual(self.cmd('git', 'rev-parse', 'origin/main'), tip)

    def test_empty_file_cannot_silently_ship(self):
        path = '01_世界/地理/小镇.md'
        self.put(path, '')
        self.cmd('bash', 'tools/push.sh', '--', path, ok=False)
        self.assertEqual(self.cmd('git', 'show', 'origin/main:' + path), '旧篓')
        log = (self.root / '.git/agent-push.log').read_text()
        token = log.split('需要核对本次变更 ')[1].split()[0]
        tip = self.cmd('git', 'rev-parse', 'HEAD')
        self.put(path, ' ')
        self.cmd('python3', 'tools/preserve.py', 'origin/main', '--routine', '--reviewed', token, ok=False)
        self.put(path, '恢复了内容\n')
        self.cmd('bash', 'tools/push.sh', '--include-pending', tip, '--', path)
        self.assertEqual(self.cmd('git', 'show', 'origin/main:' + path), '恢复了内容')

    def test_preserve_order_links_core_and_duplicate(self):
        main = '01_世界/地理/小镇.md'
        text = '一\n二\n三\n[看](甲.md)\n'
        self.put(main, text)
        self.put('01_世界/乙.md', text)
        core = self.put('00_导航/创作对谈_测试.md', '原话')
        self.cmd('git', 'add', '.')
        self.cmd('git', 'commit', '-qm', 'sources')
        check = ['python3', 'tools/preserve.py', 'HEAD']
        self.put(main, text.replace('甲', '乙'))
        self.cmd(*check, ok=False)
        self.put(main, text.replace('一\n二', '二\n一'))
        self.cmd(*check, '--routine', ok=False)
        self.put(main, '一')
        self.cmd(*check, '--routine', ok=False)
        self.put(main, text)
        core.write_text('改写')
        self.cmd(*check, '--routine', ok=False)
        core.write_text('原话\n补充')
        self.cmd(*check, '--routine')
        self.cmd(*check, ok=False)
        core.write_text('原话')
        (self.root / main).rename(self.root / '01_世界/新.md')
        (self.root / '01_世界/乙.md').unlink()
        self.cmd(*check, ok=False)

    def test_stages_export_exclusive_and_worktree_isolation(self):
        self.put('draft', 'index')
        self.cmd('git', 'add', 'draft')
        self.put('draft', 'disk')
        (self.root / 'shortcut').symlink_to('draft')
        vault = ['python3', 'tools/vault.py']
        first = self.cmd(*vault, 'save')
        self.cmd(*vault, 'restore-index', first, 'draft', '../recovered')
        self.assertEqual((self.root.parent / 'recovered').read_text(), 'index')
        self.cmd(*vault, 'export', first, '../export')
        self.cmd(*vault, 'export', first, '../export', ok=False)
        copy = self.root.parent / 'export'
        self.assertEqual((copy / 'COMPLETE').read_text().strip(), first)
        self.assertEqual((copy / 'disk/draft').read_text(), 'disk')
        self.assertEqual((copy / 'index/0/draft').read_text(), 'index')
        self.assertFalse((copy / 'disk/shortcut').is_symlink())
        self.assertEqual((copy / 'disk/shortcut').read_text(), 'draft')
        self.cmd('git', 'worktree', 'add', '--detach', '../other', 'HEAD')
        other_ref = self.cmd('bash', '-c', 'cd ../other && python3 tools/vault.py ref')
        self.assertNotEqual(self.cmd(*vault, 'ref'), other_ref)

    def test_preflight_blocks_local_media_and_path_aliases(self):
        self.put('.gitignore', '*.wav\n')
        self.put('声/猫.wav', 'incoming')
        self.cmd('git', 'add', '-f', '声/猫.wav')
        incoming = self.cmd('git', 'write-tree')
        revision = self.cmd('git', 'commit-tree', incoming, '-p', 'HEAD', '-m', 'incoming')
        self.cmd('git', 'restore', '--staged', '声/猫.wav')
        local = self.put('声/猫.wav', 'local')
        self.cmd('python3', 'tools/guard.py', revision, ok=False)
        self.assertEqual(local.read_text(), 'local')
        local.rename(local.with_suffix('.WAV'))
        self.cmd('python3', 'tools/guard.py', revision, ok=False)
        (self.root / '声').rename(self.root / '备')
        (self.root / '声').symlink_to('备')
        self.cmd('python3', 'tools/guard.py', revision, ok=False)
        (self.root / '声').unlink()
        self.cmd('python3', 'tools/guard.py', revision)

    def test_missing_assets_and_paths(self):
        path = '01_世界/地理/小镇.md'
        for ref in ('missing.png', 'missing/', 'missing.csv'):
            self.put(path, f'![缺失]({ref})')
            self.cmd('python3', 'tools/maintain.py', 'check', '--verify', ok=False)
        self.put('01_世界/地理/存在.csv', '内容')
        self.put(path, '[资料](存在.csv)')
        self.cmd('python3', 'tools/maintain.py', 'check', '--verify')

    def test_rank_alias_and_long_lines(self):
        self.put('01_世界/角色/夜鹭.md', '# 夜鹭\n' + '字'*400 + '独特线索')
        self.put('02_作品/番外/夜鹭写作素材/习惯.md', '# 夜鹭\n另一份')
        context = ['python3', 'tools/context.py', 'mm', '--limit', '1']
        self.assertIn('01_世界/角色/夜鹭.md', self.cmd(*context, 'Night Heron'))
        self.assertIn('番外', self.cmd(*context, '夜鹭', '--intent', 'work'))
        self.assertIn('独特线索', self.cmd(*context, '独特线索'))

    def test_offline_watch_survives_fetch_failure(self):
        import signal
        # Same URL as production, but prohibit every network protocol in this process.
        self.cmd('git', 'remote', 'set-url', 'origin', 'https://github.com/HenryLeaf/maomaoyouji.git')
        env = {k: v for k, v in os.environ.items() if not k.startswith('GIT_')}
        env.update(GIT_ALLOW_PROTOCOL='file', PYTHONDONTWRITEBYTECODE='1')
        start = subprocess.Popen(['bash', 'tools/start.sh'], cwd=self.root, env=env,
                                 start_new_session=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        try:
            start.communicate(timeout=30)
            self.assertNotEqual(start.returncode, 0)
            self.assertIn('transport', (self.root / '.git/agent-start.log').read_text())
            self.cmd('python3', 'tools/vault.py', 'status')
            self.put('new.md', '已离线')
            self.cmd('python3', 'tools/vault.py', 'save')
            self.cmd('python3', 'tools/vault.py', 'status')
            self.assertEqual(self.cmd('bash', 'tools/start.sh', '--offline'), 'OK')
        finally:
            try:
                os.killpg(start.pid, signal.SIGTERM)
            except ProcessLookupError:
                pass
            start.wait(timeout=5)

    def test_unmerged_index_recovery(self):
        path = '01_世界/地理/小镇.md'
        self.cmd('git', 'switch', '-qc', 'another')
        self.put(path, '他方')
        self.cmd('git', 'commit', '-qam', 'other')
        self.cmd('git', 'switch', '-q', 'work')
        self.put(path, '我方')
        self.cmd('git', 'commit', '-qam', 'ours')
        self.cmd('git', 'merge', 'another', ok=False)
        original = self.cmd('git', 'ls-files', '--unmerged')
        snap = self.cmd('python3', 'tools/vault.py', 'save')
        self.cmd('python3', 'tools/vault.py', 'export', snap, '../dump')
        target = self.root.parent / 'dump'
        for stage, text in enumerate(['旧篓\n', '我方', '他方'], 1):
            self.assertEqual((target / 'index' / str(stage) / path).read_text(), text)
        self.assertEqual((target / 'disk' / path).read_bytes(), (self.root / path).read_bytes())
        self.assertEqual(original, self.cmd('git', 'ls-files', '--unmerged'))

    def test_rejected_draft_never_reaches_origin(self):
        path = '01_世界/地理/小镇.md'
        before = self.cmd('git', 'rev-parse', 'HEAD')
        self.put(path, '')
        self.put('private.md', 'private')
        self.cmd('bash', 'tools/push.sh', '--', path, 'private.md', ok=False)
        self.assertEqual(before, self.cmd('git', 'rev-parse', 'HEAD'))
        self.put(path, '旧篓\n')
        self.put('public.md', 'public')
        self.cmd('bash', 'tools/push.sh', '--', 'public.md')
        self.assertFalse(self.cmd('git', '--git-dir', str(self.origin), 'log', '--all',
                                  '--format=%H', '--', 'private.md'))
        self.assertEqual(self.cmd('git', 'show', 'origin/main:public.md'), 'public')

    def test_generated_edits_are_not_discarded(self):
        self.put('02_作品/风物志/山下镇手记.md', '# 入口')
        self.put('00_导航/创作进度.md', '# 进度')
        self.cmd('python3', 'tools/maintain.py', 'check')
        for name in ['02_作品/README.md', '04_bad_case/文本/00_索引.md']:
            index = self.root / name
            original = index.read_text()
            for extra in ['## 珍贵心得', '- 试写 · [心得](心得.md)', '一段原话']:
                edited = original.replace('## ', extra + '\n## ', 1)
                index.write_text(edited)
                self.cmd('python3', 'tools/maintain.py', 'check', ok=False)
                self.assertEqual(index.read_text(), edited)
            index.write_text(original)

    def test_staged_erasure_hidden_by_disk(self):
        path = '01_世界/地理/小镇.md'
        self.put(path, '')
        self.cmd('git', 'add', path)
        self.put(path, '旧篓\n')
        self.cmd('bash', 'tools/check.sh', ok=False)
        self.assertIn('内容清空', (self.root / '.git/agent-check.log').read_text())

    def test_identity_and_private_bundle(self):
        v = ['python3', 'tools/vault.py']
        self.put('draft', 'staged')
        self.cmd('git', 'add', 'draft')
        self.put('draft', 'disk')
        snap = self.cmd(*v, 'save')
        ref = self.cmd(*v, 'ref')
        (self.root / '.git/vault.id').unlink()
        self.assertEqual(ref, self.cmd(*v, 'ref'))
        self.assertIn(snap, self.cmd(*v, 'log'))
        (self.root / '.git/vault-v2.checked').write_text(snap + ' 0')
        for name in ['vault.id', 'vault.id.backup']:
            (self.root / '.git' / name).unlink()
        self.assertEqual(ref, self.cmd(*v, 'ref'))
        self.cmd(*v, 'bundle', '../private.bundle')
        self.cmd(*v, 'bundle', '../private.bundle', ok=False)
        self.cmd('git', 'clone', '-q', '../private.bundle', '../restored')
        self.cmd('git', '-C', '../restored', 'fetch', '../private.bundle', ref + ':refs/recovered/test')
        self.cmd('bash', '-c', 'cd ../restored && python3 tools/vault.py export refs/recovered/test ../dump')
        dest = self.root.parent / 'dump'
        self.assertEqual((dest / 'disk/draft').read_text(), 'disk')
        self.assertEqual((dest / 'index/0/draft').read_text(), 'staged')

    def test_remote_advance_with_new_catalogue_and_unrelated_stage(self):
        self.cmd('git', 'clone', '-qb', 'main', str(self.origin), '../peer')
        (self.root.parent / 'peer/remote.md').write_text('remote')
        self.cmd('git', '-C', '../peer', 'add', 'remote.md')
        self.cmd('git', '-C', '../peer', 'commit', '-qm', 'peer')
        self.cmd('git', '-C', '../peer', 'push', 'origin', 'main')
        self.put('private.md', 'private')
        self.cmd('git', 'add', 'private.md')
        paths = ['02_作品/风物志/山下镇手记.md', '00_导航/创作进度.md']
        for path in paths:
            self.put(path, '# 入口\n')
        self.cmd('bash', 'tools/push.sh', '--', *paths)
        self.assertEqual((self.root / 'remote.md').read_text(), 'remote')
        self.assertTrue((self.root / '02_作品/README.md').is_file())
        self.assertEqual(self.cmd('git', 'diff', '--cached', '--name-only'), 'private.md')
        self.assertEqual(self.cmd('git', 'diff', '--name-only'), '')

    def test_automatic_delivery_and_review(self):
        ledger = '00_导航/作品接续.md'
        deps = '00_导航/版本依赖.md'
        world = '01_世界/地理/小镇.md'
        for p in (ledger, deps, '00_导航/创作SOP.md'):
            self.put(p, '# 工作表\n')
        self.put(deps, '| 代号 | 文件 | 指纹 | 处理 | 说明 |\n|---|---|---|---|---|\n')
        self.cmd('git', 'add', '00_导航')
        self.cmd('git', 'commit', '-qm', 'baseline')
        self.cmd('git', 'push', '-q', 'origin', 'HEAD:main')
        draft = '05_寻道/实践/二/试作.md'
        other = '05_寻道/实践/二/未选择.md'
        self.put(other, '不发布')
        self.put(draft, f'# 试作\n<!-- 初版依据 {world} -->\n')
        preview = self.cmd('python3', 'tools/flow.py', 'preview')
        self.assertIn('未选择', preview)
        self.assertNotIn('试作', (self.root / ledger).read_text())
        title = '登记第二次试作与初版依据'
        self.assertEqual(self.cmd('bash','tools/push.sh','--subject',title,'--',draft), 'OK')
        self.assertEqual(self.cmd('git', 'log', '-1', '--format=%s', 'origin/main'), title)
        self.assertNotIn('未选择', (self.root / ledger).read_text())
        self.assertIn('试作', (self.root / ledger).read_text())
        self.assertIn('跟踪', (self.root / deps).read_text())
        self.put(world, '新版旧篓\n')
        self.cmd('bash','tools/push.sh','--',world)
        text = (self.root / deps).read_text()
        self.assertIn('待核', text)
        self.put(deps, text.replace('待核', '已复核').replace('初版依据', '原场仍成立'))
        self.cmd('bash','tools/push.sh','--',deps)
        self.assertIn('跟踪', (self.root / deps).read_text())
        self.put(ledger, (self.root / ledger).read_text().replace('| 试作 |', '| 封存 |'))
        self.cmd('bash','tools/push.sh','--',ledger)
        self.assertIn('留版', (self.root / deps).read_text())
        before = self.cmd('git','rev-parse','HEAD')
        self.put(draft, '不小心改了原稿')
        self.cmd('bash','tools/push.sh','--',draft,ok=False)
        self.assertEqual(self.cmd('git','rev-parse','HEAD'), before)
        self.assertEqual((self.root / draft).read_text(), '不小心改了原稿')

    def test_voice_routing_and_heading_recall(self):
        voice = 'skill/mm-voice/references/一只猫的嗓子.md'
        self.put(voice, '## 夜鹭 · 试演方向（未定稿）\n基础声线\n')
        self.put('04_bad_case/音频/失败.md', '## 夜鹭声线\n夜鹭声线反例\n')
        query = ['python3', 'tools/context.py', 'mm-voice', '夜鹭', '声线', '--limit', '1']
        self.assertIn(voice, self.cmd(*query))
        self.assertIn('反例与复盘', self.cmd(*query, '--intent', 'case'))
        self.put('00_导航/续记.md', '# 空标题唯一词\n## 存稿全文\n过往\n## 后续唯一词\n')
        for term in ['空标题唯一词', '后续唯一词']:
            self.assertIn(term, self.cmd('python3', 'tools/context.py', 'mm', term))

    def test_dialogue_bytes_provenance_and_replay(self):
        source = self.put('talk.txt', '作者说话\r\n  第二行')
        args = ['python3', 'tools/dialogue.py', 'talk.txt', '--topic', '推敲',
                '--reason', '观察', '--scene', '鱼市', '--boundary', '待问']
        first = self.cmd(*args).split()[0]
        self.assertEqual(self.cmd(*args).split()[0], first)
        self.assertTrue((self.root / first).read_bytes().endswith(source.read_bytes()))
        second = self.cmd(*args, '--previous', first, '--status', '修正').split()[0]
        self.assertNotEqual(first, second)
        self.assertIn(first, self.cmd('python3', 'tools/knowledge.py', 'related', second))
        self.assertIn(second, self.cmd('python3', 'tools/knowledge.py', 'related', first))

    def test_local_media_recovery_and_damage(self):
        self.put('.gitignore', '*.wav\n')
        self.put('03_素材/声音/样音.wav', 'untracked audio')
        target = self.root.parent / 'copies'
        target.mkdir()
        cmd = ['python3', 'tools/safety.py']
        folder = Path(self.cmd(*cmd, 'enable', str(target)).splitlines()[-1])
        self.assertTrue((folder / 'VERIFIED').exists())
        self.cmd(*cmd, 'due')
        self.assertEqual(len(list(target.iterdir())), 1)
        self.cmd(*cmd, 'restore', str(folder), '../recovered')
        rel = 'media/03_素材/声音/样音.wav'
        self.assertEqual((target.parent / 'recovered' / rel).read_text(), 'untracked audio')
        (folder / rel).write_text('broken')
        self.cmd(*cmd, 'restore', str(folder), '../broken', ok=False)
        self.assertFalse((target.parent / 'broken/COMPLETE').exists())

    def test_blind_prompt(self):
        cmd = ['python3', 'tools/knowledge.py']
        for role in ('joint', 'mm', 'mm-dashi', 'mm-voice'):
            question = self.cmd(*cmd, 'challenge', role)
            review = self.cmd(*cmd, 'review', role)
            self.assertTrue(question.strip())
            self.assertNotIn('.md', question)
            self.assertIn('.md', review)
            self.assertIn(question.splitlines()[0].removeprefix('1 '), review)
        self.assertNotIn('遮住岗位说明', self.cmd(*cmd, 'challenge', 'joint'))
