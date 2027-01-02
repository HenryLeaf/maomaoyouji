"""黑盒复走。只读离线交付件，不需要应用提供测试接口。"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import argparse
import hashlib
import json
import shutil

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("dest", type=Path)
parser.add_argument("--html", type=Path, default=Path(__file__).with_name("长夏州.html"))
parser.add_argument("--webgl", action="store_true")
args = parser.parse_args()
output = args.dest
output.mkdir(exist_ok=True, parents=True)
errors = []
steps = []


def inspect(label):
    with page.expect_download() as download:
        page.locator('#south').get_by_text('保存勘景数据', exact=True).evaluate('b=>b.click()')
    data = json.loads(download.value.path().read_text())
    steps.append([label, data])
    print(label, data['sky'], [round(n, 3) for n in data['eye']], flush=True)
    return data


def visit(index):
    page.locator('#list button').nth(index).evaluate("b=>b.click()")


def walk_to_sill():
    page.keyboard.down('w')
    try:
        for j in range(7):
            page.wait_for_timeout(720)
            pose = inspect('途中')
            x, y, z = pose['eye']
            assert x < 959 and 1849 < z < 1851 and y < 1.355
            if y > 1.35:
                return pose
        raise AssertionError('未走上窗板')
    finally:
        page.keyboard.up('w')


if __name__ == '__main__':
    print(hashlib.sha256(args.html.read_bytes()).hexdigest())
    with sync_playwright() as pw:
        flags = ['--disable-dev-shm-usage', '--enable-unsafe-swiftshader' if args.webgl else '--disable-webgl']
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=flags)
        page = browser.new_page(viewport={'width': 620, 'height': 395}, has_touch=True)
        page.set_default_timeout(120000)
        page.context.set_offline(True)
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.set_content(args.html.read_text(), wait_until='domcontentloaded')
        page.keyboard.press('p')
        visit(5)
        page.keyboard.press('g')
        assert inspect('落地')['eye'][1] < 1.05
        page.tap('#light')
        assert page.locator('#mode').get_attribute('aria-pressed') == 'true'
        at = walk_to_sill()
        assert at['sky'] == 2 and at['eye'][0] >= 958.44
        page.screenshot(path=output/'上窗.jpg')
        page.tap('#turn')
        page.keyboard.down('w')
        for i in range(10):
            page.wait_for_timeout(650)
            back = inspect('退回')
            if back['eye'][0] < 956.34:
                break
        page.keyboard.up('w')
        assert back['eye'][0] < 956.34 and abs(back['eye'][1] - .87) < .02
        page.screenshot(path=output/'出门.jpg')
        for n in [7, 4, 18, 12, 5]:
            visit(n)
            assert inspect('转场')['sky'] == 2
        page.set_viewport_size({'width': 390, 'height': 844})
        assert page.locator('#mode').get_attribute('aria-pressed') == 'true'
        page.tap('#mode')
        assert page.locator('#mode').get_attribute('aria-pressed') == 'false'
        page.tap('#mode')
        assert page.locator('#mode').get_attribute('aria-pressed') == 'true'
        assert page.evaluate('document.body.scrollWidth<=innerWidth')
        page.keyboard.press('h')
        page.keyboard.press('h')
        assert page.locator('#mode').get_attribute('aria-pressed') == 'true'
        page.screenshot(path=output/'手机.jpg')
        page.tap('#light')
        assert inspect('手动入夜')['sky'] == 3
        page.keyboard.press('Home')
        assert inspect('复位')['sky'] == 3
        # 14-01。按原小屏行程复现，净览以外也保留菜单，核真实相机位置。
        page.set_viewport_size({'width': 560, 'height': 340})
        page.tap('#light')
        visit(42)
        page.wait_for_timeout(900)
        def drag_window(dx, dy):
            page.mouse.move(275, 155)
            page.mouse.down()
            page.mouse.move(275 + dx, 155 + dy, steps=3)
            page.mouse.up()
            page.wait_for_timeout(1400)
            pose = inspect('临汊窗内')
            x, y, z = pose['eye']
            assert pose['site'] == 42 and pose['sky'] == 0
            assert -38.85 < x < -36.98 and 1.09 < y < 1.45 and .16 < z < 2.24, pose
            return z
        left = drag_window(-160, 54)
        page.screenshot(path=output/'临汊窗.jpg')
        right = drag_window(260, -75)
        assert left > 1.4 and right < 1.3, (left, right)
        visit(26)
        wide = inspect('回到六汊')
        assert wide['eye'][1] > 5
        assert not errors, errors
        browser.close()
    (output/'机位.json').write_text(json.dumps(steps, ensure_ascii=False, indent=2))
