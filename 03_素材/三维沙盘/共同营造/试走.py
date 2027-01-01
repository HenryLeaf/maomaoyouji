"""Chromium 离线试走。输出路径由调用者指定，成品只读。"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,shutil
root=Path(__file__).resolve().parents[1]
dest=Path(sys.argv[1])
dest.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--enable-unsafe-swiftshader','--disable-dev-shm-usage']+(['--disable-webgl'] if '--lite' in sys.argv else []))
    towns=[p.parent/(p.parent.name+'.html') for p in root.glob('*/build.mjs')]
    for html in sorted([*towns,*root.glob('云山州/*/*沙盘.html')]):
        name=html.parent.name
        errors=[]
        page=browser.new_page(viewport={'width':800,'height':540})
        page.context.set_offline(True)
        page.on('pageerror',lambda e:(errors.append(str(e)),print(name,str(e),flush=True)))
        page.set_default_timeout(180000)
        page.set_content(html.read_text(),wait_until='domcontentloaded')
        page.wait_for_selector('#south')
        page.wait_for_selector('#loading, #boot',state='hidden')
        page.wait_for_timeout(650)
        page.screenshot(path=dest/(name+'-横.jpg'))
        page.set_viewport_size({'width':390,'height':844})
        page.wait_for_timeout(500)
        page.screenshot(path=dest/(name+'-竖.jpg'))
        assert page.evaluate('document.body.scrollWidth<=innerWidth')
        def button(title):
            page.locator('#south').get_by_role('button',name=title,exact=True).evaluate('b=>b.click()')
        button('行囊')
        button('记下此处')
        button('行囊')
        button('回到此处')
        button('净览')
        assert page.evaluate("document.body.classList.contains('clean')")
        page.keyboard.press('h')
        assert page.evaluate("!document.body.classList.contains('clean')")
        page.keyboard.press('Home')
        page.wait_for_timeout(350)
        page.close()
        print(name,errors or 'OK',flush=True)
        if errors:raise RuntimeError(errors)
    browser.close()
