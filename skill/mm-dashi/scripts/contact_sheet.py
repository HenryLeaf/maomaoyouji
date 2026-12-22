# -*- coding: utf-8 -*-
"""mm-dashi · 总览拼图：把多张成图拼成带中文标题的 contact sheet。

用法：
  python contact_sheet.py --job shots.json --out 总览.jpg
  python contact_sheet.py --files a.png b.png --out 总览.jpg --cols 3 --label-from-filename
选项：
  --tile-w 620   单格宽（高按 16:9 自动算）
  --cols 3       列数
  --no-title     不画顶部标题
"""
import argparse
import json
import os
import sys

from PIL import Image, ImageDraw, ImageFont

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")


def font(size, bold=False):
    for p in [r"C:\Windows\Fonts\msyhbd.ttc" if bold else r"C:\Windows\Fonts\msyh.ttc",
              r"C:\Windows\Fonts\simhei.ttf"]:
        try:
            return ImageFont.truetype(p, size)
        except Exception:
            pass
    return ImageFont.load_default()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--job", default=None, help="读取 shots 的 id + out_dir 自动找同名 png/jpg")
    ap.add_argument("--files", nargs="*", default=[])
    ap.add_argument("--out", default="contact_sheet.jpg")
    ap.add_argument("--cols", type=int, default=3)
    ap.add_argument("--tile-w", type=int, default=620)
    ap.add_argument("--title", default=None)
    ap.add_argument("--no-title", action="store_true")
    a = ap.parse_args()

    items = []  # (label, path)
    if a.job:
        job_path = os.path.abspath(a.job)
        job = json.load(open(job_path, encoding="utf-8"))
        base = os.path.dirname(job_path)
        out_dir = job.get("out_dir") or "."
        out_dir = out_dir if os.path.isabs(out_dir) else os.path.join(base, out_dir)
        for s in job.get("shots", []):
            for ext in ("png", "jpg", "jpeg"):
                p = os.path.join(out_dir, f"{s['id']}.{ext}")
                if os.path.exists(p):
                    items.append((s["id"], p))
                    break
    for f in a.files:
        if os.path.exists(f):
            items.append((os.path.splitext(os.path.basename(f))[0], f))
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
        im = Image.open(path).convert("RGB").resize((tw, th), Image.LANCZOS)
        sheet.paste(im, (x, y))
        d.text((x + 4, y + th + 10), label.replace("_", "  ·  "), font=f_lab, fill=(214, 220, 228))
    sheet.save(a.out, quality=88)
    print(f"总览已保存 {a.out} {sheet.size} {os.path.getsize(a.out)//1024}KB，共 {len(items)} 张")


if __name__ == "__main__":
    main()
