"use strict";
const Q=q=>document.querySelector(q), QA=q=>[...document.querySelectorAll(q)], pad=i=>String(i).padStart(2,'0');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const base='https://github.com/bjpark-lab/bjpark-lab.github.io/blob/main/vision-ai/';
const modules=['시스템 이해','영상과 데이터','모델 개발','이벤트와 저장소','배치와 서비스','평가와 확장','OpenCV와 좌표','CNN과 YOLO','산업 사진 실험','검수와 재학습','추론과 분할','이상과 추적'];
const chapters=['시스템 경계와 첫 실행','영상 수집과 전처리','탐지 모델 학습과 평가','이벤트 전달과 저장','모니터링과 배포','운영 검증과 종합 실험','OpenCV 영상 전처리','CNN과 YOLO 내부 구조','산업 표면 결함 실험','주석 검수와 모델 검증','추론 최적화와 분할','이상 탐지와 상태 추정'];
modules.push('GPU와 수집','다중 모델 서빙','성능과 용량','모델 4계열','데이터와 라벨','자동 학습','운영과 장애','상태와 승인');
chapters.push('GPU와 영상 수집 경로','다중 모델 서빙과 배치','정밀도와 처리 용량 설계','분류·분할과 정상 기반 학습','공통 계약과 라벨 품질','자동 학습과 배포 심사','공용 GPU와 장애 대응','에이전트와 설계 검토');
const lesson=window.LESSONS.concat(window.DEEP,window.PLATFORM), data=window.REPLAY, key='vision-lab.learn.1';
const nav=[['home','홈'],['study','커리큘럼'],['platform','플랫폼'],['flow','전체 흐름'],['lab','실험실'],['code','실습 코드']];
const experiments=[['lab','경보 정책'],['iou','박스 IoU'],['capacity','처리 용량']];
const valid=n=>Number.isInteger(n)&&n>=1&&n<=lesson.length;
let state=emptyProgress(), step=0, toastTimer, active=0, storageOK=true;
try{readProgress()}catch{storageOK=false}
const done=n=>state.done.includes(n), next=()=>!done(state.last)?state.last:lesson.findIndex((v,i)=>!done(i+1))+1||1;
function toast(s){const t=Q('#toast');t.textContent=s;t.className='on';clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.className='',3000)}
const block=s=>`<div class="terminal"><button class="copy">복사</button><pre><code>${esc(s)}</code></pre></div>`;
const href=(path,str,cl='')=>`<a class="${cl}" href="#${path}">${str}</a>`;
const ext=(url,label,cl='')=>`<a class="${cl}" href="${esc(url)}" target="_blank" rel="noopener">${esc(label)} ↗</a>`;
const src=f=>ext(base+f,f,'file');
const sub=(k,t,d)=>`<div class="title"><small>${k}</small><h1>${t}</h1><p>${d}</p></div>`;
const zip=`<a class="btn" href="${location.protocol==='file:'?'https://bjpark-lab.github.io/vision-ai/':''}vision-ai-lab.zip?v=80i" download>실습 자료 받기 ↓</a>`;
const tabs=(list,p)=>`<div class="tabs">${list.map(([k,t])=>href(k,t,p===k?'sel':'')).join('')}</div>`;
const bridge=n=>href('lesson/'+n,`${pad(n)}강　${lesson[n-1][0]} →`,'textlink');
const progress=()=>`<div class="progress"><i style="width:${state.done.length/lesson.length*100}%"></i></div>`;
function grid(filter='',section='all'){
 let s='';
 chapters.forEach((name,i)=>{
 if(section==='platform'&&i<12||section==='deep'&&(i<6||i>=12)||section==='start'&&i>=6)return;
 const sub=lesson.slice(i*4,i*4+4).map((a,j)=>[a,i*4+j+1]).filter(([a,n])=>[name,modules[i],n+'강',...a,cycleLessons.keywords[n]||fieldLessons.keywords[n]||caseLessons.keywords[n]||''].join(' ').toLowerCase().includes(filter.trim().toLowerCase()));
 if(!sub.length)return;
 s+=`<article class="module"><div class="mhead"><small>PART ${pad(i+1)}</small><span>${lesson.slice(4*i,4*i+4).filter((_,j)=>done(i*4+j+1)).length} / 4</span></div><h3>${name}</h3>${sub.map(([a,n])=>href('lesson/'+n,`<b>${done(n)?'✓':pad(n)}</b><span>${a[0]}</span><em>${a[16]}분</em>`,'row '+(done(n)?'finished':''))).join('')}</article>`;
 });
 return s||`<p>해당하는 수업이 없습니다. 다른 키워드를 입력해 보세요.</p>`;
}
function dashboard(){
 const n=next();
 return `<section class="hero"><div class="intro"><small>VISION LAB　/　01–80</small><h1>설비 이상 감지<br>실습 노트</h1><p>이송이 끝났는데 부품이 남아 있다면?<br>카메라 영상과 설비 로그로 이상을 찾고,<br class="onlybig"> 탐지 모델을 학습해 직접 배포해 봅니다.</p><div class="buttons">${href('lesson/'+n,!state.done.length&&n===1?'첫 수업 시작하기　→':'학습 이어가기　→','btn bright')}${href('lab','경보 실험 해보기','btn ghost')}</div></div><figure><img src="conveyor.svg" alt="카메라가 이송 구역의 부품을 찾는 실습 개념도"><figcaption><i></i> 합성 시나리오　 /　 A16　 /　 1,000 ms</figcaption></figure></section>
 <section class="resume"><div><small>MY PROGRESS</small><b>${state.done.length} <span>/ 80 강</span></b></div><div class="resumebody"><div><span>${state.done.length===lesson.length?'전체 학습 완료':`다음 수업　${pad(n)}　${lesson[n-1][0]}`}</span><strong>${Math.round(state.done.length/lesson.length*100)}%</strong></div>${progress()}</div><div class="progress-actions">${href('progress','기기 간 진도 옮기기 →','textlink')}${href('study','진도 관리','textlink')}</div></section>
 <div class="deep-entry p-entry"><div><small>PLATFORM　 /　 49–80</small><h2>비전 플랫폼 설계 실습</h2><p>카메라 요청이 한꺼번에 들어오면 어떤 일이 생길까요? 배치와 GPU 수를 바꾸며 판정 지연을 확인하세요.</p></div><div class="buttons">${href('platform','역할별 학습 경로 →','btn bright')}${href('serving','서빙 실험','btn ghost')}</div></div>
 <div class="deep-entry"><div><small>ADVANCED　 /　 25–48</small><h2>산업 사진으로 모델 검증하기</h2><p>작은 흠집을 찾고, 오탐을 추적하고, 센서가 고장 났을 때의 경보를 비교합니다.</p></div>${href('advanced','심화 과정 보기 →','btn')}</div>
 <div class="heading"><div><small>FOUNDATIONS　 /　 01–24</small><h2>기본 과정</h2></div><span>6개 파트　/　약 13시간</span></div>
 <div class="grid">${grid('','start')}</div>
 <div class="heading"><div><small>ADVANCED　 /　 25–48</small><h2>심화 과정</h2></div><span>6개 파트　/　약 18시간</span></div>
 <div class="grid">${grid('','deep')}</div>
 <div class="heading"><div><small>PLATFORM　 /　 49–80</small><h2>플랫폼 과정</h2></div>${href('platform','학습 경로와 도구 →','textlink')}</div>
 <div class="grid platform-grid">${grid('','platform')}</div>
 <div class="footerline"><div><h3>로컬 실습 준비</h3><p>기본 과정은 Python과 CPU로 실행합니다. YOLO와 운영 도구는 필요한 수업에서 추가합니다.</p></div>${zip}</div>`;
}
function course(advanced=false){
 if(advanced){
   const n=state.last>=25&&state.last<=48&&!done(state.last)?state.last:lesson.findIndex((a,i)=>i>=24&&i<48&&!done(i+1))+1||25;
   const completed=state.done.filter(i=>i>=25&&i<=48).length;
   return sub('ADVANCED　 /　 25–48','심화 과정','24개 실습 · 약 18시간. 25강부터 순서대로 진행하거나 33강에서 산업 사진 분석을 바로 시작하세요.')+
   `<section class="manage"><div><b>심화 완료 ${completed} / 24</b><div class="progress"><i style="width:${completed/24*100}%"></i></div></div><div class="buttons">${href('lesson/'+n,pad(n)+'강 '+(completed===24?'다시 보기':'시작하기')+' →','btn')}${href('code','설치와 코드','btn white')}${href('study','전체 진도','textlink')}</div></section>
   <div class="paths">${[[36,'검증 오탐 조사','임계값을 바꿔 보는 64장'],[43,'분할 결과 읽기','최소 면적과 미검의 관계'],[48,'센서 고장 재생','종료 로그가 늦는다면?']].map(([i,t,d])=>href('lesson/'+i,`<small>${i}강　 /　브라우저 실험</small><b>${t} ↗</b><span>${d}</span>`)).join('')}</div>
   <input id="filter" type="search" aria-label="심화 수업 검색" placeholder="심화 검색　예) 38강, ONNX, 칼만">
   <div class="grid" id="catalog">${grid('','deep')}</div>
   <div class="footerline"><div><h3>실습 환경</h3><p>합성 예제와 참조 결과가 들어 있습니다. 산업 사진과 가중치는 개인 실습 환경에서 별도로 받습니다.</p></div>${zip}</div>`;
 }
 return sub("COURSE　/　80 LESSONS","커리큘럼","회차를 순서대로 진행하거나 궁금한 도구부터 찾아보세요. 수업마다 예제, 실행 명령과 확인 문제가 있습니다.")+
 `<section class="manage"><div><b>완료 ${state.done.length} / 80　·　정답 ${state.correct.length} / 80</b>${progress()}</div><div class="buttons">${href('progress','기기 간 진도 옮기기','btn')}${progressFiles()}</div></section>
 <p class="progress-tip">이 브라우저에 저장된 진도입니다. 다른 기기에서는 진도 링크를 열어 합칠 수 있습니다. 메모까지 옮기려면 JSON 파일을 이용하세요.</p>
 <div class="deep-jump p-jumps">${href('platform','49~80강 플랫폼 과정과 역할별 경로 →','textlink')}${href('advanced','25~48강 심화 과정만 보기 →','textlink')}</div>
 <input id="filter" type="search" aria-label="수업 검색" placeholder="수업 검색　 예) Kafka, 검출, ROI, 시각 정렬">
 <div class="grid" id="catalog">${grid()}</div>`;
}
function studyControls(deep=false){
 Q('#filter').oninput=e=>Q('#catalog').innerHTML=grid(e.target.value,deep?'deep':'all');
 if(deep)return;
 bindProgressFiles();
}
// Keep the same order on every device, even when a lesson moves to another number.
function quizChoices(question,correct,b,c){
 let hash=0x811c9dc5;
 for(const ch of 'vision-lab:'+question)hash=Math.imul(hash^ch.codePointAt(0),0x01000193)>>>0;
 const answers=(hash&1)?[b,c]:[c,b],right=hash%3;
 answers.splice(right,0,correct);
 return {answers,right};
}
const guided=n=>n>=13&&n<=16?cycleLessons:n>=17&&n<=24?fieldLessons:n>=25&&n<=80?caseLessons:null;
function reader(n){
 let [title,q,p1,p2,p3,task,cmd,expected,quiz,a,b,c,exp,file,url,kind,min]=lesson[n-1],group=Math.floor((n-1)/4);
 changeProgress(s=>{s.last=n});
 const {answers,right}=quizChoices(quiz,a,b,c);
 let other=kind==='code'?'실습 환경':kind==='flow'?'전체 흐름':experiments.find(x=>x[0]===kind)[1]+' 실험';
 return `<div class="reader"><aside aria-label="수업 목차">
 <div class="toc-head">${href('study','← 전체 커리큘럼','textlink')}
 <button type="button" id="toc-up" aria-label="목차 위로" aria-controls="toc-list" hidden>↑</button>
 <button type="button" id="toc-down" aria-label="목차 아래로" aria-controls="toc-list" hidden>↓</button></div>
 <p>${state.done.length} / 80강 완료</p>${progress()}
 <div id="toc-list" class="toc-list" role="navigation" tabindex="0" aria-label="강의 목록">${chapters.map((v,i)=>`<details ${i===group?'open':''}><summary>${pad(i+1)}　${modules[i]}</summary>${lesson.slice(i*4,i*4+4).map((r,j)=>{const idx=i*4+j+1;return href('lesson/'+idx,`<span>${done(idx)?'✓':pad(idx)}</span> ${r[0]}`,n===idx?'selected':'')}).join('')}</details>`).join('')}</div></aside>
 <article class="article">
 <div class="breadcrumbs">${n>=49?href('platform','플랫폼 과정'):n>=25?href('advanced','심화 과정'):href('study','커리큘럼')} / ${chapters[group]}</div>
 <small>LESSON　${pad(n)}　 /　${min}분</small><h1>${title}</h1><div class="prompt">${q}</div>
 ${guided(n)?guided(n).page(n,[p1,p2,p3]):`<div class="words"><p>${p1}</p><p>${p2}</p><p>${p3}</p></div>`}
 <div class="inlinks">${href(kind,other+' 열기　↗','textlink')}${ext(url,'참고 자료','textlink')}</div>
 ${n>=49?platformLesson(n):n>=25?deepWidget(n):""}
 <div class="practice"><small>HANDS-ON</small><h2>${guided(n)?"로컬에서 확인하기 · 선택":"직접 해보기"}</h2><p>${task}</p>
 <div class="where">${n>=49?platformEnv(n):n>=25?requirementsFor(n):n===1?'터미널 준비는 03강에서 진행합니다.':n===3?'압축을 푼 vision-ai 폴더에서 시작하세요.':n===13?'Docker Compose v2와 비어 있는 로컬 포트 9092가 필요합니다. vision-ai 폴더의 가상환경에서 호스트 Python으로 실행하세요.':n===17?'3강 합성 데이터와 Docker Compose v2가 필요합니다. Kafka와 DB를 먼저 띄울 필요는 없습니다.':n>=14&&n<=18?'Docker 실습은 13강의 초기 설정을 먼저 확인하세요.':'03강을 마친 뒤 vision-ai 폴더와 가상환경에서 실행하세요.'} ${href('code','설치 안내 ↗')}</div>
 ${block(cmd)}<p class="ex"><b>확인할 결과</b>　${expected}</p>${src(file)}</div>
 ${n===10?trial():''}
 <div class="quiz"><small>CHECK　 /　01</small><h3>${quiz}</h3>${answers.map((v,i)=>`<button class="choice" data-right="${Number(i===right)}"><b>${'ABC'[i]}</b>${v}</button>`).join('')}<p id="answer" aria-live="polite">${state.correct.includes(n)?'지난번에 맞힌 문제입니다. 다시 풀어 보세요.':''}</p><template id="explain">${exp}</template></div>
 <details class="notes" ${state.notes[n]?'open':''}><summary>학습 메모　${state.notes[n]?'저장됨':''}</summary><textarea id="memo" maxlength="3000" aria-label="개인 학습 메모" placeholder="측정한 값과 다음에 확인할 점을 적어 보세요. 기밀 정보는 입력하지 마세요.">${esc(state.notes[n]||'')}</textarea><span>메모는 이 브라우저에 저장됩니다. 다른 기기로 옮기려면 진도 파일을 내보내세요.</span></details>
 <div class="bottomnav">${href(n>1?'lesson/'+(n-1):'study',n>1?'← 이전':'목차','btn white')}<button class="btn" id="complete">${done(n)?'✓ 완료 해제':'학습 완료'}</button>${href(n<lesson.length?'lesson/'+(n+1):'study',n<lesson.length?'다음 →':'진도 보기','btn white')}</div>
 <div class="progress-local"><span>이 브라우저에 저장됩니다.</span>${href('progress','다른 기기로 진도 옮기기 →','textlink')}</div></article></div>`;
}
function trial(){
 return `<section class="panel trial"><small>YOLO11n　 /　합성 시험 결과</small>
 <h2>박스는 모두 찾았는데 왜 한 건을 놓쳤을까?</h2>
 <p>CPU에서 8에포크 학습한 뒤 검출 점수 0.50, END 이후 연속 2회로 경보 조건을 고정했습니다. 적시 경보는 500~1,250 ms 사이 첫 경보를 셉니다.</p>
 <table><thead><tr><th>데이터</th><th>박스 검출</th><th>적시 경보</th><th>가성</th></tr></thead>
 <tbody><tr><td>검증 A~C</td><td>78 / 78</td><td>6 / 6</td><td>3건</td></tr><tr><td>미래 A~C</td><td>73 / 73</td><td>5 / 6</td><td>3건</td></tr><tr><td>신규 D</td><td>52 / 52</td><td>4 / 4</td><td>2건</td></tr></tbody></table>
 <p class="fine">박스 검출은 유효 프레임의 최상위 후보를 IoU 0.5로 대조한 결과입니다. 각 행의 전체 사이클은 24, 24, 16개입니다. 표는 한 번의 참조 실행 기록입니다.</p>
 <h3>시험 사이클 C24의 촬영 기록</h3>
 <div class="timeline">${Array.from({length:7},(_,i)=>`<div class="${i>=2?'lost':''}"><b>${i*250}</b>${i>=2?'누락':'관측'}</div>`).join('')}</div>
 <p>단위는 ms입니다. 이송이 끝난 500 ms부터 5장을 의도적으로 누락시켰습니다. 수집된 사진만 평가하면 이 사각지대가 사라집니다. 사건 평가는 독립적으로 기록한 이상 6건을 모두 분모에 남깁니다.</p>
 <div class="inlinks">${href('lab','두 모델의 검증 점수 비교 →','textlink')}${src('results/yolo-cpu.json')}</div></section>`
}
let tocObserver;
function bindContents(){
 const cur=Q('aside .selected'),pane=Q('#toc-list'),up=Q('#toc-up'),down=Q('#toc-down');
 function showArrows(){
   const end=pane.scrollHeight-pane.clientHeight;
   up.hidden=down.hidden=end<=1;
   up.disabled=pane.scrollTop<=1;
   down.disabled=pane.scrollTop>=end-1;
 }
 up.onclick=()=>pane.scrollBy(0,-pane.clientHeight*.8);
 down.onclick=()=>pane.scrollBy(0,pane.clientHeight*.8);
 pane.onscroll=showArrows;
 pane.addEventListener('toggle',showArrows,true);
 tocObserver=new ResizeObserver(showArrows);
 tocObserver.observe(pane);
 if(cur.offsetTop+cur.offsetHeight>pane.clientHeight)pane.scrollTop=Math.max(0,cur.offsetTop-pane.clientHeight*.55);
 showArrows();
}
function bindReader(n){
 guided(n)?.bind(n);
 if(n>=25&&n<=48)bindDeep(n);
 bindContents();
 QA('.choice').forEach(el=>el.onclick=()=>{
 const ok=el.dataset.right==='1';
 QA('.choice').forEach(x=>x.classList.remove('no','yes'));
 el.classList.add(ok?'yes':'no');
 Q('#answer').textContent=(ok?'정답입니다. ':'다시 생각해 보세요. ')+Q('#explain').content.textContent;
 if(ok)changeProgress(s=>{if(!s.correct.includes(n))s.correct.push(n)});
 });
 Q('#memo').oninput=e=>changeProgress(s=>{s.notes[n]=e.target.value});
 Q('#complete').onclick=()=>{
 const mark=!done(n);
 changeProgress(s=>{
   if(mark&&!s.done.includes(n))s.done.push(n);
   if(!mark)s.done=s.done.filter(x=>x!==n);
 });
 let y=window.scrollY;Q('#complete').textContent=done(n)?'✓ 완료 해제':'학습 완료';
 Q('aside p').textContent=state.done.length+' / 80강 완료';Q('aside .progress i').style.width=(state.done.length/lesson.length*100)+'%';Q('aside .selected span').textContent=done(n)?'✓':pad(n);window.scrollTo(0,y);if(storageOK)toast(`${state.done.length}강 완료　/　80강`)
 }
}
const pathData=[
 ['촬영 의무','Trigger','검사해야 할 시점이 생긴다','촬영 실패를 찾으려면 카메라와 별개인 트리거가 필요하다. 하나의 이송 사이클에 7개의 촬영 기회가 있다.','cycle=A16\ncamera=A\nexpected_ms=[0,250,500,750,1000,1250,1500]','카메라가 꺼져도 이 행은 남는가?',2],
 ['원본 저장','Object storage','원본과 메타데이터를 나눈다','원본 이미지는 실습용 파일 저장소에 두고 트리거에는 경로와 SHA-256을 남긴다. 06강에서 같은 흐름을 모의 S3로 바꿔본다.','data/images/val/A16_4.jpg\n160 × 96 px  /  1,000 ms\nkey=(A16,1000)','수집 성공으로 기록한 파일을 실제로 디코딩할 수 있는가?',6],
 ['시각 정렬','Event time','도착한 로그만 사용한다','A16은 500 ms에 이송을 마친다. 그 사실이 800 ms에 도착한다. 750 ms의 사진에 END를 붙이면 실제 서비스보다 많은 정보를 쓰게 된다.','state=MOVE  t=750 ms\nstate=END   t=1,000 ms','카메라와 설비의 공통 시간 기준은 무엇인가?',5],
 ['객체 탐지','Vision','어디에 무엇이 보이는가','색상과 공간 정보를 읽어 프레임당 상위 후보 하나를 반환한다. 점수는 부품을 닮은 정도로 읽는다. 이 시점에 잔류 여부는 확정되지 않았다.','frame=A16_4.jpg\nbox=[93,34,121,62]\nscore=0.899148','박스를 원본에 그렸을 때 실제 물체와 겹치는가?',9],
 ['사건 판정','State machine','검출 이력으로 경보를 연다','실습의 기본 조건은 END 상태, 점수 0.80 이상, 2회 연속이다. 1,000 ms와 1,250 ms의 검출이 하나의 적시 경보를 만든다.','first_ms=1250\ndeadline=1250\ntimely=true','한 번의 반사광을 실제 잔류와 구분했는가?',12],
 ['전달과 적재','Kafka · DB','같은 사건이 다시 도착해도 한 건으로 센다','로컬 확장 실습에서는 Kafka를 통해 사건 요약을 전달한다. PostgreSQL은 고유 행을 저장하고 MongoDB는 검토 문서를 보관한다. Redis는 잠시 동안 같은 키를 관찰한다.','topic=carrier.cycles.v1\nkey=A\nevent_id=<run_id>-A16','저장 뒤 소비자가 멈추면 어떤 단계가 재실행되는가?',13],
 ['모니터링','Grafana','알림 감소와 수집 누락을 구분한다','실행별·카메라별 집계 뷰에서 분모를 확인한다. Grafana에는 가성 수와 함께 촬영 누락과 적시 경보 수를 표시한다.','run=val\ncycles=24\ntimely=4 / 6\nfalse_alerts=3','확인할 수 없는 구간이 늘지는 않았는가?',18],
 ['재검토와 학습','Airflow · MLOps','사건 판정과 객체 주석을 각각 검토한다','Airflow 예제는 수집 대사를 수행한다. 품질을 통과한 데이터로 학습하고 후보를 승인하는 일은 별도 단계다. 수업에서는 결과 보고까지 진행한다. 실제 메시지나 설비 명령은 보내지 않는다.','manifest.jsonl → train → eval\nA_only / B_only / both / neither','새 버전에서만 놓친 실제 이상은 무엇인가?',24]
];
function flow(){
 return sub('SYSTEM MAP　 /　A16','한 사이클이 경보가 되기까지','단계를 선택해 입력값과 결과를 확인하세요. 실시간 관측에서 시작해 다음 학습을 위한 검토까지 이어집니다.')+
 `<div class="flowgrid"><section class="flowlist">${pathData.map((s,i)=>`<button data-step="${i}"><span>${pad(i+1)}</span><b>${s[0]}</b><em>${s[1]}</em></button>`).join('')}</section><section id="detail" class="panel" aria-live="polite"></section></div>
 <div class="footerline"><div><h3>모델을 서비스로 묶기</h3><p>동일한 검출기를 FastAPI, Docker와 Kubernetes로 옮깁니다.</p></div>${bridge(19)}</div>`;
}
function showStage(i){
 step=i;const s=pathData[i];
 QA('[data-step]').forEach((e,j)=>{e.classList.toggle('on',j===i);e.setAttribute('aria-pressed',j===i)});
 Q('#detail').innerHTML=`<small>STEP ${pad(i+1)}　 /　${s[1]}</small><h2>${s[2]}</h2><p>${s[3]}</p>${block(s[4])}<div class="hint"><b>점검 질문</b><p>${s[5]}</p></div>${bridge(s[6])}<div class="buttons"><button id="advance" class="btn">${i<7?'다음 단계 →':'처음으로 ↺'}</button>${href('lab','경보 실험','btn white')}</div>`;
 Q('#advance').onclick=()=>{showStage((i+1)%8);if(innerWidth<800)Q('#detail').scrollIntoView({block:'start'})}
}
function slider(id,label,min,max,initial,step=1){
 return `<label class="slider">${label}<output id="${id}Out" for="${id}">${initial}</output><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${initial}"></label>`
}
const get=id=>+Q('#'+id).value;
const indicate=(id,value)=>Q('#'+id+'Out').textContent=value;
const stats=list=>`<div class="stats">${list.map(([v,t])=>`<div><span>${t}</span><strong>${v}</strong></div>`).join('')}</div>`;
function labs(p){
 let head=sub('INTERACTIVE　 /　PLAYGROUND','가상 실험실','설치 없이 값을 바꾸며 결과를 비교하세요. 브라우저에서는 합성 데이터와 계산식만 사용합니다.')+`<div class="p-jumps p-shortcuts">${href('serving','GPU 대기열 실험 →','textlink')}${href('training','자동 학습 심사 →','textlink')}${href('faults','장애 훈련 →','textlink')}${planLink()}</div>`+tabs(experiments,p);
 if(p==='lab')return head+
 `<div class="simgrid"><section class="panel"><small>01　 /　POLICY</small><h2>경보 조건</h2>${window.YOLO_VAL?'<label class="modelpick">탐지 모델<select id="detector"><option value="base">고정 창 분류기</option><option value="yolo">YOLO11n</option></select></label>':''}${slider('th','검출 점수 문턱',.05,1,.8,.01)}${slider('k','연속 검출 횟수',1,4,2)}<label class="check"><input id="gate" type="checkbox" checked> END 로그가 온 뒤부터 판정</label><button class="btn white" id="reset">기본값 복원</button></section>
 <section class="panel"><small>02　 /　VALIDATION</small><h2>24개 사이클의 결과</h2><div id="stat" aria-live="polite"></div><div id="events" class="events"></div><div class="legend"><b>● 적시</b><b>▲ 가성</b><b>× 지연·미검</b><b>– 정상</b></div></section></div>
 <div class="panel trace"><div class="between"><div><small>03　 /　REPLAY</small><h2>사이클별 판정 근거</h2></div><select id="case" aria-label="사이클 선택">${data.map(v=>`<option value="${v[0]}">${v[0]} · ${v[1]?'실제 잔류':'정상'}${window.FRAMES[v[0]]?' · 영상':''}</option>`).join('')}</select></div>
 <div class="tracegrid"><div id="photo"></div><div><div id="scores"></div>${slider('tick','프레임 시각',0,6,4)}<p id="explanation"></p></div></div>
 <p class="fine">같은 합성 검증 영상에서 미리 구한 점수와 박스를 재생합니다. 모델마다 점수 분포가 다르므로 같은 문턱에서 출발한 뒤 각자 조정해 보세요. 500 ms 전 경보는 가성으로 집계하며, 실제 이상이라면 적시 검출에도 실패합니다. 영상은 A16, A17, A23, B16, B20에 포함됩니다. 박스는 현재 점수 조건을 통과한 후보입니다.</p></div>
 <div class="footerline"><div><h3>같은 영상에서 경보가 어떻게 달라질까요?</h3><p>연속 2회, 점수 0.80에서 두 모델을 비교하세요. 이후 0.50으로 낮추면 가성과 적시 경보가 어떻게 달라지나요?</p></div>${bridge(12)}</div>`;
 if(p==='iou')return head+`<section class="simgrid"><div class="panel"><small>BOX GEOMETRY</small><h2>예측 박스 이동</h2>${slider('dx','가로 이동',-90,90,40)}${slider('dy','세로 이동',-60,60,0)}${slider('side','예측 박스 한 변',40,160,120)}<button class="btn white" id="same">두 박스 일치시키기</button></div><div class="panel" id="ioView"></div></section><div class="footerline"><p>민트색은 정답, 주황색은 예측입니다. 교집합을 합집합으로 나눈 값이 IoU입니다.</p>${bridge(11)}</div>`;
 return head+`<div class="simgrid"><section class="panel"><small>BURST TEST</small><h2>피크 시간대 부하</h2>${slider('rate','초당 도착 클립',1,60,18)}${slider('fps','클립당 추론 수',1,30,8)}${slider('cap','장치당 처리량',10,400,100,10)}${slider('gpu','추론 장치 수',1,10,1)}${slider('seconds','피크 지속 시간',5,120,30,5)}</section><div class="panel"><small>QUEUE</small><h2>대기 작업 추정</h2><div id="queue"></div></div></div><div class="footerline"><p>시작 시 빈 큐, 균일한 입력, 선형 확장, 무손실을 가정합니다. 실제 지연은 재생 부하 시험으로 확인하세요.</p>${bridge(19)}</div>`;
}
function paintReplay(){
 const th=get('th'),k=get('k'),gate=Q('#gate').checked,tick=get('tick');
 indicate('th',th.toFixed(2));indicate('k',k+'회');indicate('tick',tick*250+' ms');
 const yolo=Q('#detector')?.value==='yolo'?window.YOLO_VAL:null;
 let events=data.map(([id,stuck,scores,known])=>{
 if(yolo)scores=yolo[id].map(pair=>pair[0]);
 let t=null,run=0;
 scores.forEach((v,i)=>{run=v!=null&&v>=th&&(!gate||known[i])?run+1:0;if(run>=k&&t===null)t=i*250});
 const hit=!!stuck&&t!==null&&t>=500&&t<=1250,fp=t!==null&&(!stuck||t<500);
 return {id,stuck,scores,known,t,hit,fp,miss:!!stuck&&!hit}
 });
 const count=k=>events.filter(e=>e[k]).length;
 Q('#stat').innerHTML=stats([[count('hit')+' / 6','적시 경보'],[count('fp')+'건','가성'],[count('miss')+'건','지연·미검']]);
 const selected=Q('#case').value;
 Q('#events').innerHTML=events.map(e=>`<button data-case="${e.id}" aria-pressed="${e.id===selected}" class="${e.hit?'hit':e.miss?'miss':e.fp?'fp':''}">${e.id}<b>${e.hit?'●':e.miss?'×':e.fp?'▲':'–'}</b></button>`).join('');
 let e=events.find(x=>x.id===selected);
 Q('#scores').innerHTML=`<div class="bars">${e.scores.map((v,i)=>`<button class="bar ${tick===i?'pick':''}" data-tick="${i}" aria-label="${i*250} ms 점수 ${v.toFixed(2)}"><span>${v.toFixed(2)}</span><i style="height:${100*v}%;background:${v>=th&&(!gate||e.known[i])?'#68d5ae':'#59736f'}"></i><em>${e.known[i]?'END':'MOVE'}</em></button>`).join('')}<div class="cut" style="bottom:${100*th}%"></div></div>`;
 let f=window.FRAMES[e.id]?.[tick];
 if(f){const [jpg,baseBox]=f,box=yolo?yolo[e.id][tick][1]:baseBox;
 const [x,y,x2,y2]=box||[];
 Q('#photo').innerHTML=`<div class="frame"><img alt="합성 이송 영상 ${e.id}, ${tick*250} ms" src="data:image/jpeg;base64,${jpg}">${box&&e.scores[tick]>=th?`<i style="left:${x/1.6}%;top:${y/.96}%;width:${(x2-x)/1.6}%;height:${(y2-y)/.96}%"></i>`:''}</div>`}
 else Q('#photo').innerHTML=`<div class="nopreview">${e.id}　/　점수 기록<br>프레임은 <button data-case="A16">A16</button> 등에서 확인하세요.</div>`;
 Q('#photo').innerHTML+=`<div class="caption">${e.id}　 /　 ${e.known[tick]?'END':'MOVE'}　 /　 점수 ${e.scores[tick].toFixed(3)}</div>`;
 Q('#explanation').innerHTML=`<b>${e.t===null?'경보 없음':'첫 경보 '+e.t+' ms'}</b>　${e.hit?'기한 안에 잔류를 잡았습니다.':e.fp?'잔류가 없거나 이송이 끝나기 전 경보입니다.':e.miss?'1,250 ms까지 이상을 잡지 못했습니다.':'정상 사이클에 경보가 없습니다.'}`;
}
function drawLab(p){
 if(p==='lab')return paintReplay();
 if(p==='iou'){
 let x=get('dx'),y=get('dy'),s=get('side'),a=120**2,b=s**2,
   overlap=d=>Math.max(0,Math.min(60,d+s/2)-Math.max(-60,d-s/2)),i=overlap(x)*overlap(y),u=a+b-i;
 for(let id of ['dx','dy','side'])indicate(id,get(id)+' px');
 Q('#ioView').innerHTML=`<svg viewBox="-180 -148 360 296" aria-label="정답과 예측의 겹침"><rect x="-180" y="-148" width="360" height="296" rx="8" fill="#152f2c"/><rect x="-60" y="-60" width="120" height="120" stroke="#61ebbc" fill="#61ebbc" fill-opacity=".25" stroke-width="2"/><rect x="${x-s/2}" y="${y-s/2}" width="${s}" height="${s}" stroke="#ffb472" stroke-width="2" fill="#ffb472" fill-opacity=".25"/></svg>${stats([[i,'교집합 px²'],[u,'합집합 px²'],[(i/u).toFixed(3),'IoU']])}`;return}
 for(let id of ['rate','fps','cap','gpu','seconds'])indicate(id,get(id));
 let r=get('rate')*get('fps'),c=get('gpu')*get('cap'),q=Math.max(0,r-c)*get('seconds');
 Q('#queue').innerHTML=stats([[r,'유입 / 초'],[c,'처리 / 초'],[q,'누적 대기']])+`<div class="load">요구량 / 처리 용량　${Math.round(100*r/c)}%<div class="progress"><i style="width:${Math.min(100,100*r/c)}%;background:${r>c?'#d98143':'#16886b'}"></i></div></div><p>${q?'피크가 끝나고 유입이 완전히 멈추면 밀린 추론을 처리하는 데 약 '+(q/c).toFixed(1)+'초가 더 걸립니다.':r===c?'이론적으로는 균형이지만 여유가 없습니다.':'현재 가정에서는 대기가 누적되지 않습니다.'}</p><div class="hint">장치별 부하를 70% 이하로 가정하면 최소 ${Math.ceil(r/(.7*get('cap')))}대가 필요합니다. 70%는 예시이며 병목이 디코더나 네트워크에 있다면 추정이 달라집니다.</div>`
}
const files=[['기본 실습','lab/scene.py','lab/media.py','lab/storage.py','lab/audit.py'],['모델 개발','lab/detector.py','lab/run.py','lab/yolo_lab.py','lab/anomaly.py','lab/compare.py','lab/test_lab.py'],['이벤트와 저장소','compose.yml','ops/replay.py','ops/init.sql','ops/search.json','ops/analytics.sql'],['서비스 운영','lab/api.py','Dockerfile','ops/k8s.yaml','ops/dags/vision_audit.py','ops/boards/inspection.json','capstone.md']];
files.push(['심화 실습과 평가','advanced/README.md','advanced/decision.md','advanced/requirements.txt','results/advanced.json','advanced/optics.py','advanced/detection.py','advanced/surface.py','advanced/features.py','advanced/experiment.py'],['주석과 모델 확장','advanced/labels.py','advanced/runtime.py','advanced/masks.py','advanced/anomaly_maps.py','advanced/motion.py','tests/check_advanced.py']);
files.push(['서빙과 장치','platform/README.md','platform/requirements.txt','platform/serving.py','platform/load_lab.py','platform/gpu-job.yaml'],['학습과 승인','platform/models.py','platform/anomaly.py','platform/adapters.py','platform/pipeline.py','platform/registry.py','ops/dags/vision_train.py'],['운영 실습','platform/operations.py','platform/evidence_mcp.py','tests/check_platform.py']);
function codepage(){
 return sub('QUICK START　 /　WSL · LINUX','실습 코드','기본, 심화, 플랫폼 과정은 같은 폴더를 사용합니다. 전체 자료를 받아 압축을 풀거나 Git으로 이 폴더만 가져오세요.')+
 `<div class="buttons">${zip}${ext(base+'README.md','전체 실행 안내','btn white')}${ext('https://github.com/bjpark-lab/bjpark-lab.github.io/actions/workflows/vision-lab-check.yml','통합 테스트 기록','btn white')}</div>
 <section class="panel code"><h2>01　작업 폴더 준비</h2><p>ZIP을 받았다면 압축을 푼 vision-ai 폴더에서 02로 넘어갑니다. Git으로 받으려면 새 작업 폴더에서 아래를 실행하세요.</p>
 ${block('git clone --depth 1 --filter=blob:none --sparse https://github.com/bjpark-lab/bjpark-lab.github.io.git vision-study\ncd vision-study\ngit sparse-checkout set vision-ai\ncd vision-ai')}
 <h2>02　CPU로 기준선 실행</h2><p>Python 3.11~3.12 권장. 기본 실행은 NumPy와 Pillow를 사용합니다. GPU, Docker, 외부 가중치가 필요하지 않습니다.</p>
 ${block(lesson[2][6])}
 <div class="hint">work/preview.png를 열고 work/predictions-val-report.json의 결과를 확인하세요. ${bridge(3)}</div>
 <h2>03　원하는 확장 실습 선택</h2><p>각 환경의 설치 명령과 결과 확인법은 아래 수업에 있습니다. 서비스는 개인 PC의 로컬 실습용이며 실제 설비와 연결하지 않습니다.</p><div class="jump">${[5,6,10,13,17,19,20,24].map(bridge).join('')}</div></section>
 <section class="panel code advanced-code"><small>ADVANCED　 /　 25–48</small><h2>04　심화 실습 준비</h2><p>기본 환경과 섞이지 않게 vision-ai 폴더에서 Python 3.12 가상환경을 따로 만듭니다. 아래는 WSL 또는 Linux CPU 기준입니다. GPU, CVAT, TensorRT는 선택 과제입니다.</p>
 ${block('python3.12 -m venv .venv-deep\nsource .venv-deep/bin/activate\npython -m pip install --index-url https://download.pytorch.org/whl/cpu torch==2.13.0 torchvision==0.28.0\npython -m pip install -r advanced/requirements.txt\npython lab/run.py all\npython advanced/optics.py 25')}
 <p>33강부터 개인 학습용 KolektorSDD 원본과 공개 ResNet18 가중치를 별도로 사용합니다. 사내 영상, 로그와 계정 정보는 올리지 마세요. 설치 없이 36·43·47·48강의 결과를 브라우저에서 탐색할 수 있습니다.</p>
 <div class="jump">${href('advanced','심화 목차 →','textlink')}${ext(base+'advanced/README.md','단계별 실행 안내','textlink')}${ext(base+'advanced/decision.md','최종 검토서','textlink')}</div></section>
 <section class="panel code advanced-code"><small>PLATFORM　 /　 49–80</small><h2>05　플랫폼 실습 준비</h2>
 <p>먼저 vision-ai 폴더에서 추가 패키지 없이 요청 재생과 후보 평가를 실행하세요. 80강은 요약을 work/platform/review.json에 저장합니다.</p>
 ${block('python platform/load_lab.py --burst\npython platform/pipeline.py 71\npython platform/operations.py 80\npython tests/check_platform.py')}
 <p>CPU 모델, ONNX, 로컬 MLflow와 MCP는 별도 가상환경에서 실행합니다. 패키지와 가중치를 받을 수 있는 개인 학습 환경을 사용하세요. 51~52강은 FFmpeg, 63~64강은 공개 가중치가 필요합니다.</p>
 ${block('python3.12 -m venv .venv-platform\nsource .venv-platform/bin/activate\npython -m pip install --index-url https://download.pytorch.org/whl/cpu torch==2.13.0 torchvision==0.28.0\npython -m pip install -r platform/requirements.txt\npython platform/serving.py repo')}
 <div class="p-jumps">${href('platform','역할별 학습 →','textlink')}${ext(base+'platform/README.md','플랫폼 실행 안내','textlink')}${href('resources','설계 문서 4종 →','textlink')}</div></section>
 <div class="heading"><h2>파일별 소스</h2></div><section class="grid files">${files.map(([label,...items])=>`<div class="panel"><h3>${label}</h3>${items.map(src).join('')}</div>`).join('')}</section>`;
}
function render(){
 tocObserver?.disconnect();
 tocObserver=null;
 const id=location.hash.slice(1),[k,num]=id.split('/'), p=platformRoute(k)||nav.some(x=>x[0]===k)||['lab','iou','capacity','lesson','advanced','progress'].includes(k)?k:'home';
 let n=valid(+num)?+num:1, route=platformRoute(p)||p==='lesson'&&n>=49?'platform':p==='lesson'||p==='advanced'||p==='progress'?'study':['iou','capacity'].includes(p)?'lab':p;
 Q('#nav').innerHTML=nav.map(([s,v])=>href(s,v,s===route?'current':'')).join('');
 const main=Q('#main');
 main.innerHTML=(p==='progress'?renderProgress():platformRoute(p)?platformPage(p):p==='home'?dashboard():p==='advanced'?course(true):p==='study'?course():p==='flow'?flow():p==='lesson'?reader(n):p==='code'?codepage():labs(p));
 if(p==='progress')bindProgress();
 if(platformRoute(p))bindPlatform(p);
 if(p==='lesson')bindReader(n);
 if(p==='study'||p==='advanced')studyControls(p==='advanced');
 if(p==='flow'){showStage(step);Q('main .title').insertAdjacentHTML('beforeend',href('architecture','플랫폼 구조와 장애 보기 →','textlink'))}
 if(experiments.some(v=>v[0]===p)){
 QA('main input,main select').forEach(el=>el.oninput=()=>drawLab(p));
 if(p==='lab')Q('#reset').onclick=()=>{if(Q('#detector'))Q('#detector').value='base';Q('#th').value=.8;Q('#k').value=2;Q('#gate').checked=true;drawLab(p)};
 if(p==='iou')Q('#same').onclick=()=>{Q('#dx').value=0;Q('#dy').value=0;Q('#side').value=120;drawLab(p)};
 drawLab(p)
 }
 document.title=Q('main h1').textContent+' · Vision Lab';
 window.scrollTo({top:0,behavior:'instant'});
}
document.addEventListener('click',async e=>{
 let b=e.target.closest('button');if(!b)return;
 if(b.matches('.copy')){
 const code=b.parentNode.querySelector('code');
 try{await navigator.clipboard.writeText(code.textContent);toast(b.closest('.fl-report')?'검토 메모를 복사했습니다.':'명령을 복사했습니다.')}
 catch{const r=document.createRange();r.selectNodeContents(code);getSelection().removeAllRanges();getSelection().addRange(r);toast('명령을 선택했습니다. 복사 단축키를 사용하세요.')}
 }
 if(b.hasAttribute('data-step')){showStage(+b.dataset.step);if(innerWidth<800)Q('#detail').scrollIntoView({block:'start'})}
 if(b.dataset.case){Q('#case').value=b.dataset.case;paintReplay()}
 if(b.hasAttribute('data-tick')){Q('#tick').value=b.dataset.tick;paintReplay()}
});
addEventListener('hashchange',render);
addEventListener('storage',e=>{if(e.key===key||e.key===null)onProgressChange()});
addEventListener('pageshow',e=>{if(e.persisted)onProgressChange()});
render();
if(!storageOK)toast('진도를 저장하려면 브라우저 저장소 접근을 허용하세요.');
