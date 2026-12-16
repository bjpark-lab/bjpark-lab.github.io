"""Check the static lab in a fresh browser for each viewport. No user profile is touched."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import argparse
import hashlib
import os
import time
import urllib.request

ROOT=Path(__file__).resolve().parents[1]
SITE="https://bjpark-lab.github.io/vision-ai/"
parser=argparse.ArgumentParser()
parser.add_argument("--public", action="store_true", help="wait for this ZIP on GitHub Pages and check the published course")
public=parser.parse_args().public
URL=(SITE+"?check="+os.environ.get("GITHUB_SHA","latest")) if public else (ROOT/"index.html").as_uri()

if public:
    digest=hashlib.sha256((ROOT/"vision-ai-lab.zip").read_bytes()).hexdigest()
    for attempt in range(36):
        try:
            with urllib.request.urlopen(SITE+"vision-ai-lab.zip?check="+digest+"-"+str(attempt),timeout=12) as resp:
                if hashlib.sha256(resp.read()).hexdigest()==digest:
                    print("Public ZIP matches checkout",digest,flush=True)
                    break
        except OSError as error:
            print("Waiting for GitHub Pages",error,flush=True)
        time.sleep(8)
    else:
        raise RuntimeError("The published lab ZIP did not match this checkout.")
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path=os.environ.get('LAB_CHROME'),args=['--disable-gpu'])
    for w,h in [(1380,950),(390,844),(320,752)]:
        pg=br.new_page(viewport={'width':w,'height':h},locale='ko-KR')
        pg.set_default_timeout(15000)
        errors=[]
        pg.on("pageerror",lambda e:errors.append(str(e)))
        pg.goto(URL)
        pg.wait_for_function("Array.from(document.images).every(img=>img.complete && img.naturalWidth>0)")
        pg.locator('h1').wait_for()
        def fit(page):
            diff=pg.evaluate("document.documentElement.scrollWidth - window.innerWidth")
            assert diff<=1,("overflow",w,page,diff)
        fit('home')
        assert pg.locator('.module a.row').count()==48
        pg.locator('a[href="#lab"]').last.click()
        pg.locator('#detector').wait_for()
        def check(t,f):
            actual=pg.locator('#stat strong').all_inner_texts()
            assert actual==[f"{t} / 6",f"{f}건",f"{6-t}건"],actual
        check(4,3)
        pg.select_option('#detector','yolo')
        check(4,1)

        pg.locator('#th').evaluate("(v)=>{v.value=.5; v.dispatchEvent(new Event('input'))}")
        check(6,3)
        pg.locator('[data-case="B16"]').click()
        assert pg.locator('#photo img').count()==1
        pg.locator('#gate').uncheck()
        pg.locator('#reset').click()
        assert pg.locator('#gate').is_checked()
        check(4,3)
        fit('lab')
        pg.locator('a[href="#iou"]').click()
        pg.locator('#same').click()
        assert '1.000' in pg.locator('#ioView').inner_text()
        fit('iou')
        pg.locator('a[href="#capacity"]').click()
        pg.locator('#queue strong').first.wait_for()
        assert '1320' in pg.locator('#queue').inner_text()
        fit('cap')
        pg.locator('a[href="#flow"]').click()
        for step in range(8):
            assert pg.locator(f'[data-step="{step}"]').get_attribute('aria-pressed')=='true'
            pg.locator('#advance').click()
        fit('flow')
        pg.locator('a[href="#study"]').first.click()
        pg.locator('#filter').fill('YOLO')
        pg.locator('#catalog a[href="#lesson/10"]').click()
        pg.locator('.trial').wait_for()
        pg.locator('.choice[data-right="1"]').click()
        assert '정답입니다' in pg.locator('#answer').inner_text()
        pg.locator('.notes summary').click()
        pg.locator('#memo').fill('확인')
        pg.locator('#complete').click()
        pg.reload()
        assert pg.locator('#memo').input_value()=='확인'
        assert '해제' in pg.locator('#complete').inner_text()
        # Preserve a completed course and its notes when more lessons appear.
        pg.evaluate("""()=>localStorage.setItem('vision-lab.learn.1',JSON.stringify({
          done:Array.from({length:24},(_,i)=>i+1),last:24,notes:{10:'확인'},correct:[10]
        }))""")
        pg.goto(URL+'#home')
        pg.reload()
        pg.locator('.resume').wait_for()
        assert '25' in pg.locator('.resumebody').inner_text()
        pg.locator('a[href="#advanced"]').first.click()
        pg.locator('#filter').wait_for()
        assert pg.locator('#catalog .row').count()==24
        fit('advanced')
        pg.locator('#filter').fill('칼만')
        pg.locator('#catalog a[href="#lesson/47"]').click()
        pg.locator('#dTime').wait_for()
        assert '거절' in pg.locator('#deep-out').inner_text()
        pg.goto(URL+'#lesson/24')
        pg.locator('.bottomnav a[href="#lesson/25"]').click()
        pg.locator('.deep-figure img').wait_for()
        pg.locator('#complete').click()
        assert pg.evaluate("""()=>{const s=JSON.parse(localStorage.getItem('vision-lab.learn.1'));
          return s.done.length===25&&s.notes['10']==='확인'&&s.correct[0]===10}""")
        def change(selector,value):
            pg.locator(selector).evaluate("(v,a)=>{v.value=a;v.dispatchEvent(new Event('input'))}",value)
        def numbers():
            return pg.locator('.d-numbers b').all_inner_texts()
        for i in range(1,49):
            pg.goto(URL+'#lesson/'+str(i))
            pg.wait_for_function("n=>document.querySelector('article small')?.textContent.includes('LESSON　'+n)",arg=str(i).zfill(2))
            assert pg.locator('.choice').count()==3
            if i >= 25:
                assert pg.locator('.article .hint').count()==1
                assert pg.locator('.article a.file').first.get_attribute('href').split('/')[-1].endswith('.py')
            if i in [25,26,27,28,29,30,44]:
                pg.wait_for_function("document.querySelector('.deep-figure img')?.naturalWidth>0")
            if i==32:
                assert 'NMS 제거' in pg.locator('#deep-out').inner_text()
                change('#dIou',.70)
                assert 'NMS 제거' not in pg.locator('#deep-out').inner_text()
            if i==36:
                assert numbers()==['9','1','0']
                change('#dCut',.93)
                assert numbers()==['8','1','1']
                pg.locator('#dReset').click()
                assert numbers()==['9','1','0']
            if i==43:
                assert numbers()==['9','46','0']
                pg.select_option('#dSize','128')
                assert numbers()==['7','1','2']
            if i==47:
                change('#dTime',1600)
                assert '114.50' in pg.locator('#deep-out').inner_text()
                assert '74.62' in pg.locator('#deep-out').inner_text()
            if i==48:
                assert '미검' in pg.locator('#deep-out').inner_text()
                change('#dDelay',300)
                assert '1300' in pg.locator('#deep-out').inner_text()
                pg.select_option('#dK','4')
                assert '1500' in pg.locator('#deep-out').inner_text()
            fit(i)
        pg.goto(URL+'#code')
        pg.locator('.files').wait_for()
        fit('code')
        if public and w==1380:
            with pg.expect_download(timeout=30000) as download:
                pg.locator('a[download]').click()
            assert hashlib.sha256(download.value.path().read_bytes()).hexdigest()==digest
            print('Verified the ZIP downloaded from the code page')
        print(w,'px: 48 lessons, advanced labs, progress, quiz, replay, IoU, capacity, flow and code OK',flush=True)
        assert not errors
        pg.close()
    br.close()
