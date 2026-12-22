// Lessons 17–24 follow the same reader conventions as the A16 replay.
const fieldLessons=(()=>{
  const {section,pairs,note,more,fullCode}=cycleLessons.ui;
  const {demo,explore,table}=fieldLabs;
  const catalog=[
    ['Airflow','빠진 사진은?','DAG XCom 대사 locate count audit 중복 재시도 C24 수집 누락'],
    ['Grafana','경보가 줄었다면?','그라파나 패널 분모 적시 경보율 가성 SQL by_camera C24 p95'],
    ['FastAPI','한 장의 응답은?','Docker API HTTP /predict /ready 413 422 원본 JPEG 추론 서빙 A16'],
    ['Kubernetes','어디로 연결할까?','k8s 쿠버네티스 Pod readiness liveness Service Deployment EndpointSlice kind'],
    ['검색과 집계','한 행의 뜻은?','OpenSearch ClickHouse SQL NULL LEFT JOIN SQLite 촬영 원장 C24 A16'],
    ['분할과 이상','무엇이 다른가?','segmentation semantic instance 세그멘테이션 IoU Dice PatchCore 정상 참조 거리 지도'],
    ['드리프트','어떤 조건이 바뀌었나?','입력 분포 밝기 위치 ROI D04 무발송 재학습 배포 rollback shadow'],
    ['종합 과제','적용해도 될까?','짝비교 B16 B20 임계값 가성 단측 95% 실패율 90일 승격 검토 메모']
  ];
  const keywords=Object.fromEntries(catalog.map((row,i)=>[17+i,row.join(' ')]));
  function nav(n){
    const first=n<=20?17:21;
    return `<div class="ev-nav" role="navigation" aria-label="${first}강부터 ${first+3}강까지">
      ${catalog.slice(first-17,first-13).map(([name,prompt],j)=>`<a href="#lesson/${first+j}"${first+j===n?' aria-current="page"':''}><b>${first+j}　${name}</b><span>${prompt}</span></a>`).join('')}</div>`;
  }
  const reading={
    17:p=>`${section('01','어제 들어온 파일만 세면 왜 누락을 모를까?')}
      <p>${p[1]}</p>
      ${table('같은 원장에 기록한 두 이송',['이송','예정','유효','차이'],[['A16','7장','7장','0장'],['C24','7장','2장','5장']])}
      <p><code>triggers.jsonl</code>은 찍기로 한 시점의 원장입니다. 3강의 준비 코드가 원본 파일, 해시, 디코딩과 크기를 확인해 <code>manifest.jsonl</code>에 <code>valid</code>를 붙입니다. 파일이 없어도 해당 시점의 행은 남습니다.</p>
      ${section('02','세 작업을 한 번의 실행으로 묶기')}
      <p>${p[2]}</p>
      ${block('audit(count(locate()))')}
      <p>이 한 줄을 안쪽부터 읽어 보세요. Airflow의 DAG는 어떤 작업이 끝나면 다음 작업을 시작할 수 있는지 표현한 의존 관계입니다. 이 코드에서는 앞 작업의 반환값을 다음 작업이 받습니다.</p>
      ${pairs([
        ['① locate','입력 파일을 찾습니다. 찾으면 경로를 반환하고 없으면 실패합니다. 이 작업에만 <code>retries=1</code>이 있어 최초 시도 후 한 번 더 시도할 수 있습니다.'],
        ['② count','파일을 읽고 서로 다른 <code>(cycle, ts)</code> 개수, 유효 행 수, 중복 행 수를 셉니다. 파일을 다시 검사하는 부분은 앞선 3강에서 수행했습니다.'],
        ['③ audit','세 숫자를 실습 기준과 비교합니다. 하나라도 다르면 예외를 발생시켜 이번 실행의 실패를 알립니다.']
      ])}
      ${demo(17)}
      ${section('03','실패를 놓치는 조건도 시험하기')}
      <p>기본 입력을 복제해 한 행을 더 넣거나 한 장을 추가로 잃었다고 가정해 보세요. 마지막에는 사라진 사진의 위치만 바꿔 봅니다.</p>
      ${explore(17)}
      ${note('현장에서 성공 기준을 정한다면','실습의 779라는 숫자를 다른 설비에 적용할 수 없습니다. 예정과 실제의 차이, 카메라별 연속 누락, 늦게 들어온 파일을 구분합니다. 누락된 키를 찾는 SQL은 21강에서 직접 확인합니다.')}
      ${more('XCom에는 무엇이 들어가고 어디서 다시 실행할까?',`<p><code>schedule=None</code>이라 정기 실행은 없습니다. 스케줄러는 의존성이 풀린 작업을 실행할 수 있게 하고, 워커가 실제 함수를 실행합니다. 작업끼리 작은 값을 주고받는 통로가 XCom입니다.</p>
        ${block('locate → count\n/opt/airflow/work/manifest.jsonl\n\ncount → audit\n{"expected":784,"usable":779,"duplicate_rows":0}')}
        <p>작업 간에는 경로와 요약만 넘깁니다. 워커가 달라져도 같은 버전을 읽을 수 있게 원본 경로를 공유해야 합니다. 경로만 복구했다면 locate부터 다시 시작하고, 파일 내용을 고쳤다면 새 내용을 반영하도록 count도 다시 실행해야 합니다.</p>
        <p>이 작업은 수집 후 묶어서 확인할 때 씁니다. 경보 기한이 짧은 프레임마다 DAG를 만들면 실행 대기 시간이 붙습니다. 과거 배치를 다시 돌릴 때 실제 알림이 재발송되지 않도록 경로도 분리하세요.</p>
        ${fullCode('ops/dags/vision_audit.py','https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/xcoms.html','Airflow의 XCom')}`)}`,

    18:p=>`${section('01','SQL 한 줄이 대시보드의 어떤 숫자가 될까?')}
      <p>${p[1]}</p>
      ${pairs([
        ['데이터 소스','Grafana는 <code>dashboard</code> 계정으로 PostgreSQL에 연결합니다. 이 계정은 집계 뷰 <code>by_camera</code>만 조회할 수 있습니다.'],
        ['카메라별 표','실행 ID와 카메라가 한 행의 기준입니다. 각 카메라에서 이송 횟수, 누락 장수, 실제 잔류 수, 적시 경보 수, 가성 수를 봅니다.'],
        ['실행별 표','같은 <code>run_id</code> 안에서 분자와 분모를 각각 합칩니다. 여러 실행에 같은 A16이 들어 있을 수 있으므로 실행별 표를 그대로 더하지 않습니다.']
      ])}
      ${section('02','숫자 하나를 읽기 전에 분모부터 고르기')}
      <p>${p[2]}</p>
      ${table('기본 검증 실행 val의 계산 예',['질문','계산','결과'],[['촬영 누락','168 − 168','0장'],['적시 경보율','4 ÷ 6','66.7%'],['1,000회당 가성','3 ÷ 24 × 1,000','125건']])}
      <p>가성 125건은 다른 규모와 비교하려고 단위를 바꾼 값입니다. 실제 검토한 가성은 3건입니다. 잔류가 한 건도 없으면 적시율 계산은 보류합니다.</p>
      ${demo(18)}
      ${section('03','같은 적시율을 보인 B와 C를 살펴보기')}
      <p>시험 실행을 고른 뒤 B와 C를 번갈아 눌러 보세요. 둘 다 적시 1/2입니다. 한쪽은 원본부터, 다른 쪽은 검출 점수와 로그부터 확인할 단서가 있습니다.</p>
      ${explore(18)}
      ${note('표에서 어디까지 알 수 있을까?','Grafana의 현재 집계표로는 C에서 5장이 빠졌다는 사실까지 확인합니다. C24의 어떤 시점이 비었는지는 원장과 연결해야 알 수 있습니다. 두 패널 모두 고정된 실험 결과를 보여 주므로 시간 선택기를 바꿔도 실시간 추이가 되지 않습니다.')}
      ${more('패널 SQL과 운영 지연 읽기',`<p>두 번째 패널에서 적시율을 구하는 부분입니다. 카메라별 표본 수가 달라도 전체 잔류 건수를 기준으로 계산합니다. <code>NULLIF</code>는 분모가 0이면 NULL을 반환합니다.</p>
        ${block('SELECT run_id,\n  round(100.0 * sum(timely) /\n    nullif(sum(positives), 0), 1) AS timely_pct\nFROM by_camera\nGROUP BY run_id;')}
        <p>데이터 소스와 패널을 설정 파일로 불러오는 방식을 프로비저닝이라고 합니다. 여기서 실행별 패널은 1,000회당 가성도 계산합니다. 위의 카메라 선택은 두 패널을 함께 이해하기 위한 연습용 기능입니다.</p>
        <p>현장에서는 촬영량, 추론 성공률, 가장 오래 대기한 작업의 나이와 전체 지연 p95를 함께 봅니다. p95는 관측한 지연의 약 95%가 그 값 이하라는 뜻입니다. 먼저 같은 사건의 촬영부터 알림까지 시간을 구하세요. 각 단계의 느린 사건이 서로 다를 수 있어 단계별 p95를 더하면 틀릴 수 있습니다.</p>
        ${fullCode('ops/boards/inspection.json','https://grafana.com/docs/grafana/latest/datasources/postgres/query-editor/','PostgreSQL 패널 쿼리')}`)}`,

    19:p=>`${section('01','함수를 한 번 부르던 일을 HTTP로 바꿔 봅시다')}
      <p>${p[1]}</p>
      ${pairs([
        ['GET /live','서버가 응답하는지 묻습니다. 이 경로는 alive 값을 돌려줍니다.'],
        ['GET /ready','가중치 109개가 기대한 모양이고 유한한 값인지 검사합니다. 성공하면 모델 버전과 입력 크기 [160, 96]을 줍니다. 이 검사는 예측 정확도를 보장하지 않습니다.'],
        ['POST /predict','가로 160, 세로 96인 JPEG 또는 PNG 한 장의 원본 바이트를 보냅니다. 서버가 RGB로 바꾼 뒤 오프라인과 같은 함수를 호출합니다.']
      ])}
      ${section('02','A16 사진 한 장의 응답 읽기')}
      <div class="ev-frame"><img width="160" height="96" src="data:image/jpeg;base64,${window.FRAMES.A16[4][0]}" alt="A16의 1,000ms 시점 합성 영상">
        <div><strong>A16_4.jpg · 1,000ms</strong><p>가로와 세로 위치를 나타내는 좌표 네 개와 검출 점수가 나옵니다. 아래 버전은 참조 실행의 예입니다.</p></div></div>
      ${block(JSON.stringify({model:'82b328c88644',score:getScore(4),pred_box:window.FRAMES.A16[4][1]},null,2))}
      <p><code>model</code>은 모델 파일 해시 앞 12자리입니다. <code>pred_box</code>는 왼쪽 위와 오른쪽 아래의 x, y 좌표입니다. 이 응답에는 이송 번호나 END 상태가 없습니다. 호출자가 이를 원래 요청에 다시 연결해야 합니다.</p>
      ${demo(19)}
      ${section('03','잘못 보낸 입력과 낮은 점수 구별하기')}
      <p><code>curl --data-binary @파일명</code>의 @는 해당 파일을 열어 내용을 보내라는 뜻입니다. 파일 경로만 보내거나 크기 제한을 넘겼을 때의 응답을 비교해 보세요.</p>
      ${explore(19)}
      ${note('오프라인 점수와 다르다면','먼저 같은 이미지 파일인지, /ready의 version과 응답의 model이 일치하는지 확인합니다. 다음은 디코딩, RGB 순서, 리사이즈, 정규화와 후보 위치를 대조합니다. 같은 프레임 재시도는 호출자가 이송 ID와 촬영 시각으로 구별해야 합니다.')}
      ${more('Dockerfile에서 빌드와 실행 구분하기',`<p>${p[2]}</p>
        ${block('RUN python lab/run.py all && python -m unittest discover -s lab\nCMD ["python","-m","uvicorn","api:app","--app-dir","lab","--host","0.0.0.0","--port","8000"]')}
        <p><code>RUN</code>은 이미지를 만드는 동안, <code>CMD</code>는 컨테이너를 시작할 때 실행됩니다. 아래 터미널 실습은 먼저 호스트에서 같은 API를 띄웁니다. Docker 이미지는 20강에서 빌드합니다.</p>
        <p>운영에서는 검증한 모델 파일과 해시를 고정하고 반복 빌드 중에 다시 학습하지 않는 편이 재현하기 쉽습니다. 지연을 잴 때도 모델 계산과 대기, 이미지 디코딩, 배치 형성, 후처리를 나눠 봅니다.</p>
        ${fullCode('Dockerfile','https://fastapi.tiangolo.com/advanced/using-request-directly/','요청 본문 읽기')}`)}`,

    20:p=>`${section('01','원하는 서버 수와 지금 쓸 수 있는 서버 수')}
      <p>${p[1]}</p>
      ${pairs([
        ['이미지와 Pod','19강의 코드를 묶은 이미지가 vision-lab:1입니다. Pod는 컨테이너를 실행하는 단위입니다. 이 실습에서는 Pod마다 추론 컨테이너 하나가 들어갑니다.'],
        ['Deployment','<code>replicas: 2</code>는 두 복제본을 유지하겠다는 설정입니다. 두 개가 이미 준비됐다는 측정값은 아닙니다.'],
        ['Service','호출자가 사용할 고정 주소를 제공합니다. <code>app: carrier-detector</code> 라벨로 연결할 Pod를 찾아 준비된 대상의 8000번 포트로 트래픽을 보냅니다.']
      ])}
      ${section('02','준비 검사와 생존 검사가 다른 이유')}
      <p>${p[2]}</p>
      ${table('실습 설정 파일에 들어 있는 두 검사',['항목','준비 검사','생존 검사'],[['경로','/ready','/live'],['주기','5초','15초'],['실패 지속','연결 제외','컨테이너 재시작']])}
      <p>생존 검사는 시작 후 15초를 기다립니다. 아래 실험에서는 연속 실패 기준에 도달했다고 가정합니다. 검사 한 번의 결과만으로 즉시 재시작한다고 해석하지 마세요.</p>
      ${demo(20)}
      ${section('03','두 Pod를 서로 다른 상태로 바꾸기')}
      <p>두 개 모두 준비 실패로 바꿔 보세요. 다음에는 하나를 복구하고 다른 하나는 생존 실패로 설정하세요. 연결할 수 있는 수와 재시작 대상이 각각 어떻게 달라지는지 확인합니다.</p>
      ${explore(20)}
      ${note('내 PC에서 호출 한 번이 성공하면 두 Pod가 다 정상일까?','포트 전달 명령은 선택된 한 Pod에 연결합니다. 두 복제본의 상태는 get pods의 READY와 EndpointSlice의 conditions.ready를 각각 대조하세요. 서비스 분산까지 검증하려면 클러스터 내부에서 별도 요청을 추적해야 합니다.')}
      ${more('8090, 80, 8000이 각각 보이는 이유',`<p>로컬 PC에서는 8090으로 접속합니다. 포트 전달 명령에서 80은 Service가 노출한 포트입니다. 실제 컨테이너의 API는 targetPort인 8000에서 듣습니다.</p>
        ${block('type: ClusterIP\nselector: {app: carrier-detector}\nports:\n  - port: 80\n    targetPort: 8000')}
        <p><code>kind</code>는 로컬 실습용 Kubernetes 클러스터를 만듭니다. 예제는 <code>imagePullPolicy: Never</code>로 설정했으므로 이미지를 노드에 먼저 넣어야 합니다. 이미지 이름과 태그가 다르면 Pod가 시작되지 않습니다.</p>
        <p>버전을 바꿀 때는 새 태그의 이미지를 준비하고 Deployment를 갱신한 뒤 rollout 상태를 확인합니다. 복구를 위해 이전 이미지와 일치하는 모델, 전처리, 판정 정책을 함께 보관합니다.</p>
        ${fullCode('ops/k8s.yaml','https://kubernetes.io/docs/reference/kubectl/generated/kubectl_port-forward/','포트 전달 동작')}`)}`,

    21:p=>`${section('01','사진 한 장을 찾을 때와 누락을 셀 때')}
      <p>${p[1]}</p>
      ${pairs([
        ['OpenSearch','어떤 조건의 원본 기록을 열어 볼지 좁힙니다. 실습 파일에는 필터 예시가 들어 있습니다.'],
        ['ClickHouse','카메라, 데이터 구간과 점수처럼 필요한 열을 읽어 많은 행을 집계합니다. 여기서는 JSONEachRow 형식의 로컬 파일을 사용합니다.'],
        ['SQLite','서비스 설치 없이 두 표의 연결 결과를 확인하는 실습입니다. 데이터는 이 파이썬 실행의 메모리 안에서만 사용합니다.']
      ])}
      ${section('02','답이 없던 행까지 남기는 SQL')}
      <p>예정 원장에는 C24의 500ms 행이 있습니다. 실제 점수가 있는 결과만 모은 표에는 해당 행이 없습니다. 이때 원장에 있는 모든 행을 유지하려면 왼쪽 표에 무엇을 둘까요?</p>
      ${block('SELECT e.camera, count(*) AS expected,\n       count(r.score) AS observed,\n       count(*) - count(r.score) AS missing\nFROM expected e\nLEFT JOIN results r USING (cycle, ts)\nGROUP BY e.camera;')}
      <p><code>count(*)</code>는 결과가 비어도 예정 행을 셉니다. <code>count(r.score)</code>는 NULL을 제외합니다. 점수 0은 관측에 성공한 값이므로 셉니다. 양쪽 표 모두 이송과 시각 조합이 고유해야 중복 연결로 촬영 수가 부풀지 않습니다.</p>
      ${demo(21)}
      ${section('03','검색한 사진을 이송별로 묶어 보기')}
      <p>${p[2]}</p>
      ${explore(21)}
      ${note('왜 10장이 경보 3건이 될까?','기본 조건에서 A16은 3장, A20은 4장, A21은 1장, A23은 2장이 검색됩니다. 서로 다른 이송은 4건입니다. A21은 한 번만 조건을 만족하므로 연속 두 번이 필요한 경보는 3건입니다. 그중 A23은 가성입니다.')}
      ${more('OpenSearch의 size와 ClickHouse의 count 읽기',`<p>아래는 <code>ops/search.json</code>의 조회 조건입니다. <code>size: 10</code>은 한 번에 돌려받을 문서 수의 상한입니다. 조회 화면에 10장이 보여도 전체 일치 수는 더 많을 수 있습니다.</p>
        ${block('{"bool":{"filter":[\n  {"term":{"camera":"A"}},\n  {"term":{"split":"val"}},\n  {"term":{"state":"END"}},\n  {"range":{"score":{"gte":0.8}}}\n]}}')}
        <p>ClickHouse 예제 파일에는 누락 사진도 <code>score: null</code>인 한 행으로 남아 있습니다. 그래서 별도의 조인 없이 <code>count()</code>와 <code>count(score)</code>를 대조할 수 있습니다. 애초에 행이 사라지는 운영 테이블이라면 독립된 촬영 원장이 필요합니다.</p>
        <p>이 페이지의 조건 계산은 검증 기록을 이용합니다. 별도 검색 서버에 질의하지 않습니다. ${src('ops/search.json')}</p>
        ${fullCode('lab/audit.py','https://docs.opensearch.org/latest/query-dsl/compound/bool/','검색 조건 조합')}`)}`,

    22:p=>`${section('01','필요한 정답을 먼저 그려 보기')}
      <p>${p[1]}</p>
      ${pairs([
        ['위치와 개수','부품이 남았는지 알고 싶다면 물체마다 위치를 표시합니다. 박스 라벨과 검출 지표로 시작할 수 있습니다.'],
        ['경계와 면적','오염된 모든 픽셀을 찾는다면 의미 분할을, 붙어 있는 같은 종류의 부품도 개별로 나눈다면 인스턴스 분할을 검토합니다. 실제 면적 단위로 바꾸려면 촬영 배율도 확인합니다.'],
        ['낯선 외관','불량 사진이 부족하고 정상 장면을 모을 수 있다면 정상 참조와의 차이를 볼 수 있습니다. 정상으로 분류한 영상에 미확인 이상이 섞이지 않았는지 먼저 확인합니다.']
      ])}
      ${section('02','픽셀 정답이 있을 때와 없을 때')}
      <p>마스크는 물체에 속하는 칸을 1로, 나머지를 0으로 표시한 표처럼 볼 수 있습니다. 정답과 예측이 얼마나 겹치는지는 IoU와 Dice로 확인합니다. 먼저 작은 도형으로 계산하고, 그다음 정답 마스크가 없는 A16으로 돌아옵니다.</p>
      ${demo(22)}
      ${section('03','정상 장면에 비해 어디가 달라졌을까?')}
      <p>${p[2]}</p>
      <p>검사 위치를 고정하고 각 사진에서 같은 28×28픽셀을 잘라 6×6칸으로 줄였습니다. 칸마다 RGB 차이를 제곱해 평균한 뒤, 36칸 전체의 평균 거리가 가장 작은 정상 장면 한 장을 고릅니다. 아래는 카메라별 검증 사진 중 그 최소 거리가 가장 컸던 사례입니다.</p>
      ${explore(22)}
      ${note('밝은 칸이 모두 오염일까?','조명이 바뀌거나 카메라가 조금 이동해도 거리는 커집니다. 반대로 정상 참조에 반사가 자주 보이면 새 반사도 익숙하게 보일 수 있습니다. 운전 상태와 촬영 조건을 맞추고 별도 검증 자료에서 문턱을 정해야 합니다.')}
      ${more('실습 코드와 PatchCore의 차이',`<p>아래의 refs는 여러 정상 장면을 쌓은 배열입니다. 축 순서는 장면, 세로 6칸, 가로 6칸, RGB 3채널입니다. 마지막 축을 평균하면 장면별 6×6 차이가 남습니다.</p>
        ${block('diff = ((refs - patches(row)) ** 2).mean(axis=-1)\nindex = int(diff.mean(axis=(1, 2)).argmin())\nreturn index, diff[index]')}
        <p>이 CPU 실습은 정규화한 RGB를 비교합니다. PatchCore는 사전학습 신경망이 뽑은 패치 특징을 사용하고, 대표적인 정상 특징을 모아 새 패치의 가까운 이웃을 찾습니다. 위 숫자를 PatchCore의 측정 성능으로 사용할 수는 없습니다.</p>
        <p>물체가 올바른 모양으로 잘못된 순서에 나타났다면 외관 거리만으로 놓칠 수 있습니다. 이때는 상태 전이와 시각을 대조하세요. ${href('lesson/43','43강 U-Net 분할 실습으로 이어 보기 →','textlink')}</p>
        ${fullCode('lab/anomaly.py','https://arxiv.org/abs/2106.08265','PatchCore 논문')}`)}`,

    23:p=>`${section('01','C24와 D04는 모두 경보가 없었습니다')}
      <p>${p[1]}</p>
      ${table('실제 잔류가 있었던 두 이송',['이송','유효 촬영','첫 경보','먼저 볼 것'],[['C24','2 / 7','없음','수집 경로'],['D04','7 / 7','없음','점수 분포']])}
      <p>C24는 이송이 끝난 뒤의 사진을 잃었습니다. D04는 필요한 사진을 다 읽었지만 END 이후 가장 높은 점수가 약 0.140이라 기준 0.80에 이르지 못했습니다. 검토 화면에 올라온 경보만 본다면 두 건을 모두 놓칩니다.</p>
      ${section('02','수집과 정답을 먼저 확인하기')}
      <p>신규 카메라를 연결했다면 촬영 예정 수와 유효 수를 확인합니다. 다음으로 알림이 없던 이송도 무작위로 뽑아 원본을 검토합니다. 여기서는 생성기가 남긴 정답 덕분에 모든 이송을 대조할 수 있습니다.</p>
      ${demo(23)}
      ${section('03','위치와 밝기의 효과 분리하기')}
      <p>${p[2]}</p>
      <p>장면 생성기가 D의 중심을 오른쪽 5픽셀, 아래 6픽셀 옮기고 기본 밝기에 0.72를 곱했습니다. 위치 보정은 왼쪽 5픽셀과 위 6픽셀로 영상을 옮기고, 밝기 보정은 픽셀 값을 0.72로 나눈 뒤 255에서 자릅니다. 촬영 잡음까지 사라지는 것은 아닙니다.</p>
      ${explore(23)}
      ${note('수정안을 바로 승격하기 어려운 이유','두 보정을 함께 켜면 실제 잔류 네 건을 잡지만 가성 두 건이 생깁니다. 합성 장면을 만든 조건을 알고 고친 결과입니다. 현장에서는 기준물로 정렬을 확인하고 독립적인 새 표본에서 기존 방식과 같은 입력으로 비교하세요.')}
      ${more('재학습을 요청할 때 남길 근거와 복구 조건',`<p>입력 보정으로 회복되지 않은 유형을 확인한 뒤 재학습 여부를 정합니다. 같은 사건의 연속 사진은 묶고, 기존 정상과 드문 이상도 보존합니다. 경보만 보고 모은 자료에는 미탐이 들어오기 어렵습니다.</p>
        ${block('if move:\n    image = image.transform(image.size, Image.Transform.AFFINE,\n                            (1, 0, 5, 0, 1, 6))\nif light:\n    image = Image.fromarray(np.clip(np.asarray(image) / .72,\n                                    0, 255).astype("uint8"))')}
        <p>저장할 묶음에는 모델 해시, 데이터와 라벨 버전, ROI, 전처리, 운전 상태 규칙, 문턱을 포함합니다. 후보는 알림을 보내지 않고 기존 버전과 나란히 실행합니다. 기존에 잡던 중대 사건을 놓치면 확대를 멈추고 이전 묶음으로 복구할 수 있는지 확인하세요.</p>
        <p>더 깊게 보려면 ${href('lesson/69','69강 드리프트와 학습 요청 →','textlink')}</p>
        ${fullCode('lab/field_examples.py','https://www.mlflow.org/docs/latest/registry/','모델 버전 관리')}`)}`,

    24:p=>`${section('01','총점 대신 같은 이송을 짝지어 보기')}
      <p>${p[1]}</p>
      ${table('정책을 바꿨을 때 달라진 실제 잔류',['이송','기준 A','후보 B','해석'],[['B16','없음','1,250ms','미탐 회복'],['B20','1,500ms','1,000ms','지연 회복']])}
      <p>B20은 기존에도 울렸습니다. 다만 마감보다 250ms 늦었습니다. 후보가 회복한 두 건을 모두 새로 잡은 이상이라고 부르면 지연 문제를 설명할 수 없습니다.</p>
      ${section('02','가중치와 정책을 따로 비교하기')}
      <p>${p[2]}</p>
      ${table('검토서에 채울 실험 조합',['가중치','기존 0.80','변경 0.40'],[['기준','A · 4 / 6','B · 6 / 6'],['후보','C · 미측정','D · 미측정']])}
      ${demo(24)}
      ${section('03','문턱을 더 낮춰도 이득이 있을까?')}
      <p>0.60과 0.10도 선택해 보세요. 적시 경보가 같다면 가성 부담을 비교합니다. 아래 메모는 선택한 후보 B에 맞춰 바뀝니다. 앞의 표와 터미널 실습은 0.40으로 고정돼 있습니다.</p>
      ${explore(24)}
      ${note('실패가 0건이면 얼마나 확실할까?','실제 잔류가 서로 독립이고 표본이 대표적이며 정책을 미리 고정했다면, n건 중 실패 0건일 때 실패율의 단측 95% 상한은 1 − 0.05^(1/n)입니다. 6건이면 약 39.3%, 20건이면 약 13.9%입니다. 여기서 문턱을 고르는 데 쓴 검증셋으로 출시 성능을 확정할 수는 없습니다.')}
      ${section('04','90일 동안 어떤 증거를 남길까?')}
      ${pairs([
        ['1~30일 · 기준선','촬영 원장과 누락 목록을 맞추고, 경보와 미알림 표본의 판정 기준을 합의합니다. 카메라별 적시율, 가성 부담과 처리 지연을 기록합니다.'],
        ['31~60일 · 비교','검증 기준을 고정하고 정책과 모델 효과를 분리합니다. 잃은 중대 사건 목록, 가장 느린 처리 단계, 카메라별 개선과 악화를 표로 남깁니다.'],
        ['61~90일 · 검증','새 기간의 독립 시험과 무발송 병행 결과를 검토합니다. 적용 대상, 보류 사유, 중단 조건과 복구 책임자를 한 장에 기록합니다.']
      ])}
      ${more('한 페이지 검토서에 넣을 마지막 확인 사항',`<p>두 후보가 적시 4건으로 같아도 맞힌 이송이 서로 다를 수 있습니다. 기존만 성공한 사건과 후보만 성공한 사건을 각각 확인하세요. 가성도 개수와 함께 실제 사례를 비교합니다.</p>
        <p>마감은 사진이 찍힌 시간축에서 정의했습니다. 서비스의 처리 지연은 별도로 측정합니다. 1,250ms에 사진을 찍어 경보 조건을 갖췄더라도 큐에서 오래 기다렸다면 현장 알림은 더 늦게 도착합니다.</p>
        <p>${src('capstone.md')}의 C와 D는 후보 가중치의 결과입니다. 23강의 카메라 D와 구분하세요. 카메라별 차이가 크면 카메라군과 기간별 표본도 따로 보고합니다.</p>
        ${fullCode('lab/compare.py','https://www.itl.nist.gov/div898/software/dataplot/refman2/auxillar/exacbino.htm','이항 비율 신뢰한계')}`)}`
  };
  const getScore=i=>window.REPLAY.find(r=>r[0]==='A16')[2][i];
  function page(n,p){
    return `<div class="ev-course fl-course"><p class="ev-intro">${p[0]}</p>${nav(n)}
      <button type="button" class="ev-skip">설치 없이 모의 실험부터 해보기 ↓</button>
      ${reading[n](p)}</div>`;
  }
  return {keywords,page,bind:fieldLabs.bind};
})();
