// Lessons 13–16. The local replay and the page share the default validation example.
// These state transitions are illustrative. They never connect to a broker or a database.
const cycleLessons=(()=>{
  const run='val-23f1231e44', id=run+'-A16';
  const names=['Kafka','PostgreSQL','MongoDB','Redis'];
  const topics=['어디부터 읽지?','몇 건 남았지?','검토는 끝났나?','방금 봤던 건가?'];
  const keywords={
    13:'A16 카프카 브로커 토픽 파티션 오프셋 offset consumer group producer commit 체크포인트 재처리 중복 전달',
    14:'A16 멱등성 고유 키 기본 키 ON CONFLICT event_id run_id inspection by_camera 백필 집계',
    15:'A16 문서 피드백 검토 upsert $setOnInsert pending reviewed MongoDB 재처리',
    16:'A16 캐시 TTL SET NX EX 중복 만료 멱등성 new repeat'
  };
  const nav=n=>`<div class="ev-nav" role="navigation" aria-label="검사 한 건의 이동 경로">${names.map((v,i)=>
    `<a href="#lesson/${13+i}"${n===13+i?' aria-current="page"':''}><b>${13+i}　${v}</b><span>${topics[i]}</span></a>`).join('')}</div>`;
  const section=(label,text)=>`<h2><span>${label}</span>${text}</h2>`;
  const pairs=entries=>`<dl class="ev-pairs">${entries.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  const note=(title,text)=>`<div class="ev-note"><strong>${title}</strong><p>${text}</p></div>`;
  const more=(title,html)=>`<details class="ev-more"><summary>${title}</summary><div>${html}</div></details>`;
  const ref=(url,text)=>ext(url,text,'textlink');
  const tiles=items=>`<div class="ev-tiles ev-count-${items.length}">${items.map(([k,v,c=''])=>`<div class="${c}"><span>${k}</span><b>${v}</b></div>`).join('')}</div>`;
  const fullCode=(path,link,label)=>`<div class="ev-source">${src(path)}${ref(link,label)}</div>`;

  // The resume position is deliberately separate from the live consumer position.
  const steps={
    13:[
      ['처음 읽기 전','새 소비자 그룹에는 저장된 위치가 없습니다. 이 예시는 남아 있는 첫 기록인 0번에서 시작합니다.','A16 읽기'],
      ['A16을 읽었습니다','실행 중인 소비자는 다음 기록으로 넘어갈 수 있습니다. 하지만 지금 껐다 켜면 아직 0번부터 읽습니다.','SQL 저장 후 중단'],
      ['저장 직후 프로그램이 멈췄습니다','SQL에는 한 행이 남았습니다. Kafka에는 완료 위치를 쓰기 전입니다. 재시작하면 A16과 A17 중 어느 쪽부터 읽을까요?','다시 켜서 읽기'],
      ['다시 읽은 기록은 0번 A16입니다','같은 사건 ID로 SQL 저장을 다시 시도합니다. 이미 있는 ID라서 행은 하나로 유지됩니다. 이제 중단 때 빠진 작업을 할 수 있습니다.','검토 문서와 키 저장'],
      ['세 저장소에 모두 썼습니다','MongoDB에 검토 대기 문서를 만들고 Redis에 수신 표시를 남겼습니다. 여기서 다시 꺼져도 여전히 0번부터 읽습니다.','Kafka에 위치 기록'],
      ['다시 켜면 1번 A17부터 읽습니다','c.commit()으로 이 그룹이 다음에 읽을 위치 1을 저장했습니다. 0번 A16도 보관 기간 동안 Kafka에 남아 있습니다.','처음부터 다시']
    ],
    14:[
      ['13강에서 멈춘 순간','A16 한 건이 이미 저장됐습니다. 이번에는 중단 옵션을 빼고 소비를 재개합니다.','A16 다시 저장'],
      ['이미 있는 A16을 만났습니다','첫 메시지를 다시 처리했습니다. INSERT를 한 번 더 시도했지만 event_id가 같아 추가 행은 0개입니다.','A17 저장'],
      ['다른 사건 A17이 들어왔습니다','카메라 A가 같아도 이송 번호가 달라서 새 행이 생깁니다. 같은 카메라라는 이유만으로 건너뛰면 A17이 빠집니다.','나머지 22건 저장'],
      ['서로 다른 24건을 처리했습니다','세 카메라에서 각각 8건씩 저장했습니다. 이제 발행할 때 한 번 더 넣었던 A16을 처리해 봅시다.','추가 발행된 A16 저장'],
      ['25개를 처리해도 결과는 24행입니다','마지막 예시 메시지는 Kafka에 별도로 기록됐지만 A16의 event_id가 같습니다. 이번에도 새 행은 없습니다.','같은 파일 재발행·처리'],
      ['같은 파일을 통째로 다시 돌렸습니다','재개 후 두 번에 걸쳐 50개를 처리했습니다. 파일 내용이 같으므로 24개 키도 그대로입니다. 현재 실행의 검사 수는 여전히 24건입니다.','처음부터 다시']
    ],
    15:[
      ['아직 A16 문서가 없습니다','검사 결과가 도착하면 검토 화면에 A16이 새로 나타나야 합니다. 두 방식 모두 같은 ID를 씁니다.','A16 처음 수신'],
      ['새 문서가 생겼습니다','두 방식 모두 최초 상태는 pending입니다. 이제 엔지니어가 화면에서 영상을 확인하고 검토 완료를 누릅니다.','검토 완료 누르기'],
      ['검토가 끝났습니다','두 문서 모두 reviewed입니다. 야간 백필이 같은 A16을 한 번 더 가져오면 두 방식 중 어떤 쪽이 검토 기록을 지킬까요?','A16 다시 수신'],
      ['문서 수는 같아도 검토 상태가 다릅니다','매번 pending을 쓰면 검토가 풀립니다. 처음 만들 때만 쓰면 기존 문서에서는 그 항목을 건드리지 않아 reviewed가 남습니다.','처음부터 다시']
    ],
    16:[
      ['A16이 처음 도착했습니다','SQL과 MongoDB에는 A16을 저장했습니다. 이제 Redis에 이 ID의 수신 기록을 남겨 봅시다.','수신 키 만들기'],
      ['키를 만들었습니다','SET이 성공해 new로 표시합니다. 600초 동안 유지되는 값은 1입니다. 이 값은 수신 횟수가 아닙니다.','60초 뒤 다시 수신'],
      ['같은 A16이 1분 만에 왔습니다','키가 있어서 NX 조건이 실패합니다. repeat로 표시하고, 남은 시간은 540초입니다. 이번 요청으로 10분을 다시 세지 않습니다.','540초 더 지나기'],
      ['처음 수신하고 10분이 지났습니다','키가 만료돼 TTL은 -2입니다. PostgreSQL의 행과 MongoDB의 검토 기록은 그대로입니다. 지금 A16을 다시 받으면 어떻게 될까요?','1초 뒤 다시 수신'],
      ['같은 사건이 다시 new가 됩니다','방금 키를 새로 만들었습니다. 사건 ID는 그대로라 SQL은 1행이고 검토 상태도 유지됩니다. Redis 기록만으로 검사 수를 세면 한 건이 두 번 잡힙니다.','처음부터 다시']
    ]
  };
  function view(n,i){
    if(n===13){
      const start=i===5?1:0;
      return `<div class="ev-log">${['A16','A17','A18'].map((v,j)=>`<div class="${j===start?'ev-head':''}"><span>offset ${j}</span><b>${v}</b><em>${j===start?'재시작 위치':'보관 중'}</em></div>`).join('')}</div>`+
        tiles([['SQL 행',i>=2?'1행':'0행',i>=2?'ev-ok':''],['검토 문서',i>=4?'1개':'0개'],['Redis 키',i>=4?'1개':'0개']])+
        `<div class="ev-foot">Kafka에 저장한 다음 위치　<b>${start?'1':'아직 없음'}</b></div>`;
    }
    if(n===14){
      const [messages,rows,change]=[[0,1,'기존 1행'],[1,1,'+0행'],[2,2,'+1행'],[24,24,'+22행'],[25,24,'+0행'],[50,24,'+0행']][i];
      return tiles([['재개 후 처리',messages+'개'],['이번 추가',change],['현재 SQL',rows+'행','ev-ok']])+
        `<div class="ev-foot">집계 대상　<code>${run}</code></div>`;
    }
    if(n===15){
      const review=['문서 없음','pending','reviewed','reviewed'][i];
      return tiles([['매번 초기화',i===3?'pending':review,i===3?'ev-warn':''],['최초에만 초기화',review,i>=2?'ev-ok':'']])+
        `<div class="ev-foot">같은 _id의 문서 수　<b>각각 ${i?1:0}개</b></div>`;
    }
    const [time,ttl,result]=[[0,-2,'쓰기 전'],[0,600,'new'],[60,540,'repeat'],[600,-2,'만료'],[601,600,'new']][i];
    return tiles([['경과 시간',time+'초'],['TTL',ttl<0?'-2':ttl+'초'],['수신 표시',result,i===2?'ev-warn':'ev-ok']])+
      `<div class="ev-track" aria-hidden="true"><div style="width:${Math.max(0,ttl)/6}%"></div></div>
      <div class="ev-foot">SQL <b>1행</b>　검토 <b>reviewed</b>　키 <b>${ttl>0?'1개':'없음'}</b></div>`;
  }
  function screen(n,i){
    const [title,body]=steps[n][i];
    return `<div class="ev-line"><b>모의 실험　/　A16</b><span>${i+1} / ${steps[n].length}</span></div>
      <h3>${title}</h3>${view(n,i)}<p>${body}</p>`;
  }
  function demo(n,context){
    return `<section class="ev-demo" id="ev-demo" aria-label="${names[n-13]} 모의 실험" tabindex="-1">
      <div id="ev-status" aria-live="polite" aria-atomic="true">${screen(n,0)}</div>
      <div class="ev-actions"><button type="button" id="ev-prev" disabled>이전</button>
        <button type="button" id="ev-next">${steps[n][0][2]} →</button></div>
      <div class="ev-caption">${context}</div></section>`;
  }
  function kafka(p){
    const scores=window.REPLAY.find(row=>row[0]==='A16')[2];
    return `${section('01','사진 7장이 어떻게 사건 한 건이 될까?')}
      <div class="ev-frame"><img src="data:image/jpeg;base64,${window.FRAMES.A16[5][0]}" alt="1,250ms 시점의 합성 카메라 A 화면에 남아 있는 부품">
      <div><strong>카메라 A의 이송 번호 16 · A16</strong>
      <p>이송 종료 신호를 확인한 뒤 부품 검출 점수가 1,000ms에 ${scores[4].toFixed(3)}, 1,250ms에 ${scores[5].toFixed(3)}이 나왔습니다. 0.80 이상이 두 번 이어져 두 번째 시점에 경보가 났습니다.</p></div></div>
      <p>검사 프로그램은 사진 7장을 보고 이송 한 번의 결과를 한 줄로 요약합니다. 아래는 기본 실습의 결과 파일에서 A16의 일부만 꺼낸 것입니다.</p>
      ${block('{\n  "cycle": "A16", "camera": "A",\n  "observed": 7, "expected": 7,\n  "first_ms": 1250, "deadline": 1250,\n  "stuck": true\n}')}
      <p><code>first_ms</code>는 경보가 처음 난 시각입니다. <code>stuck</code>은 합성 장면을 만들 때 정해 둔 정답입니다. 현장에서는 사람이 영상을 보기 전까지 실제로 부품이 남았는지 모를 수 있습니다.</p>
      ${section('02','파일을 바로 DB에 넣어도 되는데 왜 Kafka를 쓸까?')}
      <p>하루에 한 번 결과 파일을 집계한다면 기존 배치로도 충분합니다. 그런데 검사기는 계속 돌고, 저장 프로그램은 점검 때문에 5분간 멈춘다고 해 봅시다. 그사이 나온 결과는 어디에 둘까요?</p>
      <p>${p[2]}</p>
      <p>카메라 원본은 따로 두고 여기서는 작은 JSON과 식별자만 보냅니다. 발행자는 저장 프로그램이 끝날 때까지 기다릴 필요가 없습니다. 대신 Kafka가 기록을 받았다는 응답은 확인합니다.</p>
      ${pairs([
        ['생산자 · Producer','<code>publish</code>가 결과 파일을 읽고 한 줄씩 보냅니다.'],
        ['브로커와 토픽','Kafka 서버를 브로커라고 부릅니다. 그 안에서 검사 결과에 붙인 기록 묶음의 이름이 토픽 <code>carrier.cycles.v1</code>입니다.'],
        ['파티션과 키','토픽을 세 줄로 나눠 기록합니다. 이 코드에서는 카메라 이름을 키로 써서 같은 카메라의 결과를 같은 줄에 넣습니다. 한 줄을 여러 카메라가 공유할 수도 있습니다. 순서가 보장되는 범위는 한 파티션입니다.'],
        ['오프셋 · Offset','한 파티션 안에서 기록이 놓인 위치입니다. 다른 파티션에도 0번이 있을 수 있습니다. 사건 ID와 쓰임이 다릅니다.'],
        ['소비자와 그룹','<code>consume</code>이 읽는 프로그램입니다. 같은 그룹의 작업자들은 파티션을 나눠 맡습니다. 예를 들어 저장용 그룹이 멈춰도 별도의 통계용 그룹은 자기 위치에서 같은 기록을 계속 읽을 수 있습니다.']
      ])}
      ${section('03','어디까지 처리했는지 누가 기억할까?')}
      <p>${p[1]}</p>
      <p>그룹 <code>lab-writers-v1</code>이 한 파티션의 0번을 처리했다면 다음에 읽을 번호인 <b>1</b>을 기록합니다. 이 동작을 오프셋 커밋이라고 합니다. 아래에서 일부러 SQL 저장 직후 멈춰 보세요.</p>
      ${demo(13,'한 파티션에 A16, A17, A18 순으로 들어간 예입니다. 실제로는 세 파티션을 읽어서 첫 사건과 번호가 다를 수 있습니다.')}
      ${note('SQL에 저장한 것과 Kafka에 위치를 남긴 것은 각각 확인해야 합니다.','반대로 위치 1을 먼저 남기고 DB에 쓰기 전에 꺼졌다면, 재시작은 A17부터입니다. 그러면 A16이 DB에서 빠질 수 있습니다. 이 실습의 처리 순서에서는 같은 기록을 한 번 이상 읽을 수 있습니다. 이런 전달 방식을 at-least-once라고 합니다. 그래서 다시 저장해도 중복 행이 생기지 않게 만듭니다.')}
      ${section('04','같은 A16이 두 번 보인 이유를 구별해 봅시다')}
      ${pairs([
        ['발행할 때 한 번 더','<code>rows + rows[:1]</code>은 24건 뒤에 첫 사건 A16을 한 번 더 붙입니다. 같은 사건 ID가 서로 다른 오프셋 두 곳에 기록됩니다.'],
        ['중단 후 다시 읽기','<code>--fail</code>로 끊기면 같은 파티션의 같은 오프셋을 다시 읽습니다. Kafka에 메시지를 추가한 적은 없습니다.']
      ])}
      <p>그래서 중단 후에는 <code>publish</code>를 다시 할 필요가 없습니다. 다음 강의에서 <code>consume</code>만 실행해 빠진 작업을 마칩니다.</p>
      ${more('파이썬 코드에서 발행과 커밋 순서 찾기',`<p>발행 함수에서 키는 카메라, 값은 결과 한 건입니다. 호출 흐름을 읽기 위해 일부만 발췌했습니다.</p>
        ${block('for e in rows + rows[:1]:\n    # run_id와 event_id를 붙인 뒤 전송\n    producer.send(\n        TOPIC, key=e["camera"].encode(),\n        value=json.dumps(e).encode()\n    ).get(timeout=25)')}
        <p>소비할 때는 자동 커밋을 끄고 한 번에 한 건씩 받습니다. <code>earliest</code>는 유효한 저장 위치가 없을 때 보관 중인 맨 앞에서 시작한다는 뜻입니다.</p>
        ${block('c = KafkaConsumer(\n    TOPIC, bootstrap_servers=BROKER,\n    group_id="lab-writers-v1",\n    auto_offset_reset="earliest",\n    enable_auto_commit=False,\n    max_poll_records=1,\n    consumer_timeout_ms=12000\n)\nfor msg in c:\n    # SQL 저장 → 중단 시험 지점\n    # 검토 문서 갱신 → 수신 키 기록\n    c.commit()  # 모두 성공한 뒤 실행')}
        <p>운영에서 밀린 정도를 볼 때는 같은 파티션의 끝 위치와 그룹이 기록한 다음 위치의 차이인 lag를 봅니다. 끝이 30, 다음 위치가 24라면 차이는 6입니다. 얼마나 오래 밀렸는지는 사건 시각도 봐야 합니다.</p>
        ${fullCode('ops/replay.py','https://kafka-python.readthedocs.io/en/master/apidoc/KafkaConsumer.html','소비자 설정 읽기')}`)}`;
  }

  // Calculate the SQL examples from the bundled replay, using the lab's default rule.
  function validation(){
    return window.REPLAY.map(([cycle,actual,scores,known])=>{
      let hits=0, first=null;
      scores.forEach((score,t)=>{
        hits=known[t] && score!==null && score>=.80?hits+1:0;
        if(hits===2 && first===null)first=t*250;
      });
      return {cycle,camera:cycle[0],actual:!!actual,first,
        timely:!!actual && first!==null && first>=500 && first<=1250,
        falseAlert:first!==null && (!actual || first<500)};
    });
  }
  function rowView(r){
    const message=r.falseAlert?'정상인데 경보가 울려 가성 1건입니다. 경보 시각만 검사하면 이 오류를 놓칩니다.':
      r.timely?'실제 잔류이고 경보 시각이 허용 구간 안입니다. 마감 시각과 정확히 같아도 적시 1건입니다.':
      r.first===null?'실제 잔류인데 경보가 없습니다. SQL의 NULL은 0ms와 다릅니다. 적시로 세지 않습니다.':
      '실제 잔류이고 경보가 났지만 마감보다 250ms 늦었습니다. 적시와 가성 어느 쪽에도 더하지 않습니다.';
    return tiles([['실제 잔류',r.actual?'있음':'없음'],['첫 경보',r.first===null?'NULL':r.first+'ms'],['적시 / 가성',Number(r.timely)+' / '+Number(r.falseAlert)]])+`<p>${message}</p>`;
  }
  function aggregate(){
    const rows=validation(), examples=['A16','B16','B20','A23'];
    return `<div class="ev-inspect"><b>검사 한 행을 골라 보세요</b>
      <div class="ev-select" role="group" aria-label="검사 결과 선택">${examples.map((x,i)=>`<button type="button" data-ev-row="${x}" aria-pressed="${!i}">${x}</button>`).join('')}</div>
      <div id="ev-record" aria-live="polite">${rowView(rows.find(x=>x.cycle==='A16'))}</div></div>
      <table class="ev-table"><caption>기본 검증 결과 24행을 카메라별로 집계한 값</caption>
      <thead><tr><th scope="col">카메라</th><th scope="col">이송</th><th scope="col">잔류</th><th scope="col">적시</th><th scope="col">가성</th></tr></thead>
      <tbody>${['A','B','C','합계'].map(cam=>{
        const sub=rows.filter(r=>cam==='합계'||r.camera===cam);
        return `<tr><th scope="row">${cam}</th><td>${sub.length}</td>${['actual','timely','falseAlert'].map(k=>`<td>${sub.filter(r=>r[k]).length}</td>`).join('')}</tr>`;
      }).join('')}</tbody></table>`;
  }
  function postgres(p){
    return `${section('01','어떤 두 행을 같은 검사로 볼까?')}
      <p>${p[1]}</p>
      <div class="ev-id"><span>기본 결과 파일의 사건 ID</span><code>${run}<b>-A16</b></code></div>
      ${pairs([
        ['run_id','<code>val</code>과 결과 파일 전체의 SHA-256 해시 앞 10자리를 이어 붙입니다. 여기서 val은 검증 데이터입니다. 같은 내용의 파일은 다시 실행해도 같은 값을 얻습니다.'],
        ['cycle','<code>A16</code>은 카메라 A의 이송 번호입니다. 다른 결과 파일에도 A16이 있을 수 있습니다.'],
        ['event_id','두 값을 합치면 이 결과 파일 안에서 이송 한 건을 식별할 수 있습니다. Kafka에서 어느 위치에 몇 번 나타났든 같은 키를 씁니다.']
      ])}
      <p>파일의 한 줄만 달라져도 나머지 행의 ID까지 바뀔 수 있습니다. 이 키는 실습용입니다. 현장에서는 설비, 카메라, 이송 식별자와 판정 버전을 어떻게 조합할지 먼저 정해야 합니다.</p>
      ${section('02','어떤 장치가 두 번째 INSERT를 막을까?')}
      <p>${p[2]}</p>
      ${block('INSERT INTO inspection ( /* 열 목록 */ )\nVALUES ( /* A16의 값 */ )\nON CONFLICT (event_id) DO NOTHING;')}
      <p>위 SQL은 긴 열 목록을 생략한 형태입니다. <code>event_id</code>는 기본 키라 같은 값이 두 행에 들어갈 수 없습니다. 마지막 줄이 그 키의 충돌을 만나면 기존 행을 그대로 둡니다. 값을 덮어쓰거나 다른 오류까지 무시하지는 않습니다.</p>
      ${demo(14,'기본 검증 파일 한 버전만 셉니다. 이해를 돕기 위해 읽는 순서를 단순화했습니다. 중단됐던 시도의 처리 수는 제외했습니다.')}
      ${note('재시작 직후에는 행이 안 늘어도 일이 끝난 게 아닙니다.','A16의 SQL 저장을 건너뛴 뒤에도 다음 줄인 MongoDB 저장은 실행됩니다. 중복이라고 반복문 전체를 건너뛰면 중단 전에 못 만든 검토 문서가 계속 빠집니다.')}
      ${section('03','행이 24개면 경보 집계도 맞을까?')}
      <p>이제 <code>by_camera</code>를 확인합니다. 이 뷰는 저장된 행을 실행과 카메라별로 묶어 보여주는 SQL입니다. 합성 정답 <code>stuck</code>을 DB의 <code>actual</code>에 넣고, 첫 경보가 500~1,250ms 안에 들었는지 별도로 셉니다.</p>
      ${aggregate()}
      <p>세 카메라 모두 8행입니다. 그런데 B의 잔류 두 건 중 한 건은 미탐, 한 건은 지연입니다. <b>데이터가 다 들어왔는지</b>와 <b>모델이 제때 잡았는지</b>를 따로 대조해야 차이를 볼 수 있습니다.</p>
      ${more('테이블 제약과 집계 SQL 읽기',`<p><code>ops/init.sql</code>에서 같은 실행과 이송 번호 조합도 고유하게 제한합니다. 같은 조합에 서로 다른 사건 ID를 넣어 이 제약만 위반하면 오류가 납니다.</p>
        ${block('event_id text PRIMARY KEY,\n-- 나머지 열 생략\nUNIQUE (run_id, cycle)')}
        <p>아래는 뷰에서 이송, 적시, 가성을 계산하는 부분입니다. <code>FILTER</code>는 각 집계에 포함할 행을 정하고, <code>BETWEEN</code>은 양 끝을 포함합니다.</p>
        ${block('SELECT run_id, camera, count(*) AS cycles,\n  count(*) FILTER (\n    WHERE actual AND first_ms\n      BETWEEN 500 AND deadline\n  ) AS timely,\n  count(*) FILTER (\n    WHERE first_ms IS NOT NULL\n      AND (NOT actual OR first_ms < 500)\n  ) AS false_alerts\nFROM inspection\nGROUP BY run_id, camera;')}
        <p>소비 코드의 <code>autocommit=True</code> 덕분에 SQL 한 문장이 성공하면 그 결과는 확정됩니다. Kafka가 다음 위치를 아직 기록하지 않은 순간에도 이 한 행은 남습니다.</p>
        ${fullCode('ops/init.sql','https://www.postgresql.org/docs/16/ddl-constraints.html','기본 키와 고유 제약')}`)}`;
  }

  function mongo(p){
    return `${section('01','검토 화면에서 A16을 열어 봅시다')}
      <p>${p[1]}</p>
      <p><code>lab</code> 데이터베이스의 <code>reviews</code> 컬렉션에 검토 문서가 모입니다. 그중 A16을 찾는 열쇠가 <code>_id</code>입니다. 아래는 첫 수신 직후의 문서에서 일부 필드만 펼친 모양입니다.</p>
      ${block(JSON.stringify({_id:id,run_id:run,camera:'A',payload:{cycle:'A16',first_ms:1250,observed:7},review:'pending'},null,2))}
      ${pairs([
        ['_id','14강의 event_id와 같습니다. 이 값으로 SQL의 검사와 화면의 검토 문서를 서로 대조합니다.'],
        ['payload','검사 프로그램이 보낸 원래 결과입니다. 예를 들어 첫 경보 시각을 읽을 때는 <code>payload.first_ms</code>를 봅니다.'],
        ['review','엔지니어가 검토를 끝냈는지 나타냅니다. <code>pending</code>은 대기, <code>reviewed</code>는 완료입니다.']
      ])}
      <p>A16의 첫 경보가 언제였는지 확인할 때는 PostgreSQL의 <code>inspection.first_ms</code>를 기준으로 삼습니다. 엔지니어가 검토를 마쳤는지는 MongoDB의 <code>reviews</code> 문서에서 <code>review</code>를 읽습니다. 검토를 완료해도 첫 경보 시각 1,250ms는 그대로입니다.</p>
      ${section('02','밤에 백필이 돌면 검토가 풀릴까?')}
      <p>${p[2]}</p>
      ${demo(15,'두 방식으로 같은 A16을 처리하는 가상 비교입니다. 실제 실습 코드는 오른쪽 방식을 사용합니다.')}
      ${section('03','갱신 코드에서 세 가지를 확인합시다')}
      ${block('docs.update_one(\n    {"_id": key},\n    {\n        "$set": {"payload": e,\n                 "run_id": e["run_id"],\n                 "camera": e["camera"]},\n        "$setOnInsert": {"review": "pending"}\n    },\n    upsert=True\n)')}
      ${pairs([
        ['무엇을 찾나?','<code>{"_id": key}</code>로 이번 사건에 해당하는 문서 한 개를 찾습니다. <code>upsert=True</code>라서 문서가 없으면 만들고, 있으면 갱신합니다.'],
        ['매번 쓸 값은?','<code>$set</code>은 문서를 만들 때와 갱신할 때 모두 동작합니다. 이 코드에서는 payload 전체를 교체하므로 그 안에 사람의 메모를 넣으면 사라질 수 있습니다.'],
        ['처음만 쓸 값은?','<code>$setOnInsert</code>는 새 문서를 만들 때만 동작합니다. 기존 문서에 review가 없다면 그것도 자동으로 채워지지 않습니다.']
      ])}
      ${note('검토 완료만 보고 학습 정답으로 써도 될까?','reviewed만 보면 확인을 마쳤다는 사실만 알 수 있습니다. 진성인지 가성인지, 판단을 보류했는지 알 수 없습니다. 실제 재학습에는 판정값, 검토자, 시각, 근거 영상과 판정 버전을 별도로 남기고 검증해야 합니다.')}
      ${more('현장에서 검토 대기 건이 다시 늘었다면',`<p>먼저 어제와 오늘의 <code>_id</code>를 대조합니다. 같은 ID라면 누가 review를 다시 썼는지 확인합니다. ID가 바뀌었다면 새 파일로 별도 문서를 만든 경우일 수 있습니다. 다른 버전의 판정을 그대로 물려줄지는 검토 기준을 확인한 뒤 결정합니다.</p>
        <p>한 건을 찾을 때는 기본 <code>_id</code> 인덱스를 씁니다. 실습 코드에는 특정 실행과 카메라의 결과를 묶어 찾을 때 쓰는 복합 인덱스도 있습니다.</p>
        ${block('docs.create_index([\n    ("run_id", 1), ("camera", 1)\n])')}
        ${fullCode('ops/replay.py','https://www.mongodb.com/docs/languages/python/pymongo-driver/current/crud/update/','PyMongo 갱신 구문')}`)}`;
  }

  function redis(p){
    return `${section('01','최근에 본 ID를 어떻게 기억할까?')}
      <p>${p[1]}</p>
      <div class="ev-id"><span>이번 사건의 Redis 키</span><code><b>seen:</b>${id}</code></div>
      <p>저장 프로그램 두 개가 거의 동시에 A16을 받았다고 생각해 보세요. 각각 키가 있는지 읽고 나서 따로 쓴다면 둘 다 처음이라고 생각할 수 있습니다. Redis에는 키가 없을 때만 쓰도록 한 번에 요청할 수 있습니다.</p>
      ${block('fresh = cache.set(\n    f"seen:{key}", 1, nx=True, ex=600\n)\nprint("new" if fresh else "repeat")')}
      ${pairs([
        ['SET과 값 1','사건 ID로 만든 키에 값 1을 둡니다. 키가 있다는 사실만 이용합니다.'],
        ['NX','키가 없을 때만 저장합니다. 이미 있으면 값과 기존 만료 시각을 그대로 둡니다.'],
        ['EX 600','새로 저장한 키를 600초 후에 만료시킵니다. 60초 뒤에 중복이 들어와도 만료 시각은 첫 기록 기준입니다.'],
        ['TTL','키가 사라질 때까지 남은 초를 조회하는 명령입니다. <code>-2</code>는 키가 없음, <code>-1</code>은 키는 있지만 만료 설정이 없다는 뜻입니다.']
      ])}
      ${section('02','가상 시계로 10분을 넘겨 봅시다')}
      <p>같은 A16을 처음, 1분 뒤, 10분 1초 뒤에 받습니다. 만료 직전과 직후에 Redis와 SQL에서 각각 무엇이 남는지 봅시다.</p>
      ${demo(16,'버튼을 누를 때만 시간이 흐릅니다. 키를 일찍 삭제하거나 캐시를 비우지 않는 경우입니다.')}
      <p>${p[2]}</p>
      ${note('처음에 Redis만 쓰고 다음 줄에서 죽었다면?','재시작했을 때 키가 있다는 이유로 저장을 건너뛰면 SQL과 검토 문서가 빠질 수 있습니다. 이 실습은 수신 표시를 보고 메신저를 보내거나 설비를 제어하지 않습니다. 실제 발송 여부는 별도의 발송 이력에서 확인해야 합니다.')}
      ${section('03','A16 하나로 네 가지 질문에 답하기')}
      <p>10분이 지난 뒤 같은 A16을 다시 발행한 상황입니다. 새 기록이 들어왔는데도 검사 한 건과 검토 완료 상태가 그대로인 이유를 각 저장소의 역할로 설명해 보세요.</p>
      ${pairs([
        [href('lesson/13','13　Kafka ↗'),'이번 기록은 어느 위치에 있나? 다시 발행했으므로 새 오프셋이 생깁니다.'],
        [href('lesson/14','14　PostgreSQL ↗'),'몇 건을 검사했나? 같은 사건 ID라 A16은 한 행입니다.'],
        [href('lesson/15','15　MongoDB ↗'),'엔지니어가 검토했나? 같은 문서는 검토 완료를 유지합니다.'],
        ['16　Redis','최근 수신 키가 남았나? 만료됐다면 이번에는 new입니다.']
      ])}
      ${more('아래 터미널 실습에서 키와 시간이 다른 이유',`<p>10분을 기다리지 않고 확인하기 위해 <code>study:demo</code>라는 별도 키를 20초만 유지합니다. 값을 first와 second로 달리해, 두 번째 쓰기가 거절되면 기존 값 first가 남는지 확인합니다.</p>
        <p>만료 뒤에는 SET을 하기 전에 TTL부터 조회하세요. 먼저 키를 새로 만들면 사라졌을 때의 -2를 확인할 수 없습니다.</p>
        ${fullCode('ops/replay.py','https://redis.io/docs/latest/commands/ttl/','TTL 반환값')}`)}`;
  }

  function page(n,p){
    return `<div class="ev-course">
      <p class="ev-intro">${p[0]}</p>${nav(n)}
      <button type="button" class="ev-skip">설치 없이 모의 실험부터 해보기 ↓</button>
      ${[kafka,postgres,mongo,redis][n-13](p)}</div>`;
  }
  function bind(n){
    let i=0;
    const target=Q('#ev-demo'),next=Q('#ev-next'),prev=Q('#ev-prev');
    Q('.ev-skip').onclick=()=>{target.focus({preventScroll:true});target.scrollIntoView({block:'center'})};
    function move(step){
      i=step;
      Q('#ev-status').innerHTML=screen(n,i);
      next.textContent=steps[n][i][2]+(i===steps[n].length-1?' ↺':' →');
      prev.disabled=i===0;
      if(prev.disabled&&document.activeElement===prev)next.focus({preventScroll:true});
      const box=target.getBoundingClientRect();
      if(box.top<0||box.bottom>innerHeight)target.scrollIntoView({block:'center'});
    }
    next.onclick=()=>move((i+1)%steps[n].length);
    prev.onclick=()=>move(Math.max(0,i-1));
    if(n===14){
      const rows=validation(),buttons=QA('[data-ev-row]');
      buttons.forEach(button=>button.onclick=()=>{
        buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
        Q('#ev-record').innerHTML=rowView(rows.find(x=>x.cycle===button.dataset.evRow));
      });
    }
  }
  return {page,bind,keywords,ui:{section,pairs,note,more,tiles,fullCode}};
})();
