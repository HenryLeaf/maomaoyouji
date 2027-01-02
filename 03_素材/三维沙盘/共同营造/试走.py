"""Chromium 离线试走。输出路径由调用者指定，成品只读。"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil
root=Path(__file__).resolve().parents[1]
import argparse
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('dest',type=Path)
parser.add_argument('--lite',action='store_true')
parser.add_argument('--only',nargs='+')
args=parser.parse_args()
dest=args.dest
dest.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--enable-unsafe-swiftshader','--disable-dev-shm-usage']+(['--disable-webgl'] if args.lite else []))
    towns=[p.parent/(p.parent.name+'.html') for p in root.glob('*/build.mjs')]
    targets={h.parent.name:h for h in towns}
    targets['山下镇']=next(root.glob('云山州/*/*沙盘.html'))
    for key in args.only or sorted(targets):
        if key not in targets:parser.error('未知地点 '+key)
        html=targets[key]
        if not html.exists():
            if args.only:parser.error(key+" 仅有源码，无成品可试走")
            print(key,"仅有源码，未试走")
            continue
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
        if (html.parent/'地方.json').exists():
            # Exclude buttons. A change to the label alone must fail.
            area=dict(x=25,y=95,width=750,height=350)
            before=page.screenshot(clip=area)
            if page.locator('#places').count():
                page.locator('#places').get_by_role('button',name='听雨').click()
            else:page.locator('body > button').filter(has_text='换天').click()
            page.wait_for_timeout(750)
            assert before!=page.screenshot(clip=area),'天气仅改变了标签'
            page.screenshot(path=dest/(name+'-雨.jpg'))
            page.keyboard.press('g')
            page.keyboard.down('w')
            page.wait_for_timeout(350)
            page.keyboard.up('w')
            page.keyboard.press('g')
            for title in ['舆图','风物录']:
                page.locator('#south').get_by_role('button',name=title,exact=True).click()
                page.wait_for_timeout(3550)
                page.screenshot(path=dest/(name+'-'+title+'.jpg'))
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
