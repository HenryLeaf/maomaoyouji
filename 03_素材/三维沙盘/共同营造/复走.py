"""用发布 HTML 复查五处歇脚点。请求只由本地文件响应，不启动服务器。"""
from pathlib import Path
import argparse
import json
import shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
towns = ['猫冬城', '迟城', '两江城', '衔蝉城', '山下镇']


def revisit(browser, town, dest):
    path = (next(root.glob('云山州/*/*沙盘.html')) if town == '山下镇'
            else root / town / (town + '.html'))
    page = browser.new_page(viewport={'width': 680, 'height': 430})
    page.set_default_timeout(180000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route('**/*', lambda route: route.fulfill(body=path.read_bytes(),
               content_type='text/html; charset=utf-8'))
    page.goto('http://localhost/map.html' + ('#home-81-3' if town == '迟城' else ''),
              wait_until='domcontentloaded')
    page.wait_for_selector('#south')
    page.wait_for_selector('#loading,#boot', state='hidden')

    def bag(btn):
        page.evaluate("""s=>{
          const root=document.querySelector('#south').shadowRoot
          const click=name=>Array.from(root.querySelectorAll('button')).find(b=>b.textContent===name).click()
          click('行囊');click(s)
        }""", btn)

    def now():
        with page.expect_download() as download:
            bag('保存勘景数据')
        return json.loads(download.value.path().read_text(encoding='utf-8'))

    if town == '猫冬城':
        page.evaluate("()=>{for(let i=0;i<6;i++)document.querySelector('#next').click()}")
    bag('记下此处')
    first = now()
    if town == '猫冬城':
        assert first['site'] == '州城43'
    if town == '迟城':
        assert first['site'] == 'home-81-3'
    page.screenshot(path=dest / (town + '-离开前.jpg'))
    if town == '迟城':
        page.evaluate("location.hash='#6'")
        page.wait_for_function("document.querySelector('#title').textContent.includes('碎太阳')")
    elif town == '山下镇':
        page.keyboard.press('1')
    else:
        page.keyboard.press('ArrowRight')
    if town == '猫冬城':
        page.evaluate("document.querySelectorAll('#seasons button')[1].click()")
    away = now()
    assert away['site'] != first['site'], (town, away)
    bag('回到此处')
    back = now()
    assert first['site'] == back['site'] and first['projection'] == back['projection']
    assert back['sky'] == away['sky'], (town, back['sky'], away['sky'])
    for key in ['eye', 'target']:
        assert max(abs(i-j) for i,j in zip(first[key], back[key])) < 1e-5, (town, key)
    page.screenshot(path=dest / (town + '-重返.jpg'))
    page.keyboard.press('m')
    page.keyboard.press('p')
    page.keyboard.press('p')
    page.wait_for_timeout(300)
    page.close()
    assert not errors, (town, errors)
    print(town, first['site'], away['site'], back['site'], back['sky'], flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('dest', type=Path)
    parser.add_argument('--only', nargs='+', choices=towns)
    parser.add_argument('--lite', action='store_true')
    args = parser.parse_args()
    args.dest.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        flags = ['--disable-dev-shm-usage', '--disable-webgl' if args.lite else '--enable-unsafe-swiftshader']
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=flags)
        for town in args.only or towns:
            revisit(browser, town, args.dest)
        browser.close()
