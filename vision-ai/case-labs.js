"use strict";
// Lessons 25–80 use the same reader controls as the A16 case. No requests or writes.
const caseLessons=(()=>{
  const {section,more,tiles,fullCode}=cycleLessons.ui;
  const keywords=Object.fromEntries(Object.entries(caseNotes).map(([n,c])=>[
    n,[c.name,c.prompt,c.intro,c.question,...c.steps.map(s=>s.title),...c.options.map(o=>o.label)].join(' ')
  ]));
  const counts=n=>n.toLocaleString('en-US');
  const nav=n=>{
    const first=n-(n-1)%4;
    return `<div class="ev-nav" role="navigation" aria-label="${first}강부터 ${first+3}강까지">${Array.from({length:4},(_,i)=>{
      const j=first+i,c=caseNotes[j];
      return `<a href="#lesson/${j}"${j===n?' aria-current="page"':''}><b>${j}　${esc(c.name)}</b><span>${esc(c.prompt)}</span></a>`;
    }).join('')}</div>`;
  };
  const card=(keys,values)=>tiles(keys.map((s,j)=>[esc(s),esc(String(values[j]))]));
  const strip=(name,pct,legend)=>`<div class="cs-measure"><span>${esc(name)}</span><span class="cs-meter" aria-hidden="true"><i style="width:${Math.max(0,Math.min(pct,100))}%"></i></span><b>${esc(legend)}</b></div>`;
  const aside=s=>`<div class="ev-caption">${esc(s)}</div>`;
  const picture=(url,alt,cls='')=>`<img class="cs-image ${cls}" src="${url}" alt="${esc(alt)}">`;
  const thumb=n=>'data:image/png;base64,'+evidence.thumbs[n];
  const ink=(rgb,title)=>`<span class="cs-swatch"><i style="background:rgb(${rgb.join(',')})"></i>${esc(title)}</span>`;
  function swatches(option){
    return `<div class="cs-palette">${ink([15,114,111],'기준 픽셀')}${ink(option.values.map(Number),'선택한 입력')}</div>`;
  }
  function roi(y){
    return `<div class="cs-roi">${picture('data:image/jpeg;base64,'+window.FRAMES.A16[4][0],'A16 원본에 표시한 기준 박스와 복원 박스')}
      <i class="cs-true"></i><i style="top:${100*y/96}%"></i></div>`+aside('흰 점선이 원본 위치, 노란 선이 복원한 위치입니다. 정확히 복원하면 선이 겹칩니다.');
  }
  function colors(n,k){
    if(n===61){
      const c=['#eb4a2a','#24c47e','#fff'][k];
      return `<div class="cs-lamps" role="img" aria-label="원본의 빨간 표시등과 변환 후의 가상 표시등"><span>입력</span><i></i><span>변환 후</span><i style="background:${c};transform:translateX(${k?0:6}px)"></i></div>`;
    }
    const mask=n===62;
    const rect=(x,y,w,h,col,attr='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${col}" ${attr}/>`;
    const fig=mask?
      (k?rect(k===1?11:9,4,k===1?10:8,10,'#0c826b'):'')+rect(9,4,10,10,'none','stroke="#8f4307" stroke-width=".4" stroke-dasharray="1 .5"'):
      k===0?rect(4,5,12,9,'none','stroke="#0c6956" stroke-width=".4"')+rect(16,5,8,9,'none','stroke="#5460ad" stroke-width=".4"'):
      rect(4,5,12,9,'#0c826b')+rect(16,5,8,9,k===1?'#0c826b':'#555db4');
    const label=mask?'점선은 정답, 초록은 예측입니다. 전경 주변만 확대했습니다.':'두 마스크가 맞닿은 예시입니다. 각 작은 칸은 한 픽셀입니다.';
    const grid=mask?'':Array.from({length:4},(_,j)=>`<path stroke="#fafffb" stroke-width=".2" d="M4 ${5+j*3}h20"/>`).join('')+Array.from({length:6},(_,j)=>`<path stroke="#fafffb" stroke-width=".2" d="M${4+j*4} 5v9"/>`).join('');
    return `<svg class="cs-mask" viewBox="0 2 28 14" role="img" aria-label="${label}">${fig}${grid}</svg>`+aside(label);
  }

  // Presets run the full five periods in the same queue simulator as the serving lab.
  const scenarios={
    54:[{batch:1},{batch:2},{batch:4}],
    55:[{models:1},{models:12},{models:120}],
    56:[{gpus:1},{gpus:2},{gpus:3}],
    59:[{},{burst:true},{burst:true,gpus:3}],
    60:[{period:500},{period:500,gpus:3},{period:500,gpus:3,burst:true}],
    74:[{},{burst:true},null]
  };
  function replay(n,k){
    const override=scenarios[n][k];
    if(!override)return {values:['0','없음','계산 불가'],chart:aside('요청이 없어서 지연 분포도 없습니다.')};
    const p={cameras:600,models:12,gpus:2,batch:4,period:1000,wait:8,deadline:80,burst:false,rounds:5,...override};
    const r=replayGPU(p);
    const late=counts(r.late)+'건',p95=r.p95_ms+'ms',seen=r.timely_cameras+'대';
    const values=n===59?[p95,seen,counts(r.eligible_gaps)]:
      n===60?[p95,late,seen]:n===74?[counts(r.requests),p95,(r.late?100*r.late/r.requests:0).toFixed(r.late?1:0)+'%']:[r.mean_batch.toFixed(2),p95,late];
    const chart=strip('80ms 이내',100*(1-r.late/r.requests),counts(r.requests-r.late)+' / 3,000')+
      strip('성공 카메라',100*r.timely_cameras/p.cameras,r.timely_cameras+' / 600')+
      aside(`${p.burst?'동시':'분산'} 도착 · ${p.period}ms 주기 · 모델 ${p.models}개 · 작업자 ${p.gpus}개 · 최대 ${p.batch}장 · 5회 중 한 번이라도 기한을 지키면 성공 카메라에 포함합니다. GPU 실측은 아닙니다.`);
    return {values,chart};
  }

  function observed(n,k){
    const data=evidence;
    if(n===35||n===36||n===39||n===43){
      let t;
      if(n===35)t=k<2?data.experiment[k?'patch':'global'].val:null;
      if(n===39)t=data.experiment[['patch','random','hard'][k]].test;
      if(n===43)t=data['unet-val'].image_sweep.find(x=>x.threshold===.5&&x.min_area===[1,128,256][k]);
      if(!t){
        const limit=n===35 ? .5 : [data.experiment.patch.cut,.93,.99][k];
        t={tp:0,fp:0,fn:0};
        data.validation.scores.patch.forEach((v,i)=>{
          if(v>=limit)t[data.validation.y[i]?'tp':'fp']++;
          else if(data.validation.y[i])t.fn++;
        });
      }
      const {tp,fp,fn}=t;
      const values=n===36?[tp+fp+'장',fn+'장',fp?'남음':'제외']:n===43?[tp+fp+'장',fn+'장',fp+'장']:[tp,fp,fn].map(String);
      const chart=strip('결함 검출',100*tp/(tp+fn),tp+' / '+(tp+fn))+
        strip('정상 경보',100*fp/(64-tp-fn),fp+' / '+(64-tp-fn));
      return {values,chart};
    }
    if(n===47){
      const i=[5,10,12][k],points=[data.track[i],data['track-fast'][i]];
      const status=z=>z.measurement===null?'미입력':z.accepted?'사용':'거절';
      return {values:[...points.map(status),['사진 없음','정지','측정 튐'][k]],
        chart:aside(`실제 위치 ${points[0].truth}픽셀 · 두 추정값 ${points.map(x=>x.x.toFixed(2)).join(' / ')}픽셀`)};
    }
    if(n===48){
      const row=data.motion.find(r=>r.name===['stuck','glare','sensor_fault'][k]);
      const results=['gated','fusion'].map(mode=>firstAlert(row,mode,2,0));
      return {values:[...results.map(([v])=>v==='적시'?'경보':v),['적시','가성 감소','불일치'][k]],
        chart:aside('첫 경보 시각 · '+results.map(([,t])=>t==null?'없음':t+'ms').join(' / '))};
    }
    return null;
  }
  const taskFlags=[
    [true,true,true],[true,true,false],[true,null,true]
  ];
  function decision(known,visible,contact){
    if(!known)return '종료 대기';
    if(visible==null)return '미관측';
    if(contact==null||visible!==contact)return '검토';
    return visible?'잔류':'비어 있음';
  }
  function exercise(n,k){
    if(scenarios[n])return replay(n,k);
    const record=observed(n,k);
    if(record)return record;
    const opt=caseNotes[n].options[k];
    let values=opt.values,chart='';
    switch(n){
      case 25:chart=swatches(opt);break;
      case 26:
      case 27:{
        // The supplied panel is laid out horizontally by advanced/optics.py.
        const cols=n===26?4:3,col=n===26?k+1:k;
        chart=`<div class="cs-crop" style="--cols:${cols};--col:${col}">${picture(thumb(n),opt.label+' 적용 결과')}</div>`;
        if(n===26)chart+=strip('원래 대비',100*values[0]/169,values[0]+' / 169')+aside('위는 필터 결과, 아래는 경계입니다. 가운데 가느다란 세로선을 찾아보세요.');
        break;
      }
      case 28:{
        const offset=[45,0,90][k],sy=134/96,y=(34*sy+45-offset)/sy;
        values=[String(offset),y.toFixed(2),(y>34?'+':'')+(y-34).toFixed(2).replace('-', '−')];
        chart=roi(y);break;
      }
      case 29:{
        const stride=[1,1,2][k],width=3+2*stride;
        values=[String(stride),String(k===1?2:1),width+'칸'];
        chart=`<div class="cs-pixels" aria-label="원본에서 보는 범위 ${width}칸">${Array.from({length:11},(_,i)=>`<i class="${Math.abs(i-5)<width/2?'on':''}"></i>`).join('')}</div>`+aside('색이 채워진 부분이 가운데 출력 한 점을 계산할 때 참조한 원본 범위입니다.');break;
      }
      case 30:{
        const side=[160,320,640][k],positions=[8,16,32].map(s=>(side/s)**2);
        values=[String(side),side/160+'칸',counts(positions.reduce((a,x)=>a+x,0))];
        chart=aside('세 격자의 후보 위치 수 · '+positions.map(counts).join(' + '));break;
      }
      case 31:chart=strip('눈금 2',100*values[0],values[0])+strip('눈금 3',100*values[1],values[1]);break;
      case 32:{
        const cut=[.5,.5,.6][k],iou=[.5,.7,.5][k];
        const kept=['A','B','C'].filter((_,i)=>[.90,.82,.55][i]>=cut&&(i!==1||2/3<=iou));
        values=[cut.toFixed(2),iou.toFixed(2),kept.join(', ')];break;
      }
      case 34:{
        const positions=k===2?1:240,bytes=k===1?4:2,mib=367*positions*384*bytes/2**20;
        values=[String(positions),bytes+'바이트',mib.toFixed(k===2?2:1)+' MiB'];break;
      }
      case 38:{
        const overlap=[10,8,0][k],total=20-overlap;
        values=[String(overlap),String(total),(overlap/total).toFixed(2)];
        chart=strip('겹친 영역',100*overlap/total,overlap+' / '+total);break;
      }
      case 40:
      case 41:
      case 50:{
        const ms=n===40?[120,110,90][k]:n===41?[110,100,80][k]:[288,72,36][k];
        chart=strip('걸린 시간',100*ms/(n===50?288:120),ms+'ms');
        if(n!==50)chart+=aside('100ms 기준 · '+(ms>100?ms-100+'ms 초과':ms===100?'여유 없음':100-ms+'ms 여유'));
        break;
      }
      case 44:case 61:case 62:chart=colors(n,k);break;
      case 45:{
        const bank=[[1,2,3],[1,2,3,7.9],[1,2]][k],d=Math.min(...bank.map(x=>Math.abs(8-x)));
        values=[String(8-d),String(+d.toFixed(1)),d>=2?'검토':'통과'];break;
      }
      case 52:{
        const fps=k===2?5:20,px=k===0?57600:14400;
        values=[String(fps),counts(px),(10*fps*px*3/1e6).toFixed(2)+' MB/s'];break;
      }
      case 57:{
        const x=[.003,.006,2.8][k],q=h=>Math.min(127,Math.round(x*127/h))*h/127;
        const a=q(1),b=q(3);
        values=[String(+a.toFixed(5)),String(+b.toFixed(3)),a>0?(b>0?'없음':'±3만'):'둘 다'];break;
      }
      case 58:{
        const wait=[5,15,50][k],l=600*wait/1000;
        values=[wait+'ms',l+'건',l+3+'건'];break;
      }
      case 63:{
        const rows=[2304,115,1152][k],nums=rows*384;
        values=[counts(rows),counts(nums),counts(nums/256)+' KiB'];break;
      }
      case 67:{
        const picks=[3,6,12][k];
        values=[String(picks),100*picks/24+'%',12-picks+'건'];break;
      }
      case 69:{
        const id=trigger({quality:true,drift:true,ready:true,degraded:k>0,critical:k===2});
        const names={REQUEST_REVIEW:'검토',TRAIN_CANDIDATE:'후보 학습',REVIEW_CRITICAL:'긴급 검토'};
        values=[k?'예':'아니요',k===2?'중대 미탐':'없음',names[id]];
        chart=aside(id+' · '+gateText[id][0]);break;
      }
      case 71:{
        const misses=[0,0,1][k],falseDelta=[3,1,0][k];
        values=[String(misses),String(falseDelta),misses===0&&falseDelta<=1?'병행만':'탈락'];break;
      }
      case 75:{
        const b=2*k;
        values=[String(10-b),String(b),String(4-b)];
        chart=`<div class="cs-queue" aria-label="처리한 작업의 부서별 수">${['A'.repeat(10-b),'B'.repeat(b)].join('').split('').map(s=>`<b class="cs-${s}">${s}</b>`).join('')}</div>`+aside('부서별 완료 수를 묶어서 표시했습니다. 처리 순서와는 무관합니다.');break;
      }
      case 77:{
        const v=[true,false,null][k];
        values=[['있음','없음','미관측'][k],'없음',decision(true,v,false)];break;
      }
      case 78:{
        const state=decision(...taskFlags[k]);
        values=['S0'+(k+1),state==='검토'?'불일치':state,{'잔류':'담당자 검토','검토':'양쪽 대조','미관측':'카메라 확인'}[state]];break;
      }
      case 79:{
        const age=[30,5,31][k],seen=k===1;
        values=[age+'초',seen?'이미 있음':'없음',age<=30&&!seen?'1건':'0건'];break;
      }
      case 80:{
        const added=k===1?10:0;
        values=[k===1?'10회':'15회',added+'개',35+added+'%'];
        chart=strip('고유 과제',35+added,35+added+' / 100');break;
      }
    }
    return {values,chart};
  }

  function screen(n,i){
    const c=caseNotes[n],step=c.steps[i];
    return `<div class="ev-line"><b>모의 실험　/　${esc(c.name)}</b><span>${i+1} / 5</span></div>
      <div class="ev-track" aria-hidden="true"><div style="width:${(i+1)*20}%"></div></div>
      <h3>${esc(step.title)}</h3>${card(step.keys,step.values)}<p>${esc(step.why)}</p>`;
  }
  function demo(n){
    const c=caseNotes[n];
    return `<section id="ev-demo" tabindex="-1" class="ev-demo" aria-label="${esc(c.name)} 모의 실험">
      <div id="ev-status" aria-live="polite" aria-atomic="true">${screen(n,0)}</div>
      <div class="ev-actions">
        <button id="ev-prev" type="button" disabled>이전</button>
        <button id="ev-next" type="button">${esc(c.steps[1].title)} →</button>
      </div>${aside(c.source)}</section>`;
  }
  function result(n,k){
    const c=caseNotes[n],{values,chart}=exercise(n,k);
    return card(c.units,values)+chart+`<p>${esc(c.options[k].why)}</p>`;
  }
  function compare(n){
    const c=caseNotes[n];
    const rows=c.options.map((opt,i)=>[esc(opt.label),...exercise(n,i).values.map(String).map(esc)]);
    return fieldLabs.table('세 조건의 결과 비교',['선택',...c.units.map(esc)],rows);
  }
  function explore(n){
    const c=caseNotes[n];
    return `<section class="ev-inspect fl-explore" aria-labelledby="cs-title"><h3 id="cs-title">${esc(c.question)}</h3>
      <div class="ev-select" role="group" aria-labelledby="cs-title">
        ${c.options.map((opt,k)=>`<button type="button" data-cs-option="${k}" aria-pressed="${k===0}">${esc(opt.label)}</button>`).join('')}
      </div>
      <div id="fl-result" aria-live="polite" aria-atomic="true">${result(n,0)}</div>
      <details class="cs-compare"><summary>세 조건 한눈에 비교하기</summary><div></div></details>
    </section>`;
  }
  function page(n,p){
    const c=caseNotes[n],row=lesson[n-1];
    return `<div class="ev-course fl-course cs-course">
      <p class="ev-intro">${esc(c.intro)}</p>
      ${nav(n)}<button type="button" class="ev-skip">설치 없이 모의 실험부터 해보기 ↓</button>
      ${section('01','사례 따라가기')+demo(n)}
      ${section('02','조건 바꿔 보기')+explore(n)}
      ${section('03','실험 해설')}
      <p>${p[0]}</p><p>${p[1]}</p>
      ${more('실무에서 확인할 점과 코드',`<p>${p[2]}</p>${fullCode(row[13],row[14],'참고 자료') }`)}
    </div>`;
  }
  function bind(n){
    const c=caseNotes[n],demo=Q('#ev-demo'),prev=Q('#ev-prev'),next=Q('#ev-next');
    let current=0;
    const show=()=>{
      demo.focus({preventScroll:true});
      demo.scrollIntoView({block:demo.offsetHeight>innerHeight?'start':'center'});
    };
    const move=i=>{
      current=i;
      Q('#ev-status').innerHTML=screen(n,i);
      next.textContent=i<4?c.steps[i+1].title+' →':'처음부터 다시 ↺';
      if(!i&&document.activeElement===prev)next.focus({preventScroll:true});
      prev.disabled=i===0;
      const bounds=demo.getBoundingClientRect();
      if(bounds.top<0||bounds.bottom>innerHeight)demo.scrollIntoView({block:bounds.height>innerHeight?'start':'center'});
    };
    Q('.ev-skip').onclick=show;
    next.onclick=()=>move((current+1)%5);
    prev.onclick=()=>move(Math.max(current-1,0));
    const buttons=QA('[data-cs-option]');
    buttons.forEach((button,k)=>button.onclick=()=>{
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      Q('#fl-result').innerHTML=result(n,k);
    });
    const details=Q('.cs-compare');
    details.ontoggle=()=>{
      if(details.open&&!details.querySelector('table'))details.querySelector('div').innerHTML=compare(n);
    };
  }
  return {page,bind,keywords};
})();
