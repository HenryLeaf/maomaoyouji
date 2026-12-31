"""从地图数据生成单文件编辑器。加 --images 可重绘仓库中的图版。"""
import argparse
import json
import shutil
from pathlib import Path

SOURCE = Path(__file__).resolve().parent
ROOT = SOURCE.parent
DATA = ROOT / "数据" / "地图数据.json"
HTML = ROOT / "世界舆图.html"


def build():
    data = json.loads(DATA.read_text(encoding="utf-8"))
    if data.get("format") != "mm-atlas-1":
        raise ValueError("请使用世界舆图导出的 JSON")
    seed = json.dumps(data, ensure_ascii=False, indent=2).replace("<", r"\u003c")
    template = (SOURCE / "模板.html").read_text(encoding="utf-8")
    script = (SOURCE / "编辑器.js").read_text(encoding="utf-8")
    html = template.replace("%%JS%%", script).replace("%%SEED%%", seed)
    HTML.write_text(html, encoding="utf-8")
    return html


def render(html):
    from playwright.sync_api import sync_playwright

    images = ROOT / "图版"
    images.mkdir(exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
        page = browser.new_page(viewport={"width": 1104, "height": 654}, device_scale_factor=2)
        page.set_content(html)
        page.evaluate("check(D); document.fonts.ready")
        for ext in ("svg", "png"):
            page.locator('[data-act="save"]').click()
            with page.expect_download() as export:
                page.locator(f'[data-act="{ext}"]').click()
            export.value.save_as(images / f"世界舆图.{ext}")

        # 用独立页面取景，以免上一张局部图隐藏的地物影响下一张。
        for script, name, width, height in (
            ("下游图.js", "长须江下游.png", 1104, 654),
            ("北地图.js", "北地山口.png", 1398, 582),
        ):
            inset = browser.new_page(viewport={"width": width, "height": height}, device_scale_factor=2)
            inset.set_content(html)
            inset.evaluate((SOURCE / script).read_text(encoding="utf-8"))
            inset.evaluate("document.fonts.ready")
            inset.screenshot(path=images / name)
            inset.close()
        browser.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--images", action="store_true", help="同时导出全图、北地图和下游图")
    args = parser.parse_args()
    html = build()
    if args.images:
        render(html)
