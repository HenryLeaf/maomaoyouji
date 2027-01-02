"""Local smoke tests for a rendered snapshot. Requires Playwright and installed Chromium."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,tempfile,json,shutil,hashlib
book=Path(sys.argv[1]).resolve()
d=book.parent
m=json.loads((d/'manifest.json').read_text('utf8'))
for k,f in [('official','现行卷.md'),('candidate','候选卷.md')]:
    assert m['info'][k]==hashlib.sha256((d/f).read_bytes()).hexdigest()
with sync_playwright() as pw, tempfile.TemporaryDirectory() as td:
    browser=pw.chromium.launch(headless=True,executable_path=shutil.which('chromium') or None,args=['--no-sandbox'])
    for width in (1180,375):
        errors=[]; page=browser.new_page(viewport={'width':width,'height':800},accept_downloads=True)
        page.set_default_timeout(3500)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content(book.read_text('utf8'))
        def click(t):page.get_by_text(t,exact=True).first.click()
        def fit():assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        def tab(i):page.locator('nav button').nth(i).click()
        fit()
        assert page.locator('.pick').count()==4
        click('鱼摊上，是谁先开口');fit()
        click('打开这份资料 ›');fit()
        click('待复核');page.locator('textarea').fill('一句测试批注。')
        tab(4)
        with page.expect_download() as download:click('导出标记')
        path=Path(td)/'test.json';download.value.save_as(path)
        assert len(json.loads(path.read_text())['items'])==1
        page=browser.new_page(viewport={'width':width,'height':800});page.set_default_timeout(3800);page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(book.read_text('utf8'));tab(4);page.locator('input[type=file]').set_input_files(str(path))
        page.wait_for_selector('#msg:has-text("已核对")')
        assert '一句测试批注。' in page.locator('main').inner_text()
        tab(1);assert page.locator('.pick').count()==6
        click('日头下了两回山');fit();assert '满街的太阳' in page.locator('article').inner_text()
        tab(3);click('作者发言　15');fit();assert '在，就是答案了呀' in page.locator('main').inner_text()
        tab(2);page.locator('input').fill('她平常几时来');fit();assert page.locator('main .row').count()>0
        click('清除');page.locator('select').last.select_option(label='修改');fit();assert page.locator('main .row').count()==14
        page.locator('.row').first.click();page.locator('summary').first.click();fit()
        tab(0);click('双方发言混排 11');assert page.locator('main .row').count()==11
        assert not errors,errors
        print(width,'OK')
        page.close()
    browser.close()
