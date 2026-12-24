# -*- coding: utf-8 -*-
"""mm-dashi · 总览拼图：把多张成图拼成带中文标题的 contact sheet。

用法：
  python contact_sheet.py --job shots.json --out 总览.jpg
  python contact_sheet.py --files a.png b.png --out 总览.jpg --cols 3
选项：
  --tile-w 620   单格宽（高按 16:9 自动算）
  --cols 3       列数
  --no-title     不画顶部标题
"""
import argparse
import hashlib
import json
import os
import sys
from pathlib import Path
from PIL import ImageOps

from PIL import Image, ImageDraw, ImageFont

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")


def font(size, bold=False):
    for p in ["/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc", r"C:\Windows\Fonts\msyhbd.ttc" if bold else r"C:\Windows\Fonts\msyh.ttc",
              r"C:\Windows\Fonts\simhei.ttf", "DejaVuSans.ttf"]:
        try:
            return ImageFont.truetype(p, size)
        except Exception:
            pass
    return ImageFont.load_default()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--job", default=None, help="读取 shots 的 id + out_dir 自动找同名 png/jpg")
    ap.add_argument("--manifest", help="本次生成结果清单")
    ap.add_argument("--count", type=int, default=1)
    ap.add_argument("--files", nargs="*", default=[])
    ap.add_argument("--out", default="contact_sheet.jpg")
    ap.add_argument("--cols", type=int, default=3)
    ap.add_argument("--tile-w", type=int, default=620)
    ap.add_argument("--title", default=None)
    ap.add_argument("--no-title", action="store_true")
    a = ap.parse_args()

    items = []  # (label, path)
    if a.manifest:
        for row in json.loads(Path(a.manifest).read_text(encoding="utf-8")):
            ok = row["status"] in ("cached", "saved")
            status = row["status"]
            if ok and row.get("image"):
                path = Path(row["out"])
                if not path.is_file() or hashlib.sha256(path.read_bytes()).hexdigest() != row["image"]:
                    ok, status = False, "changed / missing"
            items.append((row["id"] + " " + status, row["out"] if ok else None))
    elif a.job:
        job = json.loads(Path(a.job).read_text(encoding="utf-8"))
        if isinstance(job, list):
            job = {"shots": job}
        folder = Path(a.job).parent / job.get("out_dir", ".")
        for shot in job["shots"]:
            for i in range(a.count):
                name = shot["id"] if a.count == 1 else f"{shot['id']}_v{i+1}"
                paths = [folder / f"{name}.{ext}" for ext in ("png", "jpg", "jpeg")]
                items.append((name, next((p for p in paths if p.exists()), None)))
    for f in a.files:
        items.append((Path(f).stem, f))
    if not items:
        raise SystemExit("没有找到可拼的图片")

    tw, th, pad, lab = a.tile_w, int(a.tile_w * 9 / 16), 18, 44
    cols = max(1, min(a.cols, len(items)))
    rows = (len(items) + cols - 1) // cols
    top = 0 if a.no_title else 64
    W = pad + cols * (tw + pad)
    H = top + pad + rows * (th + lab + pad)
    sheet = Image.new("RGB", (W, H), (16, 19, 24))
    d = ImageDraw.Draw(sheet)
    if not a.no_title:
        d.text((pad, 16), a.title or "mm-dashi · 总览", font=font(30, True), fill=(236, 240, 245))
    f_lab = font(20)
    for i, (label, path) in enumerate(items):
        r, c = divmod(i, cols)
        x = pad + c * (tw + pad)
        y = top + pad + r * (th + lab + pad)
        try:
            if not path:
                raise FileNotFoundError
            with Image.open(path) as image:
                label = f"{i+1}  {image.width}x{image.height}  {label}"
                im = ImageOps.contain(image.convert("RGB"), (tw, th))
                sheet.paste(im, (x + (tw-im.width)//2, y + (th-im.height)//2))
        except (OSError, ValueError):
            label = "MISSING / INVALID  " + label
        d.text((x + 4, y + th + 10), label, font=f_lab, fill=(214, 220, 228))
    if any(p and Path(p).resolve() == Path(a.out).resolve() for _, p in items):
        raise SystemExit("总览不可覆盖原件")
    sheet.save(a.out, quality=88)
    print(f"总览已保存 {a.out} {sheet.size} {os.path.getsize(a.out)//1024}KB，共 {len(items)} 张")


if __name__ == "__main__":
    main()
