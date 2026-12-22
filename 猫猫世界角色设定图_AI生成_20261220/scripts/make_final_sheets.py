# -*- coding: utf-8 -*-
"""把六只猫各自的「三视图底片 + 六表情底片」合成为一张角色设定图。
只做本地排版：不调用任何生图模型、不消耗积分；平台 AI 标识原样保留在底片内。
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(r"F:\猫猫世界漫游\猫猫世界角色设定图_AI生成_20261220")
SRC = ROOT / "成图" / "底片"
OUT = ROOT / "成图"

W, H = 1920, 2664
M = 56
CONTENT_W = W - 2 * M
IMG_W = CONTENT_W
IMG_H = round(IMG_W * 1080 / 1920)
Y_IMG1 = 358
Y_IMG2 = 1470

FONTDIR = Path(r"C:\Windows\Fonts")
SERIF = str(FONTDIR / "NotoSerifSC-VF.ttf")
SANS = str(FONTDIR / "msyh.ttc")
SANS_BOLD = str(FONTDIR / "msyhbd.ttc")
SANS_LIGHT = str(FONTDIR / "msyhl.ttc")

BG_TOP = (23, 25, 29)
BG_BOTTOM = (13, 14, 17)
CREAM = (242, 235, 221)
BODY = (190, 185, 173)
DIM = (139, 137, 130)
LINE = (52, 55, 61)

CHARS = [
    dict(num="01", name="三更", tag="简州猫", accent=(206, 172, 111),
         desc="简州猫（体型外观依世界书原图，不作调整）· 灰褐虎斑 · 白胸白爪 · 旧灰麻布披挂 · 木胎麻布鞘一尺剑",
         three="01_三更_三视图_v5.png", expr="01_三更_表情_v5.png"),
    dict(num="02", name="苍蓝", tag="蓝灰短毛猫", accent=(139, 166, 194),
         desc="蓝灰短毛 · 银尖 · 冷绿眼 · 瘦长精悍 · 耳尖旧疤 · 深靛蓝旧麻披挂 · 短剑「猫影」· 蓝色爪印",
         three="02_苍蓝_三视图_v5.png", expr="02_苍蓝_表情_v5.png"),
    dict(num="03", name="玄昭", tag="纯黑短毛猫", accent=(199, 163, 97),
         desc="纯黑短毛 · 金色眼睛 · 玄黑缎面披挂 · 暗金蝉翼纹 · 黑金冠 · 铜蝉扣 · 青玉璧 · 不佩剑",
         three="03_玄昭_三视图_v6.png", expr="03_玄昭_表情_v5.png"),
    dict(num="04", name="豆豆", tag="年老家猫", accent=(192, 158, 127),
         desc="花白夹灰黄 · 白嘴圈 · 眼半睁半闭 · 粗麻旧披挂 · 两块补丁 · 颈上无饰物 · 不佩剑",
         three="04_豆豆_三视图_v5.png", expr="04_豆豆_表情_v5.png"),
    dict(num="05", name="聪聪", tag="深褐虎斑长毛", accent=(139, 174, 139),
         desc="中年公猫 · 深褐虎斑长毛 · 蓬松脸颊与颈毛 · 琥珀眼 · 白下巴白前爪 · 墨绿旧麻披挂 · 腰侧竹简",
         three="05_聪聪_三视图_v6.png", expr="05_聪聪_表情_v7.png"),
    dict(num="06", name="岸岸", tag="缅因猫", accent=(155, 177, 195),
         desc="银灰长毛虎斑 · 金色眼睛 · 蓬松鬃毛 · 耳尖簇毛 · 粗大尾 · 素灰蓝宽披挂 · 胸前交叉麻绳",
         three="06_岸岸_三视图_v5.png", expr="06_岸岸_表情_v5.png"),
]

_font_cache = {}


def serif(size, weight="SemiBold"):
    key = (SERIF, size, weight)
    if key not in _font_cache:
        f = ImageFont.truetype(SERIF, size)
        f.set_variation_by_name(weight)
        _font_cache[key] = f
    return _font_cache[key]


def sans(size, bold=False, light=False):
    path = SANS_BOLD if bold else (SANS_LIGHT if light else SANS)
    key = (path, size)
    if key not in _font_cache:
        _font_cache[key] = ImageFont.truetype(path, size)
    return _font_cache[key]


def make_background(accent):
    yy = np.linspace(0.0, 1.0, H)[:, None, None]
    top = np.array(BG_TOP, dtype=np.float32)[None, None, :]
    bot = np.array(BG_BOTTOM, dtype=np.float32)[None, None, :]
    arr = top * (1 - yy) + bot * yy
    arr = np.broadcast_to(arr, (H, W, 3)).copy()
    # 左上角一层克制的角色色氛围光，帮助每张表有性格又不抢图。
    y = np.arange(H)[:, None].astype(np.float32)
    x = np.arange(W)[None, :].astype(np.float32)
    glow = np.exp(-(((x - 120) / 700) ** 2 + ((y - 60) / 360) ** 2))
    glow = glow[:, :, None] * 0.10
    arr = arr + glow * np.array(accent, dtype=np.float32)[None, None, :]
    rng = np.random.default_rng(20261220)
    arr = arr + rng.normal(0, 1.4, (H, W, 1)).astype(np.float32)
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB")


def tracked(draw, xy, text, font, fill, tracking=0, anchor="ls"):
    """逐字绘制带字距的文字。tracking>0 时 anchor 只支持 'ls'。"""
    if tracking == 0:
        draw.text(xy, text, font=font, fill=fill, anchor=anchor)
        return draw.textlength(text, font=font)
    x, y = xy
    total = sum(draw.textlength(c, font=font) for c in text) + tracking * (len(text) - 1)
    if anchor[0] == "r":
        x -= total
    elif anchor[0] == "m":
        x -= total / 2
    for c in text:
        draw.text((x, y), c, font=font, fill=fill, anchor="ls")
        x += draw.textlength(c, font=font) + tracking
    return total


def rounded_label(draw, x, y, text, font, accent, pad_x=20, h=46):
    tw = draw.textlength(text, font=font)
    bw = int(tw + 2 * pad_x)
    draw.rounded_rectangle([x, y, x + bw, y + h], radius=h // 2, fill=accent)
    draw.text((x + bw / 2, y + h / 2 + 1), text, font=font, fill=(18, 20, 23), anchor="mm")
    return bw


def build(ch):
    accent = ch["accent"]
    im = make_background(accent)
    d = ImageDraw.Draw(im)
    x0 = M
    x1 = W - M

    # 顶部细色条
    d.rectangle([0, 0, W, 6], fill=(34, 36, 41))
    d.rectangle([0, 0, 190, 6], fill=accent)

    # 页眉小字
    tracked(d, (x0, 58), "猫猫游记　·　角色设定图　／　CHARACTER SHEET", sans(24, light=True), (164, 157, 143), tracking=1.2)
    tracked(d, (x1, 58), "照片级写实电影定妆照", sans(26), CREAM, tracking=1.2, anchor="rs")

    # 角色编号 + 姓名
    d.text((x0, 197), ch["num"], font=serif(68, "Medium"), fill=accent, anchor="ls")
    d.line([(x0 + 103, 121), (x0 + 103, 190)], fill=(86, 85, 80), width=2)
    d.text((x0 + 128, 194), ch["name"], font=serif(108, "Bold"), fill=CREAM, anchor="ls")
    name_w = d.textlength(ch["name"], font=serif(108, "Bold"))
    chip_x = int(x0 + 128 + name_w + 28)
    rounded_label(d, chip_x, 121, ch["tag"], sans(27, bold=True), accent, pad_x=20, h=48)

    # 右上技术信息
    d.text((x1, 125), "Seedream 5.5　·　1.5K　·　16:9", font=sans(27), fill=(201, 196, 184), anchor="rs")
    d.text((x1, 168), "35mm 胶片颗粒　·　低饱和自然光", font=sans(23), fill=(140, 139, 132), anchor="rs")

    # 身份/外形一行
    d.text((x0, 261), ch["desc"], font=sans(27), fill=BODY, anchor="ls")

    # 分隔线
    d.line([(x0, 290), (x1, 290)], fill=LINE, width=2)
    d.rectangle([x0, 288, x0 + 96, 293], fill=accent)

    # ---- 三视图 ----
    tag = "三视图"
    f_tag = sans(28, bold=True)
    rounded_label(d, x0, 319, tag, f_tag, accent, pad_x=22, h=46)
    tracked(d, (x1, 351), "左起：正面　／　正侧面　／　背面", sans(27), (217, 211, 198), anchor="rs")

    im1 = Image.open(SRC / ch["three"]).convert("RGB")
    if im1.size != (1920, 1080):
        raise RuntimeError(f"unexpected source size {im1.size}: {ch['three']}")
    im1 = im1.resize((IMG_W, IMG_H), Image.LANCZOS)
    im.paste(im1, (M, Y_IMG1))
    d.rectangle([M - 1, Y_IMG1 - 1, M + IMG_W, Y_IMG1 + IMG_H], outline=(80, 82, 88), width=1)

    # ---- 六种自然神态 ----
    y_label2 = Y_IMG2 - 49
    rounded_label(d, x0, y_label2, "自然神态", f_tag, accent, pad_x=22, h=46)
    tracked(d, (x1, y_label2 + 32), "上排左起：放松 · 好奇 · 警觉　　｜　　下排左起：专注 · 困倦 · 轻嗅",
            sans(26), (217, 211, 198), anchor="rs")

    im2 = Image.open(SRC / ch["expr"]).convert("RGB")
    if im2.size != (1920, 1080):
        raise RuntimeError(f"unexpected source size {im2.size}: {ch['expr']}")
    if ch.get("expr_crop"):
        im2 = im2.crop(ch["expr_crop"])
    im2 = im2.resize((IMG_W, IMG_H), Image.LANCZOS)
    im.paste(im2, (M, Y_IMG2))
    d.rectangle([M - 1, Y_IMG2 - 1, M + IMG_W, Y_IMG2 + IMG_H], outline=(80, 82, 88), width=1)

    # ---- 页脚 ----
    y_line = Y_IMG2 + IMG_H + 28
    d.line([(x0, y_line), (x1, y_line)], fill=LINE, width=2)
    d.text((x0, y_line + 48), "真实猫 · 真实毛发与眼神 · 自然光 · 照片级写实", font=sans(25), fill=(159, 154, 143), anchor="ls")
    d.text((x1, y_line + 48), "AI 生成图 · 保留平台 AI 标识 · 写实演绎非原图描摹", font=sans(23), fill=(130, 128, 121), anchor="rs")
    d.text((x0, y_line + 88), "猫猫世界 · 角色设定档案", font=sans(22, light=True), fill=(103, 101, 95), anchor="ls")
    d.text((x1, y_line + 88), "三视图与六表情底片各 1 张 · 本页为本地合成", font=sans(22, light=True), fill=(103, 101, 95), anchor="rs")

    filename = f"{ch['num']}_{ch['name']}_三视图+表情.png"
    out = OUT / filename
    im.save(out, "PNG", optimize=True, compress_level=7)
    return out


if __name__ == "__main__":
    for c in CHARS:
        p = build(c)
        print(p.name, p.stat().st_size)
