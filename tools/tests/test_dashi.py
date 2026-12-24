"""从仓库根目录运行 python -B -m unittest discover -s tools/tests"""
import base64
import io
import json
from pathlib import Path
import sys
import tempfile
import unittest
from contextlib import redirect_stdout, redirect_stderr
from unittest.mock import patch

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "skill/mm-dashi/scripts"))
import generate
import contact_sheet


def response(raw):
    return {"data": [{"b64_json": base64.b64encode(raw).decode()}]}


class Offline(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        self.job = self.root / "job.json"
        self.shots = [{"id": s, "prompt": "石阶"} for s in ("s1", "s10")]
        self.save()
        buf = io.BytesIO()
        Image.new("RGB", (160, 90), "red").save(buf, "PNG")
        mock = patch.object(generate, "http_post", return_value=response(buf.getvalue()))
        self.post = mock.start()
        self.addCleanup(mock.stop)

    def save(self):
        self.job.write_text(json.dumps(self.shots), encoding="utf-8")

    def cli(self, *options, module=generate):
        out = io.StringIO()
        argv = ["test", "--job", str(self.job)]
        if module == generate:
            argv += ["--size", "160x90", "--key", "offline"]
        with patch.object(sys, "argv", argv + list(options)), redirect_stdout(out), redirect_stderr(out):
            module.main()
        return out.getvalue()

    def approved(self, *args, budget="1"):
        token = self.cli(*args, "--dry-run").split()[1]
        return (*args, "--approve", token, "--max-cost", budget)

    def test_plan(self):
        log = self.cli("--only", "s1", "--count", "3", "--dry-run")
        self.assertIn("¥0.39", log)
        self.assertNotIn("s10", log)
        self.assertIn("s1_v3", log)
        with self.assertRaises(SystemExit):
            self.cli(*self.approved("--workers", "1", budget="0.13"))
        self.post.assert_not_called()

    def test_preflight(self):
        for args in [("--only",), ("--count", "0"), ("--only", "bad"), ("--model", "unknown")]:
            with self.assertRaises(SystemExit):
                self.cli(*args, "--dry-run")
        self.shots[1]["refs"] = ["missing.png"]
        self.save()
        with self.assertRaises(SystemExit):
            self.cli("--dry-run")
        self.post.assert_not_called()

    def test_no_resubmit(self):
        plan = self.approved("--count", "3")
        self.post.return_value = response(b"bad")
        for _ in range(2):
            with self.assertRaises(SystemExit):
                self.cli(*plan)
        self.post.assert_called_once()
        self.assertFalse((self.root / "s1_v1.png").exists())

    def test_recover_preview(self):
        plan = self.approved("--only", "s1")
        with patch.object(Image.Image, "save", side_effect=OSError("disk")), self.assertRaises(SystemExit):
            self.cli(*plan)
        self.cli("--only", "s1")
        self.assertTrue((self.root / "preview_s1.jpg").exists())
        self.post.assert_called_once()
        self.shots[0]["prompt"] = "石阶与猫"
        self.save()
        with self.assertRaises(SystemExit):
            self.cli("--only", "s1", "--dry-run")

    def test_force_preserves_old(self):
        self.cli(*self.approved("--only", "s1"))
        path = self.root / "s1.png"
        original = path.read_bytes()
        self.post.return_value = response(b"bad")
        with self.assertRaises(SystemExit):
            self.cli(*self.approved("--only", "s1", "--force"))
        self.assertEqual(original, path.read_bytes())

    def test_sheet(self):
        self.cli(*self.approved("--count", "2"))
        manifest = next(self.root.glob("results-*.json"))
        (self.root / "s1_v1.png").unlink()
        target = self.root / "sheet.png"
        for args in [("--manifest", str(manifest)), ("--count", "2")]:
            log = self.cli(*args, "--out", str(target), module=contact_sheet)
            self.assertIn("共 4 张", log)

    def test_authorization_scope(self):
        args = self.approved("--only", "s1", "--force")
        self.cli(*args)
        with self.assertRaises(SystemExit):
            self.cli(*args)
        self.post.assert_called_once()
        args = self.approved("--only", "s10")
        self.shots[1]["prompt"] = "另一处"
        self.save()
        with self.assertRaises(SystemExit):
            self.cli(*args)
        self.post.assert_called_once()

    def test_timeout(self):
        self.post.side_effect = TimeoutError()
        with self.assertRaises(SystemExit):
            self.cli(*self.approved())
        self.post.assert_called_once()
        rows = json.loads(next(self.root.glob("results-*.json")).read_text(encoding="utf-8"))
        self.assertEqual([r["status"] for r in rows], ["pending", "planned"])

    def test_aspect_and_missing(self):
        source = self.root / "portrait.png"
        Image.new("RGB", (30, 90), "red").save(source)
        target = self.root / "contact.png"
        self.cli("--files", str(source), "--no-title",
                 "--tile-w", "160", "--out", str(target), module=contact_sheet)
        with Image.open(target) as im:
            # First two cells are missing job entries, third is a centered portrait.
            x = 18 + 2 * (160 + 18)
            self.assertEqual(im.getpixel((x + 80, 32)), (255, 0, 0))
            self.assertNotEqual(im.getpixel((x, 32)), (255, 0, 0))
