"""离线切景和键鼠复走。使用系统 Chromium 和开发机 Playwright，不装入成品。"""
from pathlib import Path
import argparse,shutil
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser()
p.add_argument('dest',type=Path)
p.add_argument('--gpu',action='store_true')
p.add_argument('--only',type=int,nargs='+',default=[1,3,5,8,10,14,16,19,20])
args=p.parse_args()
args.dest.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--enable-unsafe-swiftshader']+([] if args.gpu else ['--disable-webgl']))
    page=browser.new_page(viewport={'width':1060,'height':656})
    page.set_default_timeout(180000)
    page.context.set_offline(True)
    err=[]
    page.on('pageerror',lambda e:err.append(str(e)))
    page.on('console',lambda m:err.append(m.text) if m.type=='error' else None)
    page.set_content(Path(__file__).with_name('枕窗城.html').read_text(),wait_until='domcontentloaded')
    page.wait_for_selector('#label')
    def choose(menu,key):
        page.evaluate("(args)=>{document.getElementById(args[0]).click();document.querySelectorAll('#sheet section button')[args[1]].click()}",[menu,key])
    def photo(name):
        page.evaluate("()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok(1))))")
        assert not err,err
        page.screenshot(path=args.dest/(str(name)+'.jpg'),quality=91)
        print(name,flush=True)
    for i in args.only:
        choose('label',i-1)
        photo(i)
    choose('label',18)
    for i in [2,4,3,1]:
        choose('weather',i)
        photo('time'+str(i))
    choose('label',4)
    page.keyboard.press('g')
    page.keyboard.down('w')
    page.wait_for_timeout(600)
    page.keyboard.up('w')
    page.keyboard.press('g')
    photo('walk')
    page.keyboard.press('Home')
    page.set_viewport_size({'width':390,'height':844})
    assert page.evaluate("document.body.scrollWidth<=innerWidth")
    photo('phone')
    assert not err,err
    browser.close()
