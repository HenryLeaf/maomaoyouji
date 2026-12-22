# -*- coding: utf-8 -*-
"""生成 archive manifest (CSV) and checksums for the six-cat character sheet batch."""
from pathlib import Path
import csv
import hashlib

ROOT = Path(r"F:\猫猫世界漫游\猫猫世界角色设定图_AI生成_20261220")
OUT = ROOT / "成图"
PLATES = OUT / "底片"

NAMES = {1: "三更", 2: "苍蓝", 3: "玄昭", 4: "豆豆", 5: "聪聪", 6: "岸岸"}
REFS = {1: "01_三更_世界书原图.png", 2: "02_苍蓝_世界书原图.png", 3: "03_玄昭_世界书原图.png",
        4: "04_豆豆_世界书原图.png", 5: "05_聪聪_世界书原图.png", 6: "06_岸岸_世界书原图.png"}

# (key, character, kind, status, note)
PLATE_ROWS = [
    ("01_三更_v1", "三更", "单图三视图+表情 v1", "FAIL", "插画/厚涂概念稿质感、拟人表情（早期尝试，不符合写实红线）"),
    ("01_三更_v3", "三更", "单图三视图+表情 v3", "FAIL", "已转写实，但左下出现巨大头像，版式不合要求"),
    ("01_三更_v4", "三更", "单图三视图+表情 v4", "FAIL", "已转写实，但只出三视图+5表情，缺一格"),
    ("01_三更_三视图_v5", "三更", "三视图 v5", "采用", "写实；正面/正侧面/背面，白胸白爪、灰褐虎斑、旧灰麻布披挂、木胎麻布鞘一尺剑"),
    ("01_三更_表情_v5", "三更", "表情 v5", "采用", "写实；放松/好奇/警觉/专注/困倦/轻嗅，真实猫自然神态"),
    ("02_苍蓝_v1", "苍蓝", "单图三视图+表情 v1", "FAIL", "插画/厚涂概念稿质感、拟人表情（早期尝试，不符合写实红线）"),
    ("02_苍蓝_三视图_v5", "苍蓝", "三视图 v5", "采用", "写实；蓝灰短毛、冷绿眼、耳尖旧疤、深靛蓝旧麻披挂、短剑「猫影」、蓝色爪印"),
    ("02_苍蓝_表情_v5", "苍蓝", "表情 v5", "采用", "写实；六种真实猫自然神态"),
    ("03_玄昭_v1", "玄昭", "单图三视图+表情 v1", "FAIL", "插画/厚涂概念稿质感、拟人表情（早期尝试，不符合写实红线）"),
    ("03_玄昭_v2", "玄昭", "单图三视图+表情 v2", "FAIL", "仍未达照片级写实红线（插画/拟人感）"),
    ("03_玄昭_三视图_v5", "玄昭", "三视图 v5", "FAIL", "正面坐、侧面与背面站立，三视图姿态不统一"),
    ("03_玄昭_三视图_v6", "玄昭", "三视图 v6", "采用", "三幅统一端坐；纯黑短毛、金色眼睛、玄黑缎面蝉翼纹披挂、黑金冠、铜蝉扣、青玉璧"),
    ("03_玄昭_表情_v5", "玄昭", "表情 v5", "采用", "写实；六种真实猫自然神态"),
    ("04_豆豆_v1", "豆豆", "单图三视图+表情 v1", "FAIL", "插画/厚涂概念稿质感、拟人表情（早期尝试，不符合写实红线）"),
    ("04_豆豆_三视图_v5", "豆豆", "三视图 v5", "采用", "写实；年老家猫、花白夹灰黄、半闭眼、粗麻旧披挂两块补丁、不佩剑"),
    ("04_豆豆_表情_v5", "豆豆", "表情 v5", "采用", "写实；六种真实猫自然神态"),
    ("05_聪聪_v1", "聪聪", "单图三视图+表情 v1", "FAIL", "插画/厚涂概念稿质感、拟人表情（早期尝试，不符合写实红线）"),
    ("05_聪聪_三视图_v5", "聪聪", "三视图 v5", "FAIL", "毛量偏短，不符合作者更正「聪聪毛较长／长毛」"),
    ("05_聪聪_三视图_v6", "聪聪", "三视图 v6", "采用", "按作者口径改长毛：中长毛、脸颊颈侧毛领、尾蓬松；白下巴白前爪、墨绿旧麻披挂、腰侧竹简"),
    ("05_聪聪_表情_v5", "聪聪", "表情 v5", "FAIL", "毛量偏短，不符合作者更正「聪聪毛较长／长毛」"),
    ("05_聪聪_表情_v6", "聪聪", "表情 v6", "FAIL", "已改长毛，但上排左耳尖被画面裁切"),
    ("05_聪聪_表情_v7", "聪聪", "表情 v7", "采用", "长毛；头顶留白、双耳完整；六种真实猫自然神态"),
    ("06_岸岸_v1", "岸岸", "单图三视图+表情 v1", "FAIL", "插画/厚涂概念稿质感、拟人表情（早期尝试，不符合写实红线）"),
    ("06_岸岸_v2", "岸岸", "单图三视图+表情 v2", "FAIL", "仍未达照片级写实红线（插画/拟人感）"),
    ("06_岸岸_三视图_v5", "岸岸", "三视图 v5", "采用", "写实；缅因猫银灰长毛虎斑、金色眼、蓬松鬃毛、粗大尾、素灰蓝宽披挂、胸前交叉麻绳"),
    ("06_岸岸_表情_v5", "岸岸", "表情 v5", "采用", "写实；六种真实猫自然神态"),
]

FINAL = [
    ("01", "三更", "01_三更_三视图+表情.png", "01_三更_三视图_v5.png", "01_三更_表情_v5.png", "简州猫（作者口径；体型外观依世界书原图，不作调整）"),
    ("02", "苍蓝", "02_苍蓝_三视图+表情.png", "02_苍蓝_三视图_v5.png", "02_苍蓝_表情_v5.png", ""),
    ("03", "玄昭", "03_玄昭_三视图+表情.png", "03_玄昭_三视图_v6.png", "03_玄昭_表情_v5.png", "三视图 v6 三幅统一端坐"),
    ("04", "豆豆", "04_豆豆_三视图+表情.png", "04_豆豆_三视图_v5.png", "04_豆豆_表情_v5.png", ""),
    ("05", "聪聪", "05_聪聪_三视图+表情.png", "05_聪聪_三视图_v6.png", "05_聪聪_表情_v7.png", "长毛更正版；已弃用短毛 v5 与裁耳 v6 表情"),
    ("06", "岸岸", "06_岸岸_三视图+表情.png", "06_岸岸_三视图_v5.png", "06_岸岸_表情_v5.png", ""),
]


def sha(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def rel(p):
    return str(Path(p).relative_to(ROOT))


def main():
    # 1) full archive sheet
    with open(ROOT / "归档清单.csv", "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(["记录类型", "编号", "角色", "名称/版本", "相对路径", "结论", "说明", "模型/通道", "规格", "张数", "单张积分", "积分小计", "提示词/回执", "SHA256"])
        for num, name, fn, three, expr, note in FINAL:
            p = OUT / fn
            w.writerow(["最终成图", num, name, "定稿·一图含三视图+六表情", rel(p), "PASS",
                        f"上：三视图；下：六种自然神态。底片：{three} + {expr}。{note}",
                        "本地 Pillow 合成（底片 Seedream 5.5）", "1920×2664 PNG", 1, 0, 0, "scripts\\make_final_sheets.py", sha(p)])
        for key, name, kind, status, note in PLATE_ROWS:
            num = key[:2]
            if status == "采用":
                p = PLATES / (key + ".png")
            else:
                base, ver = key.rsplit("_", 1)
                fail_name = (f"{base}_三视图+表情_{ver}.png" if ("三视图" not in base and "表情" not in base) else key + ".png")
                p = ROOT / "废图" / fail_name
            prompt_rel = f"prompts\\{key.rsplit('_', 1)[0]}.txt" if key.endswith("_v1") else f"prompts\\{key}.txt"
            w.writerow(["采用底片" if status == "采用" else "废片", num, name, kind, rel(p), status, note,
                        "dreamina-canvas CLI · Seedream 5.5 · i2i", "1920×1080（1.5K）· 16:9", 1, 4, 4,
                        f"{prompt_rel}；receipts\\{key}_*", sha(p)])
        for k, fn in REFS.items():
            num = f"{k:02d}"
            p = ROOT / "原图" / "世界书原图" / fn
            w.writerow(["原始参考", num, NAMES[int(num)], "《猫猫游记》世界书内嵌原图", rel(p), "已归档", "原始参考图，未改动；同时保留三更风物志原图 7 张与 _七图总览", "—", "—", "—", "—", "—", "—", sha(p)])
        # overview
        p = ROOT / "00_角色设定总览.jpg"
        w.writerow(["总览图", "00", "全部", "六猫角色设定总览", rel(p), "PASS", "六张定稿缩略图；1920×2088 JPG", "本地 Pillow 合成", "1920×2088 JPG", 1, 0, 0, "scripts\\make_overview.py", sha(p)])
        # summary
        w.writerow(["汇总", "—", "全部", "账目", "—", "—", "生成 26 张×4 积分=104；采用底片 12 张；废片 14 张；最终合成 6 张（0 积分）；生成张数≠交付张数", "dreamina-canvas CLI · Seedream 5.5", "1.5K 1920×1080 · 16:9", 26, 4, 104, "receipts\\", "—"])
        w.writerow(["汇总", "—", "全部", "账号积分", "—", "—", "生成前 357 → 交付复核 253（实扣 104）；剩余 253 未再消费", "—", "—", "—", "—", "—", "auth account --format json", "—"])
        w.writerow(["口径", "01", "三更", "品种", "—", "—", "作者改为「简州猫」，体型和外观不作调整，以世界书原图为准；世界书正文尚未改，须原文→改后逐字获批后才能落盘", "—", "—", "—", "—", "—", "mm", "—"])
        w.writerow(["口径", "05", "聪聪", "毛长", "—", "—", "作者更正：按原图看毛较长，用「长毛」；世界书文字「短毛」不作准；已用 v6 三视图 + v7 表情定稿", "—", "—", "—", "—", "—", "mm", "—"])

    # 2) generation attempts (26 rows) only
    with open(ROOT / "生成流水_26次.csv", "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(["序号", "角色", "版本", "结论", "积分", "原因/说明", "文件", "提示词", "回执前缀"])
        for i, (key, name, kind, status, note) in enumerate(PLATE_ROWS, 1):
            if status == "采用":
                p = PLATES / (key + ".png")
            else:
                base, ver = key.rsplit("_", 1)
                fail_name = (f"{base}_三视图+表情_{ver}.png" if ("三视图" not in base and "表情" not in base) else key + ".png")
                p = ROOT / "废图" / fail_name
            prompt_rel = f"prompts\\{key.rsplit('_', 1)[0]}.txt" if key.endswith("_v1") else f"prompts\\{key}.txt"
            w.writerow([i, name, kind, status, 4, note, rel(p), prompt_rel, f"receipts\\{key}_"])

    # 3) final checksums
    lines = []
    for p in sorted(list(OUT.glob("*.png")) + [ROOT / "00_角色设定总览.jpg"]):
        lines.append(f"{sha(p)}  {rel(p)}")
    (ROOT / "SHA256SUMS.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print("manifest rows =", len(PLATE_ROWS), "final =", len(FINAL))


if __name__ == "__main__":
    main()
