# Vision Lab

[학습 홈](https://bjpark-lab.github.io/vision-ai/) · [플랫폼 49~80강](https://bjpark-lab.github.io/vision-ai/#platform) · [심화 목차](https://bjpark-lab.github.io/vision-ai/#advanced) · [전체 흐름](https://bjpark-lab.github.io/vision-ai/#flow) · [검출 점수 재생](https://bjpark-lab.github.io/vision-ai/#lab) · [실습 자료 ZIP](https://bjpark-lab.github.io/vision-ai/vision-ai-lab.zip)

합성 이송 장치에서 **동작이 끝났는데도 부품이 남아 있는지** 판단하는 한국어 실습 과정. 전체 80강이다. 기본 24강은 약 13시간, 심화 24강은 약 18시간, 플랫폼 32강은 약 32시간이다. 수업마다 개념, 실행 명령, 결과 읽기, 확인 문제와 개인 메모가 있다. 진도와 메모는 브라우저에 보관한다. 다른 기기에서 이어 보려면 [기기 간 진도 옮기기](https://bjpark-lab.github.io/vision-ai/#progress)를 이용한다.

25~80강은 강의당 **5단계 모의 실험과 세 가지 조건 비교**로 시작한다. [25강 색 채널](https://bjpark-lab.github.io/vision-ai/#lesson/25), [49강 GPU 시간](https://bjpark-lab.github.io/vision-ai/#lesson/49)에서 바로 시작할 수 있다. 휴대폰에서는 설치 없이 ‘모의 실험부터 해보기’를 누른다. 표의 준비물은 하단의 선택 실습을 로컬에서 실행할 때 사용한다.

기본 과정은 합성 영상과 로그를 쓴다. 심화 과정에서는 개인 학습용 공개 산업 사진도 사용한다. [실습 설치와 데이터 이용 조건](advanced/README.md)을 먼저 확인한다. 어떠한 실제 설비 제어나 메신저 발송도 수행하지 않는다.

| 과정 | 내용 | 로컬 실습 준비물 |
|---|---|---|
| [01~04](https://bjpark-lab.github.io/vision-ai/#lesson/1) | 전체 흐름, 시간축, 첫 실행, 분모 | 브라우저, Python |
| [05~08](https://bjpark-lab.github.io/vision-ai/#lesson/5) | 영상과 로그 정렬, 모의 S3, ROI, 라벨 | FFmpeg, 선택 패키지 |
| [09~12](https://bjpark-lab.github.io/vision-ai/#lesson/9) | CPU 모델, YOLO, AP, 경보 정책 | NumPy, Pillow, 선택 PyTorch |
| [13~16](https://bjpark-lab.github.io/vision-ai/#lesson/13) | Kafka 오프셋과 재처리, PostgreSQL 판정 이력, MongoDB 검토 문서와 상태, Redis 중복 관찰 | 브라우저, 선택 실습은 Docker Compose v2 |
| [17~20](https://bjpark-lab.github.io/vision-ai/#lesson/17) | Airflow, Grafana, FastAPI, Kubernetes | 브라우저, 선택 실습은 Docker, kind, kubectl |
| [21~24](https://bjpark-lab.github.io/vision-ai/#lesson/21) | 검색과 집계, 정상 기반 비교, 드리프트, 종합 실험 | 브라우저, 선택 실습은 Python과 분석 도구 |
| [25~28](https://bjpark-lab.github.io/vision-ai/#lesson/25) | 색상, 미세 결함과 필터, 형태학, 좌표 복원 | OpenCV |
| [29~32](https://bjpark-lab.github.io/vision-ai/#lesson/29) | CNN, 특징 피라미드, 박스 손실, NMS | PyTorch와 YOLO11n |
| [33~36](https://bjpark-lab.github.io/vision-ai/#lesson/33) | 산업 사진 그룹 분리, 전이학습, 가성 조사 | KSDD와 ResNet18 |
| [37~40](https://bjpark-lab.github.io/vision-ai/#lesson/37) | 주석 검수, 중복 격리, 어려운 정상 학습, 병목 | COCO, 선택 CVAT, Profiler |
| [41~44](https://bjpark-lab.github.io/vision-ai/#lesson/41) | 배치 지연, 출력 비교, 의미·인스턴스 분할 | ONNX Runtime, U-Net, YOLO Seg |
| [45~48](https://bjpark-lab.github.io/vision-ai/#lesson/45) | 정상 특징, 카메라 이동, 칼만 필터, 지연 신호 | PatchCore·PaDiM 원리와 센서 결합 |
| [49~52](https://bjpark-lab.github.io/vision-ai/#lesson/49) | CUDA 시간 측정, 동시성, RTSP, 영상 디코딩 | PyTorch CPU, FFmpeg |
| [53~56](https://bjpark-lab.github.io/vision-ai/#lesson/53) | Triton 저장소, 동적 배치, 다중 모델, 장치 분할 | ONNX Runtime, 선택 Triton |
| [57~60](https://bjpark-lab.github.io/vision-ai/#lesson/57) | 정밀도와 지연, 부하 재생, 주기 단축 | NumPy, 서빙 실험실 |
| [61~64](https://bjpark-lab.github.io/vision-ai/#lesson/61) | YOLO 분류, SegFormer, PatchCore, EfficientAD | CPU 실습 환경과 공개 가중치 |
| [65~68](https://bjpark-lab.github.io/vision-ai/#lesson/65) | 모델 어댑터, 스냅샷, 표본 추출, 라벨 검증 | Python, 모델 결과 |
| [69~72](https://bjpark-lab.github.io/vision-ai/#lesson/69) | 드리프트, 등록, 자동 학습, 승격 심사 | Python, MLflow, 선택 Airflow |
| [73~76](https://bjpark-lab.github.io/vision-ai/#lesson/73) | GPU 할당, 관측, 과제별 할당량, 장애 대응 | Python, 브라우저 |
| [77~80](https://bjpark-lab.github.io/vision-ai/#lesson/77) | 상태 판정, 읽기 전용 MCP, 승인 모의실험과 종합 검토 | Python, 선택 MCP |

### 25~80강을 브라우저에서 실습하기

심화 24강과 플랫폼 32강은 총 280단계다. 진행 버튼으로 한 단계씩 확인한 뒤, 조건을 바꿔 결과를 예측하고 ‘세 조건 한눈에 비교하기’를 연다. 다시 시작하거나 조건을 고르는 동작은 학습 완료나 개인 메모를 바꾸지 않는다. 강의를 나갔다가 돌아오면 실험은 초기 상태로 열린다.

| 수업 | 직접 확인할 질문 | 결과의 근거 |
|---|---|---|
| [25~32](https://bjpark-lab.github.io/vision-ai/#lesson/25) | 박스가 32픽셀 밀릴 때, 두 후보가 하나로 줄 때 어느 단계부터 확인할까? | A16_4, OpenCV 처리 결과, 좌표 계산과 NMS 예시 |
| [33~40](https://bjpark-lab.github.io/vision-ai/#lesson/33) | 오탐 한 장을 없애려다 진성도 놓치지 않을까? | 그룹 분리, 고정된 KSDD 검증 점수와 사진별 평가 |
| [41~48](https://bjpark-lab.github.io/vision-ai/#lesson/41) | 배치 비용과 개별 지연, 미관측과 미탐은 어떻게 다를까? | 손계산, U-Net 검증표, 합성 추적과 센서 결합 |
| [49~56](https://bjpark-lab.github.io/vision-ai/#lesson/49) | 같은 카메라 수에서 모델이 늘면 대기가 왜 길어질까? | 요청 계약과 시간축 예제, 모의 작업자별 재생 |
| [57~64](https://bjpark-lab.github.io/vision-ai/#lesson/57) | 검사 간격 통계에서 사라지는 카메라는 몇 대일까? | 600대, 5주기 재생과 합성 표시등 실습 |
| [65~72](https://bjpark-lab.github.io/vision-ai/#lesson/65) | 학습이 끝났는데 후보가 왜 탈락했을까? | 모델별 카드, 합성 판정 120건과 평가·복구 규칙 |
| [73~80](https://bjpark-lab.github.io/vision-ai/#lesson/73) | 어느 부서가 기다렸고 어떤 근거의 검토가 유효할까? | 가상 장애, S01~S05 사건, 읽기 전용 조사와 모의 검토 |

54~56, 59~60, 74강의 요청이 있는 조건은 서빙 실험실의 계산기로 다시 재생한다. 한 배치의 가정은 고정 3ms와 장당 1ms, 최대 대기 8ms, 판정 기한 80ms다. 장치 독립성과 도착 패턴을 단순화했으므로 실제 GPU 사양이나 구매 수량을 결정하는 측정값으로 쓰지 않는다. 80강의 과제 수는 커버리지 계산 예시다.

본문의 모의 사례와 질문은 [case-notes.js](case-notes.js), 표시와 계산은 [case-labs.js](case-labs.js)에 있다. 손계산용 가정, 저장된 실습 수치, 현재 브라우저에서 재생한 결과는 각 사례 설명에서 구별한다. 실습은 외부로 영상을 업로드하지 않으며 모델 배포나 설비 제어를 실행하지 않는다.

[플랫폼 실행 안내](platform/README.md) · [서빙 실험](https://bjpark-lab.github.io/vision-ai/#serving) · [자동 학습 심사](https://bjpark-lab.github.io/vision-ai/#training) · [설계 문서 4종](platform/templates) · [연간 계획 계산기](https://bjpark-lab.github.io/vision-ai/platform/capacity.html)

[심화 실행 순서](advanced/README.md) · [실제 실행 수치](results/advanced.json) · [48강 최종 검토서](advanced/decision.md)

## 휴대폰과 PC에서 이어 보기

현재 진도는 기기와 브라우저마다 별도로 저장된다. 휴대폰에서 학습을 완료한 뒤 아래 순서로 옮긴다.

1. 완료를 체크한 **같은 브라우저**에서 [기기 간 진도 옮기기](https://bjpark-lab.github.io/vision-ai/#progress)를 열고 완료 수를 확인한다.
2. **진도 링크 복사**를 눌러 본인에게 보낸다. 공유 기능이 있는 기기는 공유 메뉴도 쓸 수 있다. 링크에는 완료한 수업, 퀴즈를 맞힌 수업과 마지막으로 본 수업 번호가 담긴다. 링크를 가진 사람이 진도를 읽을 수 있다.
3. PC에서 공부할 브라우저로 링크를 열고 추가할 수업을 확인한 뒤 **진도 합치기**를 누른다. 링크가 열리지 않으면 진도 옮기기 화면에 원본 링크나 코드를 붙여 넣는다. 저장 직후에는 합치기를 취소할 수 있다.
4. PC에서 더 공부하고 휴대폰으로 돌아갈 때는 PC에서 새 링크를 만든다. 기존 완료와 정답은 유지된다. 완료 해제는 다른 기기에 전파되지 않는다.

메모는 진도 링크에 포함되지 않는다. 메모도 옮기려면 **진도 내보내기**로 저장한 JSON을 다른 기기의 **파일 가져오기**에서 선택한다. 같은 강의의 메모가 서로 다르면 직접 비교할 수 있다. 기본값은 이 기기의 메모 유지다. 두 메모를 합쳐 3,000자를 넘으면 하나를 선택하고 원본 파일을 따로 보관한다.

공개 페이지는 진도 서버나 계정 로그인을 사용하지 않는다. 시크릿 창이나 메신저 내부 브라우저에서 저장한 기록은 평소 쓰는 브라우저와 다를 수 있다. 중요한 메모는 사이트 데이터를 지우기 전에 백업한다.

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

기준선은 5개 후보 창의 RGB 패치를 학습하는 로지스틱 회귀다. 모델의 입력은 픽셀만 사용한다. ground truth는 합성 장면 생성기가 별도로 남긴다. 웹 실험은 이 모델과 YOLO11n의 **저장된 검증 점수**를 읽고 브라우저에서 사건 조건을 바꾼다. 두 모델을 다시 학습한 뒤 페이지용 데이터를 갱신하려면 `python lab/export_demo.py --yolo`를 실행한다. 인자를 빼고 실행하면 고정 창 분류기만 들어간다. 이 스크립트는 공개용 replay.js와 frames.js를 덮어쓰므로 합성 예제에만 사용한다.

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
# 1에포크만 실행하면 경로를 점검할 수 있지만 검출이 전혀 없을 수 있다.
# CUDA 장치는 --device 0
python lab/yolo_lab.py --device cpu --epochs 8
python lab/run.py sweep --source yolo
```

YOLO11n YAML로 새로 학습한다. 승인된 사전학습 파일은 `--init /path/to/yolo11n.pt`로 지정한다. 설치 과정 또는 Ultralytics의 보조 파일 준비에 네트워크가 필요할 수 있다. 짧은 실행은 코드와 데이터 경로를 확인하는 용도다. 실제 수렴 여부는 별도로 검토한다.

```bash
# 아래 경로는 예시다. 마지막 학습 출력의 weights 경로로 바꾼다.
WEIGHTS=work/runs/carrier/weights/best.pt
python lab/yolo_lab.py --weights "$WEIGHTS" --split test --threshold 0.5 --k 2 --device cpu
python lab/yolo_lab.py --weights "$WEIGHTS" --split unseen --threshold 0.5 --k 2 --device cpu
python lab/run.py sweep --source yolo
```

반복 실행 시 carrier 뒤에 번호가 붙을 수 있다. 반드시 선택한 실행의 best.pt를 쓴다. 예측값은 `work/yolo-val.jsonl`, `work/yolo-test.jsonl`, `work/yolo-unseen.jsonl`에 각각 저장한다. sweep은 검증 분할만 읽는다. 모델을 변경하면 세 분할을 모두 다시 추론하고 각 `work/yolo-분할-model.json`의 weights_sha256을 대조한다.

### CPU에서 실행한 YOLO11n 결과

[실험 기록](results/yolo-cpu.json)에 패키지 버전과 가중치 해시, 가성 사건 ID, C24의 관측 기록을 담았다. 합성 학습 프레임 336장, 8에포크, 입력 160, 배치 8, seed 73을 사용했다. 검증 후 점수 0.50 이상, END 수신 뒤 2회 연속, 1,250 ms 이내로 경보 조건을 고정했다.

| 분할 | 유효 프레임 | mAP50 | mAP50–95 | 적시 경보 / 실제 이상 | 가성 / 전체 사이클 |
|---|---:|---:|---:|---:|---:|
| 검증 A~C | 168 / 168 | 0.983 | 0.757 | 6 / 6 | 3 / 24 |
| 미래 시험 A~C | 163 / 168 | 0.973 | 0.772 | 5 / 6 | 3 / 24 |
| 신규 카메라 D | 112 / 112 | 미산출 | 미산출 | 4 / 4 | 2 / 16 |

Ultralytics의 mAP는 검증·미래 시험의 전체 박스에 대해 계산했다. 별도 보고서인 `work/yolo-분할-report.json`은 한 프레임의 상위 후보 한 개만 사용한다. AP50_all_points는 이 단순화된 평가기의 지표다.

**왜 73개 객체를 모두 찾고도 사건을 놓쳤을까?** 미래 시험에서 관측된 정답 박스 73개는 모두 IoU 0.5 기준으로 검출됐다. 별도로 잘못 잡은 박스가 11개 있었다. C24는 500 ms 이후 5장 모두 관측할 수 없어 잔류를 경보할 기회가 없었다. 독립적인 사건 목록에 이 사이클을 남겨 두면 수집 누락이 최종 성능에 반영된다. 이 예제의 표본 수와 합성 조건에서 얻은 수치로 현장 성능을 추정할 수 없다.

[경보 실험](https://bjpark-lab.github.io/vision-ai/#lab)에서 두 모델을 바꿔 본다. 같은 0.80, 연속 2회에서 적시 경보는 둘 다 4/6이다. 가성은 고정 창 3건, YOLO11n 1건이다. 점수를 0.50으로 내려 두 모델의 점수 분포와 경보 조건의 관계를 확인한다.

## 4. 이벤트 전달과 저장

카메라 A의 이송 기록 A16을 네 강의에서 이어 본다. 휴대폰에서도 설치 없이 강의 상단의 **설치 없이 모의 실험부터 해보기**를 누르면 된다. 단계별 버튼은 실제 서버에 접속하지 않는다. 아래 로컬 실습은 같은 흐름을 Docker에서 확인할 때 사용한다.

이 실습에서 판정 이력의 정본은 PostgreSQL의 `inspection` 테이블이다. MongoDB의 `reviews` 컬렉션에는 검토용 문서와 검토 상태를 저장한다.

| 수업 | 직접 해볼 일 | 확인할 결과 |
|---|---|---|
| [13강 Kafka 오프셋과 재처리](https://bjpark-lab.github.io/vision-ai/#lesson/13) | SQL 저장 직후 소비자를 중단하고 재시작 | 오프셋을 커밋하기 전에 멈추면 같은 기록을 다시 읽는다. 같은 사건을 새로 발행하면 별도 오프셋이 생긴다. |
| [14강 PostgreSQL로 결과 확정](https://bjpark-lab.github.io/vision-ai/#lesson/14) | 동일한 파일을 두 번 처리하고 사례 4개를 선택 | 판정 이력은 같은 `run_id`에 24행만 남는다. 기본 설정에서 실제 잔류 6건 중 4건이 적시 경보다. |
| [15강 MongoDB 문서 저장과 검토 상태](https://bjpark-lab.github.io/vision-ai/#lesson/15) | 검토를 완료하고 A16을 다시 수신 | `$setOnInsert`는 새 문서에만 `pending`을 쓴다. 재처리해도 A16의 검토 상태는 `reviewed`로 유지된다. |
| [16강 Redis와 중복 관찰](https://bjpark-lab.github.io/vision-ai/#lesson/16) | 가상 시계로 10분 넘기기 | 키가 만료된 뒤 `new`로 기록돼도 SQL에는 A16이 한 행만 남는다. |

기준은 3강의 기본 검증 파일이다. 12강에서 문턱을 바꿨다면 현재 결과 파일을 보관한 뒤 `python lab/run.py eval --split val --threshold 0.8 --k 2`로 기본 설정을 복원할 수 있다. `run_id`는 파일 내용에 따라 달라진다.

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

### 17~24강 모의 실험

각 강의에는 설치 없이 진행하는 5단계 모의 실험과 조건을 직접 바꾸는 연습이 있다. 재시작과 장애는 화면에서만 재현한다. 중간에 실험을 되돌려도 학습 완료 표시와 개인 메모는 유지된다. 로컬 실습은 수업 하단에서 선택할 수 있다.

| 수업 | 직접 바꿔 볼 조건 | 확인할 결과 |
|---|---|---|
| [17강 Airflow로 수집 품질 대사](https://bjpark-lab.github.io/vision-ai/#lesson/17) | 원장 행을 복제하거나 누락 위치 교체 | 784개 키, 779개 유효 행, 중복 0개여도 누락 위치는 다를 수 있다. |
| [18강 Grafana로 검출 결과 해석](https://bjpark-lab.github.io/vision-ai/#lesson/18) | val과 test, 카메라 B와 C 전환 | test의 B와 C는 각각 적시 1/2이지만 누락은 C에 5장이다. |
| [19강 FastAPI와 Docker 서빙](https://bjpark-lab.github.io/vision-ai/#lesson/19) | A16 사진, 잘못된 본문, 크기 초과 | HTTP 200, 422, 413을 구별하고 중복 프레임을 확인한다. |
| [20강 Kubernetes에서 추론 서비스 띄우기](https://bjpark-lab.github.io/vision-ai/#lesson/20) | 두 Pod의 준비와 생존 검사 상태 | 새 연결 대상과 재시작 대상은 다르다. |
| [21강 검색 인덱스와 분석용 DB](https://bjpark-lab.github.io/vision-ai/#lesson/21) | 검색 카메라와 문턱 전환 | val의 A에서 0.80 이상인 END 사진 10장, 이송 4건, 경보 3건을 구분한다. |
| [22강 세그멘테이션과 정상 기반 이상 감지](https://bjpark-lab.github.io/vision-ai/#lesson/22) | 카메라별 검사 영상과 정상 참조 비교 | 픽셀 마스크의 IoU와 6×6 RGB 거리 지도의 차이를 확인한다. |
| [23강 드리프트, 재학습과 배포 검증](https://bjpark-lab.github.io/vision-ai/#lesson/23) | 신규 D의 위치와 밝기 각각 보정 | 적시 0·1·2·4건과 동시 보정에서 새로 생긴 가성 2건을 대조한다. |
| [24강 종합 과제와 90일 적용 계획](https://bjpark-lab.github.io/vision-ai/#lesson/24) | 후보 정책의 문턱을 바꿔 검토 메모 작성 | 기본 비교에서 B16과 B20을 회복한다. 후보 모델과 서비스 지연은 미측정으로 남긴다. |

수치는 기본 CPU 모델로 생성한 참조값이다. 3강 실습을 마친 뒤 `python lab/field_examples.py`를 실행하면 시험 이송별 결과, 정상 참조 사진과 6×6 거리, 신규 D 보정 결과가 `work/field-data.js`에 생성된다. D 보정은 합성 장면의 알려진 변화량을 이용한 사후 진단이다. 검증 데이터의 문턱 비교에는 기존 `replay.js`를 쓴다. 페이지는 이 정적 자료를 사용하며 내부망이나 카메라에 접속하지 않는다.

## 5. Airflow 수집 대사

```bash
python ops/setup.py
docker compose --profile batch up -d airflow
docker compose logs --tail 40 airflow
docker compose exec airflow cat /opt/airflow/simple_auth_manager_passwords.json.generated
docker compose exec airflow airflow dags unpause vision_audit
docker compose exec airflow airflow dags trigger vision_audit
docker compose exec airflow airflow dags list-runs vision_audit
```

초기화와 DAG 검색이 완료된 뒤 일시 중지를 해제하고 실행한다. 대기 상태가 지속되면 DAG가 활성화됐는지 확인한다. <http://localhost:8088>에서 learner 계정으로 접속해 locate, count, audit의 실행 로그를 확인한다. 실제 발송과 재학습이 없는 읽기 전용 수동 실행 DAG다. 5개 누락은 생성된 테스트 조건으로, 다른 수집물에 이 값을 적용하지 않는다.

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

## 7. 통합 검증 기록

[Vision Lab integration](https://github.com/bjpark-lab/bjpark-lab.github.io/actions/workflows/vision-lab-check.yml)에서 각 실행의 로그를 확인할 수 있다. Docker Compose와 kind는 GitHub가 제공하는 별도 Ubuntu 실행기에서 로컬 자원만 사용한다. 실제 서비스에 배포하지 않는다.

| 구간 | 확인 항목 |
|---|---|
| Kafka, PostgreSQL, MongoDB, Redis | 24건과 중복 1건 발행 → SQL 커밋 직후 중단 → 재시작 → 같은 25건 재발행. 최종 DB별 24건과 최초 재개 직후 캐시 키 24개 확인 |
| Grafana | 대시보드에서 두 패널의 쿼리를 읽고 실제 PostgreSQL 데이터 소스로 질의. 카메라별 3행, 실행별 1행, 각 24사이클 확인 |
| Airflow | vision_audit 실행 후 success 확인. DAG 내부에서 784개 중 779개 유효, 중복 0건 확인 |
| Kubernetes | 고정 창 분류기 이미지를 빌드하고 kind에 적재. 두 개의 준비된 Pod와 Service 포트 전달, 상태 확인 API, A16 이미지 추론과 잘못된 입력의 422 응답 확인 |

YOLO는 별도의 CPU 학습 실습이다. Kubernetes에서 제공하는 모델은 고정 창 분류기다. 실습용 단일 브로커와 단일 노드의 시험 범위에 상용 인프라의 부하, 고가용성, GPU 추론은 포함되지 않는다.

공개 과정 검사는 배포한 ZIP의 SHA-256을 저장소와 대조한다. Chromium의 1,380, 390, 320 px 화면에서 80개 수업과 기존 24강 및 48강 기록 유지, 25~80강의 단계별 상태 280개와 조건 선택 168개, 심화 실험, 역할별 경로, 서빙과 자동 학습, 장애 훈련, 설계 문서, 개인 메모, 진도 저장, 퀴즈, 경보 정책, IoU, 처리 용량, 전체 흐름을 확인한다. 로컬에서 같은 화면을 검사하려면 Playwright를 설치하고 아래 명령을 실행한다.

```bash
python -m pip install playwright
python -m playwright install chromium --only-shell
python tests/browser_check.py
```

## 8. 기본 과정 최종 과제

[보고서 양식](capstone.md)을 채운다. 학습·추론의 재현 결과, 설치가 필요한 확장 과정의 실행 여부와 실제 측정하지 않은 항목을 구분한다. 서비스 지연과 GPU 성능은 사용할 환경에서 별도로 측정한다. 저장소에 개인 영상이나 현장 데이터, 인증 정보를 올리지 않는다.
