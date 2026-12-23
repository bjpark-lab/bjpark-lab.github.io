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
parser.add_argument("--public", action="store_true", help="wait for the current ZIP and web assets on GitHub Pages and check the published course")
public=parser.parse_args().public
URL=(SITE+"?check="+os.environ.get("GITHUB_SHA","latest")) if public else (ROOT/"index.html").as_uri()

def check_transfer(br):
    """Two independent browser profiles simulate a phone and a desktop."""
    import json
    errors=[]
    phone=br.new_page(viewport={'width':390,'height':844},locale='ko-KR',has_touch=True,is_mobile=True)
    pc=br.new_page(viewport={'width':1380,'height':950},locale='ko-KR')
    for pg in [phone,pc]:
        pg.set_default_timeout(9000)
        pg.on('pageerror',lambda err:errors.append(str(err)))

    def move(pg,route):
        pg.goto(URL+'#'+route)
        pg.locator('#main h1').wait_for()
    def stored(pg):
        return pg.evaluate("JSON.parse(localStorage.getItem('vision-lab.learn.1'))")
    def width_ok(pg):
        assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1")

    move(phone,'lesson/1')
    phone.locator('.choice[data-right="1"]').tap()
    phone.locator('.notes summary').tap()
    phone.locator('#memo').fill('phone-only')
    phone.locator('#complete').tap()
    move(phone,'lesson/2')
    phone.locator('#complete').tap()
    move(phone,'lesson/80')
    phone.locator('#complete').tap()
    phone.locator('.progress-local a').tap()
    phone.locator('#copy-link').wait_for()
    width_ok(phone)
    phone.evaluate("""()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,
        value:{writeText:async s=>{window.clip=s}}})}""")
    phone.locator('#copy-link').tap()
    link=phone.evaluate("window.clip")
    assert link.startswith(SITE+'#progress/') and 'phone-only' not in link
    assert phone.evaluate("parseCode(window.clip).notes")=={}
    with phone.expect_download() as download:
        phone.locator('#backup').click()
    mobile_backup=download.value.path().read_bytes()
    assert json.loads(mobile_backup)['notes']=={'1':'phone-only'}

    move(pc,'lesson/1')
    pc.locator('.notes summary').click()
    pc.locator('#memo').fill('pc-only')
    pc.locator('#complete').click()
    move(pc,'lesson/3')
    pc.locator('.choice[data-right="1"]').click()
    pc.locator('#complete').click()
    before=stored(pc)
    assert before['done']==[1,3] and before['correct']==[3]
    route=link.split('#')[1]
    move(pc,route)
    pc.locator('#review-progress').wait_for()
    assert stored(pc)==before
    assert pc.locator('.review-figures b').all_inner_texts()==['2강','+2강','4강']
    pc.locator('#skip-progress').click()
    assert stored(pc)==before
    pc.locator('#receive-code').fill(link)
    pc.locator('#receive-progress button').click()
    pc.locator('#merge-progress').click()
    pc.locator('#transfer-result').wait_for()
    after=stored(pc)
    assert set(after['done'])=={1,2,3,80}
    assert set(after['correct'])=={1,3}
    assert after['notes']=={'1':'pc-only'} and after['last']==80
    assert pc.url.endswith('#progress')
    pc.locator('#undo-progress').click()
    assert stored(pc)==before

    move(pc,route)
    pc.locator('#merge-progress').click()
    pc.reload()
    pc.locator('#copy-link').wait_for()
    assert stored(pc)==after
    move(pc,route)
    pc.locator('#merge-progress').click()
    assert stored(pc)==after
    move(pc,route[:-1]+'x')
    pc.locator('#sync-warning').wait_for()
    assert stored(pc)==after and pc.locator('#merge-progress').count()==0

    move(pc,'study')
    pc.locator('#file').set_input_files({'name':'vision-lab-progress.json','mimeType':'application/json','buffer':mobile_backup})
    pc.locator('.note-pair summary').click()
    assert pc.locator('[data-note]').input_value()=='local'
    pc.locator('[data-note]').select_option('both')
    pc.locator('#merge-progress').click()
    assert stored(pc)['notes']=={'1':'pc-only\n\nphone-only'}

    pc.locator("#send-again").click()
    unified=pc.locator('#link-text').input_value()
    move(phone,unified.split('#')[1])
    phone.locator('#review-progress').wait_for()
    width_ok(phone)
    phone.locator('#merge-progress').tap()
    width_ok(phone)
    assert set(stored(phone)['done'])=={1,2,3,80}
    assert stored(phone)['notes']=={'1':'phone-only'}
    phone.close()
    pc.close()
    assert not errors,errors
    print('Verified mobile to desktop progress transfer, merge, undo, invalid link, memo conflicts and return link',flush=True)


def check_event_walk(page, n, fit):
    """Verify each independent read-through, recovery step and case selector."""
    assert page.locator('.ev-nav a[aria-current="page"]').get_attribute('href')==f'#lesson/{n}'
    assert page.locator('.ev-nav a').count()==4
    before=page.evaluate("localStorage.getItem('vision-lab.learn.1')")
    page.locator('.ev-skip').click()
    nxt,prev=page.locator('#ev-next'),page.locator('#ev-prev')
    status=page.locator('#ev-status')
    assert prev.is_disabled()
    expected={
        13:[['0행','0개','0개'],['0행','0개','0개'],['1행','0개','0개'],
            ['1행','0개','0개'],['1행','1개','1개'],['1행','1개','1개']],
        14:[['0개','기존 1행','1행'],['1개','+0행','1행'],['2개','+1행','2행'],
            ['24개','+22행','24행'],['25개','+0행','24행'],['50개','+0행','24행']],
        15:[['문서 없음']*2,['pending']*2,['reviewed']*2,['pending','reviewed']],
        16:[['0초','-2','쓰기 전'],['0초','600초','new'],['60초','540초','repeat'],
            ['600초','-2','만료'],['601초','600초','new']]
    }[n]
    for i,values in enumerate(expected):
        if i:
            nxt.click()
        assert status.locator('.ev-tiles b').all_text_contents()==values,(n,i,values)
        if n==13:
            assert status.locator('.ev-head b').inner_text()==('A17' if i==5 else 'A16')
        fit((n,i))
    prev.click()
    assert status.locator('.ev-tiles b').all_text_contents()==expected[-2]
    nxt.click()
    nxt.click()
    assert prev.is_disabled()
    assert status.locator('.ev-tiles b').all_text_contents()==expected[0]
    if n==13:
        page.wait_for_function("document.querySelector('.ev-frame img').naturalWidth===160")
    if n==14:
        assert page.locator('.ev-table tbody tr:last-child td').all_text_contents()==['24','6','4','3']
        cases=[('B16','NULL','0 / 0'),('B20','1500ms','0 / 0'),('A23','1000ms','0 / 1'),('A16','1250ms','1 / 0')]
        for cycle,alarm,counts in cases:
            page.locator(f'[data-ev-row="{cycle}"]').click()
            assert page.locator('#ev-record b').all_text_contents()[1:]==[alarm,counts]
    page.locator('.ev-more summary').click()
    assert page.locator('.ev-more[open] .ev-source').is_visible()
    assert page.evaluate("localStorage.getItem('vision-lab.learn.1')")==before
    fit(('details',n))
    page.locator('.choice[data-right="1"]').click()
    assert page.locator('.choice.yes').count()==1


def check_operations(page, n, fit):
    """Exercise the 40 guided steps and the independent what-if controls."""
    assert page.locator('.ev-nav a[aria-current="page"]').get_attribute('href')==f'#lesson/{n}'
    assert page.locator('.ev-nav a').count()==4
    before=page.evaluate("localStorage.getItem('vision-lab.learn.1')")
    page.locator('.ev-skip').click()
    nxt,prev=page.locator('#ev-next'),page.locator('#ev-prev')
    status=page.locator('#ev-status')
    assert prev.is_disabled()
    steps={
        17:['784장|미확인|대기','784장|미확인|재시도','784장|미확인|경로 확인','784장|779장|대사 전','784장|779장|통과'],
        18:['24건|0장|4 / 6','24건|5장|4 / 6','8건|5장|1 / 2','1건|5장|0 / 1','8건|0장|1 / 2'],
        19:['준비 확인|200|0회','잘못된 입력|422|0회','A16_4|200|1회','A16_4|200|1회','A16_5|200|2회'],
        20:['준비|준비|2개','준비|제외|1개','제외|제외|0개','준비|재시작|1개','준비|준비|2개'],
        21:['779행|779장|모름','784행|779장|5장','779행|779장|0장','784행|779장|5장','5행|0장|1개 이송'],
        22:['A16_6|박스|위치','정답 4칸|예측 3칸|겹침 2칸','합집합 5|IoU|0.40','A16_6|6 × 6|36칸','카메라 A|평균 거리|0.1129'],
        23:['미확인|미확인|미확인','112장|미확인|미확인','112장|0 / 4|0건','112장|1 / 4|0건','112장|4 / 4|2건'],
        24:['0.80|0.40|24건','4 / 6|6 / 6|+2건','미탐|1,250ms|B16','3 / 24|3 / 24|검토 부담','기준 유지|시험 후보|승격 보류']
    }[n]
    def tiles(panel,expected):
        actual=panel.locator('.ev-tiles b').all_text_contents()
        assert actual==expected.split('|'),(n,expected,actual)
    for i,expected in enumerate(steps):
        if i:
            nxt.click()
        assert status.locator('.ev-line span').inner_text()==f'{i+1} / 5'
        tiles(status,expected)
        fit((n,i))
    prev.click()
    tiles(status,steps[-2])
    nxt.click()
    nxt.click()
    assert prev.is_disabled()
    tiles(status,steps[0])

    result=page.locator('#fl-result')
    def choose(field,option):
        button=page.locator(f'[data-fl-field="{field}"][data-fl-option="{option}"]')
        button.click()
        assert button.get_attribute('aria-pressed')=='true'
        assert page.locator(f'[data-fl-field="{field}"][aria-pressed="true"]').count()==1
        fit((n,field,option))
    if n==22:
        for k,frame,ref,score in [(0,'A16_6','B06_3','0.1129'),(1,'B16_5','B02_3','0.0680'),(2,'C16_5','A01_3','0.1214')]:
            choose(0,k)
            assert result.locator('img').count()==2
            page.wait_for_function("Array.from(document.querySelectorAll('#fl-result img')).every(e=>e.naturalWidth===160)")
            assert result.locator('.fl-heat i').count()==36
            assert all(s in result.inner_text() for s in [frame,ref,score])
    else:
        # Each tuple switches one control, leaving the other control untouched.
        cases={
            17:[(0,1,'784|780|1'),(0,2,'784|778|0'),(0,3,'784|779|0'),(0,0,'784|779|0')],
            18:[(0,1,'24건|5장|66.7%'),(1,3,'8건|5장|50.0%'),(1,2,'8건|0장|50.0%'),
                (0,0,'8건|0장|0.0%'),(1,1,'8건|0장|100.0%'),(1,0,'24건|0장|66.7%')],
            19:[(0,1,'422|없음|입력 거절'),(0,2,'413|없음|입력 거절'),(0,3,'200|0.966|성공'),(0,0,'200|0.899|성공')],
            20:[(0,1,'1개|B|없음'),(1,1,'0개|없음|없음'),(1,2,'0개|없음|B'),(0,2,'0개|없음|A, B'),
                (0,0,'1개|A|B'),(1,0,'2개|A, B|없음')],
            21:[(0,0,'10장|4건|3건'),(0,1,'5장|2건|2건'),(1,1,'10장|4건|3건'),(1,0,'5장|2건|2건'),(0,2,'10장|4건|3건')],
            23:[(0,1,'112장|1 / 4|0건'),(1,1,'112장|4 / 4|2건'),(0,0,'112장|2 / 4|0건'),(1,0,'112장|0 / 4|0건')],
            24:[(0,1,'5 / 6|1건|3 / 24'),(0,2,'6 / 6|2건|4 / 24'),(0,0,'6 / 6|2건|3 / 24')]
        }[n]
        for field,option,expected in cases:
            choose(field,option)
            tiles(result,expected)
            if n==17 and option==3:
                assert '통과' in result.inner_text() and '누락 키' in result.inner_text()
            if n==23 and expected.endswith('2건'):
                assert 'D02, D09' in result.inner_text()
            if n==24:
                memo=result.locator('.fl-report pre').inner_text()
                assert ['0.40','0.60','0.10'][option] in memo
                hits,_,false=expected.replace(' ','').split('|')
                assert f'적시 {hits} · 가성 {false}' in memo
    tiles(status,steps[0])
    page.locator('.ev-more summary').click()
    assert page.locator('.ev-more[open] .ev-source').is_visible()
    assert page.evaluate("localStorage.getItem('vision-lab.learn.1')")==before
    fit(('details',n))
    page.locator('.choice[data-right="1"]').click()
    assert page.locator('.choice.yes').count()==1




# Fixed expectations for the three tiles. Five screens, then three independent inputs.
def load_cases():
    cases={}
    for line in (ROOT/"tests/case-values.txt").read_text(encoding="utf-8").splitlines():
        n,*triples=line.split(';')
        rows=[row.split('|') for row in triples]
        assert len(rows)==8 and all(len(t)==3 for t in rows)
        cases[int(n)]=rows
    assert sorted(cases)==list(range(25,81))
    return cases

CASES=load_cases()


def check_guided_case(page,n,fit):
    """Check all stage and preset readings without depending on the site's source data."""
    before=page.evaluate("localStorage.getItem('vision-lab.learn.1')")
    nav=page.locator('.cs-course .ev-nav')
    assert nav.locator('a[aria-current="page"]').get_attribute('href')==f'#lesson/{n}'
    assert nav.locator('a').count()==4
    # Also check the real pointer targets for one lesson from each group.
    if n%4==1:
        page.locator('.ev-skip').click()
        assert page.locator('#ev-demo').evaluate('el=>el===document.activeElement')
        page.locator('#ev-next').click()
        page.locator('#ev-prev').click()
    # One browser round trip per lesson for the full sweep on all three viewports.
    rows=page.evaluate("""() => {
      const get=s=>document.querySelector(s);
      const prev=get('#ev-prev'), next=get('#ev-next');
      const check=(condition,reason)=>{if(!condition)throw Error(location.hash+' '+reason)};
      const readings=scope=>{
        const panel=get(scope);
        check(panel.querySelector('p').textContent.trim().length>10,'missing explanation');
        check(document.documentElement.scrollWidth<=innerWidth+1,'horizontal overflow');
        for(const el of panel.querySelectorAll('.ev-tiles div, .ev-actions button, .ev-select button')){
          check(el.clientWidth+1>=el.scrollWidth,'clipped '+el.textContent);
        }
        return [...panel.querySelectorAll('.ev-tiles b')].map(el=>el.textContent);
      };
      const out=[],stories=new Set();
      for(let i=0;i<5;i++){
        check(prev.disabled===(i===0),'prev '+i);
        check(get('.ev-line span').textContent===(i+1)+' / 5','step count');
        stories.add(get('#ev-status h3').textContent);
        out.push(readings('#ev-demo'));
        if(i<4)next.click();
      }
      check(stories.size===5,'duplicate title');
      prev.click();
      check(String(readings('#ev-demo'))===String(out[3]),'previous');
      next.click();next.click();
      check(prev.disabled&&String(readings('#ev-demo'))===String(out[0]),'restart');
      const buttons=[...document.querySelectorAll('[data-cs-option]')];
      check(buttons.length===3,'choices');
      const notes=new Set();
      for(const b of buttons){
        b.click();
        check(b.getAttribute('aria-pressed')==='true'&&buttons.filter(x=>x.getAttribute('aria-pressed')==='true').length===1,'selection');
        notes.add(get('#fl-result p').textContent);
        out.push(readings('.fl-explore'));
      }
      check(notes.size===3,'duplicate feedback');
      check(String(readings('#ev-demo'))===String(out[0]),'controls moved reader');
      get('.cs-compare summary').click();
      get('.ev-more summary').click();
      return out;
    }""")
    assert rows==CASES[n],(n,[(i,a,b) for i,(a,b) in enumerate(zip(rows,CASES[n])) if a!=b])
    page.locator('.cs-compare tbody').wait_for()
    table=page.locator('.cs-compare tbody tr').evaluate_all(
        "rows=>rows.map(row=>[...row.querySelectorAll('td')].map(el=>el.textContent))")
    assert table==CASES[n][5:],(n,table)
    assert page.locator('.ev-more[open] .ev-source').is_visible()
    if n in [26,27,28]:
        page.wait_for_function("document.querySelector('#fl-result img').naturalWidth>0")
    if n==59:
        assert '660 / 3,000' in page.locator('#fl-result').inner_text()
    if n==69:
        assert 'REVIEW_CRITICAL' in page.locator('#fl-result').inner_text()
    if n in [25,47,54,60,71,79,80]:
        page.locator('[data-cs-option="1"]').click()
        assert page.locator('#fl-result .ev-tiles b').all_text_contents()==CASES[n][6]
    assert page.evaluate("localStorage.getItem('vision-lab.learn.1')")==before
    fit(('conditions',n))
    page.locator('.cs-compare summary').evaluate('el=>el.click()')
    page.locator('.ev-more summary').evaluate('el=>el.click()')



def wait_for_release():
    """The ZIP can be unchanged on a web-only push. Wait for the page assets too."""
    package=ROOT/"vision-ai-lab.zip"
    assets=sorted(p for p in ROOT.iterdir() if p.suffix in {".html",".js",".css",".svg"})
    assets.append(ROOT/"platform"/"capacity.html")
    deadline=time.monotonic()+300
    for path in [package,*assets]:
        name=path.relative_to(ROOT).as_posix()
        digest=hashlib.sha256(path.read_bytes()).hexdigest()
        attempt=0
        while time.monotonic()<deadline:
            try:
                with urllib.request.urlopen(f"{SITE}{name}?check={digest}-{attempt}",timeout=12) as resp:
                    if hashlib.sha256(resp.read()).hexdigest()==digest:
                        break
            except OSError as error:
                print(error,flush=True)
            print("Waiting for GitHub Pages:",name,flush=True)
            attempt+=1
            time.sleep(8)
        else:
            raise RuntimeError(f"Published {name} did not match the checkout.")
    print("Public ZIP and",len(assets),"web assets match checkout",flush=True)


if public:
    wait_for_release()
    digest=hashlib.sha256((ROOT/"vision-ai-lab.zip").read_bytes()).hexdigest()
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path=os.environ.get('LAB_CHROME'),args=['--disable-gpu'])
    quiz_orders=[]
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
        assert pg.locator('.module a.row').count()==80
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
        orders=[]
        slots=[]
        questions=pg.evaluate("lesson.map(row=>row.slice(9,12))")
        for i in range(1,81):
            pg.goto(URL+'#lesson/'+str(i))
            pg.wait_for_function("n=>document.querySelector('article small')?.textContent.includes('LESSON　'+n)",arg=str(i).zfill(2))
            # Compare with the original correct answer, independently of data-right.
            choices=pg.locator('.choice').evaluate_all(
                "els=>els.map(el=>[el.textContent.slice(1),el.dataset.right])")
            labels=[text for text,_ in choices]
            assert sorted(labels)==sorted(questions[i-1]),(i,labels)
            correct=questions[i-1][0]
            assert [text for text,flag in choices if flag=='1']==[correct],i
            orders.append(labels)
            slots.append(labels.index(correct))
            if i in (1,25,49):
                wrong=pg.locator('.choice').nth((slots[-1]+1)%3)
                wrong.click()
                assert '다시 생각해 보세요' in pg.locator('#answer').inner_text()
                pg.locator('.choice').nth(slots[-1]).click()
                assert '정답입니다' in pg.locator('#answer').inner_text()
                pg.reload()
                assert pg.locator('.choice').evaluate_all(
                    "els=>els.map(el=>el.textContent.slice(1))")==labels
            if w==1380 and i==1:
                assert pg.locator('#toc-up').is_disabled()
                pg.locator('#toc-down').click()
                pg.wait_for_function("document.querySelector('#toc-list').scrollTop>0")
                pg.locator('#toc-up').click()
                pg.wait_for_function("document.querySelector('#toc-list').scrollTop===0")
            if w==1380 and i==80:
                assert pg.locator('#toc-list .selected').evaluate("""el=>{
                    const a=el.getBoundingClientRect(), b=el.closest('#toc-list').getBoundingClientRect()
                    return a.top>=b.top-1 && a.bottom<=Math.min(innerHeight,b.bottom+1)
                }""")
            if 13<=i<=16:
                check_event_walk(pg,i,fit)
                if i==16:
                    print('Verified A16 replay, SQL counts, review retention and TTL',w,flush=True)
            if 17<=i<=24:
                check_operations(pg,i,fit)
                if i==24:
                    print('Verified 40 steps and 8 interactive experiments for lessons 17–24',w,flush=True)
            if i >= 25:
                check_guided_case(pg,i,fit)
                if i==80:
                    print('Verified 280 steps, 168 conditions and 56 comparison tables',w,flush=True)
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
        if not quiz_orders:
            quiz_orders=orders
        assert orders==quiz_orders,"Quiz order changed across viewports"
        assert set(slots)=={0,1,2}
        for period in range(1,7):
            assert slots[period:]!=slots[:-period],("repeating quiz slots",period)
        print("Verified quiz answers and positions A/B/C",[slots.count(i) for i in range(3)],w,flush=True)
        # Finish the old 48 lessons and resume the platform track.
        pg.evaluate("""()=>localStorage.setItem('vision-lab.learn.1',JSON.stringify({
          done:Array.from({length:48},(_,i)=>i+1),last:48,notes:{48:'유지'},correct:[10]
        }))""")
        pg.goto(URL+'#home')
        pg.reload()
        pg.locator('.resume').wait_for()
        assert '49' in pg.locator('.resumebody').inner_text()
        pg.goto(URL+'#lesson/48')
        pg.locator('.bottomnav a[href="#lesson/49"]').click()
        pg.locator('a[href="#lesson/50"].btn').wait_for()
        pg.locator('.choice[data-right="1"]').click()
        pg.locator('#complete').click()
        assert pg.evaluate("""()=>{const s=JSON.parse(localStorage.getItem('vision-lab.learn.1'));
          return s.done.length===49&&s.notes['48']==='유지'&&s.correct.includes(49)}""")
        pg.goto(URL+'#platform')
        pg.locator('#track').wait_for()
        assert pg.locator('#catalog .row').count()==32
        columns=pg.locator('#catalog').evaluate("el=>getComputedStyle(el).gridTemplateColumns.split(' ').length")
        assert columns==(4 if w>=1200 else 2 if w>620 else 1),(w,columns)
        assert pg.locator('#catalog .module').count()==8
        assert pg.locator('#catalog .row em').first.evaluate("el=>parseFloat(getComputedStyle(el).fontSize)")>=14
        for i in range(4):
            pg.locator(f'[data-track="{i}"]').click()
            assert pg.locator('.p-steps a').count()>=10
            fit('track')
        pg.locator('#filter').fill('Triton')
        assert pg.locator('#catalog a[href="#lesson/53"]').count()==1
        pg.goto(URL+'#serving')
        pg.locator('#cameraCount').wait_for()
        assert '31 ms' in pg.locator('#gpuResults').inner_text()
        pg.locator('#burst').click()
        assert '88 / 600' in pg.locator('#cameraCount').inner_text()
        assert '504 ms' in pg.locator('#gpuResults').inner_text()
        assert '2560건' in pg.locator('#gpuResults').inner_text()
        if w==1380:
            with pg.expect_download() as download:pg.locator('#exportGpu').click()
            assert len(download.value.path().read_text().splitlines())==3001
        pg.locator('#spread').click()
        pg.locator('#half').click()
        assert '1630건' in pg.locator('#gpuResults').inner_text()
        change('#g-gpus',3)
        assert '23 ms' in pg.locator('#gpuResults').inner_text()
        pg.locator('#resetGpu').click()
        assert pg.locator('#queueGraph svg').count()==1
        fit('serving')
        pg.goto(URL+'#training')
        pg.locator('#gateCode').wait_for()
        assert pg.locator('#gateCode').inner_text()=='REQUEST_REVIEW'
        pg.locator('[data-preset="1"]').click()
        assert 'REJECT' in pg.locator('#promote').inner_text()
        change('#allowFP',3)
        assert 'SHADOW_ONLY' in pg.locator('#promote').inner_text()
        pg.locator('#newMiss').check()
        assert 'REJECT' in pg.locator('#promote').inner_text()
        pg.locator('#t-quality').uncheck()
        assert pg.locator('#gateCode').inner_text()=='CHECK_INPUT'
        pg.locator('#t-critical').check()
        assert pg.locator('#gateCode').inner_text()=='REVIEW_CRITICAL'
        fit('training')
        pg.goto(URL+'#architecture')
        for i in range(8):
            pg.locator(f'[data-stage="{i}"]').click()
            assert pg.locator('#station .file').count()==1
            fit('architecture')
        pg.locator('#nextStation').click()
        pg.locator('#evidenceStep').click()
        assert 'MCP' in pg.locator('#station').inner_text()
        pg.goto(URL+'#faults')
        for i,j in enumerate([1,2,3,0]):
            pg.locator(f'[data-fault="{i}"]').click()
            pg.locator(f'[data-recover="{(j+1)%4}"]').click()
            assert '다시 확인' in pg.locator('#feedback').inner_text()
            pg.locator(f'[data-recover="{j}"]').click()
            assert '적절한' in pg.locator('#feedback').inner_text()
            fit('faults')
        pg.goto(URL+'#glossary')
        pg.locator('#dictionary').wait_for()
        assert pg.locator('#dictionary a').count()>=30
        pg.locator('#filter').fill('PSI')
        assert pg.locator('#dictionary a[href="#lesson/69"]').count()==1
        fit('glossary')
        pg.goto(URL+'#resources')
        for slug in ('adr','benchmark','review','release'):
            pg.locator(f'[data-doc="{slug}"]').click()
            md=(ROOT/'platform/templates'/(slug+'.md')).read_text(encoding='utf-8')
            assert pg.locator('#md-preview').text_content()==md
            if w==1380:
                with pg.expect_download() as download:pg.locator('#getDoc').click()
                assert download.value.path().read_text(encoding='utf-8')==md
            fit(slug)
        pg.locator('a[href="platform/capacity.html"]').first.click()
        pg.locator('#co').wait_for()
        assert '90개 / 90개' in pg.locator('#co').inner_text()
        pg.locator('#q').fill('240')
        assert '8대' in pg.locator('#go').inner_text()
        fit('planning')
        print('Verified platform learning paths, simulations, map, glossary, templates and planning',w,flush=True)
        pg.goto(URL+'#code')
        pg.locator('.files').wait_for()
        fit('code')
        if public and w==1380:
            with pg.expect_download(timeout=30000) as download:
                pg.locator('a[download]').click()
            assert hashlib.sha256(download.value.path().read_bytes()).hexdigest()==digest
            print('Verified the ZIP downloaded from the code page')
        print(w,'px: 80 lessons, advanced labs, progress, quiz, replay, IoU, capacity, flow and code OK',flush=True)
        assert not errors
        pg.close()
    check_transfer(br)
    br.close()
