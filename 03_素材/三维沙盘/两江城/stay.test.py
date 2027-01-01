"""可选。用 Python Playwright 和 Chromium 离线检查手机窄屏、歇脚、时辰、归家和步行。"""
from playwright.sync_api import sync_playwright
from pathlib import Path
from shutil import which
import sys
html=(Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).with_name('两江城.html')).read_bytes()
city='http://127.0.0.1/city.html'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=which('chromium'),headless=True,args=['--disable-webgl','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':375,'height':740},offline=True)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.route(city,lambda r:r.fulfill(status=200,content_type='text/html; charset=utf-8',body=html))
 page.goto(city,timeout=90000)
 page.wait_for_function("document.querySelector('#loading').hidden")
 def choose(menu,n):
    page.evaluate("([m,n])=>document.querySelectorAll('#'+m+' button')[n].click()",[menu,n])
 def click(k):
    page.evaluate("k=>document.getElementById(k).click()",k)
 def state():
    return page.evaluate("""()=>['places','lights','waters'].map(m=>[...document.querySelectorAll('#'+m+' button')].findIndex(el=>el.matches('[aria-pressed=true],[aria-current=true]')))""")
 page.locator('#sound').click()
 page.wait_for_function("document.querySelector('#sound').getAttribute('aria-pressed')=='true'")
 for v in (4,27,31,38,39,40,41,42,43):
    choose('places',v-1)
    choose('lights',0)
    choose('waters',0)
    click('settle')
    choose('places',0)
    choose('lights',2)
    choose('waters',2)
    page.keyboard.press('b')
    assert state()==[v-1,2,2],(v,state())
    page.keyboard.press('r')
    seat=state()[0]+1
    assert state()[1:]==[2,2] and page.locator('#rest').text_content()=='起身'
    if v in (27,31,40,41):assert v==seat,(v,seat)
    choose('waters',1)
    page.keyboard.press('r')
    assert state()==[v-1,2,1],(v,state())
    page.keyboard.press('v')
    assert page.locator('#place').text_content()=='自由漫游'
    print('home, night, rest, stand, turn',v,seat)
 choose('places',30)
 page.keyboard.press('g')
 assert page.locator('#foot').get_attribute('aria-pressed')=='true'
 page.keyboard.down('w')
 page.wait_for_timeout(650)
 page.keyboard.up('w')
 assert page.locator('#place').text_content()=='沿地步行'
 page.keyboard.press('g')
 assert page.locator('#place').text_content()=='自由漫游'
 # 步行开着上船，回头不丢航程，暂停时换向也不偷走进度。
 choose('places',14)
 click('ride')
 page.wait_for_function("Number(document.querySelector('input').value)>0")
 page.evaluate("()=>{const s=document.querySelector('input');s.value=215;s.oninput()}")
 page.keyboard.press('w')
 assert page.locator('#progress').is_visible() and '靠岸' in page.locator('#place').text_content()
 page.keyboard.press('r')
 page.keyboard.press('f')
 assert page.locator('#progress').is_hidden() and page.locator('#place').text_content()=='自由漫游'
 def frame():
    return page.locator('#map canvas').screenshot()
 page.wait_for_timeout(5300)
 first=frame()
 page.wait_for_timeout(1700)
 assert frame()!=first,'离船后停住镜头，船也停下了'
 page.keyboard.press('p')
 page.wait_for_timeout(420)
 frozen=frame()
 page.wait_for_timeout(810)
 assert frame()==frozen
 page.keyboard.press('p')
 page.wait_for_timeout(1350)
 assert frame()!=frozen
 print('stationary view after leaving ferry, pause and resume OK')
 choose('places',14)
 page.keyboard.press('g')
 for water in [0,1,2]:
    choose('waters',water)
    click('ride')
    page.wait_for_function("Number(document.querySelector('input').value)>0")
    for leg in range(2):
        if leg:click('ride')
        page.wait_for_function("Number(document.querySelector('input').value)>0")
        start=int(page.locator('input').input_value())
        page.keyboard.press('v')
        assert page.locator('#progress').is_visible()
        page.wait_for_function("s=>Number(document.querySelector('input').value)>s",arg=start)
        assert page.locator('#settle').is_disabled()
        click('ride')
        paused=page.locator('input').input_value()
        page.keyboard.press('v')
        if water!=1:
            page.keyboard.press('r')
            page.keyboard.press('v')
            page.keyboard.press('r')
        assert page.locator('input').input_value()==paused
        assert page.locator('#progress').is_visible()
        page.evaluate("()=>{const t=document.querySelector('input');t.value=1000;t.oninput()}")
        assert page.locator('#exit').text_content()=='上岸'
        if leg:
            click('exit')
        else:
            page.keyboard.down('w')
            page.wait_for_timeout(450)
            page.keyboard.up('w')
        assert page.locator('#progress').is_hidden()
        assert page.locator('#place').text_content()==('老城码头' if leg else '商埠码头')
        assert state()[0]==(1 if leg else 7)
        assert page.locator('#ride').text_content()==('去商埠' if leg else '回老城')
        page.keyboard.press('v')
        for _ in range(2):
            page.keyboard.press('r')
            assert '近景' not in page.locator('#description').text_content()
            assert page.locator('#place').text_content()==('老城码头' if leg else '商埠码头')
    print('turn, pause and disembark both directions OK',water)
 page.reload()
 page.wait_for_function("document.querySelector('#loading').hidden")
 page.keyboard.press('b')
 assert state()[0]==42 and not errors,(errors,state())
 print('intercepted offline HTML mobile sound and reload OK')
 b.close()
