# -*- coding: utf-8 -*-
"""六张最终设定图的本地总览（零积分，Pillow 合成）。"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(r"F:\猫猫世界漫游\猫猫世界角色设定图_AI生成_20261220")
OUTDIR = ROOT / "成图"
W = 1920
M = 56
TW = 584
GAP = 24
TH = round(TW * 2664 / 1920)
TOP = 214
ROW_GAP = 34
CAP_H = 72
ROWS = 2
H = TOP + ROWS * (TH + CAP_H) + (ROWS - 1) * ROW_GAP + 76

ITEMS = [
    ("01", "三更", "简州猫", (206, 172, 111)),
    ("02", "苍蓝", "蓝灰短毛猫", (139, 166, 194)),
    ("03", "玄昭", "纯黑短毛猫", (199, 163, 97)),
    ("04", "豆豆", "年老家猫", (192, 158, 127)),
    ("05", "聪聪", "深褐虎斑长毛", (139, 174, 139)),
    ("06", "岸岸", "缅因猫", (155, 177, 195)),
]

SERIF = r"C:\Windows\Fonts\NotoSerifSC-VF.ttf"
SANS = r"C:\Windows\Fonts\msyh.ttc"
SANS_B = r"C:\Windows\Fonts\msyhbd.ttc"
SANS_L = r"C:\Windows\Fonts\msyhl.ttc"


def sf(size, weight="SemiBold"):
    f = ImageFont.truetype(SERIF, size)
    f.set_variation_by_name(weight)
    return f


def tracked(draw, xy, text, font, fill, tracking=1.0):
    x, y = xy
    for c in text:
        draw.text((x, y), c, font=font, fill=fill)
        x += draw.textlength(c, font=font) + tracking


def make_bg():
    yy = np.linspace(0, 1, H)[:, None, None]
    top = np.array([23, 25, 29], dtype=np.float32)[None, None, :]
    bot = np.array([12, 13, 16], dtype=np.float32)[None, None, :]
    arr = np.broadcast_to(top * (1 - yy) + bot * yy, (H, W, 3)).copy()
    y = np.arange(H)[:, None].astype(np.float32)
    x = np.arange(W)[None, :].astype(np.float32)
    glow = np.exp(-(((x - 260) / 700) ** 2 + ((y - 20) / 300) ** 2))[:, :, None] * 0.10
    arr = arr + glow * np.array([206, 172, 111], dtype=np.float32)[None, None, :]
    arr = arr + np.random.default_rng(20261220).normal(0, 1.3, (H, W, 1)).astype(np.float32)
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB")


def main():
    im = make_bg()
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, 6], fill=(34, 36, 41))
    d.rectangle([0, 0, 190, 6], fill=(206, 172, 111))

    tracked(d, (M, 62), "猫猫游记　·　角色设定档案　／　CHARACTER SHEET INDEX", ImageFont.truetype(SANS_L, 24), (164, 157, 143), 1.2)
    d.text((M, 167), "六猫角色设定总览", font=sf(76, "Bold"), fill=(242, 235, 221), anchor="ls")
    d.text((W - M, 118), "六猫 · 六张设定图", font=ImageFont.truetype(SANS, 27), fill=(201, 196, 184), anchor="rs")
    d.text((W - M, 162), "三视图 × 六种自然神态　｜　照片级写实电影定妆照", font=ImageFont.truetype(SANS, 25), fill=(139, 137, 130), anchor="rs")
    d.line([(M, 190), (W - M, 190)], fill=(52, 55, 61), width=2)

    for i, (num, name, tag, accent) in enumerate(ITEMS):
        r, c = divmod(i, 3)
        x = M + c * (TW + GAP)
        y = TOP + r * (TH + CAP_H + ROW_GAP)
        p = OUTDIR / f"{num}_{name}_三视图+表情.png"
        tile = Image.open(p).convert("RGB").resize((TW, TH), Image.LANCZOS)
        im.paste(tile, (x, y))
        d.rectangle([x - 1, y - 1, x + TW, y + TH], outline=(82, 84, 90), width=1)
        d.rectangle([x, y + TH + 14, x + 5, y + TH + 48], fill=accent)
        d.text((x + 22, y + TH + 48), num, font=sf(30, "Medium"), fill=accent, anchor="ls")
        d.text((x + 74, y + TH + 50), name, font=sf(36, "Bold"), fill=(242, 235, 221), anchor="ls")
        d.text((x + TW, y + TH + 49), tag, font=ImageFont.truetype(SANS, 24), fill=(158, 155, 147), anchor="rs")

    fy = H - 44
    d.line([(M, fy - 22), (W - M, fy - 22)], fill=(52, 55, 61), width=2)
    d.text((M, fy + 20), "Seedream 5.5 · 1.5K（1920×1080）· 16:9 · 每张 4 积分 · 共生成 26 张 / 104 积分", font=ImageFont.truetype(SANS, 22), fill=(127, 125, 118), anchor="ls")
    d.text((W - M, fy + 20), "原始设定图 6 张已随文件夹归档", font=ImageFont.truetype(SANS, 22), fill=(127, 125, 118), anchor="rs")

    out = ROOT / "00_角色设定总览.jpg"
    im.save(out, "JPEG", quality=93, subsampling=0, optimize=True)
    print(out, im.size, out.stat().st_size)


if __name__ == "__main__":
    main()
