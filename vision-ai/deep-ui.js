"use strict";
// Each control recomputes a policy or selects a real experiment row. No upload or server API.
const evidence=window.STUDY_DATA;
const modelNames={global:'전체 평균',patch:'패치 기본',random:'임의 추가',hard:'어려운 정상 추가'};
function requirementsFor(n){
 const prereq=n<=30||n===37?'03강 합성 데이터':n===34||n===38||n===43?'33강 데이터':n===35||n===36||n===39||n===45||n===46?'33~34강 특징 캐시':'';
 return '심화 가상환경을 켜고 vision-ai 폴더에서 실행하세요.'+(prereq?' 먼저 '+prereq+'를 준비합니다.':'');
}
const deepTable=(columns,rows)=>`<table><thead><tr>${columns.map(s=>`<th scope="col">${s}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((v,i)=>i?`<td>${v}</td>`:`<th scope="row">${v}</th>`).join('')}</tr>`).join('')}</tbody></table>`;
const choose=(id,title,options,def)=>`<label>${title}<select id="${id}">${options.map(([k,v])=>`<option value="${k}" ${k==def?'selected':''}>${v}</option>`).join('')}</select></label>`;
const slide=(id,title,min,max,step,value)=>`<label class="drag">${title}<output id="${id}Val" for="${id}"></output><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${value}"></label>`;
function deepWidget(n){
 const data=evidence;
 const box=(tag,title,body)=>`<section class="deep-panel"><small>${tag}</small><h3>${title}</h3>${body}</section>`;
 const demo=(title,inputs,foot)=>box('TRY IT　 /　 브라우저 실험',title,`<div class="deep-tools">${inputs}</div><div id="deep-out" aria-live="polite"></div><p class="fine">${foot}</p>`);
 const caps={25:'원본 BGR · 잘못 해석한 RGB · 밝기 65%',26:'왼쪽부터 커널 1, 3, 7, 15. 아래 줄에서 얇은 선이 남아 있는지 찾아보세요.',27:'원본 · 열기 · 닫기. 가느다란 세로선과 가로 틈의 변화를 비교하세요.',28:'224×224 입력. 회색은 패딩, 노란 선은 변환한 박스입니다.',29:'왼쪽부터 stride 1, 2, 4의 수직 경계 반응을 같은 폭으로 확대했습니다.',30:'stride 8, 16, 32의 특징 반응. 무작위 가중치의 출력이므로 결함 점수로 해석할 수 없습니다.',44:'합성 검증 0번 장면의 예측. 두 인스턴스에 별도 마스크가 있습니다.'};
 let html='';
 if(data.thumbs[n])html=`<figure class="deep-figure"><img alt="${caps[n]}" src="data:image/png;base64,${data.thumbs[n]}"><figcaption>${caps[n]}</figcaption></figure>`;
 if(n===32)html=demo('세 후보 중 어느 박스가 남을까?',slide('dScore','점수 기준',0.4,0.95,.01,.5)+slide('dIou','NMS IoU',.3,.9,.01,.5),'A와 B의 IoU는 2/3입니다. 회색 점선은 제거된 박스입니다.');
 if(n===33)html=box('DATA　 /　 KSDD','검수 32장 제외 후',deepTable(['용도','그룹','사진','결함 사진'],Object.values(data.splits).map((v,i)=>[['학습','추가 수집','검증','시험'][i],v.groups,v.images,v.visible]))+`<p class="fine">${ext('https://www.vicos.si/resources/kolektorsdd/','KolektorSDD 원본과 이용 조건','textlink')} · ViCoS Lab / Kolektor Group · CC BY-NC-SA 4.0</p>`);
 if(n===35||n===36)html=demo('같은 검증 사진 64장으로 임계값 바꾸기',choose('dModel','점수 모델',Object.entries(modelNames).slice(0,2),n===35?'global':'patch')+`<button class="btn white" id="dReset">선택값 복원</button>`+slide('dCut','임계값',0,1,.001,.5),'각 칸은 사진 한 장입니다. 점수 내림차순으로 정렬했습니다. 선택값 복원은 저장된 정밀도를 그대로 사용합니다. 슬라이더는 0.001 단위입니다.');
 if(n===39)html=box('HOLDOUT　 /　 8개 그룹','잠긴 시험 결과 64장',deepTable(['구성','TP','FP','FN','AP'],Object.entries(data.experiment).map(([k,{test:t}])=>[modelNames[k],t.tp,t.fp,t.fn,t.ap.toFixed(3)]))+`<p class="fine">실험을 재현한 뒤 ${src('results/advanced.json')}과 비교하세요. 시험 결과로 임계값을 다시 고르지 않습니다.</p>`);
 if(n===42)html=box('GPU　 /　 선택 실습','엔진 변환 전 확인',`<p>설치 버전에서 빌드 옵션과 출력 비교 방법을 확인합니다. GPU 수치는 실습 장치에서 직접 채웁니다.</p>${ext('https://docs.nvidia.com/deeplearning/tensorrt/latest/api/migration/tensorrt-10x-to-11x-trtexec.html','TensorRT trtexec 버전별 변경 사항','textlink')}`);
 if(n===43)html=demo('작은 점을 무시하면 몇 장을 놓칠까?',choose('dProb','픽셀 점수',[.3,.5,.7,.9].map(n=>[n,n.toFixed(1)]),.5)+choose('dSize','최소 연결 면적',[1,4,16,64,128,256,512,1024].map(n=>[n,n+' px']),1),'정상 55장과 결함 9장의 실제 검증 결과입니다. 8방향으로 연결한 가장 큰 영역을 봅니다. 사진에 경보가 뜬 것과 흠집 위치까지 맞힌 것은 구분합니다.');
 if(n===45||n===46)html=box('NORMAL REFERENCE　 /　 167장','특징 한 행 이동 전후',deepTable(['모형','이동 전','이동 후','비율'],['memory','gaussian'].map(k=>{const r=data[k],a=r.normal_max_median,b=r.shifted_normal_max_median;return [k==='memory'?'메모리':'위치별',a.toFixed(2),b.toFixed(2),(b/a).toFixed(2)+'배']}))+`<p class="fine">정상 검증 사진 55장의 최고 점수 중앙값입니다. 교육용 구현과 ${ext('https://anomalib.readthedocs.io/en/latest/markdown/guides/reference/models/image/'+(n===45?'patchcore':'padim')+'.html','Anomalib 구현','textlink')}을 비교하세요.</p>`);
 if(n===47)html=demo('급정지 뒤 같은 관측을 받아들일까?',slide('dTime','관찰 시점',0,1600,100,1000),'원은 실제로 들어온 관측입니다. 500~700ms는 관측 공백, 900ms는 정지, 1,200ms는 관측 이상치입니다. 수치는 합성 궤적의 단일 실행 결과입니다.')+ext('https://arxiv.org/abs/1602.00763','다중 객체 추적을 위한 SORT 논문','textlink');
 if(n===48)html=demo('센서 결합과 지연을 함께 비교하기',choose('dK','연속 검출',[1,2,3,4].map(n=>[n,n+'회']),2)+slide('dDelay','로그 추가 지연',0,600,50,0),'각 칸은 첫 경보 시각(ms)과 결과입니다. 종료 800ms, 기한 1,200ms입니다. 경보가 없을 때 정상 장면은 무경보, 실제 잔류는 미검으로 표시합니다.')+ext(base+'advanced/decision.md','48강 최종 검토서와 예시 답안','textlink');
 return html+`<div class="hint"><b>한 단계 더</b><p>${lesson[n-1][17]}</p></div>`;
}
function deepCounts(tp,fp,fn){
 return `<div class="d-numbers"><div><span>검출 TP</span><b>${tp}</b></div><div><span>가성 FP</span><b>${fp}</b></div><div><span>미검 FN</span><b>${fn}</b></div></div>`;
}
function bindDeep(n){
 const out=Q('#deep-out');
 if(!out)return;
 const data=evidence,number=id=>Number(Q('#'+id).value);
 const set=(id,v)=>Q('#'+id+'Val').textContent=v;
 let locked=true;
 function draw(){
  if(n===32){
   const cut=number('dScore'),iou=number('dIou'),scores=[.9,.82,.55];
   set('dScore',cut.toFixed(2));set('dIou',iou.toFixed(2));
   const status=scores.map((s,i)=>s<cut?'점수 미달':i===1&&2/3>iou?'NMS 제거':'검출');
   out.innerHTML=`<svg viewBox="0 0 340 172" role="img" aria-label="세 박스의 위치와 유지 여부">${[0,4,28].map((x,i)=>`<rect x="${26+x*6}" y="29" width="120" height="120" stroke-width="3" fill="none" stroke="${status[i]==='검출'?['#067b64','#b84a04','#3b54ac'][i]:'#abb6b4'}" stroke-dasharray="${status[i]==='검출'?0:5}"/><text x="${26+6*x+(i===1?107:0)}" y="${i===1?166:21}" font-size="14">${'ABC'[i]}</text>`).join('')}</svg>`+deepTable(['후보','점수','처리'],scores.map((s,i)=>['ABC'[i],s.toFixed(2),status[i]]));
  }
  if(n===35||n===36){
   const name=Q('#dModel').value,cut=locked?data.experiment[name].cut:number('dCut'),v=data.validation;
   if(locked)Q('#dCut').value=cut;
   set('dCut',locked?'≈ '+cut.toFixed(6):cut.toFixed(3));
   const rows=v.scores[name].map((s,i)=>({s,label:v.y[i],k:s>=cut?(v.y[i]?'TP':'FP'):(v.y[i]?'FN':'TN')})).sort((a,b)=>b.s-a.s);
   const count=k=>rows.filter(r=>r.k===k).length;
   out.innerHTML=deepCounts(count('TP'),count('FP'),count('FN'))+`<div class="scoreboard">${rows.map(r=>`<span class="flag-${r.k}" title="${r.k} · ${r.s.toFixed(6)}">${r.k==='TN'?'–':r.k}</span>`).join('')}</div><p class="fine">정상 유지(TN) ${count('TN')}장　·　검토 대상 ${count('TP')+count('FP')}장　·　가성 예산 2장 ${count('FP')>2?'초과':'이내'}</p>`;
  }
  if(n===43){
   const row=data['unet-val'].image_sweep.find(v=>v.threshold===number('dProb')&&v.min_area===number('dSize'));
   out.innerHTML=deepCounts(row.tp,row.fp,row.fn)+[['결함 검출',row.tp,9],['정상 경보',row.fp,55]].map(([t,c,m])=>`<div class="d-bar"><span>${t}</span><div><i style="width:${100*c/m}%"></i></div><b>${c} / ${m}</b></div>`).join('');
  }
  if(n===47)drawTrack(number('dTime'),out);
  if(n===48)drawPolicies(number('dK'),number('dDelay'),out);
 }
 QA('.deep-tools input,.deep-tools select').forEach(el=>el.oninput=()=>{locked=el.id==='dModel';draw()});
 if(Q('#dReset'))Q('#dReset').onclick=()=>{locked=true;draw()};
 draw();
}
function drawTrack(t,out){
 const a=evidence.track,b=evidence['track-fast'];
 const x=t=>29+t*.225,y=v=>197-v*1.5;
 const line=(rows,k,stroke,dash)=>`<polyline fill="none" stroke="${stroke}" stroke-width="2.5" stroke-dasharray="${dash}" points="${rows.map(r=>x(r.ms)+','+y(r[k])).join(' ')}"/>`;
 Q('#dTimeVal').textContent=t+' ms';
 const r=a[t/100],s=b[t/100];
 out.innerHTML=`<svg viewBox="0 0 414 222" role="img" aria-label="합성 위치와 두 가지 칼만 추정 궤적">
 <rect x="${x(450)}" width="67.5" y="10" height="187" fill="#eef0ee"/>
 ${[0,40,80,120].map(v=>`<path d="M29 ${y(v)} H390" stroke="#dce7e3"/><text font-size="12" x="3" y="${y(v)+4}">${v}</text>`).join('')}
 ${[0,400,800,1200,1600].map(v=>`<text x="${x(v)}" y="216" text-anchor="middle" font-size="12">${v}</text>`).join('')}
 ${line(a,'x','#b84a04',0)}${line(b,'x','#01715c',0)}${line(a,'truth','#1c2e41',5)}
 ${a.filter(r=>r.measurement!==null).map(r=>`<circle cx="${x(r.ms)}" cy="${y(r.measurement)}" r="3" stroke="#32454a" fill="white" stroke-width="1.2"/>`).join('')}
 <path d="M${x(t)} 10 V197" stroke="#374a82" stroke-width="1.5"/></svg>
 <p class="fine">가로 시간(ms) · 세로 위치(px) · 점선 실제 위치</p>
 <p>실제 ${r.truth.toFixed(1)} px　/　관측 ${r.measurement==null?'누락':r.measurement.toFixed(2)+' px'}</p>`+
 deepTable(['가속도 분산','추정 위치','관측'],[r,s].map((v,i)=>[`<span style="color:${i?'#01715c':'#b84a04'}">q = ${i?'40000':'16'}</span>`,v.x.toFixed(2),v.measurement==null?'예측만':v.accepted?'수용':'거절']));
}
function firstAlert(row,mode,k,delay){
 let hits=0;
 for(let i=0;i<row.score.length;i++){
   const t=i*100,v=row.score[i];
   const hit=v!==null&&v>=.8&&(mode==='vision'||(t>=800&&t>=row.arrival+delay))&&(mode!=='fusion'||row.contact[i]===1);
   hits=hit?hits+1:0;
   if(hits===k)return [t<800||!row.stuck?'오경보':t<=1200?'적시':'지연',t];
 }
 return [row.stuck?'미검':'무경보',null];
}
function drawPolicies(k,delay,out){
 Q('#dDelayVal').textContent=delay+' ms';
 const names={normal:'정상',stuck:'잔류',glare:'반사광',gap:'촬영 공백',late:'로그 지연',sensor_fault:'센서 고장'};
 const rows=evidence.motion.map(row=>[names[row.name],...['vision','gated','fusion'].map(m=>{
   const [status,ms]=firstAlert(row,m,k,delay);
   return `<span class="${['오경보','미검'].includes(status)?'flag-FP':status==='지연'?'flag-FN':'flag-TP'}">${status}</span><br>${ms??'–'}`;
 })]);
 out.innerHTML=deepTable(['상황','영상만','종료 확인','센서 결합'],rows);
}
