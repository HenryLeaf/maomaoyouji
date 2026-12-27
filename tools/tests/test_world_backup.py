import io
from pathlib import Path
import tempfile
import unittest
import zipfile
from unittest.mock import patch
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import world_backup as wb


class WorldBackup(unittest.TestCase):
    def test_scope(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            for name in wb.FILES:
                p = root / name
                p.parent.mkdir(exist_ok=True)
                p.write_text('正文')
            (root / '私稿.md').write_text('private')
            before = wb.pack(root)
            self.assertEqual(before, wb.pack(root))
            with zipfile.ZipFile(io.BytesIO(before)) as z:
                self.assertEqual(z.namelist(), list(wb.FILES))
                self.assertEqual(z.read(wb.FILES[0]).decode(), '正文')
            p.write_text('修改')
            self.assertNotEqual(before, wb.pack(root))
            p.unlink()
            p.symlink_to(root / '私稿.md')
            with self.assertRaises(ValueError):
                wb.pack(root)

    def test_retry(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(wb, 'pack', return_value=b'v1'), patch.object(wb.subprocess, 'check_output') as call:
            folder = Path(tmp)
            call.side_effect = OSError
            with self.assertRaises(OSError):
                wb.save(folder)
            self.assertEqual(len(list(folder.glob('*.zip'))), 1)
            self.assertFalse((folder / 'verified').exists())
            call.side_effect = lambda cmd, **kwargs: cmd[-1].stem
            with patch.object(wb, 'pack', return_value=b'v2'):
                wb.save(folder)
            self.assertEqual(call.call_count, 3)
            self.assertFalse(list(folder.glob('*.zip')))
