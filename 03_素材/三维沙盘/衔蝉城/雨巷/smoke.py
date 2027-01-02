"""Optional local, offline interaction checks. Run after node build.mjs.
Requires playwright for Python and Chromium. Supply the path to a copy, if any.
"""
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

artifact = Path(sys.argv[1] if len(sys.argv)>1 else '衔蝉城·雨巷.html').resolve()
errors,requests=[],[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--disable-webgl'])
    p=browser.new_page(viewport={'width':390,'height':815},has_touch=True,offline=True)
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('request',lambda r: requests.append(r.url))
    p.evaluate("""()=>{
      const old=AudioNode.prototype.connect
      AudioNode.prototype.connect=function(target,...args) {
        if(target===this.context.destination && !window.meter){
          window.meter=this.context.createAnalyser()
          old.call(this,window.meter)
        }
        return old.call(this,target,...args)
      }
    }""")
    p.set_content(artifact.read_text(encoding='utf-8'))
    p.set_default_timeout(60000)
    def tick():
        p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
    def progress():
        tick()
        return p.eval_on_selector('#ink','e=>parseFloat(e.style.width)')
    def image():
        tick()
        return p.eval_on_selector('body>canvas:first-child','e=>e.toDataURL()')
    tick()
    assert p.locator('body.soft').count()
    assert progress()<.01
    before=image()
    p.keyboard.press('w')
    assert progress()>0 and image()!=before
    p.mouse.move(120,220)
    p.mouse.down()
    p.mouse.move(248,292)
    p.mouse.up()
    assert image()!=before
    p.tap('#sound')
    p.wait_for_function('document.querySelector("#sound").getAttribute("aria-pressed")==="true"')
    p.wait_for_function('''()=>{let a=new Float32Array(meter.fftSize);meter.getFloatTimeDomainData(a);return a.some(x=>Math.abs(x)>.0001)}''')
    p.tap('#sound')
    p.tap('#light')
    p.tap('#choices button:nth-child(2)')
    assert p.inner_text('#light span')=='灯夜'
    for i in range(1,6):
        p.tap(f'nav button:nth-of-type({i})')
        assert abs(progress()-(i-1)*21)<.01
    p.tap('#hide')
    p.wait_for_selector('#back:visible')
    p.tap('#back')
    p.wait_for_selector('#play:visible')
    p.tap('nav button:first-of-type')
    box=p.locator('#pad').bounding_box()
    cd=p.context.new_cdp_session(p)
    def touch(action,dy):
        cd.send('Input.dispatchTouchEvent',dict(type=action,touchPoints=[] if action=='touchEnd' else [
           dict(x=box['x']+box['width']/2,y=box['y']+box['height']/2+dy)]))
    touch('touchStart',0)
    touch('touchMove',-32)
    tick()
    touch('touchEnd',0)
    assert progress()>0
    p.tap('#play')
    p.wait_for_function('parseFloat(document.querySelector("#ink").style.width)>2')
    p.tap('#play')
    assert p.get_attribute('#play','aria-pressed')=='false'
    assert not errors and not requests,(errors,requests)
    print('Offline canvas, WASD, drag, 5 markers, touch, lighting, sound signal, HUD and cruise controls OK')
    browser.close()
