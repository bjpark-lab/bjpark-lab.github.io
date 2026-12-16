# Vision Lab

[학습 홈](https://bjpark-lab.github.io/vision-ai/) · [전체 흐름](https://bjpark-lab.github.io/vision-ai/#flow) · [검출 점수 재생](https://bjpark-lab.github.io/vision-ai/#lab) · [실습 자료 ZIP](https://bjpark-lab.github.io/vision-ai/vision-ai-lab.zip)

합성 이송 장치에서 **동작이 끝났는데도 부품이 남아 있는지** 판단하는 한국어 실습 과정. 24강, 약 13시간 분량이다. 수업마다 개념, 실행 명령, 결과 읽기, 확인 문제와 개인 메모가 있다. 진도와 메모는 브라우저에 보관한다. 다른 기기에서는 커리큘럼 화면에서 진도 JSON을 내보내고 가져온다.

실습의 모든 영상, 로그, 카메라와 사건은 합성이다. 어떠한 실제 설비 제어나 메신저 발송도 수행하지 않는다.

| 과정 | 내용 | 준비물 |
|---|---|---|
| [01~04](https://bjpark-lab.github.io/vision-ai/#lesson/1) | 전체 흐름, 시간축, 첫 실행, 분모 | 브라우저, Python |
| [05~08](https://bjpark-lab.github.io/vision-ai/#lesson/5) | 영상과 로그 정렬, 모의 S3, ROI, 라벨 | FFmpeg, 선택 패키지 |
| [09~12](https://bjpark-lab.github.io/vision-ai/#lesson/9) | CPU 모델, YOLO, AP, 경보 정책 | NumPy, Pillow, 선택 PyTorch |
| [13~16](https://bjpark-lab.github.io/vision-ai/#lesson/13) | Kafka, PostgreSQL, MongoDB, Redis | Docker Compose v2 |
| [17~20](https://bjpark-lab.github.io/vision-ai/#lesson/17) | Airflow, Grafana, FastAPI, Kubernetes | Docker, kind, kubectl |
| [21~24](https://bjpark-lab.github.io/vision-ai/#lesson/21) | 검색과 집계, 정상 기반 비교, 드리프트, 종합 실험 | Python, 선택 분석 도구 |

## 1. 준비

WSL2 Ubuntu 또는 Linux에서 Python 3.11~3.12를 권장한다. ZIP을 풀었다면 그 안의 `vision-ai` 폴더로 들어간다. Git을 쓰는 경우 아래처럼 필요한 폴더만 가져온다.

```bash
git clone --depth 1 --filter=blob:none --sparse https://github.com/bjpark-lab/bjpark-lab.github.io.git vision-study
cd vision-study
git sparse-checkout set vision-ai
cd vision-ai
```

웹 수업은 설치 없이 이용한다. 로컬에서 페이지를 보려면 이 디렉터리에서 `python3 -m http.server 8081 --bind 127.0.0.1`을 실행한 뒤 <http://127.0.0.1:8081/>을 연다. 압축 해제 후 index.html을 직접 열어도 수업과 실험을 읽을 수 있다. 파일로 열 때 브라우저 정책에 따라 저장 기능이 다를 수 있다.

### CPU 기준선

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r lab/requirements.txt
python lab/run.py all
python -m unittest discover -s lab -v
python lab/audit.py
python lab/run.py sweep
python lab/compare.py
```

venv가 없다면 Ubuntu에서 `sudo apt install python3-venv`로 추가한다. 새 터미널에서도 같은 디렉터리로 이동해 가상환경을 활성화한다. 설치에는 패키지 접근이 필요하다. CPU 기준선은 외부 가중치를 다운로드하지 않는다.

| 단계 | 단독 명령 | 산출물 |
|---|---|---|
| 합성 이미지, 정답, 로그 | `python lab/run.py generate` | work/data, triggers.jsonl, truth.jsonl, events.jsonl |
| 입력 검증과 시각 정렬 | `python lab/run.py prepare` | work/manifest.jsonl |
| 고정 창 분류기 학습 | `python lab/run.py train` | work/detector.npz |
| 추론 | `python lab/run.py infer` | work/predictions.jsonl |
| 결과 확인 | `python lab/run.py preview` | work/preview.png |
| 검증 | `python lab/run.py eval --split val` | work/predictions-val-report.json과 사이클별 JSONL |
| 정책 비교 | `python lab/compare.py` | work/comparison.json |

기준선은 5개 후보 창의 RGB 패치를 학습하는 로지스틱 회귀다. 모델의 입력은 픽셀만 사용한다. ground truth는 합성 장면 생성기가 별도로 남긴다. 웹 실험은 이 모델의 **저장된 검증 점수**를 읽고 브라우저에서 사건 조건을 바꾼다. 모델을 다시 학습한 뒤 페이지용 데이터를 갱신하려면 `python lab/export_demo.py`를 실행한다. 이 스크립트는 공개용 replay.js와 frames.js를 덮어쓰므로 합성 예제에만 사용한다.

### 참조 실행

112개 사이클, 784개 촬영 기회 중 C24의 5개를 의도적으로 관측 불가로 만든다. 원본 파일은 현상 재현용으로 유지하고 모델은 해당 입력을 건너뛴다. 학습과 검증, 미래 시험, 신규 카메라 시험은 사이클 단위로 분리한다.

| 검증 정책 | 적시 경보 / 실제 이상 | 가성 / 전체 사이클 |
|---|---:|---:|
| 점수 0.80, 연속 1회 | 5 / 6 | 5 / 24 |
| 점수 0.80, 연속 2회 | 4 / 6 | 3 / 24 |
| 점수 0.80, 연속 3회 | 2 / 6 | 0 / 24 |
| 점수 0.40, 연속 2회 | 6 / 6 | 3 / 24 |

Python 3.12, NumPy 2.3.5, Pillow 13.0.0에서 얻은 합성 예다. 작은 표본의 비교이며 실제 현장의 기대 성능을 나타내지 않는다. 라이브러리 버전과 JPEG 인코더에 따라 수치가 달라질 수 있다.

```bash
# 검증 단계에서 정책을 선택한 다음 시험한다.
python lab/run.py eval --split test --threshold 0.8 --k 2
python lab/run.py eval --split unseen --threshold 0.8 --k 2
python lab/anomaly.py
```

검출기는 유효 프레임에서만 평가하고 사건 평가는 모든 독립 정답 사이클을 센다. 500 ms부터 1,250 ms까지의 첫 경보를 적시로 본다. 시간은 모의 관측 시각이며 실제 전송 지연은 측정하지 않는다. 이상 감지 예제는 정상 패치의 RGB 거리 기반으로 PatchCore를 이해하기 위한 단순화된 실습이다.

## 2. 영상과 로그 실습

```bash
sudo apt install ffmpeg
python lab/media.py
cat work/decoded/aligned.jsonl
python -m pip install 'moto[s3]>=5,<6' boto3
python lab/storage.py
```

FFmpeg로 A16의 합성 MP4를 만들고 ffprobe에서 표시 시각을 읽는다. 로그의 ts와 arrival이 모두 현재 시점 이전일 때만 해당 상태를 사용할 수 있다. 다른 짧은 연습 클립은 `python lab/media.py --video work/example.mp4 --events work/events.jsonl --cycle A16`으로 읽는다. 로그는 첫 프레임을 0으로 삼는 밀리초 기준이며 한 줄에 한 JSON 객체다.

```json
{"cycle":"A16","state":"END","ts":500,"arrival":800}
```

디코딩은 전체 프레임을 임시 저장하므로 짧은 로컬 연습 클립에 한한다. 160×96 크기일 때만 예제 모델의 점수를 붙인다. 원본과 재인코딩 결과를 비교한다. 모의 S3는 프로세스 메모리에 만들고 종료 시 사라진다.

## 3. YOLO 확장 실습

추가 패키지와 연산 자원이 필요하다. [PyTorch 설치 안내](https://pytorch.org/get-started/locally/)에서 환경에 맞는 빌드를 고른다. [Ultralytics 라이선스](https://www.ultralytics.com/license)와 모델 사용 조건도 확인한다. 기본 예제의 고정 창 분류기와는 별개다.

```bash
python -m pip install 'ultralytics>=8.3,<9'
python lab/yolo_lab.py --device cpu --epochs 1
# 데이터와 출력이 정상이라면 학습량을 늘린다. CUDA 장치는 --device 0
python lab/yolo_lab.py --device cpu --epochs 8
python lab/run.py sweep --source yolo
```

YOLO11n YAML로 새로 학습한다. 승인된 사전학습 파일은 `--init /path/to/yolo11n.pt`로 지정한다. 설치 과정 또는 Ultralytics의 보조 파일 준비에 네트워크가 필요할 수 있다. 짧은 실행은 코드와 데이터 경로를 확인하는 용도다. 실제 수렴 여부는 별도로 검토한다.

```bash
# 아래 경로는 예시다. 마지막 학습 출력의 weights 경로로 바꾼다.
python lab/yolo_lab.py --weights work/runs/carrier/weights/best.pt --split test --device cpu
```

공식 검증 명령은 모든 박스를 평가한다. 공통 사건 평가는 실습 가정에 맞춰 한 프레임당 가장 높은 후보를 사용한다. work/yolo.jsonl은 마지막에 추론한 한 분할만 담는다. sweep은 val 추론 직후 실행한다.

## 4. 이벤트 전달과 저장

개인 개발 PC의 Docker Compose v2를 쓴다. 모든 공개 포트는 IPv4 루프백에만 바인딩한다. 로컬 Kafka, MongoDB, Redis는 간단한 실습 설정이며 외부에 노출하지 않는다. Python 생산자와 소비자는 Docker를 구동하는 호스트에서 실행한다.

```bash
python ops/setup.py
python -m pip install -r ops/requirements.txt
docker compose config --quiet
docker compose up -d --wait postgres kafka mongo redis grafana
python ops/replay.py publish
python ops/replay.py consume --fail
```

마지막 명령은 SQL 저장 직후 의도적으로 종료한다. 실패를 흉내 낼 필요가 없다면 생략한다. 아래 명령은 정상 재개 과정이다.

```bash
python ops/replay.py consume
docker compose exec postgres psql -U learner -d lab -c 'TABLE by_camera;'
docker compose exec mongo mongosh lab --quiet --eval 'db.reviews.findOne()'
docker compose exec redis redis-cli --scan --pattern 'seen:*'
```

소비자는 메시지가 없으면 약 12초 뒤 종료한다. 새 환경에서 같은 실행의 24개 결과와 중복 한 건을 발행하면 DB에는 고유한 24건이 남아야 한다. 브로커 준비가 덜 됐거나 할당이 지연되면 `docker compose ps`와 `docker compose logs --tail 50 kafka`를 보고 소비를 재개한다. 중복 제거는 생산자, DB에 쓰는 순서와 키 설계로 시험한다. 여러 저장소를 하나의 트랜잭션으로 묶지 않는다.

- Grafana는 <http://localhost:3030/d/carrier-lab>에서 연다. 사용자는 admin이고 암호는 로컬 .env의 LAB_GRAFANA다. 조회 전용 계정으로 집계한다.
- PostgreSQL은 5439, MongoDB는 27019, Redis는 6381, Kafka는 9092 포트를 쓴다. 각 실습을 동시에 실행하려면 호스트 메모리를 확인한다.
- .env는 최초 한 번 생성한다. 기존 DB 볼륨을 유지하면서 이 파일만 바꾸면 초기화 때 저장한 비밀번호와 달라진다.
- [검색 쿼리](ops/search.json)는 camera, state, split을 keyword로 매핑한 OpenSearch용 예시다. 이 Compose에 검색 서버는 포함하지 않는다. [칼럼 집계](ops/analytics.sql)는 ClickHouse local용이다.

## 5. Airflow 수집 대사

```bash
python ops/setup.py
docker compose --profile batch up -d airflow
docker compose logs --tail 40 airflow
docker compose exec airflow cat /opt/airflow/simple_auth_manager_passwords.json.generated
docker compose exec airflow airflow dags trigger vision_audit
```

초기화와 DAG 검색이 완료된 뒤 실행한다. <http://localhost:8088>에서 learner 계정으로 접속해 locate, count, audit의 실행 로그를 확인한다. 실제 발송과 재학습이 없는 읽기 전용 수동 실행 DAG다. 5개 누락은 생성된 테스트 조건으로, 다른 수집물에 이 값을 적용하지 않는다.

## 6. API와 Kubernetes

```bash
python -m pip install fastapi uvicorn
python -m uvicorn api:app --app-dir lab --port 8000
```

다른 터미널에서 vision-ai 폴더로 이동한다.

```bash
curl http://127.0.0.1:8000/ready
curl --data-binary @work/data/images/val/A16_4.jpg http://127.0.0.1:8000/predict
```

이미지는 원본 바이트로 전달한다. 로컬 컨테이너 실습은 별도로 Docker, [kind](https://kind.sigs.k8s.io/docs/user/quick-start/), kubectl을 설치한다.

```bash
docker build -t vision-lab:1 .
kind create cluster --name vision-study
kind load docker-image vision-lab:1 --name vision-study
kubectl --context kind-vision-study apply -f ops/k8s.yaml
kubectl --context kind-vision-study rollout status deployment/carrier-detector
kubectl --context kind-vision-study get pods
kubectl --context kind-vision-study port-forward svc/carrier-detector 8090:80
```

위 curl 명령의 포트를 8090으로 바꿔 비교한다. 중지 시 port-forward를 Ctrl+C로 끝낸다. 아래 명령은 이 실습 전용 리소스에만 사용한다. compose down은 컨테이너를 제거하고 PostgreSQL과 MongoDB 명명 볼륨은 남긴다. 로컬 kind 클러스터를 삭제하면 그 클러스터의 리소스도 함께 없어지므로 전용으로 만든 경우에만 실행한다.

```bash
docker compose --profile batch down
kind delete cluster --name vision-study
```

## 7. 최종 과제

[보고서 양식](capstone.md)을 채운다. 학습·추론의 재현 결과, 설치가 필요한 확장 과정의 실행 여부와 실제 측정하지 않은 항목을 구분한다. CPU 실습 이외의 서비스나 GPU 성능은 실습 환경에서 검증한다. 저장소에 개인 영상이나 현장 데이터, 인증 정보를 올리지 않는다.
