"""Verify delivery of evidence, never score art."""
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
import inherit

from reading_fixture import packet


class Handoff(unittest.TestCase):
    def test_plain_request(self):
        for role in ('mm', 'mm-dashi', 'mm-voice'):
            output = packet(role, '写一个故事', '--chars', '300')
            core = output.split('## 场景补充')[0]
            for path in inherit.PAIRS:
                self.assertIn((ROOT / path).read_text(), core)
            self.assertIn('从维护或评审转创作', core)
            self.assertIn('inherit.py --begin', (ROOT / 'skill' / role / 'SKILL.md').read_text())

    def test_export(self):
        with tempfile.TemporaryDirectory() as folder:
            dest = Path(folder) / '合卷.md'
            cmd = [sys.executable, str(ROOT / 'tools/inherit.py'), '--export', str(dest)]
            subprocess.check_output(cmd, cwd=folder)
            body = dest.read_text()
            files = [p for _, paths in inherit.groups() for p in paths]
            self.assertEqual(len(files), len(set(files)))
            for p in files:
                self.assertIn((ROOT / p).read_text(), body)
            self.assertIn('后头那排昨日坐的前头', body)
            self.assertTrue(body.rstrip().endswith(inherit.END))
            self.assertNotEqual(subprocess.run(cmd, stderr=subprocess.PIPE).returncode, 0)
            self.assertEqual(dest.read_text(), body)
            pages = inherit.pages()
            self.assertTrue(all(0 < len(page) <= 4400 for page in pages))
            self.assertTrue(pages[-1].endswith(inherit.END))

    def test_missing_or_changed_quote(self):
        with tempfile.TemporaryDirectory() as folder, patch.object(inherit, 'BASE', Path(folder)):
            p = inherit.PAIRS[0]
            with self.assertRaises(SystemExit):
                inherit.source(p)
            (Path(folder) / p).parent.mkdir()
            (Path(folder) / p).write_bytes((ROOT / p).read_bytes() + b'wrong')
            with self.assertRaises(SystemExit):
                inherit.source(p)

    def test_role_reading(self):
        import re
        for role, example in zip(inherit.ROLES, ('情-定义与依据.md', '光影之道.md', '一只猫的嗓子.md')):
            with self.subTest(role=role):
                files = [p for _, group in inherit.groups(role) for p in group]
                names = {p.name for p in files}
                self.assertTrue({example, '段-002_鱼市_看摊.md', '段-003_枕窗城_留一条鱼的地方.md',
                                 '00_索引.md', '00_规则.md', '01_共同根因.md'} <= names)
                self.assertNotIn('02_成长验证.md', names)
                self.assertEqual([p.parent.name for p in files if p.name == 'SKILL.md'], [role])
                self.assertEqual(len(files), len(set(files)))
                chunks = inherit.pages(role)
                self.assertIn(inherit.CALIBRATE, chunks[-1])
                self.assertTrue(all(0 < len(c) <= 4400 for c in chunks))
                restored = re.sub(r'\n\n续读 `[^`]+`\n\n', '', ''.join(chunks))
                for p in files:
                    self.assertTrue((ROOT / p).read_bytes().decode("utf-8") in restored, str(p))

    def test_resume_identity(self):
        cmd = [sys.executable, str(ROOT / 'tools/inherit.py'), '--role', 'mm-voice']
        listing = subprocess.check_output(cmd + ['--list'], text=True)
        page = subprocess.check_output(cmd + ['--page', '1'], text=True)
        signature = listing.split(' · 共')[0]
        self.assertTrue(signature.startswith('岗位 mm-voice · core · 卷号 '))
        self.assertTrue(page.strip().endswith(signature + ' · 第 1 页完'))


class Layers(unittest.TestCase):
    def test_bamboo_handoff(self):
        first = Path('05_寻道/实践/第一程')
        expected = [Path('01_世界/角色/半句.md'),
                    first / 'mm-初到-01.md', first / 'mm-再来-01.md',
                    first / 'mm-dashi-初到-01.md', first / 'mm-voice-初到-01.md', first / '同在-01.md',
                    first / '同在-02.md', Path('05_寻道/04_第一程对读.md'),
                    Path('05_寻道/03_三只猫的胸中之竹.md')]
        for role in (*inherit.ROLES, 'all'):
            for layer in ('core', 'full'):
                with self.subTest(role=role, layer=layer):
                    files = [p for _, group in inherit.groups(role, layer) for p in group]
                    self.assertEqual([p for p in files if p in expected], expected)
                    self.assertEqual([p for p in files if Path('05_寻道/回望') in p.parents], [])
                    self.assertNotIn(first / '再来现场.md', files)
                    self.assertIn(Path('00_导航/创作对谈_半句·与三更内核相似_4038c103fc5f3198.md'), files)

    def test_matrix(self):
        for role in (*inherit.ROLES, 'all'):
            def paths(layer):
                return [p for _, group in inherit.groups(role, layer) for p in group]
            core, full = paths('core'), paths('full')
            self.assertTrue(set(core) < set(full))
            self.assertEqual(len(full), len(set(full)))
            self.assertEqual([p for p in core if p in inherit.MAP], inherit.MAP)
            cases = [p for p in full if inherit.CASES in p.parents and len(p.parts) > 2
                     and p.name != '00_索引.md']
            self.assertFalse(set(cases) & set(core))
            existing = {p for p in inherit.tracked_files([inherit.CASES])
                        if len(p.parts) >= 3 and p.name != '00_索引.md' and p.parts[1] in inherit.MEDIA[role]}
            self.assertEqual(set(cases), existing)
            self.assertLess(full.index(inherit.MAP[-1]), full.index(cases[0]))
            self.assertEqual({p.name for p in core} & set(inherit.TABLES.values()),
                             {'voice-direction.md'} if role in ('mm-voice', 'all') else set())
            self.assertLess(len(inherit.pages(role)), len(inherit.pages(role, 'full')))
            if role == 'all':
                self.assertTrue(set(inherit.TABLES.values()) <= {p.name for p in full})
                self.assertTrue({'逻辑与因果.md','画风与写实红线.md','表演腔与真实感.md'} <= {p.name for p in cases})

    def test_future_video_and_feedback(self):
        video = Path('04_bad_case/视频/场景/新案.md')
        for role in ('all', 'mm', 'mm-dashi'):
            self.assertEqual(inherit.case_files({video}, role), [video])
        self.assertEqual(inherit.case_files({video}, 'mm-voice'), [])
        visual = ''.join(inherit.pages('mm-dashi'))
        self.assertIn('但是你把皇城画成了一个山村', visual)
        self.assertIn('我感觉说话还是带着嗓子', ''.join(inherit.pages('mm-voice')))
        self.assertIn('我感觉说话还是带着嗓子', ''.join(inherit.pages('mm')))
        self.assertNotIn('#### 原始产物（OSS）与参数', ''.join(inherit.pages('mm')))

    def test_search(self):
        from reading_fixture import capture
        for args, expected in [((None, ['posture','P114']), '攀上窗台'),
                               ((None, ['failure','F-23']), '氛围参数'),
                               ((None, ['learnings']), '模型行为台账'),
                               (('表演腔', None), '04_bad_case/音频/')]:
            self.assertIn(expected, capture(inherit.lookup, *args))
        for args in [('', None), ('NO_SUCH_CASE_9911', None), (None, ['../x'])]:
            with self.assertRaises(SystemExit):
                capture(inherit.lookup, *args)

    def test_progress(self):
        import handoff
        from reading_fixture import capture
        with tempfile.TemporaryDirectory() as folder, patch.object(handoff, 'directory', return_value=Path(folder)), \
                patch.object(inherit, 'pages', return_value=['first','last']) as pages:
            first = capture(handoff.show, 'mm', layer='full').split()[-1]
            for invalid in (None, 'wrong', first, first.replace('.1.', '.2.'), first.replace('.full.', '.core.')):
                with self.assertRaises(SystemExit):
                    handoff.require_complete(invalid, 'mm')
            with self.assertRaises(SystemExit):
                handoff.show(token=first, layer='core')
            second = capture(handoff.show, token=first)
            self.assertEqual(second, capture(handoff.show, token=first))
            token = second.split()[-1]
            handoff.require_complete(token, 'mm')
            with self.assertRaises(SystemExit):
                handoff.require_complete(token, 'mm-voice')
            pages.return_value = ['changed','last']
            with self.assertRaises(SystemExit):
                handoff.require_complete(token, 'mm')

    def test_scene(self):
        cmd = [sys.executable,'tools/context.py','mm','写一个故事','--create']
        self.assertIn('仅预读', subprocess.check_output(cmd, cwd=ROOT, text=True))
        self.assertNotEqual(subprocess.run(cmd + ['--receipt','wrong'], cwd=ROOT, capture_output=True).returncode, 0)
        out = packet('mm', '下云城', '--focus', '01_世界/《猫猫游记》风物志.md:77', '--chars', '300')
        self.assertIn('本场指定原文', out)
        self.assertIn('下云城·落篓', out)
        self.assertIn('第 1/', packet('mm', '下云城', '--part', '1'))

    def test_world_and_shared_evidence(self):
        for role in (*inherit.ROLES, 'all'):
            docs = inherit.groups(role)
            body = ''.join(chunk for _, chunk in inherit.blocks(docs, role, 'core'))
            self.assertTrue(all(inherit.source(path) in body for path in inherit.LIVING))
            self.assertLess(body.index('第一次见面在码头灯柱上'), body.index(inherit.source(inherit.MEETING)))
            self.assertIn('被夜鹭抢了两次那个故事', body)
            self.assertIn('草案，待主子过目', body)
            for _, _, excerpt in inherit.comparisons():
                self.assertEqual(body.count(excerpt), 1)
        with patch.object(inherit, 'COMPARISONS', [('01_共同根因.md', '不存在的分节', '不存在的结尾')]):
            with self.assertRaises(SystemExit):
                list(inherit.comparisons())

    def test_evidence_across_roles(self):
        for role, query, expected in [
            ('mm', '夜师傅在灯柱上第一次见到三更吗', ['被夜鹭抢了两次']),
            ('mm', '三更会不会谢绝船家主动帮忙', ['三更接受别人主动的好意']),
            ('mm-dashi', '衔蝉城在下街能看见整个皇宫吗', ['下街看不见皇宫', '画成了一个山村']),
            ('mm-dashi', '下云城靠一靠让肩头轻松点，台面多高', ['齐着背篓底']),
            ('mm-voice', '半句配音台词不变却越来越挤', ['听身体。', '成因可能不同']),
            ('mm-voice', '夜鹭对白怎么听着有点发紧', ['听身体。', '成因可能不同']),
        ]:
            with self.subTest(query=query):
                out = subprocess.check_output([sys.executable, 'tools/context.py', role, query,
                                               '--brief', '--limit', '3'], text=True, cwd=ROOT)
                for text in expected:
                    self.assertIn(text, out)
        from brief import conditions
        self.assertNotIn('听身体', str(list(conditions('对白里提到鱼市拥挤'))))
