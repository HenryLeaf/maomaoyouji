"""只用公开操作回读机位，检查三处拖动方向、两条水路与行囊。"""
from pathlib import Path
import argparse, hashlib, json, math, shutil
from playwright.sync_api import sync_playwright
args=argparse.ArgumentParser(description=__doc__)
args.add_argument('dest',type=Path)
args.add_argument('--html',type=Path,default=Path(__file__).with_name('长夏州.html'))
args=args.parse_args()
args.dest.mkdir(exist_ok=True,parents=True)
records=[]
errors=[]

def click(selector):
    p.locator(selector).evaluate('b=>b.click()')

def tool(label):
    p.locator('#south').get_by_text(label,exact=True).evaluate('b=>b.click()')

def inspect(label):
    p.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1))))')
    with p.expect_download() as download:
        tool('保存勘景数据')
    j=json.loads(download.value.path().read_text())
    records.append([label,j])
    print(label,[round(x,3) for x in j['eye']],flush=True)
    return j

def visit(k):
    p.locator('#list button').nth(k).evaluate('b=>b.click()')

def slide(d):
    p.locator('#along').evaluate('(a,d)=>{a.value=d;a.dispatchEvent(new Event("input"))}',d)
    return inspect(str(d)+'米')

def drag(name):
    before=inspect(name)
    for direction,sx,sy in [('右',54,0),('左',-54,0),('上',0,-51),('下',0,51)]:
        p.mouse.move(312,180)
        p.mouse.down()
        p.mouse.move(312+sx,180+sy)
        p.mouse.up()
        if name=="环看":p.wait_for_timeout(1200)
        after=inspect(name+direction)
        def vec(sample):
            xx,yy,zz=[x-y for x,y in zip(sample['target'],sample['eye'])]
            length=math.hypot(xx,yy,zz)
            return xx/length,yy/length,zz/length
        x,y,z=vec(before)
        a,b,c=vec(after)
        assert (sx and sx*(x*c-z*a)>0) or (sy and (b-y)*sy<0), (name,direction)
        if name=='环看':
            assert math.dist(before['target'],after['target'])<.001, '环绕目标漂移'
        else:
            assert math.dist(before['eye'],after['eye'])<.001, '转头时眼点漂移'
        before=after

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--disable-webgl','--disable-dev-shm-usage'])
    p=b.new_page(viewport={'width':680,'height':400},has_touch=True)
    p.context.set_offline(True)
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.set_content(args.html.read_text(),wait_until='domcontentloaded',timeout=120000)
    p.keyboard.press('p')
    assert '已暂停' in p.locator('#listening').inner_text()
    drag('环看')
    visit(31)
    p.keyboard.press('g')
    drag('落地')
    before=inspect('抬头前')
    for i in range(2):
        p.mouse.move(311,300)
        p.mouse.down()
        p.mouse.move(311,108)
        p.mouse.up()
    up=inspect('连续抬头')
    assert math.dist(before['eye'],up['eye'])<.001
    assert (up['target'][1]-up['eye'][1])/math.dist(up['target'],up['eye'])>math.sin(math.radians(30))
    p.keyboard.press('g')
    visit(28)
    saved=inspect('梅爪埠前')
    tool('记下此处')
    p.keyboard.press('b')
    assert p.locator('#along').is_visible()
    for d in [0,1000,2100,2929,3052]:
        at=slide(d)
        assert abs(at['eye'][1]-.549)<.001
    assert at['eye'][2]>1889
    tool('回到此处')
    assert math.dist(inspect('回原处')['eye'],saved['eye'])<.001
    visit(10)
    p.keyboard.press('b')
    drag('行舟')
    east=slide(103)
    assert p.locator('#fork').is_disabled()
    slide(43)
    click('#fork')
    west=slide(103)
    assert math.dist(west['eye'],east['eye'])>2
    p.set_viewport_size({'width':390,'height':838})
    p.screenshot(path=args.dest/'窄屏行舟.jpg')
    p.tap('#leave')
    p.tap('#boat')
    p.tap('#hold')
    now=inspect('窄屏停舟')
    p.keyboard.press('p')
    p.wait_for_timeout(940)
    assert math.dist(inspect('继续时辰')['eye'],now['eye'])<.001
    p.tap('#hold')
    p.wait_for_timeout(950)
    assert math.dist(inspect('再开船')['eye'],now['eye'])>.35
    p.keyboard.press('p')
    p.tap('#leave')
    tool('舆图')
    assert p.locator('.label:visible').count()==3
    for label in ['纸坊镇','花狸渡','莲溪镇']:
        p.locator('.label:visible').filter(has_text=label).tap()
        title=p.locator('#place').inner_text()
        assert label in title, (label,title)
        tool('舆图')
    visit(7)
    p.keyboard.press('g')
    p.keyboard.down('w')
    p.wait_for_timeout(1450)
    p.keyboard.up('w')
    assert inspect('睡猫前止步')['eye'][0]>-35.84
    p.keyboard.press('p')
    p.keyboard.press('m')
    p.wait_for_timeout(500)
    assert '已开声' in p.locator('#listening').inner_text()
    p.keyboard.press('m')
    p.wait_for_timeout(500)
    assert '静音' in p.locator('#listening').inner_text()
    assert not errors,errors
    b.close()
(args.dest/'水路机位.json').write_text(json.dumps(dict(sha256=hashlib.sha256(args.html.read_bytes()).hexdigest(),records=records),ensure_ascii=False,indent=1))
