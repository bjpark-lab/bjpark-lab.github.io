"use strict";
const platformLinks=[['platform','학습 경로'],['serving','서빙 실험'],['training','자동 학습'],['architecture','구조도'],['faults','장애 훈련'],['glossary','용어집'],['resources','설계 문서']];
const platformRoute=p=>platformLinks.some(([k])=>k===p);
const planLink=(label='연간 계획 계산기 ↗',cl='textlink')=>`<a href="platform/capacity.html" class="${cl}">${label}</a>`;
const trackData=[
 ['서빙 아키텍트','카메라 요청이 몰려도 판정 주기를 지킬 수 있을까?','부하 재생 보고서와 배치·장치 수 결정 근거',[49,50,51,52,53,54,55,56,57,58,59,60,73,74,75,76,80],'serving'],
 ['모델 개발','같은 장면을 분류, 분할, 이상 탐지로 풀면 무엇이 달라질까?','네 계열 평가 카드와 실패 사례 검토서',[9,10,35,37,42,43,45,61,62,63,64,65,66,67,68,80],'training'],
 ['MLOps','어떤 신호를 보고 후보를 만들고 언제 배포를 중단할까?','데이터 스냅샷과 배포·복원 검토서',[17,18,23,38,65,66,67,68,69,70,71,72,73,74,76,80],'training'],
 ['에이전트 연계','판정 근거를 어디까지 자동으로 모을 수 있을까?','센서 불일치 조사와 승인 중복 방지 시연',[4,12,19,47,48,76,77,78,79,80],'architecture']
];
let trackId=0;
function platformLesson(n){
 const link=n<61?'serving':n<66?'architecture':n<73?'training':n<77?'faults':n<80?'architecture':'resources';
 const entry=platformLinks.find(([p])=>p===link);
 return `${n===62?`<figure class="mask-preview"><img alt="합성 표시등 입력과 정답 마스크 및 SegFormer 예측" src="${window.LAMP_MASK}"><figcaption>왼쪽부터 합성 입력, 정답, CPU 6에폭 예측</figcaption></figure>`:''}
 <div class="hint"><b>설계 노트</b><p>${esc(lesson[n-1][17])}</p><div class="p-jumps">${href(link,entry[1]+' →','textlink')}${[60,71,80].includes(n)?planLink():href('glossary','용어집','textlink')}${ext(base+'platform/README.md','실행 안내','textlink')}</div></div>`
}
function platformEnv(n){
 if(n===51||n===52)return 'FFmpeg와 ffprobe를 준비하세요. GStreamer와 실시간 수신은 선택 실습입니다.';
 if([49,53,57,61,62,63,64,65,70,78].includes(n))return '실습 코드 05의 플랫폼 환경을 사용하세요. '+([63,64].includes(n)?'공개 가중치는 허용된 환경에서만 받으세요.':'');
 return 'vision-ai 폴더에서 Python 3.12로 실행합니다. 주석 처리한 외부 도구는 선택 실습입니다.';
}
function platformHome(){
 const count=state.done.filter(n=>n>=49).length;
 return `<section class="road panel"><div class="between"><small>LEARNING PATHS　 /　 49–80</small><b>플랫폼 과정　${count} / 32</b></div>
 <h1>비전 플랫폼 설계 실습</h1><p>처리량과 감지 품질을 함께 검증하고, 배포 결정을 기록합니다. 역할별 추천 순서에는 필요한 앞 과정도 포함돼요.</p>
 <div class="p-switch">${trackData.map(([title],i)=>`<button data-track="${i}">${title}</button>`).join('')}</div>
 <div id="track"></div></section>
 <div class="heading"><h2>브라우저에서 바로 실험하기</h2><span>합성 사례　/　설치 불필요</span></div>
 <div class="paths p-cards">${[
 ['serving','01　 /　 INFERENCE','GPU 대기열과 배치','600대의 촬영이 겹치면 몇 건이 늦을까?'],
 ['training','02　 /　 RETRAINING','자동 학습 심사','미검을 모두 줄이고도 탈락한 후보를 확인해 보세요.'],
 ['faults','03　 /　 OPERATIONS','장애 대응 훈련','메모리 부족, Kafka 적체, 카메라 단절, 원본 누락을 진단합니다.'],
 ['architecture','04　 /　 SYSTEMS','플랫폼 구조도','수집에서 검토까지 각 단계의 코드와 장애를 연결합니다.'],
 ['planning','05　 /　 PLANNING','연간 계획 계산기','과제 수, 가용 인력, GPU와 검토 시간을 맞춰 봅니다.'],
 ['resources','06　 /　 DECISIONS','설계 문서 4종','실험 결과를 결정 기록과 배포 검토서에 남깁니다.']
 ].map(([id,k,title,d])=>`<a href="${id==='planning'?'platform/capacity.html':'#'+id}"><small>${k}</small><b>${title} ↗</b><span>${d}</span></a>`).join('')}</div>
 <div class="heading"><h2>플랫폼 과정 전체</h2><span>8개 파트　/　약 32시간</span></div>
 <input type="search" id="filter" aria-label="플랫폼 수업 검색" placeholder="수업 검색　예) Triton, PatchCore, MCP">
 <div id="catalog" class="grid platform-grid">${grid('','platform')}</div>
 <div class="footerline"><div><h3>로컬에서 결과 재현하기</h3><p>과정별 설치 방법과 주의사항은 ${href('code','실습 코드','textlink')}에서 확인하세요.</p></div>${zip}</div>`;
}
function chooseTrack(i){
 trackId=i;
 const [,question,out,sequence,tool]=trackData[i],target=sequence.find(v=>!done(v));
 const duration=sequence.reduce((s,n)=>s+(done(n)?0:lesson[n-1][16]),0);
 QA('[data-track]').forEach((b,k)=>b.setAttribute('aria-pressed',i===k));
 Q('#track').innerHTML=`<h2>${question}</h2><p>산출물　${out}</p><div class="p-steps">${sequence.map(n=>href('lesson/'+n,`<span>${done(n)?'✓ ':''}${pad(n)}</span> ${lesson[n-1][0]}`,done(n)?'passed':target===n?'now':'')).join('')}</div><div class="between"><b>경로 진도　${sequence.filter(done).length} / ${sequence.length}　·　남은 시간 ${Math.floor(duration/60)?Math.floor(duration/60)+"시간 ":""}${duration%60||duration===0?(duration%60)+"분":""}</b><div class="buttons">${href('lesson/'+(target||sequence[0]),target?target+'강 이어가기 →':'다시 보기 →','btn bright') }${href(tool,'실습 열기','btn ghost')}</div></div>`;
}
function platformNav(p){
 return `<div class="p-nav" aria-label="플랫폼 메뉴">${platformLinks.map(([id,t])=>href(id,t,id===p?'here':'')).join('')}${planLink('계산기 ↗','')}</div>`
}
function savePlatform(name,content,type='text/plain'){
 const el=document.createElement('a'),url=URL.createObjectURL(new Blob([content],{type:type+';charset=utf-8'}));
 el.href=url;el.download=name;el.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
}
// Same scheduling policy and percentile definition as platform/load_lab.py.
function replayGPU({cameras,models,gpus,batch,period,wait,deadline,burst,base=3,per=1,rounds=5}){
 const q=Array.from({length:models},()=>[]),head=q.map(()=>0),free=Array(gpus).fill(0);
 for(let r=0;r<rounds;r++)for(let i=0;i<cameras;i++)q[i%models].push([r*period+(burst?0:Math.floor(i*period/cameras)),i]);
 const rows=[],latencies=[],counts=Array(rounds).fill(0);let batches=0,late=0;
 while(rows.length<cameras*rounds){
   let first=Infinity,cam=Infinity,m;
   for(let j=0;j<models;j++){
     let item=q[j][head[j]];
     if(item&&(item[0]<first||item[0]===first&&item[1]<cam)){[first,cam]=item;m=j}
   }
   const pos=head[m],queue=q[m],device=free.indexOf(Math.min(...free));
   const start=Math.max(free[device],Math.min(first+wait,queue[pos+batch-1]?.[0]??Infinity));
   while(head[m]-pos<batch&&queue[head[m]]?.[0]<=start)head[m]++;
   let size=head[m]-pos,finish=start+base+per*size;
   batches++;free[device]=finish;
   for(let i=pos;i<head[m];i++){
     let [t,c]=queue[i],d=finish-t,bad=+(d>deadline);
     late+=bad;latencies.push(d);counts[Math.floor(t/period)]+=bad;
     rows.push([c,m,t,device,batches,size,start,finish,d,bad]);
   }
 }
 const last=new Map(),gaps=[];
 for(const r of rows.sort((a,b)=>a[7]-b[7])){
   if(r[9])continue;
   if(last.has(r[0]))gaps.push(r[7]-last.get(r[0]));
   last.set(r[0],r[7]);
 }
 const pct=a=>a.length?a.sort((a,b)=>a-b)[Math.ceil(.95*a.length)-1]:null;
 return {requests:rows.length,batches,mean_batch:rows.length/batches,p95_ms:pct(latencies),late,timely_cameras:last.size,valid_gap_p95_ms:pct(gaps),eligible_gaps:gaps.length,last_finish_ms:Math.max(...free),counts,rows};
}
const gpuKnobs=[
 ['cameras','카메라 수',10,4000,600,10],['models','모델 수',1,300,12],['period','요청 주기 (ms)',100,3000,1000,50],['gpus','GPU 수',1,16,2],
 ['batch','최대 배치',1,32,4],['wait','배치 대기 (ms)',0,50,8],['deadline','판정 기한 (ms)',5,1000,80,5],['base','배치 고정 비용 (ms)',0,20,3],['per','장당 비용 (ms)',1,12,1]
];
function gpuView(){
 return sub('LAB 01　 /　 SERVING','GPU 대기열과 동적 배치','분산 도착과 동시 도착을 같은 부하로 비교하세요. 다섯 주기 동안 발생한 모든 요청을 끝까지 처리하는 모의 실험입니다.')+
 `<div id="compactGpu"></div><div class="simgrid"><section class="panel p-control"><small>01　 /　 INPUT</small><h2>추론 조건</h2>
 <div class="p-switch"><button id="spread">분산 도착</button><button id="burst">동시 도착</button></div>
 ${gpuKnobs.map(([id,...args])=>slider('g-'+id,...args)).join('')}
 <div class="buttons"><button id="half" class="btn">주기 500ms</button><button id="resetGpu" class="btn white">기본값</button></div></section>
 <section class="panel"><small>02　 /　 REPLAY</small><h2>기한 안에 결과를 받은 카메라</h2><div id="gpuResults" aria-live="polite"></div>
 <div class="buttons"><button id="exportGpu" class="btn white">요청별 CSV ↓</button>${planLink()}</div></section></div>
 <section class="panel p-more"><small>03　 /　 QUEUE DEPTH</small><h2>시간에 따른 대기 요청 수</h2><div id="queueGraph"></div>
 <p>도착했지만 실행을 시작하지 않은 요청만 셉니다. 매 주기마다 대기열이 비는지, 이전 주기의 요청이 쌓이는지 비교하세요.</p></section>
 <div class="panel p-more"><h2>어떻게 계산했을까?</h2>
 <p>카메라 번호를 모델 수로 나눈 나머지로 모델을 정합니다. 가장 오래된 요청의 모델에 먼저 비는 GPU를 배정하고, 같은 모델의 배치가 차거나 대기 시간이 끝나면 실행합니다. 실행 시간은 고정 비용에 장당 비용 × 장수를 더합니다. 동률은 카메라 번호순입니다.</p>
 <p>지연 p95는 전체 요청을 정렬해 95% 지점에서 올림한 값입니다. 유효 간격은 같은 카메라에서 기한을 지킨 두 완료 시각의 차이입니다. 한 번도 성공하지 못한 카메라는 간격을 만들 수 없습니다. GPU별 속도 차이, 전송, 디코딩, 모델 교체와 폐기는 생략했습니다. 실측과 구분하세요.</p>
 <div id="reproduce"></div><div class="p-jumps">${bridge(54)}${bridge(59)}${bridge(60)}</div></div>`;
}
function drawPending(s,p){
 const changes=new Map();
 for(const row of s.rows){
    const arrival=row[2],start=row[6];
    changes.set(arrival,(changes.get(arrival)||0)+1);
    changes.set(start,(changes.get(start)||0)-1);
 }
 const final=Math.max(s.last_finish_ms,5*p.period),bins=360,values=Array(bins).fill(0);
 let pending=0,last=0;
 for(const [t,delta] of [...changes].sort((a,b)=>a[0]-b[0])){
   const x=Math.min(bins-1,Math.floor(t/final*bins));
   for(let i=last+1;i<x;i++)values[i]=pending;
   pending+=delta;last=x;
   values[x]=Math.max(pending,values[x]);
 }
 const peak=Math.max(...values);
 const points=values.map((v,i)=>(i*2)+','+(126-116*v/(peak||1)).toFixed(1)).join(' ');
 const ticks=Array.from({length:5},(_,r)=>(r+1)*p.period*718/final);
 Q('#queueGraph').innerHTML=`<div class="between"><b>최대 ${peak.toLocaleString('ko')}건</b><span>점선은 매 주기의 끝</span></div>
 <svg role="img" aria-label="구간별 최대 대기 건수. 전체 최댓값 ${peak}건" viewBox="0 0 718 132" preserveAspectRatio="none"><polygon fill="#ddf1e7" points="0,126 ${points} 718,126"/>${ticks.map(x=>`<line x1="${x}" x2="${x}" y1="1" y2="126" stroke="#7fa79b" stroke-dasharray="4 3"/>`).join('')}<polyline points="${points}" fill="none" stroke="#087158" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>
 <div class="between"><span>0 ms</span><span>${final.toLocaleString('ko')} ms</span></div>`;
}
function bindGPU(){
 let burst=false,last;
 function draw(){
   Q('#burst').setAttribute('aria-pressed',burst);Q('#spread').setAttribute('aria-pressed',!burst);
   const p={burst};
   for(let [k] of gpuKnobs){p[k]=get('g-'+k);indicate('g-'+k,p[k])}
   const s=last=replayGPU(p),n=p.cameras,lateRate=(100*s.late/s.requests).toFixed(1);
   Q('#gpuResults').innerHTML=`<div class="result-total"><b id="cameraCount">${s.timely_cameras} / ${n}대</b> <span>한 번 이상 성공</span></div>
   <div class="p-meter"><i style="width:${100*s.timely_cameras/n}%"></i></div>
   <div class="p-values">${[[s.p95_ms+' ms','지연 p95'],[s.late+'건','기한 초과 · '+lateRate+'%'],[s.mean_batch.toFixed(2)+'장','실제 평균 배치'],[(s.valid_gap_p95_ms??'—')+(s.eligible_gaps?' ms':''),'유효 간격 p95 · '+s.eligible_gaps+'쌍']].map(([x,t])=>`<div><span>${t}</span><b>${x}</b></div>`).join('')}</div>
   <h3>요청 주기별 기한 초과율</h3>
   ${s.counts.map((v,i)=>`<div class="p-rate"><span>${i+1}회차</span><div class="p-meter"><i style="width:${v/n*100}%"></i></div><b>${(v/n*100).toFixed(1)}%</b></div>`).join('')}
   <div class="hint">${s.requests.toLocaleString('ko')}건 요청 · ${s.batches.toLocaleString('ko')}회 실행<br>${n>s.timely_cameras?`${n-s.timely_cameras}대는 기한 안에 한 건도 완료하지 못했습니다. 유효 간격만 보면 이 카메라들이 빠집니다.`:s.late?'모든 카메라가 한 번 이상 성공했지만 일부 판정이 늦었습니다. CSV에서 카메라별 편차를 확인하세요.':'모든 요청이 기한을 지켰습니다. 주기를 줄이거나 도착 시각을 일치시켜 비교하세요.'}</div>`;
   Q('#compactGpu').textContent=`지연 p95 ${s.p95_ms} ms　·　기한 초과 ${lateRate}%`;
   drawPending(s,p);
   Q('#reproduce').innerHTML=block('python platform/load_lab.py '+gpuKnobs.map(([k])=>'--'+k+' '+p[k]).join(' ')+(burst?' --burst':''));
 }
 Q('#spread').onclick=()=>{burst=false;draw()};Q('#burst').onclick=()=>{burst=true;draw()};
 Q('#half').onclick=()=>{Q('#g-period').value=500;draw()};
 Q('#resetGpu').onclick=()=>{burst=false;for(let [k,,,v] of gpuKnobs)Q('#g-'+k).value=v;draw()};
 QA('.p-control input').forEach(el=>el.oninput=draw);
 Q('#exportGpu').onclick=()=>savePlatform('requests.csv','camera,model,arrival,device,batch,size,start,finish,latency,late\n'+last.rows.sort((a,b)=>a[2]-b[2]||a[0]-b[0]).map(r=>r.join(',')).join('\n')+'\n','text/csv');
 draw();
}
const triggerOptions=[
 ['critical','중대한 미검이 접수됐다'],['quality','영상·라벨 품질 검사를 통과했다'],['busy','이미 학습 중이거나 할당량이 찼다'],['drift','입력이나 점수 분포가 바뀌었다'],['degraded','독립 검토에서 성능 하락을 확인했다'],['ready','승인한 학습 자료가 충분하다'],['approved','담당자가 갱신 필요성을 승인했다']
];
function trigger(p){
 return p.critical?'REVIEW_CRITICAL':!p.quality?'CHECK_INPUT':p.busy?'WAIT':p.ready&&(p.degraded||p.approved)?'TRAIN_CANDIDATE':p.drift||p.degraded||p.approved?'REQUEST_REVIEW':'MONITOR';
}
const gateText={
 REVIEW_CRITICAL:['사람이 즉시 조사','사건과 배포 버전을 보존하고 영향 범위를 확인합니다. 학습이 끝나기를 기다리지 않습니다.'],
 CHECK_INPUT:['입력 격리','카메라 매핑, 누락, 판독 불가, 라벨 승인과 분할 누수를 확인하세요.'],
 WAIT:['실행 보류','기존 실행의 스냅샷과 큐 예산을 확인한 뒤 조건을 다시 평가합니다.'],
 TRAIN_CANDIDATE:['후보 생성','검증한 스냅샷으로 후보를 만들고 같은 사건에서 운영 버전과 대조합니다.'],
 REQUEST_REVIEW:['검토 표본 요청','독립 감사 자료에서 성능을 확인하고 승인한 입력을 확보합니다. 분포 변화 자체는 재학습 근거로 부족합니다.'],
 MONITOR:['관찰 유지','승인된 자료가 쌓여도 갱신 사유가 없다면 독립 표본을 계속 모읍니다.']
};
function trainingView(){
 return sub('LAB 02　 /　 AUTO TRAINING','자동 학습 심사','재학습을 시작할 근거와 새 모델을 배포할 근거를 따로 판정해 보세요. 실제 학습이나 배포를 요청하지 않습니다.')+
 `<div class="simgrid"><section class="panel"><small>01　 /　 TRIGGER</small><h2>어떤 신호가 들어왔나요?</h2>
 <div class="p-switch">${['분포 변화','성능 하락','입력 이상'].map((t,i)=>`<button data-preset="${i}">${t}</button>`).join('')}</div>
 <div id="signals">${triggerOptions.map(([k,label])=>`<label class="p-check"><input type="checkbox" id="t-${k}">${label}</label>`).join('')}</div>
 <p>위에서부터 중대 사건, 품질, 자원 순으로 먼저 확인합니다. 갱신 승인은 배포 승인과 구분합니다.</p></section>
 <section class="panel"><small>02　 /　 DECISION</small><div id="gate" aria-live="polite"></div>
 <h2>후보의 승격 심사</h2><p>합성 사건 24건에서 71강의 기준값 165와 학습 후보 130을 비교합니다.</p>
 <div class="p-values"><div><span>미검　기존 → 후보</span><b>4 → 0건</b></div><div><span>오탐　기존 → 후보</span><b>0 → 3건</b></div></div>
 ${slider('allowFP','추가 오탐 허용 (건)',0,5,1)}
 <label class="p-check"><input type="checkbox" id="newMiss">추가 검사에서 새로운 미검 발견</label>
 <div class="hint" id="promote" aria-live="polite"></div><p>제한값을 바꾸는 연습입니다. 실무에서는 결과를 열기 전에 기준을 고정합니다. 통과해도 사람의 승인 전에는 외부 효과를 차단합니다.</p>
 </section></div>
 <section class="panel p-more"><h2>정상 영상만 학습하는 과제라면</h2><p>PatchCore는 정상 뱅크, EfficientAD는 학생 모델과 통계를 갱신합니다. 승인한 정상 자료로 갱신하고 독립 평가 보고서를 만든 과제만 기간 내 한 번 셉니다. 알려진 이상 표본이 없으면 미검 검증이 남았음을 기록합니다.</p><div class="p-jumps">${bridge(69)}${bridge(71)}${planLink()}</div></section>`;
}
function bindTraining(){
 const read=k=>Q('#t-'+k);
 function draw(){
  let p=Object.fromEntries(triggerOptions.map(([k])=>[k,read(k).checked])),code=trigger(p),[title,reason]=gateText[code];
  Q('#gate').innerHTML=`<h2>${title}</h2><div class="p-result"><b id="gateCode">${code}</b><p>${reason}</p></div>`;
  const limit=get('allowFP'),miss=Q('#newMiss').checked;
  indicate('allowFP',limit);
  Q('#promote').innerHTML=code!=='TRAIN_CANDIDATE'?'후보 생성 대기 중입니다. 위 수치는 이전 비교 예제입니다. 성능 하락 예시를 선택해 보세요.':miss||limit<3?`<b>REJECT　승격 보류</b><p>${miss?'기존에 잡던 사건을 놓쳤습니다.':'추가 오탐 3건이 허용치 '+limit+'건을 넘었습니다.'}</p>`:'<b>SHADOW_ONLY　그림자 실행</b><p>추가 오탐이 제한 이내이고 새 미검이 없습니다. 후보의 출력을 별도로 관찰합니다.</p>';
 }
 function preset(i){
   for(let [k] of triggerOptions)read(k).checked=(i===0?['quality','drift','ready']:i===1?['quality','degraded','ready']:['drift','degraded','ready']).includes(k);
   Q('#newMiss').checked=false;Q('#allowFP').value=1;draw();
 }
 QA('[data-preset]').forEach((b,i)=>b.onclick=()=>preset(i));
 QA('main input').forEach(v=>v.oninput=draw);
 preset(0);
}
const stations=[
 ['카메라 수집','FFmpeg · RTSP','촬영 의무를 독립 로그에서 만들고 수신한 프레임을 원래 촬영 시각에 연결합니다.','종료 신호와 장치 시계가 달라 음성이 잘못 판정됨','프레임 번호와 PTS, 수신 시각 차이','platform/serving.py',51],
 ['원본과 이벤트','Object storage · Kafka','원본은 객체 저장소에 두고 사건 ID, 경로, 리비전, 발생 시간을 전달합니다. 재처리에 같은 키를 씁니다.','객체가 없는데 메타데이터만 도착함','원본 대사, 가장 오래된 이벤트 나이','ops/replay.py',13],
 ['모델 추론','Triton · ONNX','모델과 입력 모양에 따라 대기열을 나누고 같은 조건의 요청만 묶습니다.','버전이 잘게 나뉘어 배치가 차지 않음','실제 평균 배치, 대기와 실행 p95, GPU 메모리','platform/load_lab.py',54],
 ['사건 판정','State machine · Redis','종료 신호와 영상·접점의 유효 시간을 확인합니다. 빠른 조회용 상태에는 재구성 규칙을 둡니다.','늦은 접점을 현재 사건과 결합함','센서별 시각 차이, 판정 보류 사유','platform/operations.py',77],
 ['검토와 근거','PostgreSQL · MongoDB','사건과 판정 이력을 보존하고 부가 증거를 문서로 조회합니다. 담당자가 경보와 물체 정답을 구분합니다.','경보 오탐을 물체 부재로 잘못 기록함','재심률, 검토 지연, 미알림 감사','platform/pipeline.py',68],
 ['자동 평가','Airflow · MLflow','승인 스냅샷에서 후보를 만들고 검증 리포트를 남깁니다. 사람의 결정 뒤에만 제한 배포로 넘어갑니다.','재시도가 다른 데이터로 학습함','입력 해시, 새 미검, 오탐과 실행 이력','ops/dags/vision_train.py',71],
 ['배포와 관찰','Kubernetes · Grafana','기존 묶음과 후보의 결과를 대조하고 한정된 대상의 지연과 누락을 확인합니다.','규칙이 바뀌었는데 가중치만 복원함','카메라별 관측률과 버전별 오탐','ops/k8s.yaml',72],
 ['조사 지원','MCP · 읽기 전용','판정 이력을 읽어 근거와 권고를 제시합니다. 시연은 합성 사건 조회에서 끝납니다.','근거가 바뀐 뒤 예전 승인을 재사용함','근거 ID, 리비전 불일치, 재검토 건수','platform/evidence_mcp.py',78]
];
function archView(){
 return sub('MAP　 /　 SYSTEMS','비전 플랫폼 구조도','각 단계를 눌러 책임과 장애 사례, 확인할 지표와 관련 코드를 살펴보세요. 기술 조합은 학습을 위한 설계 예시입니다.')+
 `<div class="simgrid"><section class="panel p-map">${[['실시간 판정',[0,1,2,3]],['검수와 갱신',[4,5,6]],['05에서 근거 조회',[7]]].map(([t,ids])=>`<small>${t}</small><div>${ids.map(i=>`<button data-stage="${i}"><span>${pad(i+1)}</span>${stations[i][0]}</button>`).join('')}</div>`).join('')}</section>
 <section class="panel" id="station" aria-live="polite"></section></div><div class="hint">04에서 판정한 사건은 05에서 검토합니다. 06과 07의 평가·승인을 거친 새 묶음은 03과 04에 반영합니다. 08은 검토 이력을 조회하고, 설비 명령은 보내지 않습니다. ${href('flow','합성 사건 한 건 따라가기 →','textlink')}</div>`;
}
const handoffs=[
 ['촬영 의무','프레임과 시각',1],['프레임과 시각','사건 ID와 참조',2],['모델 요청','시각별 점수',3],
 ['영상과 접점','상태와 사유',4],['사건과 근거','승인한 라벨',5],['스냅샷','평가한 후보',6],['승인한 후보','모델과 규칙',2],['검토 중인 사건','근거와 권고',4]
];
function showStation(i){
 const [title,tool,role,failure,metric,file,n]=stations[i];
 QA('[data-stage]').forEach((b,k)=>b.setAttribute('aria-pressed',k===i));
 const [from,to,next]=handoffs[i];
 Q('#station').innerHTML=`<small>${pad(i+1)}　 /　 ${tool}</small><h2>${title}</h2><div class="exchange"><span>${from}</span><b aria-hidden="true">→</b><span>${to}</span></div><p>${role}</p><div class="hint"><b>장애 예시</b><p>${failure}</p><b>관측할 값</b><p>${metric}</p></div>${src(file)}<div class="p-jumps">${bridge(n)}${href('faults','장애 훈련 →','textlink')}</div>
 <div class="buttons"><button class="btn" id="nextStation">${pad(next+1)}　${stations[next][0]} →</button>${i===4?'<button id="evidenceStep" class="btn white">08　조사 지원 →</button>':''}</div>`;
 Q('#nextStation').onclick=()=>showStation(next);
 if(i===4)Q('#evidenceStep').onclick=()=>showStation(7);
}
const incidents=[
 ['GPU OOM','새 묶음 배포 직후 GPU 메모리 할당 실패가 반복됩니다.','0건','실패','0초','정상',1,'새 묶음을 격리하고 검증한 이전 묶음으로 복원합니다. 모델 준비 상태와 메모리 최고치, 기준 사건 출력을 확인합니다.'],
 ['Kafka 적체','재처리 작업을 시작한 뒤 최신 판정이 늦어졌습니다.','8,200건','정상','95초','정상',2,'현재 요청에 용량을 남기고 과거 사건은 별도 큐에서 처리합니다. 가장 오래된 요청의 나이와 중복 알림을 점검합니다.'],
 ['카메라 단절','다른 카메라의 이벤트는 평소처럼 도착합니다.','0건','정상','표본 없음','수신 0장',3,'카메라 시계와 마지막 프레임, 재연결 상태를 대조합니다. 복구 전의 빈 구간을 미관측으로 남깁니다.'],
 ['원본 누락','이벤트 100건의 경로 중 열두 건에 해당하는 이미지가 없습니다.','12건','정상','18초','88 / 100장',0,'누락된 사건을 격리합니다. 원본 쓰기와 색인 순서를 확인하고 복구 가능한 건만 같은 사건 키로 다시 대조합니다.']
];
const recovery=['객체와 색인을 대조해 누락 구간 격리','신규 배포 중단 후 이전 묶음 복원','실시간 큐와 과거 재생 분리','카메라 수신 경로와 연결 상태 확인'];
function faultView(){
 return sub('LAB 03　 /　 INCIDENTS','장애 대응 훈련','모의 지표로 첫 대응을 선택하세요. 복구 전에는 판정을 미확인으로 유지합니다. 실서버 설정은 변경되지 않습니다.')+
 `<div class="p-switch">${incidents.map(([t],i)=>`<button data-fault="${i}">${t}</button>`).join('')}</div><div id="incident" class="simgrid"></div>`;
}
function showFault(i){
 QA('[data-fault]').forEach((b,k)=>b.setAttribute('aria-pressed',k===i));
 const [,desc,lag,health,age,source,correct,reason]=incidents[i];
 Q('#incident').innerHTML=`<section class="panel"><small>01　 /　 SIGNALS</small><h2>${desc}</h2><div class="p-values">${[lag,health,age,source].map((x,j)=>`<div><span>${['대기 이벤트','모델 준비','최장 대기','원본 수신'][j]}</span><b>${x}</b></div>`).join('')}</div>${bridge(76)}</section><section class="panel"><small>02　 /　 TRIAGE</small><h2>먼저 무엇을 할까요?</h2>${recovery.map((r,j)=>`<button class="p-action" data-recover="${j}"><b>${j+1}</b>${r}</button>`).join('')}<div id="feedback" role="status" class="hint">사용자에게 정상 판정을 보내기 전에 근거의 유효성을 확인합니다.</div></section>`;
 QA('[data-recover]').forEach((b,j)=>b.onclick=()=>{
   QA('[data-recover]').forEach(x=>x.setAttribute('aria-pressed',x===b));
   Q('#feedback').innerHTML=j===correct?`<b>적절한 첫 대응입니다.</b><p>${reason}</p><button class="textlink" id="nextIncident">다음 상황 →</button>`:`<b>다시 확인하세요.</b><p>${['배포 직후 모델 준비 상태가 달라졌습니다.','이미지는 들어오지만 과거 요청이 밀려 있습니다.','들어오지 않는 영상부터 확인합니다.','이벤트 경로와 실제 객체 수가 다릅니다.'][i]}</p>`;
   if(Q('#nextIncident'))Q('#nextIncident').onclick=()=>showFault((i+1)%incidents.length);
 });
}
const terms=[
 ['ROI · 관심 영역','전체 화면에서 판정에 사용할 범위. 좌표계와 카메라 리비전도 함께 보관한다.',28],
 ['IoU · 교집합 비율','예측과 정답의 교집합을 합집합으로 나눈 값. 박스나 마스크의 겹침을 잰다.',43],
 ['Precision · 정밀도','양성 예측 중 실제 양성의 비율. 사건 단위라면 중복 알림을 먼저 정의한다.',11],
 ['Recall · 재현율','실제 양성 중 찾아낸 비율. 미알림 구간까지 확인할 독립 자료가 필요하다.',67],
 ['RTSP · 스트림 제어','미디어 세션을 설정하고 제어하는 프로토콜. 실제 영상 전송 방식과 시간 기준도 확인한다.',51],
 ['PTS · 표시 시각','스트림 시간축에서 프레임을 표시할 시점. 절대 촬영 시각으로 쓰려면 기준 시계와 맞춰야 한다.',51],
 ['디코딩 · Decode','압축된 영상을 픽셀로 복원하는 일. 출력 크기 감소와 디코더의 부하 감소는 따로 측정한다.',52],
 ['CUDA · 장치 연산','GPU 계산을 실행하는 플랫폼. 비동기 연산의 완료 시점을 구분한다.',49],
 ['Triton · 추론 서버','모델 저장소의 버전과 입출력 규약에 따라 추론 요청을 처리하는 서버.',53],
 ['Dynamic batching · 동적 배치','같은 모델의 호환 요청을 잠시 모아 함께 실행하는 방식.',54],
 ['MIG · GPU 분할','지원 GPU에서 메모리와 연산 자원을 독립된 인스턴스로 나누는 방식.',56],
 ['MPS · 프로세스 공유','여러 CUDA 프로세스가 GPU 연산을 동시에 활용하도록 돕는 서비스.',56],
 ['TensorRT · 추론 최적화','대상 GPU에서 모델을 실행할 엔진을 만드는 도구. 정밀도와 입력 범위를 검증한다.',57],
 ['Little의 법칙','안정된 시스템에서 평균 체류 건수는 평균 유입률과 평균 체류시간의 곱이다.',58],
 ['p95 · 95번째 백분위수','관측값을 정렬했을 때 약 95%가 이 값 이하인 경계. 빠진 관측 수를 함께 표시한다.',59],
 ['SLO · 서비스 수준 목표','관측 기간과 분모를 정한 측정 목표. 예를 들어 하루 검사 요청의 99%를 기한 안에 완료한다.',60],
 ['PatchCore · 정상 뱅크','정상 패치의 대표 특징을 저장하고 새 패치가 얼마나 멀리 떨어졌는지 측정한다.',63],
 ['EfficientAD · 교사와 학생','정상 영상에서 배운 특징 재현의 차이와 오토인코더를 이용하는 이상 탐지 모델.',64],
 ['어댑터 · Adapter','모델별 입출력을 공통 규약으로 변환한다. 평가 지표와 단위는 보존한다.',65],
 ['스냅샷 · Snapshot','한 번의 학습을 재현할 수 있도록 원본과 라벨, 분할 및 버전을 고정한 기록.',66],
 ['Uncertain · 판정 보류','근거 부족이나 충돌로 확정할 수 없는 사건. 사유별로 검토 경로를 정한다.',67],
 ['PSI · 분포 변화','고정한 구간별 두 분포의 비율 차이를 로그 비율로 가중해 합한 값.',69],
 ['드리프트 · Drift','기준 시점과 현재 사이 입력, 점수 또는 정답과의 관계가 바뀌는 현상.',69],
 ['MLflow · 모델 이력','실험과 산출물, 등록한 버전 및 별칭을 연결하는 도구.',70],
 ['DAG · Airflow','의존 관계가 순환하지 않는 작업 그래프. 실행과 평가 결과의 성공 여부를 구분한다.',71],
 ['Shadow · 그림자 실행','같은 입력을 후보에도 보내되 알림 등 외부 효과는 운영판에서만 내도록 분리한다.',72],
 ['Canary · 제한 배포','일부 대상에만 새 버전을 적용해 확대 또는 복원을 결정한다.',72],
 ['OOM · 메모리 부족','요청한 메모리를 할당할 수 없는 상태. 장치 메모리와 컨테이너 메모리를 구분한다.',76],
 ['Kafka lag · 소비 지연','일반적으로 로그 끝과 소비자가 커밋한 오프셋 차이. 시간 지연을 알려면 이벤트의 나이도 필요하다.',76],
 ['MCP · 도구 연결','클라이언트와 서버가 도구를 찾고 호출하는 규약. 호출 권한과 입력 검사는 별도로 설계한다.',78],
 ['멱등성 · Idempotency','같은 요청을 여러 번 받아도 의도한 효과는 한 번만 남는 성질.',79],
 ['커버리지 · Coverage','이 과정에서는 기준 운영 과제 중 자동 후보 생성과 독립 평가를 완료한 고유 과제의 비율.',80]
];
function glossaryView(){
 return sub('REFERENCE　 /　 '+terms.length+' TERMS','플랫폼 용어집','한글과 영문 약어, 수업 번호로 검색하세요. 용어를 누르면 연결된 실습이 열립니다.')+
 '<input type="search" id="filter" aria-label="용어 검색" placeholder="예) 드리프트, p95, 판정"><div id="dictionary" class="paths"></div>'
}
function fillTerms(){
 let term=Q('#filter').value.trim().toLowerCase();
 Q('#dictionary').innerHTML=terms.filter(row=>row.join(' ').toLowerCase().includes(term)).map(([t,d,n])=>href('lesson/'+n,`<small>${pad(n)}강 ↗</small><b>${t}</b><span>${d}</span>`)).join('')||'<p>일치하는 용어가 없습니다.</p>';
}
const documents=[['adr','아키텍처 결정 기록 (ADR)'],['benchmark','서빙 벤치마크'],['review','기술 검토서'],['release','배포 승인·복원']];
function docsView(){
 return sub('TEMPLATES　 /　 MARKDOWN','설계 문서 4종','문서를 골라 원문을 읽거나 Markdown 파일을 내려받으세요. ZIP의 platform/templates 폴더에도 들어 있습니다.')+
 `<div class="p-switch">${documents.map(([id,t],i)=>`<button data-doc="${id}">${t}</button>`).join('')}</div>
 <section class="panel"><div id="dochead" class="between"></div><pre id="md-preview"></pre></section>
 <div class="p-jumps">${bridge(80)}${planLink()}${href('code','전체 실습 코드','textlink')}</div>`
}
function displayDoc(i){
 const [id,t]=documents[i],md=window.PLATFORM_TEMPLATES[id];
 QA('[data-doc]').forEach((b,k)=>b.setAttribute('aria-pressed',k===i));
 Q('#dochead').innerHTML=`<h2>${t}</h2><button class="btn" id="getDoc">${id}.md ↓</button>`;
 Q('#md-preview').textContent=md;
 Q('#getDoc').onclick=()=>savePlatform(id+'.md',md,'text/markdown');
}
function platformPage(p){
 return platformNav(p)+({platform:platformHome,serving:gpuView,training:trainingView,architecture:archView,faults:faultView,glossary:glossaryView,resources:docsView}[p])();
}
function bindPlatform(p){
 if(p==='platform'){
   QA('[data-track]').forEach((b,i)=>b.onclick=()=>chooseTrack(i));
   chooseTrack(trackId);Q('#filter').oninput=e=>Q('#catalog').innerHTML=grid(e.target.value,'platform');
 }
 if(p==='serving')bindGPU();
 if(p==='training')bindTraining();
 if(p==='architecture'){QA('[data-stage]').forEach((b,i)=>b.onclick=()=>showStation(i));showStation(0)}
 if(p==='faults'){QA('[data-fault]').forEach((b,i)=>b.onclick=()=>showFault(i));showFault(0)}
 if(p==='glossary'){Q('#filter').oninput=fillTerms;fillTerms()}
 if(p==='resources'){QA('[data-doc]').forEach((b,i)=>b.onclick=()=>displayDoc(i));displayDoc(0)}
}
