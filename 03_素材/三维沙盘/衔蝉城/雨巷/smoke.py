"""Offline checks for the single city build, then the same sources with probes.
Run after node build.mjs. Pass a copy of the released HTML as the first argument.
"""
import os
import subprocess
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

city = Path(__file__).resolve().parents[1]
artifact = Path(sys.argv[1]) if len(sys.argv) > 1 else city / '衔蝉城.html'
errors, requests = [], []
# Retain actual city geometry, event handlers and collisions. No test interface
# is exported by the distributed file. No second map is written to disk.
instrument = r"""
import {common} from '../共同营造/尺度.mjs'
import {build} from 'esbuild'
import {readFileSync as read} from 'node:fs'
const contents=read('city.js','utf8')+'\nwindow.probe={cam,free,stroll,scene,wet:weather}'
const js=await build({...common,stdin:{contents,resolveDir:process.cwd()},bundle:true,minify:true,write:false})
process.stdout.write(read('index.html','utf8').replace(/\/\*CITY\*\/[^<]*/,()=>js.outputFiles[0].text))
"""

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),
                                 args=['--disable-webgl'])
    def load(html):
        p = browser.new_page(viewport={'width': 976,'height': 603}, has_touch=True,
                             offline=True, reduced_motion='reduce')
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.on('request', lambda r: requests.append(r.url))
        p.set_content(html)
        p.locator('#outings').click()
        p.locator('#alley').click()
        p.locator('#travel').wait_for()
        assert p.get_attribute('#rain', 'aria-pressed') == 'true'
        return p

    p = load(artifact.read_text())
    def image():
        p.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
        return p.screenshot()
    rain = image()
    p.keyboard.press('w')
    assert image() != rain
    p.evaluate("document.querySelector('#rain').click()")
    assert p.get_attribute('#rain', 'aria-pressed') == 'false'
    p.keyboard.press('Escape')
    p.locator('#travel').wait_for(state='hidden')
    p.set_viewport_size({'width': 390,'height': 815})
    p.tap('#outings')
    p.tap('#alley')
    p.locator('#pad').wait_for()
    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
    p.close()

    source = subprocess.check_output(['node','--input-type=module','-e',instrument],cwd=city)
    p = load(source.decode())
    def stroke(dx,dy):
        view = '()=>{const {cam}=probe;return cam.getWorldDirection(cam.position.clone()).toArray()}'
        x,y,z = p.evaluate(view)
        p.mouse.move(450,300)
        p.mouse.down()
        p.mouse.move(450+dx,300+dy)
        p.mouse.up()
        p.wait_for_timeout(1100)
        u,v,w = p.evaluate(view)
        if dx:
            assert (x*w-z*u)*dx > 0, (dx,x,z,u,w)
        if dy:
            assert (v-y)*dy < 0, (dy,y,v)
    def drag():
        for delta in [(28,0),(-28,0),(0,-20),(0,20)]:
            stroke(*delta)
    drag()
    p.evaluate("document.querySelector('[data-view=\"37\"]').click()")
    assert p.evaluate("probe.stroll.active")
    drag()
    p.evaluate("document.querySelector('#turn').click()")
    drag()
    p.evaluate("document.querySelector('#leave').click()")
    drag()
    p.evaluate("document.querySelector('#alley').click()")
    print(p.evaluate("""()=>{
      const {free:f,scene}=probe, a=f.p
      if(scene.children.filter(o=>o.name==='鱼市至半坡').length!==1)throw Error('duplicate street')
      function march(count,heading=0){
        f.keys.clear();f.turn(heading,.18);f.keys.add('KeyW')
        for(let i=0;i<count;i++)f.advance(.05)
        f.keys.clear()
        return [a.x,-a.z,a.feet]
      }
      const up=march(790)
      if(-a.z<110||Math.abs(a.feet-37)>.02)throw Error('ascent failed '+up)
      const down=march(790,Math.PI)
      if(-a.z>18||Math.abs(a.feet-4)>.02)throw Error('descent failed '+down)
      const junctions=[]
      for(const [n,h,min] of [[20.49,4,7],[67,18,12],[110,37,12]]){
        Object.assign(a,{x:0,z:-n,feet:h})
        const west=march(140,-Math.PI/2)
        if(a.x> -min)throw Error('junction blocked '+west)
        junctions.push(west)
        march(140,Math.PI/2)
        if(a.x<-.2)throw Error('no return from '+west)
      }
      return {up,down,junctions}
    }"""))
    browser.close()
assert not errors and not requests, (errors,requests)
print('整城打包、断网、触屏入口、两种拖动、主石阶往返与横街通过')
