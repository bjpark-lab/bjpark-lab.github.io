// Browser-only experiments. Never start a service, send alerts, or write study progress.
const fieldLabs=(()=>{
  const {tiles}=cycleLessons.ui, data=window.FIELD_DATA;
  const csv=xs=>xs.length?xs.join(', '):'없음';
  const ms=t=>t===null?'없음':t+'ms';
  const warn='ev-warn', good='ev-ok';
  const getRow=id=>window.REPLAY.find(r=>r[0]===id);
  const units=(labels,values,tone=[])=>tiles(labels.map((s,i)=>[s,values[i],tone[i]||'']));
  const table=(caption,heads,rows)=>`<table class="ev-table"><caption>${caption}</caption><thead><tr>${heads.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(([label,...values])=>`<tr><th scope="row">${label}</th>${values.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  // The bundled validation series has seven equally spaced samples per cycle.
  function events(threshold){
    return window.REPLAY.map(([id,actual,scores,known])=>{
      let first=null, hits=0;
      scores.forEach((v,i)=>{
        hits=known[i] && v!=null && v>=threshold?hits+1:0;
        if(hits===2 && first===null)first=i*250;
      });
      return [id,!!actual,first,scores.filter(v=>v!=null).length];
    });
  }
  const timely=([,actual,t])=>actual && t!==null && t>=500 && t<=1250;
  function stats(rows){
    const num=rows.length, positives=rows.filter(r=>r[1]).length;
    const hits=rows.filter(timely).length;
    const falseCount=rows.filter(([,actual,t])=>t!==null&&(!actual||t<500)).length;
    const missing=rows.reduce((n,r)=>n+7-r[3],0);
    return {num,positives,hits,falseCount,missing,
      pct:positives?(100*hits/positives).toFixed(1)+'%':'분모 없음',
      rate:num?(1000*falseCount/num).toFixed(2):'분모 없음'};
  }
  function panel(split,camera){
    const rows=split==='val'?events(.8):data.test;
    return stats(rows.filter(r=>!camera||r[0][0]===camera));
  }
  function paired(threshold){
    const base=events(.8),alt=events(threshold), byId=new Map(alt.map(r=>[r[0],r]));
    const groups=[[],[],[],[]];
    for(const row of base.filter(r=>r[1])){
      const candidate=byId.get(row[0]);
      groups[(timely(row)?0:2)+(timely(candidate)?0:1)].push(row[0]);
    }
    return {a:stats(base),b:stats(alt),groups,byId};
  }
  const stage=(title,values,why,action,tone=[])=>({title,values,why,action,tone});
  const steps={
    17:{label:'수집 대사',keys:['예정','유효','판정'],list:[
      stage('배치 작업을 수동으로 시작합니다',['784장','미확인','대기'],'이송 112번에 촬영이 7번씩 예정돼 있습니다. 파일이 온 횟수와 비교할 기준부터 정합니다.','경로 찾기'),
      stage('locate가 파일을 찾지 못했습니다',['784장','미확인','재시도'],'경로가 보이지 않는 상황을 가정합니다. 첫 작업이 실패하면 count와 audit은 아직 실행할 수 없습니다.','마운트 복구 후 재시도',['','',warn]),
      stage('경로 한 줄을 다음 작업에 넘깁니다',['784장','미확인','경로 확인'],'같은 경로가 다시 보입니다. locate가 돌려준 문자열을 count가 받아 manifest.jsonl을 읽습니다.','유효한 촬영 세기'),
      stage('count가 5장 차이를 발견했습니다',['784장','779장','대사 전'],'촬영 키는 784개, 중복 행은 0개입니다. 그중 valid가 참인 행만 세니 779장입니다. 이대로 통과해도 될까요?','실습 기준과 대조',['',warn]),
      stage('audit은 성공했고 누락은 남았습니다',['784장','779장','통과'],'이 실습은 C24에서 5장이 빠진 입력을 재현해야 합니다. 세 숫자가 기대와 일치했습니다. 누락 위치는 별도 조회로 확인합니다.',null,['','',good])
    ],caption:'첫 경로 오류는 가정한 장애입니다. 통과 조건은 제공된 vision_audit 코드와 같습니다.'},
    18:{label:'Grafana',keys:['검사','누락','적시 / 잔류'],list:[
      stage('먼저 검증 실행을 엽니다',['24건','0장','4 / 6'],'기본 val에서는 24번 검사했고 가성이 3건입니다. 실제로 부품이 남은 6번 중 4번을 기한 안에 잡았습니다.','시험 실행 열기'),
      stage('test의 가성이 3건에서 2건으로 줄었습니다',['24건','5장','4 / 6'],'두 실행의 적시 경보율은 66.7%로 같습니다. 표본이 다르고 test에는 누락이 있으니 가성 감소만으로 개선이라고 결론 내리기는 이릅니다.','카메라별로 나누기',['',warn]),
      stage('카메라 C에 누락이 몰렸습니다',['8건','5장','1 / 2'],'C에서 이송 8번에 촬영 56번을 기대했습니다. 실제로는 51장만 유효했습니다. 어느 이송인지 기록을 더 열어 봅시다.','C24 기록 대조',['',warn]),
      stage('C24는 이송이 끝날 때부터 보이지 않습니다',['1건','5장','0 / 1'],'0ms와 250ms의 사진만 남았습니다. 잔류가 실제로 있었어도 경보 조건을 확인할 영상이 없습니다.','카메라 B와 대조',['',warn,warn]),
      stage('B는 똑같이 한 건을 놓쳤지만 이유가 다릅니다',['8건','0장','1 / 2'],'B에는 촬영 누락이 없습니다. B24의 점수와 상태 조건을 봐야 합니다. C24와 같은 수집 장애로 묶을 근거가 없습니다.',null,['',good])
    ],caption:'기본 CPU 결과입니다. C24 상세는 Grafana 집계표에서 단서를 얻은 뒤 원본 기록으로 확인하는 단계입니다.'},
    19:{label:'A16 추론',keys:['요청','HTTP','연속 검출'],list:[
      stage('서버가 모델을 읽었습니다',['준비 확인','200','0회'],'GET /ready가 버전과 입력 크기를 반환합니다. 아직 사진은 보내지 않았습니다.','잘못된 파일 보내기'),
      stage('이미지 대신 문자열을 보냈습니다',['잘못된 입력','422','0회'],'경로 이름만 보내면 이미지로 열 수 없습니다. 이 응답을 정상 검사나 낮은 점수로 집계하면 안 됩니다.','JPEG 원본 보내기',['',warn]),
      stage('A16의 1,000ms 사진을 읽었습니다',['A16_4','200','1회'],'점수는 0.899입니다. 판정 프로그램이 END 상태와 점수를 대조해 한 번을 셉니다. 연속 두 번이 되기 전이라 아직 경보가 없습니다.','같은 사진 재전송'),
      stage('같은 요청을 한 번 더 받았습니다',['A16_4','200','1회'],'API는 같은 점수를 다시 반환합니다. 여기서는 호출자가 이송과 촬영 시각을 확인해 같은 사진을 두 번 세지 않습니다.','다음 시각 사진 보내기',['','',warn]),
      stage('다른 시각의 사진까지 두 번 연속입니다',['A16_5','200','2회'],'1,250ms의 점수는 0.966입니다. 판정 프로그램이 두 장의 시각과 상태를 확인한 뒤 처음 경보를 냅니다.',null,['','',good])
    ],caption:'API 응답은 참조 실행값입니다. 중복 제거와 연속 횟수 계산은 별도 호출자가 수행한다고 가정합니다.'},
    20:{label:'서비스 연결',keys:['Pod A','Pod B','요청 대상'],list:[
      stage('두 Pod가 모두 준비됐습니다',['준비','준비','2개'],'Service가 연결할 수 있는 후보가 두 개입니다. 요청을 반드시 한 번씩 번갈아 보낸다는 뜻은 아닙니다.','B의 준비 검사 실패'),
      stage('B의 /ready만 연속 실패했습니다',['준비','제외','1개'],'상태가 반영되면 새 연결은 A로 갑니다. B의 /live는 여전히 성공하므로 준비 검사 실패만으로 재시작하지 않습니다.','A도 준비 실패',['',warn]),
      stage('실행 중인 Pod가 있어도 연결할 곳이 없습니다',['제외','제외','0개'],'Service 주소는 남아 있지만 준비된 대상이 없습니다. 두 Pod의 준비 조건과 공통 의존성을 확인할 차례입니다.','A 준비 복구',[warn,warn,warn]),
      stage('A가 복귀하고 B는 생존 검사까지 실패했습니다',['준비','재시작','1개'],'B가 생존 검사 실패 기준에 도달해 컨테이너가 재시작합니다. 모델을 불러오고 준비 검사를 통과할 때까지 A만 요청을 받습니다.','B 로딩 완료',['',warn]),
      stage('B가 다시 준비됐습니다',['준비','준비','2개'],'두 Pod가 다시 요청 후보가 됐습니다. 실제 확인에서는 READY 열과 Service의 엔드포인트를 함께 봅니다.',null,['','',good])
    ],caption:'Pod A와 B는 예시 이름입니다. 각 장면은 검사 실패 기준과 상태 전파가 반영된 뒤의 새 연결을 보여줍니다.'},
    21:{label:'조회와 집계',keys:['기준 행','관측','확인한 차이'],list:[
      stage('결과 테이블에 779행이 있습니다',['779행','779장','모름'],'성공한 추론만 넣은 테이블입니다. 이 테이블 하나만 보면 원래 찍었어야 할 장수가 보이지 않습니다.','예정 원장 열기'),
      stage('원장에는 784번이 예정돼 있습니다',['784행','779장','5장'],'촬영을 요청할 때마다 별도로 기록한 행이 있습니다. 어느 요청에 결과가 없는지 두 표를 붙여 봅시다.','INNER JOIN 실행'),
      stage('양쪽에 있는 키만 남겼습니다',['779행','779장','0장'],'서로 짝이 있는 기록만 남아 5건의 흔적이 사라졌습니다. 이 결과에서 누락이 0으로 보이는 이유입니다.','예정 기준 LEFT JOIN',['','',warn]),
      stage('결과가 없는 촬영도 한 줄로 남습니다',['784행','779장','5장'],'예정 원장을 왼쪽에 두고 cycle과 ts로 연결합니다. 점수가 NULL인 행도 전체 행 수에는 포함됩니다.','NULL만 추리기',['','',good]),
      stage('다섯 장은 한 이송에서 빠졌습니다',['5행','0장','1개 이송'],'모두 C24이며 500ms부터 1,500ms까지 이어집니다. 누락 프레임은 5장이지만 영향을 받은 이송은 1건입니다.',null)
    ],caption:'SQLite 실습의 전체 합성 자료입니다. 18강의 test 한 실행보다 대상 범위가 큽니다.'},
    22:{label:'표면 비교',keys:['대상','단위','결과'],list:[
      stage('A16에 물체가 남아 있는지 찾습니다',['A16_6','박스','위치'],'사각형으로 위치를 표시합니다. 모서리에 배경이 들어가므로 사각형 넓이를 그대로 부품 면적으로 쓰기 어렵습니다.','경계가 필요하다면'),
      stage('예시 마스크에서 겹친 픽셀을 셉니다',['정답 4칸','예측 3칸','겹침 2칸'],'원리를 보여 주는 별도 도형입니다. 정답 4칸과 예측 3칸에서 두 번 센 겹침 2칸을 빼면 합집합은 5칸입니다.','겹침 점수 계산'),
      stage('같은 두 마스크에서 두 지표를 얻습니다',['합집합 5','IoU','0.40'],'IoU는 2 ÷ 5입니다. Dice는 겹친 수를 두 배로 해서 두 면적의 합으로 나누므로 4 ÷ 7 ≈ 0.57입니다.','정상 참조로 전환'),
      stage('정상 장면 중 가장 비슷한 한 장을 찾습니다',['A16_6','6 × 6','36칸'],'실습에는 픽셀 정답이 없습니다. 고정 영역을 36칸으로 줄여 정상 참조들과 비교하고 평균 차이가 가장 작은 참조를 고릅니다.','차이 지도 보기'),
      stage('A16_6의 차이를 36개 값으로 봅니다',['카메라 A','평균 거리','0.1129'],'검증 카메라 A에서 정상 참조와 가장 멀었던 프레임입니다. 차이가 큰 칸은 검토할 위치입니다. 실제 결함 면적을 확정할 수는 없습니다.',null)
    ],caption:'2~3단계의 픽셀 예시는 계산용입니다. 4~5단계는 합성 영상으로 실행한 실제 RGB 비교입니다.'},
    23:{label:'카메라 D',keys:['유효 영상','적시 / 잔류','가성'],list:[
      stage('카메라 D에서 경보가 없습니다',['미확인','미확인','미확인'],'메신저 기록만으로는 정상 가동과 감시 공백을 구별할 수 없습니다. 먼저 촬영 및 추론 기록을 대조합니다.','촬영 원장 대조'),
      stage('예정한 112장이 모두 들어왔습니다',['112장','미확인','미확인'],'이송 16번에 7장씩 있고 모든 프레임에 점수가 있습니다. 17강 C24에서 보았던 파일 누락은 없습니다.','독립 정답 열기',[good]),
      stage('잔류 네 건 모두 놓쳤습니다',['112장','0 / 4','0건'],'D00, D04, D08, D12에 실제 잔류가 있었습니다. 미알림 건까지 검토해야 이 사실을 알 수 있습니다.','위치만 보정',['',warn]),
      stage('위치만 맞추면 한 건을 회복합니다',['112장','1 / 4','0건'],'같은 모델과 문턱을 두고 합성 장면의 이동량만 되돌리자 D04가 회복됐습니다. 밝기도 영향을 주는지 분리해 볼 수 있습니다.','위치와 밝기 보정'),
      stage('네 건을 잡지만 가성도 생깁니다',['112장','4 / 4','2건'],'D02와 D09가 새 가성입니다. D로 가설을 세우고 실험했으므로 출시 전에는 새 기간이나 독립된 카메라에서 다시 검증합니다.',null,['',good,warn])
    ],caption:'합성 장면에서 이미 아는 이동량과 밝기 배율을 사용한 사후 진단입니다. 실제 카메라의 보정값으로 사용하지 않습니다.'},
    24:{label:'승격 검토',keys:['기준 A','후보 B','확인 대상'],list:[
      stage('다른 조건은 고정하고 문턱만 바꿉니다',['0.80','0.40','24건'],'같은 모델, 같은 검증 파일, END 이후 연속 2회 조건입니다. 먼저 실제 잔류 6건만 짝지어 비교합니다.','적시 경보 비교'),
      stage('기한 안에 잡은 건수가 늘었습니다',['4 / 6','6 / 6','+2건'],'증가분 외에 기존에 잡던 사건을 잃지는 않았는지도 확인해야 합니다. 같은 이송 ID를 양쪽에서 하나씩 찾습니다.','사건 ID 대조',['',good]),
      stage('회복한 두 건은 모두 카메라 B입니다',['미탐','1,250ms','B16'],'B16은 경보가 없었다가 마감 시각에 잡혔습니다. B20은 1,500ms에서 1,000ms로 앞당겨졌습니다. A에서만 잡은 잔류는 없습니다.','가성 비용 확인'),
      stage('가성은 양쪽 모두 3건입니다',['3 / 24','3 / 24','검토 부담'],'이번 검증 묶음의 가성 건수는 같습니다. 카메라 구성과 조명이 달라지면 결과도 달라질 수 있습니다.','승격 근거 점검'),
      stage('다음 단계는 독립 시험입니다',['기준 유지','시험 후보','승격 보류'],'검증에 쓴 실제 잔류가 여섯 건뿐입니다. 별도 표본에서 중대 미탐, 가성, 지연과 복구 가능성을 확인한 후 확대 여부를 결정합니다.',null,['','',warn])
    ],caption:'정책 A와 B는 같은 모델을 씁니다. 카메라 이름 A, B와 정책 이름을 구분하세요.'}
  };

  function shot(name,source,box){
    const [x,y,x2,y2]=box;
    return `<figure class="fl-shot"><div><img alt="${name} 합성 영상과 표시한 영역" width="160" height="96" src="data:image/jpeg;base64,${source}"><i aria-hidden="true" style="left:${x/1.6}%;top:${y/.96}%;width:${(x2-x)/1.6}%;height:${(y2-y)/.96}%"></i></div><figcaption>${name}</figcaption></figure>`;
  }
  function mapView(example){
    const peak=Math.max(...example.heat);
    return `<div class="fl-heat" role="img" aria-label="차이가 클수록 밝은 6행 6열 지도. 최댓값 ${peak.toFixed(4)}">${example.heat.map(v=>{
      const c=Math.floor(255*Math.min(1,v/.15));
      return `<i style="background:rgb(${c},${c},${c})"></i>`;
    }).join('')}</div>`;
  }
  function mask(showAnswer){
    const truth=[0,1,3,4],prediction=[1,2,4];
    const draw=(label,arr)=>`<figure><div class="fl-mask">${Array.from({length:9},(_,i)=>`<i class="${arr.includes(i)?'on':''}">${arr.includes(i)?'1':'0'}</i>`).join('')}</div><figcaption>${label}</figcaption></figure>`;
    return `<div class="fl-masks">${draw('정답',truth)}${draw('예측',prediction)}${showAnswer?draw('겹침',[1,4]):''}</div>`;
  }
  function gaps(){
    return `<div class="fl-times" aria-label="C24의 일곱 촬영 시점, 밀리초">${Array.from({length:7},(_,i)=>{
      const lost=data.missing.includes(i*250);
      return `<div class="${lost?'fl-lost':''}"><b>${i*250}</b>${lost?'누락':'유효'}</div>`;
    }).join('')}</div>`;
  }
  const dagSteps=['locate','count','audit'];
  function graphic(n,i){
    if(n===17){
      const line=[
        ['대기','대기','대기'],['실패','대기','대기'],['성공','실행','대기'],['성공','성공','실행'],['성공','성공','성공']
      ][i];
      return `<div class="fl-path">${line.map((v,j)=>`<span class="fl-${['성공','실패','실행'].indexOf(v)+1}"><b>${dagSteps[j]}</b>${v}</span>`).join('')}</div>`;
    }
    if(n===20)return `<div class="fl-route"><span>Service :80</span><b>새 연결</b><span>${['Pod A 또는 B','Pod A','대상 없음','Pod A','Pod A 또는 B'][i]}</span></div>`;
    if(n===18&&i===3||n===21&&i===4)return gaps();
    if(n===19&&i>=2){
      const frame=i===4?5:4,[src,box]=window.FRAMES.A16[frame];
      return shot('A16_'+frame+' · '+(frame*250)+'ms',src,box);
    }
    if(n===22){
      if(i===1||i===2)return mask(i===2);
      if(i===4)return mapView(data.examples.A);
      const {frame,ref}=data.examples.A;
      return `<div class="fl-images">${shot(frame.name,frame.jpg,data.roi)}${i===3?shot('정상 '+ref.name,ref.jpg,data.roi):''}</div>`;
    }
    return '';
  }
  const screen=(n,i)=>{
    const s=steps[n],e=s.list[i];
    return `<div class="ev-line"><b>모의 실험　/　${s.label}</b><span>${i+1} / ${s.list.length}</span></div>
      <h3>${e.title}</h3>${graphic(n,i)}${units(s.keys,e.values,e.tone)}<p>${e.why}</p>`;
  };
  const nextText=(n,i)=>steps[n].list[i].action?steps[n].list[i].action+' →':'처음부터 다시 ↺';
  function demo(n){
    return `<section class="ev-demo" id="ev-demo" tabindex="-1" aria-label="${steps[n].label} 모의 실험">
      <div id="ev-status" aria-live="polite" aria-atomic="true">${screen(n,0)}</div>
      <div class="ev-actions"><button type="button" id="ev-prev" disabled>이전</button>
      <button type="button" id="ev-next">${nextText(n,0)}</button></div>
      <div class="ev-caption">${steps[n].caption}</div></section>`;
  }

  // Independent controls below each walkthrough let learners vary one input at a time.
  const experiments={
    17:{title:'같은 검사에 다른 파일을 넣어 보면?',fields:[['입력 조건','기본','행 중복','추가 누락','위치 교체']],
      draw([k]){
        const rows=784+(k===1?1:0), expected=784, usable=[779,780,778,779][k],dup=rows-expected;
        const ok=expected===784&&usable===779&&!dup;
        return units(['고유 키','유효','중복'],[expected,usable,dup])+`<p><b>${ok?'통과':'실패'}.</b> ${[
          '784개 키 중 원래 의도한 다섯 장이 비어 있습니다.',
          '유효한 A16 한 행을 복제했습니다. 같은 키가 두 번 들어가 고유 키 수는 그대로인데 유효 행이 늘었습니다.',
          'A16의 사진 한 장을 더 읽지 못했습니다. 예정 행은 남아 있지만 유효 수가 778로 줄었습니다.',
          'C24 한 장이 복구되고 A16 한 장이 새로 빠졌다고 가정했습니다. 합계는 같아서 통과합니다. 어느 사진이 빠졌는지 보려면 누락 키 목록도 대조해야 합니다.'
        ][k]}</p>`;
      }},
    18:{title:'실행과 카메라를 골라 분모 확인하기',fields:[['실행','검증 val','시험 test'],['카메라','전체','A','B','C']],
      draw([split,cam]){
        const s=panel(split?'test':'val',['','A','B','C'][cam]);
        return units(['검사','누락','적시율'],[s.num+'건',s.missing+'장',s.pct],['',s.missing?warn:''])+
          `<p>잔류 <b>${s.positives}건</b> 중 적시 <b>${s.hits}건</b>입니다. 가성은 전체 ${s.num}건 중 ${s.falseCount}건이므로 1,000회당 <b>${s.rate}건</b>입니다.</p>
          <div class="fl-strip"><span style="width:${s.pct}"></span></div>
          <div class="ev-caption">적시 경보 비율 · ${s.hits} ÷ ${s.positives}　/　촬영 예정 ${s.num*7}장 중 유효 ${s.num*7-s.missing}장</div>`;
      }},
    19:{title:'어떤 요청을 고쳐 보내야 할까?',fields:[['요청 본문','JPEG','경로 문자','큰 파일','다음 사진']],
      draw([k]){
        const invalid=k===1||k===2, j=k===3?5:4;
        const score=getRow('A16')[2][j];
        return units(['HTTP','후보 점수','호출 결과'],[k===1?422:k===2?413:200,invalid?'없음':score.toFixed(3),invalid?'입력 거절':'성공'],[invalid?warn:good])+
          `<p>${['160×96 JPEG의 실제 바이트입니다. 좌표와 점수를 오프라인 A16_4 결과와 대조할 수 있습니다.',
          '파일 이름만 보냈습니다. 서버가 PC의 파일을 열 수는 없습니다. curl에서 @를 붙여 내용을 보내세요.',
          '1,000,001바이트를 보냈습니다. 이 앱은 누적 크기가 1,000,000바이트를 넘으면 디코딩 전에 거절합니다.',
          'A16_5도 정상 응답했습니다. 두 시점이 연속인지 확인하는 일은 이 API의 응답 범위 밖입니다.'][k]}</p>
          ${invalid?'':`<div class="ev-foot"><code>pred_box = [${window.FRAMES.A16[j][1].join(', ')}]</code> · ${j*250}ms</div>`}`;
      }},
    20:{title:'Pod 두 개의 상태를 따로 바꿔 보세요',fields:[['Pod A','준비','준비 실패','생존 실패'],['Pod B','준비','준비 실패','생존 실패']],
      draw(s){
        const targets=['A','B'].filter((_,j)=>s[j]===0);
        const restart=['A','B'].filter((_,j)=>s[j]===2);
        return units(['대상 수','새 연결','재시작'],[targets.length+'개',csv(targets),csv(restart)],['',targets.length?good:warn,restart.length?warn:''])+
          `<p>${targets.length===0?'주소가 있어도 준비된 Pod가 없습니다. 요청을 보류하고 준비 검사 응답을 확인합니다.':targets.length===2?'두 Pod 모두 요청을 받을 수 있습니다. 연결 수가 정확히 절반씩 나뉘는지는 별도 측정이 필요합니다.':'새 연결은 준비된 한 곳으로만 갑니다. 남은 Pod의 대기 시간도 확인하세요.'} ${restart.length?'생존 실패는 재시작 기준에 도달한 것으로 가정합니다.':'준비 검사만 실패한 경우에는 재시작을 지시하지 않습니다.'}</p>`;
      }},
    21:{title:'같은 사진을 세 가지 단위로 세기',fields:[['검증 카메라','A','B','C'],['점수 문턱','0.80','0.40']],
      draw([camera,option]){
        const letter='ABC'[camera], threshold=option ? .4 : .8;
        const matches=window.REPLAY.filter(r=>r[0][0]===letter).map(([id,,scores,known])=>[id,scores.filter((x,i)=>known[i]&&x!=null&&x>=threshold).length]).filter(r=>r[1]);
        const num=matches.reduce((s,r)=>s+r[1],0);
        const alarms=events(threshold).filter(r=>r[0][0]===letter&&r[2]!==null).map(r=>r[0]);
        return units(['조건 통과','이송 수','경보 수'],[num+'장',matches.length+'건',alarms.length+'건'])+
          `<p><b>END에서 문턱을 넘긴 사진</b><br>${matches.map(r=>r[0]+' '+r[1]+'장').join(' · ')||'없음'}</p>
          <p><b>연속 두 번으로 경보가 난 이송</b><br>${csv(alarms)}</p>
          <div class="ev-caption">시간 제한을 넘긴 경보도 여기에 포함됩니다. 화면의 첫 10행만 세지 않고 전체 조건 일치 건을 계산합니다.</div>`;
      }},
    22:{title:'가장 멀었던 사진과 가장 가까운 정상 참조',fields:[['검증 카메라','A','B','C']],
      draw([k]){
        const e=data.examples['ABC'[k]], peak=Math.max(...e.heat), idx=e.heat.indexOf(peak);
        return `<div class="fl-images">${shot('검사 '+e.frame.name,e.frame.jpg,data.roi)}${shot('정상 '+e.ref.name,e.ref.jpg,data.roi)}</div>
          <div class="fl-map">${mapView(e)}<div>36칸 평균 <b>${e.mean.toFixed(4)}</b><br>가장 큰 차이 <b>${peak.toFixed(4)}</b><br>위에서 ${Math.floor(idx/6)+1}행, 왼쪽에서 ${idx%6+1}열</div></div>
          <p>두 노란 사각형 안을 비교했습니다. 밝을수록 차이가 크고 0.15 이상은 흰색으로 표시합니다. 점수 계산에는 표시 전 값을 씁니다.</p>
          <div class="ev-caption">정상 참조는 학습용 A~C에서 함께 찾았습니다. 다른 카메라가 선택되면 조명 차이도 살펴보세요.</div>`;
      }},
    23:{title:'같은 모델로 위치와 밝기를 한 가지씩 바꾸기',fields:[['입력 위치','그대로','이동 보정'],['입력 밝기','그대로','밝기 보정']],
      draw([move,light]){
        const r=data.drift[move+2*light];
        return units(['유효 촬영','적시 / 잔류','가성'],[data.usable+'장',r.timely+' / '+r.positive,r.false+'건'],['',r.timely===4?good:'',r.false?warn:''])+
          `<p>적시 경보　<b>${csv(r.hits)}</b><br>가성 경보　<b>${csv(r.false_ids)}</b></p>
          <div class="fl-bars">${r.sample.map((v,j)=>`<div><span>${750+j*250}ms</span><div class="fl-strip"><span style="width:${100*v}%"></span><i></i></div><b>${v.toFixed(3)}</b></div>`).join('')}</div>
          <div class="ev-caption">D04의 END 이후 점수입니다. 세로선은 0.80이고 연속 2회가 필요합니다. 마지막 1,500ms는 이미 마감 후입니다.</div>`;
      }},
    24:{title:'다른 문턱도 시험하고 검토 메모 만들기',fields:[['후보 B의 문턱','0.40','0.60','0.10']],
      draw([k]){
        const t=[.4,.6,.1][k],{a,b,groups,byId}=paired(t);
        const memo=[
          '이송체 잔류 감지 · 검증 검토 메모',
          '범위  검증 24건, 실제 잔류 6건, 카메라 A~C',
          '조건  기본 CPU 모델, END 후 연속 2회, 500~1,250ms',
          `기준 A  0.80 · 적시 ${a.hits}/6 · 가성 ${a.falseCount}/24`,
          `후보 B  ${t.toFixed(2)} · 적시 ${b.hits}/6 · 가성 ${b.falseCount}/24`,
          '회복  '+csv(groups[2])+'   기존만 성공  '+csv(groups[1]),
          '둘 다 실패  '+csv(groups[3]),
          '판단  '+['독립 시험 후보. 자동 승격 보류.','기준보다 회복은 있지만 미검출 또는 지연이 남음.','0.40 대비 적시 개선 없이 가성이 늘어 우선순위 낮음.'][k],
          '다음 확인  별도 기간 중대 미탐, 미알림 표본, 처리 지연 p95, 복구 시험',
          '미측정  현장 성능, 서비스 지연, 후보 가중치 C와 D'
        ].join('\n');
        return units(['후보 적시','회복','후보 가성'],[b.hits+' / 6',groups[2].length+'건',b.falseCount+' / 24'],['','',b.falseCount>a.falseCount?warn:''])+
          table('문턱에 따라 달라지는 두 이송의 첫 경보',['사건','A 첫 경보','B 첫 경보'],['B16','B20'].map(id=>[id,ms(events(.8).find(r=>r[0]===id)[2]),ms(byId.get(id)[2])]))+
          `<p>둘 다 적시　${csv(groups[0])}<br>기존만 적시　${csv(groups[1])}<br>후보만 적시　${csv(groups[2])}<br>둘 다 실패　${csv(groups[3])}</p>
          <div class="fl-report">${block(memo)}</div><div class="ev-caption">복사해서 실습 메모에 붙여 넣을 수 있습니다. 선택만으로 기존 메모를 수정하지 않습니다.</div>`;
      }}
  };

  function explore(n){
    const e=experiments[n];
    const controls=e.fields.map(([label,...options],j)=>`<div class="fl-controls"><span>${label}</span>
      <div class="ev-select" role="group" aria-label="${label}">${options.map((name,k)=>`<button type="button" aria-pressed="${k===0}" data-fl-field="${j}" data-fl-option="${k}">${name}</button>`).join('')}</div></div>`).join('');
    return `<section class="ev-inspect fl-explore" aria-label="조건 바꾸기"><h3>${e.title}</h3>${controls}
      <div id="fl-result" aria-live="polite">${e.draw(e.fields.map(()=>0))}</div></section>`;
  }
  function bind(n){
    let i=0;
    const target=Q('#ev-demo'),next=Q('#ev-next'),prev=Q('#ev-prev'),e=experiments[n];
    Q('.ev-skip').onclick=()=>{target.focus({preventScroll:true});target.scrollIntoView({block:'center'})};
    const move=step=>{
      i=step;
      Q('#ev-status').innerHTML=screen(n,i);
      next.textContent=nextText(n,i);
      if(!i&&document.activeElement===prev)next.focus({preventScroll:true});
      prev.disabled=i===0;
      const rect=target.getBoundingClientRect();
      if(rect.top<0||rect.bottom>innerHeight)target.scrollIntoView({block:'center'});
    };
    next.onclick=()=>move((i+1)%steps[n].list.length);
    prev.onclick=()=>move(Math.max(0,i-1));
    const state=e.fields.map(()=>0);
    QA('[data-fl-field]').forEach(button=>button.onclick=()=>{
      const {flField,flOption}=button.dataset;
      state[+flField]=+flOption;
      QA(`[data-fl-field="${flField}"]`).forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      Q('#fl-result').innerHTML=e.draw(state);
    });
  }
  return {demo,explore,bind,table};
})();
