# 플랫폼 설계 실습 49~80강

[역할별 경로](https://bjpark-lab.github.io/vision-ai/#platform) · [서빙 실험](https://bjpark-lab.github.io/vision-ai/#serving) · [자동 학습 심사](https://bjpark-lab.github.io/vision-ai/#training) · [장애 훈련](https://bjpark-lab.github.io/vision-ai/#faults) · [설계 문서](https://bjpark-lab.github.io/vision-ai/#resources)

모든 명령은 ZIP 안의 `vision-ai` 폴더에서 실행한다. 합성 영상, 가상 사건과 교육용 부하를 쓴다. 실제 카메라 주소나 운영 계정, 사내 영상과 로그를 넣지 않는다. 실습 결과는 `work/platform`에 저장되며 같은 이름으로 다시 실행하면 일부 결과가 교체된다.

## 먼저 해볼 실험 세 개

Python 3.12 표준 라이브러리로 실행한다. 웹 실험실은 ZIP의 `index.html`을 직접 열어도 사용할 수 있다.

```bash
python platform/load_lab.py --burst
python platform/pipeline.py 71
python platform/operations.py 80
python tests/check_platform.py
```

| 관측값 | 해석 | 다음 실험 |
|---|---|---|
| 600대 중 88대만 한 번 이상 기한 내 완료 | 같은 시점에 몰린 요청의 편차 | --burst를 빼고 재실행 |
| 후보 기준값 130은 REJECT | 검증 오탐 증가량 3건이 한도 1건을 초과 | 기존에 놓친 사건과 신규 오탐 ID 검토 |
| review.json의 마지막 승인은 DUPLICATE | 중복 제출을 모의 장부가 걸러냄 | 리비전과 유효 시간 변경 |

## 선택 패키지 설치

Linux x86_64, CPython 3.12, CPU에서 확인한 조합이다. 기본 실습 환경과 분리한다. 외부 패키지와 공개 가중치는 사용이 허용된 환경에서만 준비한다. ZIP에는 모델 가중치와 원본 데이터, 실행 환경이 들어 있지 않다. 도구와 가중치의 사용 조건은 용도에 맞게 별도로 확인한다.

```bash
python3.12 -m venv .venv-platform
source .venv-platform/bin/activate
python -m pip install --index-url https://download.pytorch.org/whl/cpu torch==2.13.0 torchvision==0.28.0
python -m pip install -r platform/requirements.txt
python -m pip check
```

GPU 실험은 별도 환경에 드라이버와 호환되는 CUDA 지원 PyTorch를 준비한다. 위 CPU 설치에서는 CUDA가 활성화되지 않는다. 자동 학습 실습은 사용 통계를 끄고, YOLO 분류는 자동 MLflow 연동을 비활성화한다. 70강은 자격 증명이나 원격 추적 서버 없이 로컬 DB를 사용한다.

## 49~52강　수신과 디코드

```bash
python platform/serving.py device
python platform/serving.py concurrency
python platform/serving.py video
python platform/serving.py decode
```

뒤 두 명령에는 PATH에 FFmpeg와 ffprobe가 필요하다. 합성 영상 60장의 표시 시각이 0~2,950ms로 나오는지 확인한다. RGB 출력은 전체 10,368,000바이트, ROI만 2,592,000바이트, 초당 5장과 ROI를 함께 쓰면 648,000바이트다. 필터 앞에 디코더가 있으므로 바이트 감소율로 디코드 가속률을 추정할 수 없다.

### 선택 실험　로컬 RTSP

Docker와 libx264가 있는 FFmpeg, GStreamer의 rtspsrc, rtph264depay, h264parse, avdec_h264 플러그인이 필요하다. 개인 PC에서 터미널 세 개로 로컬 합성 신호만 주고받는다. 종료는 각 터미널에서 Ctrl+C를 사용한다.

```bash
# A. 외부 인터페이스에 공개하지 않는 RTSP 서버
docker run --rm -p 127.0.0.1:8554:8554 -e MTX_RTSPTRANSPORTS=tcp bluenviron/mediamtx:1
# B. 20 fps 합성 영상
ffmpeg -re -f lavfi -i testsrc2=size=320x180:rate=20 -c:v libx264 -preset ultrafast -tune zerolatency -g 20 -f rtsp -rtsp_transport tcp rtsp://127.0.0.1:8554/lab
# C. 프레임 로그 확인
gst-launch-1.0 -v rtspsrc location=rtsp://127.0.0.1:8554/lab protocols=tcp latency=150 ! rtph264depay ! h264parse ! avdec_h264 ! identity silent=false ! fakesink sync=false
```

B를 중지하면 C가 어떤 종료나 오류 메시지를 받는지 기록한다. 이 명령은 자동 재연결 기능을 구현하지 않는다. [MediaMTX](https://mediamtx.org/docs/kickoff/install) · [GStreamer](https://gstreamer.freedesktop.org/documentation/rtsp/rtspsrc.html)

## 53~57강　서버 계약과 정밀도

```bash
python platform/serving.py repo --batch 4 --delay-us 2000
python platform/serving.py precision
```

두 ONNX 모델을 생성하고 PyTorch와 ONNX Runtime의 출력을 비교한다. red는 R, green은 G 채널 평균을 반환한다. CPU에서 확인한 형식은 입력 FRAME [N,3,32,32], 출력 SCORE [N,1]이다. precision은 수치 오차를 살펴보는 NumPy 예제다.

### 선택 실험　Triton

모델 저장소를 만든 터미널에서 아래 서버를 띄운다. CPU 인스턴스를 쓰는 설정이다. 이미지 준비와 사용 허용 여부를 먼저 확인한다.

```bash
docker run --rm -p 127.0.0.1:8100:8000 -p 127.0.0.1:8102:8002 \
  -v "$PWD/work/platform/repo:/models:ro" nvcr.io/nvidia/tritonserver:25.08-py3 \
  tritonserver --model-repository=/models
```

다른 터미널에서 실행한다.

```bash
curl -f http://127.0.0.1:8100/v2/models/red/ready
curl -f http://127.0.0.1:8100/v2/models/green/ready
python platform/serving.py triton
curl -fsS http://127.0.0.1:8102/metrics | grep -E '^nv_inference_(count|exec_count|queue_duration_us)'
```

두 기준 출력은 0.25와 0.75다. 동시 요청자 8개로 같은 모델 40건과 두 모델 교차 40건을 보낸다. 카운터의 구간 증가량으로 추론 수를 실행 횟수로 나누어 평균 배치를 구한다. 서버를 멈춘 뒤 delay-us를 8000으로 바꾸고 재기동해 비교한다. 이 작은 시험은 실제 영상 처리량 측정용이 아니다.

### 선택 실험　TensorRT

대상 GPU에서 trtexec의 버전과 옵션을 먼저 확인한다. 아래 입력은 FP32 ONNX다.

```bash
trtexec --help
trtexec --onnx=work/platform/repo/red/1/model.onnx \
  --minShapes=FRAME:1x3x32x32 --optShapes=FRAME:4x3x32x32 \
  --maxShapes=FRAME:4x3x32x32 --shapes=FRAME:4x3x32x32 \
  --saveEngine=work/platform/red.plan
```

TensorRT 11에서는 이전 버전의 정밀도 플래그를 그대로 적용하지 않는다. FP16으로 변환한 모델이나 보정한 INT8 Q/DQ 모델을 별도 준비하고 같은 기준 입력과 검증 사건을 비교한다. [버전 전환 안내](https://docs.nvidia.com/deeplearning/tensorrt/latest/api/migration/tensorrt-10x-to-11x-trtexec.html)

## 54~60강　재현 가능한 부하 설계

```bash
python platform/load_lab.py
python platform/load_lab.py --burst
python platform/load_lab.py --models 120
python platform/load_lab.py --period 500 --gpus 2
python platform/load_lab.py --period 500 --gpus 3
```

실행마다 `load.json`과 `requests.csv`가 교체된다. 결과를 보존하려면 매번 다른 이름으로 복사한다. 브라우저에서도 같은 규칙으로 CSV를 내보낼 수 있다.

| 가상 조건 | 지연 p95 | 80ms 초과 / 3,000건 | 한 번 이상 기한 내 완료한 카메라 |
|---|---:|---:|---:|
| 기본 | 31ms | 0 | 600 |
| 동시 도착 | 504ms | 2,560 | 88 |
| 모델 120개 | 278ms | 2,333 | 352 |
| 500ms, GPU 2개 | 146ms | 1,630 | 600 |
| 500ms, GPU 3개 | 23ms | 0 | 600 |

기본값은 600대, 모델 12개, 1,000ms 주기, GPU 2개, 최대 배치 4, 대기 8ms다. 장치 한 개당 직렬 실행하고 배치 비용은 3ms + 장당 1ms로 가정한다. 각 카메라의 모델은 고정이다. 먼저 도착한 요청부터 처리하고 동률이면 카메라 번호를 사용한다. 장치가 비어도 선택한 모델의 배치를 기다릴 수 있다. 지연은 요청 도착부터 완료까지다. 이 정책은 설명용이며 Triton의 스케줄러를 복제하지 않는다.

현장에서 먼저 측정할 값은 수신 시각, 디코드 종료, 모델 큐 입장, 실행 시작과 끝, 판정, 알림 시각이다. 시계 보정과 유실을 확인하고, 대표 모델별 실측을 [벤치마크 양식](templates/benchmark.md)에 남긴다. GPU 구매 대수 산정에 모의 지연을 입력하지 않는다.

## 61~65강　모델 계열 실습

```bash
python lab/run.py all
python platform/models.py cls --epochs 10
python platform/models.py seg --epochs 6
python platform/anomaly.py patch --download
python platform/anomaly.py efficient --steps 3 --download
python platform/adapters.py detection segmentation classification patch efficient
```

다운로드 옵션은 [공개 ResNet18](https://download.pytorch.org/models/resnet18-f37072fd.pth)과 [Anomalib 교사 가중치](https://github.com/open-edge-platform/anomalib/releases/download/efficientad_pretrained_weights/efficientad_pretrained_weights.zip)를 받는다. 사전 준비했다면 `work/platform/resnet18.pth`와 `work/platform/teacher.zip`에 두고 `--download`를 생략한다. [anomaly.py](anomaly.py)의 SHA-256과 맞지 않으면 중단한다. 분류와 분할은 무작위 초기화로 시작한다.

| CPU 예시 | 출력 | 해석 범위 |
|---|---|---|
| YOLO11n-cls | 합성 검증 24/24 | 두 색의 분류 경로 확인 |
| 소형 SegFormer | 전경 IoU 약 0.854 | mask.png는 입력, 정답, 예측 순서 |
| PatchCore | 115×384 뱅크 | 정상 16장과 검증 24장 |
| EfficientAD | 학생과 오토인코더 3회 업데이트 | 합성 페널티 입력, 최종 맵 보정 생략 |

검출 예제는 기본 과정의 합성 검출 결과를 읽는다. 각 변환기는 실제 결과를 읽어서 `adapters.json`에 기록한다. 서로 다른 지표로 순위를 매기지 않는다. 71강의 자동 학습은 이 대형 모델들을 한꺼번에 재학습하지 않는다. 작은 임계값 모델로 검증과 승격 절차를 분리해 배운다.

## 66~72강　재학습과 승인

```bash
for n in 65 66 67 68 69 71 72; do python platform/pipeline.py "$n"; done
python platform/registry.py
```

MLflow는 SQLite와 로컬 파일로 후보 메타데이터를 기록한다. 모델 별칭과 실제 배포를 변경하지 않는다. 71강은 훈련 72건으로 기준값을 고르고 검증 24건에서 비교한다. 감사 24건은 후보 선택에 쓰지 않는다. 평가 실패를 남긴 실행도 성공으로 끝날 수 있다.

### 선택 실험　Airflow 3.1.5

기본 17강의 Docker Compose를 사용할 수 있다. 기존 환경에서 마운트가 달라졌다면 실습 전용 컨테이너에 새 구성을 반영한다.

```bash
python ops/setup.py
docker compose --profile batch up -d airflow
docker compose --profile batch logs --tail 30 airflow
# 초기화 완료 뒤
docker compose --profile batch exec -T airflow airflow dags list
docker compose --profile batch exec -T airflow airflow dags test vision_train
```

[vision_train.py](../ops/dags/vision_train.py)의 snapshot, train_and_compare, record 결과를 확인한다. 일정은 수동이다. 이 실습은 로컬에서 DAG 테스트로 확인했으며 실운영 스케줄링이나 GPU 작업 제출은 하지 않는다.

## 73~80강　운영 관측과 설비 조사

```bash
for n in 73 74 75 76 77 78 79 80; do python platform/operations.py "$n"; done
python platform/evidence_mcp.py
```

73강의 [GPU Job](gpu-job.yaml)은 로컬 이미지가 필요한 예시 명세다. 74강은 `snapshot.prom`이라는 텍스트를 쓴다. 실제 GPU 값을 수집하지 않으며 기존 18강의 PostgreSQL 대시보드와 분리된다. Prometheus 데이터소스가 있으면 해당 지표를 노출한 별도 실습 타깃에서 아래 두 게이지를 비교한다.

```promql
100 * vision_replay_late / vision_replay_requests
```

실서버에서는 시간을 따라 증가하는 카운터와 동일한 버킷 경계를 가진 히스토그램이 필요하다. 아래 이름은 계측 설계 예시다. 실제 노출한 지표명으로 바꾼다.

```promql
sum by (pool) (rate(vision_late_total[5m])) / sum by (pool) (rate(vision_requests_total[5m]))
histogram_quantile(0.95, sum by (le, pool) (rate(vision_queue_seconds_bucket[5m])))
```

[DCGM exporter](https://github.com/NVIDIA/dcgm-exporter)에서 제공하는 GPU 사용률과 메모리를 확인하고 [Grafana](https://grafana.com/docs/grafana/latest/datasources/prometheus/)에 같은 시간 범위로 표시한다. 분모가 0인 시간은 수집 상태를 별도로 확인한다.

78강은 로컬 표준 입출력으로 합성 사건을 조회하는 MCP 클라이언트와 서버다. LLM은 필요 없다. 79강은 메모리 집합에 한 번만 기록하는 모의 승인이다. 실제 설비 연계, 안전 로직과 영속 트랜잭션은 구현하지 않는다.

## 80강 제출물

1. [설계 결정 기록](templates/adr.md)에 중앙, 현장, 혼합 구조의 선택 이유를 쓴다.
2. [벤치마크](templates/benchmark.md)에 모의 결과와 미측정 구간을 남긴다.
3. [기술 검토서](templates/review.md)에 [연간 계획 계산기](capacity.html)의 인력과 검수 한도를 반영한다.
4. [배포 검토서](templates/release.md)에 71강의 반려 근거와 72강의 복원 기준을 기록한다.
