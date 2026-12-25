# Vision Lab 심화 실습 · 25~48강

[심화 목차](https://bjpark-lab.github.io/vision-ai/#advanced) · [25강 시작](https://bjpark-lab.github.io/vision-ai/#lesson/25) · [참조 수치](../results/advanced.json) · [48강 검토서](decision.md)

24개 수업, 예상 17시간 50분. 앞 과정의 이송 장면을 출발점으로 삼고 실제 산업 표면 사진에서 결함을 찾는다. 마지막에는 합성 이송 로그로 돌아와 영상만으로 알 수 없는 고장과 지연을 판단한다. 표면 결함의 사진 한 장과 이송 장치의 사건 한 건은 평가 단위가 다르다.

## 시간을 정하고 시작하기

| 남은 시간 | 순서 | 남길 결과 |
|---|---|---|
| 20분, 설치 없이 | [36강](https://bjpark-lab.github.io/vision-ai/#lesson/36) → [43강](https://bjpark-lab.github.io/vision-ai/#lesson/43) → [48강](https://bjpark-lab.github.io/vision-ai/#lesson/48) | 임계값, 최소 면적, 신호 지연 중 무엇이 어떤 미검을 만들었는지 세 줄 |
| 반나절, 산업 사진 | 환경 준비 → 33~36강 → 38~39강 | 분할 명세, 오탐 한 장의 검수 근거, 후보 비교표 |
| 모델을 처음 읽을 때 | 25~32강 → 기본 과정 10강 재실행 | 좌표 왕복 오차, 특징 모양, NMS 전후 박스 ID |
| 운영 검증 | 40~42강 → 43강 학습 후 42강 재실행 → 47~48강 | 추론 지연, 출력 오차, 증거가 부족한 상황과 보류 조건 |

웹 실험은 저장된 실행 결과 또는 합성 시나리오를 이용한다. 실습 ZIP을 푼 뒤 `index.html`을 열면 오프라인에서도 작동한다. 기록은 브라우저 저장소 단위로 나뉜다. 공개 페이지, 다른 기기, 로컬 파일 사이에서는 **커리큘럼 → 진도 내보내기 / 가져오기**를 이용한다.

## 0. 개인 PC 준비

모든 명령의 작업 위치는 저장소의 `vision-ai/`다. Linux x86-64, Python 3.12, CPU로 실행했다. WSL2에서는 Linux 파일 시스템에 풀어 두면 된다. 기본 과정과 환경을 분리한다. 처음 두 줄은 `python3.12`가 없으면 설치된 Python 3.12 실행 이름으로 바꾼다. 아래 블록은 처음 한 번 실행한다.

```bash
python3.12 -m venv .venv-deep
source .venv-deep/bin/activate
python -m pip install --index-url https://download.pytorch.org/whl/cpu torch==2.13.0 torchvision==0.28.0
python -m pip install -r advanced/requirements.txt
python -m pip check
python lab/run.py all
python tests/check_advanced.py
```

다음 터미널에서는 `source .venv-deep/bin/activate`부터 시작한다. 기본 테스트 8개는 추가 자료를 받지 않는다. 참조 환경은 CPU 스레드를 줄여 사용했다. 장비 부하와 패키지 빌드에 따라 속도와 학습 결과가 달라진다.

```bash
export OMP_NUM_THREADS=2 OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=2
export MPLBACKEND=Agg YOLO_OFFLINE=true
```

GPU 실습은 별도 환경에서 [PyTorch 설치 안내](https://pytorch.org/get-started/locally/)로 드라이버에 맞는 torch와 torchvision 쌍을 선택한다. CPU 휠 설치 줄은 건너뛴다. 심화 requirements와 호환되는 버전인지 확인하고 `python -c "import torch; print(torch.cuda.is_available())"`로 장치 인식을 점검한다. GPU가 없어도 모든 강의의 기본 경로를 실행할 수 있다.

## 1. 합성 영상에서 확인할 것 · 25~32강

```bash
for n in 25 26 27 28; do python advanced/optics.py "$n"; done
for n in 29 30 31 32; do python advanced/detection.py "$n"; done
```

- `work/deep/lesson25.png`부터 28까지 원본 색, 대비, 형태학, 패딩을 살핀다. 원본 좌표 [93,34,121,62]의 y를 복구하며 패딩 45px을 빼지 않으면 약 66.24로 밀린다.
- `edges.png`와 `pyramid.png`로 stride를 비교한다. 30강은 기본적으로 무작위 초기값을 쓴다. [10강 학습](../README.md#3-yolo-확장-실습)을 마쳤으면 `python advanced/detection.py 30 --weights work/runs/carrier/weights/best.pt`로 바꿔 본다. 본인이 만든 실행 폴더를 지정한다.
- 31강은 BCE, CIoU, 분포 회귀의 작은 계산 예제다. 32강은 억제 전 박스 ID가 왜 필요한지 보여준다. [NMS 실험](https://bjpark-lab.github.io/vision-ai/#lesson/32)에서 같은 검출 개수를 주는 다른 조합을 찾는다.

## 2. 실사진 실험 · 33~36강

### 자료 출처와 사용 범위

[Kolektor Surface-Defect Dataset, 미세 주석판](https://www.vicos.si/resources/kolektorsdd/)을 개인 비상업 학습에 사용한다. 자료 제공은 Kolektor Group d.o.o. 및 University of Ljubljana의 ViCoS Lab이다. 원본 조건은 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)이다. 상업적 이용은 배포처의 문의 안내를 따른다. **개인 학습 자료를 회사 개발·학습 데이터로 반입하지 않는다.** 이 저장소에는 원본 사진, 마스크, 다운로드 ZIP, 학습 가중치가 없다.

Tabernik, D., Šela, S., Skvarč, J., Skočaj, D. [Segmentation-Based Deep-Learning Approach for Surface-Defect Detection](https://doi.org/10.1007/s10845-019-01476-x). Journal of Intelligent Manufacturing.

조건을 확인했다면 아래 명령을 실행한다. 외부 통신은 33강 데이터 약 98 MiB와 34강 torchvision ResNet18 IMAGENET1K_V1 가중치 약 45 MiB를 처음 받을 때 필요하다. 공식 파일을 수동으로 받았다면 `work/deep/KolektorSDD.zip`으로 두고 `--download`를 생략한다. SHA-256은 `65dc621693418585de9c4467d1340ea7958a6181816f0dc2883a1e8b61f9d4dc`다. 해시가 다르면 원본 버전과 다운로드 상태를 먼저 확인한다.

```bash
python advanced/surface.py --download
python tests/check_advanced.py --dataset
python advanced/features.py
python advanced/experiment.py fit
python advanced/experiment.py review
```

| 결과 파일 · work/deep/ | 점검할 내용 |
|---|---|
| inventory.csv, duplicate-pairs.csv | 399장, 회색조 동일 16쌍, 그중 마스크 이견 2쌍 |
| splits.json, surface.npz | 4개 폴더를 보류하고 46개 그룹을 분리한 자체 실습 분할 |
| features.npz | 학습되지 않는 ResNet18 앞부분, 367×24×10×384. 전처리를 바꾸면 다시 생성 |
| review-val.csv, inspect/ | FP, FN의 원본, 정답과 반응을 비교하고 reason, reviewer를 로컬 사본에 기록 |

`review`를 다시 실행하면 검수표가 다시 생성된다. 메모를 보존할 때는 `cp work/deep/review-val.csv work/deep/review-notes.csv`로 사본을 만든다. 검증용 64장과 최종 시험용 64장의 그룹은 서로 다르다. 논문 벤치마크와 직접 비교하지 않는다.

## 3. 주석과 재학습 · 37~39강

```bash
python advanced/labels.py make
python advanced/labels.py compare
python advanced/labels.py audit
python advanced/experiment.py mine
cat work/deep/lock.json
# 검증에서 후보와 선택 규칙을 기록한 뒤 시험 결과를 확인한다.
python advanced/experiment.py test
```

`make`와 `compare`는 합성 훈련 사진 14장의 COCO ↔ YOLO 좌표와 COCO 파일 대조를 연습한다. 기본 명령은 자기 대조다. 독립 검수는 로컬 CVAT에서 [COCO 형식](https://docs.cvat.ai/docs/dataset_management/formats/format-coco/)으로 carrier 주석을 내보낸 뒤 `python advanced/labels.py compare --input /path/to/instances_default.json`으로 진행한다. 산업 사진은 업로드하지 않는다. `audit`은 33강 자료로 마스크 차이를 그린다.

`mine`은 전용 그룹의 정상 사진만 추가 후보로 사용한다. `test`는 현재 재계산한 검증 수치와 임계값이 잠금 파일과 같은지 확인한다. 이 간단한 장치는 시험셋 접근을 차단하거나 코드 변경을 완전히 검출하지 않는다. 운영에서는 모델, 데이터 목록, 설정과 코드의 해시 및 독립 시험 담당자를 함께 관리한다. 이 실습에서 시험표를 본 뒤 이어지는 실험은 검증용으로만 취급한다.

## 4. 실행 시간과 변환 · 40~42강

```bash
python advanced/runtime.py profile
python advanced/runtime.py batch
python advanced/runtime.py onnx
```

`trace.json`의 연산 비용과 `batch.json`의 지연을 비교한다. 데이터 입출력과 네트워크는 제외된다. 30회로 얻은 p95는 실습 지표다. 배포 판정에는 반복과 부하 재생이 필요하다. ONNX는 opset 17, 고정 1×1×384×160, 내보내기 방식은 고정 버전의 `dynamo=False`다. 이 경로에서 기존 내보내기 방식에 대한 경고가 나올 수 있다.

선택 과제는 해당 장치가 있을 때만 실행한다. 저장한 엔진은 대상 장치에서 동일 입력으로 다시 확인한다. [TensorRT 버전별 trtexec](https://docs.nvidia.com/deeplearning/tensorrt/latest/api/migration/tensorrt-10x-to-11x-trtexec.html)을 참고한다.

```bash
python advanced/runtime.py profile --device cuda
python advanced/runtime.py batch --device cuda
trtexec --onnx=work/deep/tiny.onnx --saveEngine=work/deep/tiny.plan
```

## 5. 분할과 정상 특징 · 43~46강

```bash
python advanced/masks.py semantic --epochs 8
python advanced/runtime.py onnx --trained
python advanced/masks.py instances --epochs 40
python advanced/anomaly_maps.py memory
python advanced/anomaly_maps.py gaussian
```

- 43강은 33강의 실사진, 44강은 자동 생성한 두 원판 장면을 사용한다. `unet-val.json`의 32개 조합은 사진 경보 기준이다. `mask-view.png`는 결함 위치까지 맞았는지 확인하는 예다. `runs/disk*/results.csv`에서 B와 M을 분리한다.
- 45~46강은 34강 특징이 필요하다. 두 알고리즘의 핵심 가정을 비교하는 축소 구현이다. 정식 벤치마크, Anomalib 학습 실행 결과로 인용하지 않는다. 원전은 [PatchCore](https://arxiv.org/abs/2106.08265), [PaDiM](https://arxiv.org/abs/2011.08785)이다.
- Anomalib로 확장할 때는 [Patchcore](https://anomalib.readthedocs.io/en/latest/markdown/guides/reference/models/image/patchcore.html)와 [Padim](https://anomalib.readthedocs.io/en/latest/markdown/guides/reference/models/image/padim.html)의 백본, 특징 층과 차원 축소를 표로 옮긴다. 학습 정상 167장과 검증 64장 목록을 고정한 뒤 동일한 이미지 AP를 계산한다. 이 실습의 12차원 PCA, 최대값 집계, 256개 메모리를 그대로 썼는지도 기록한다.

## 6. 시간축으로 돌아가기 · 47~48강

```bash
python advanced/motion.py 47
cp work/deep/track.csv work/deep/track-slow.csv
python advanced/motion.py 47 --q 40000
python advanced/motion.py 48
cp work/deep/policy.csv work/deep/policy-base.csv
python advanced/motion.py 48 --k 2 --extra-ms 300
```

47강은 합성 단일 물체, 48강은 별도의 합성 6가지 사건이다. 47강의 추정 위치를 48강에서 실제 관측으로 쓰지 않는다. [최종 검토서](decision.md)를 `work/` 아래로 복사해 채운다. 카메라와 센서가 불일치할 때의 대응을 포함한다.

## 확인 범위

CPU에서 합성 영상 처리, 특징 추출, 분류·재학습 비교, 주석 자체 대조, U-Net 학습, 합성 YOLO11n-seg 학습·추론, PyTorch와 ONNX Runtime 출력 대조, 두 정상 모델 및 동적 실험을 실행했다. CVAT 웹 UI, NVIDIA GPU, AMP와 TensorRT는 선택 실습으로 두었다. 실험 코드는 오프라인 파일을 다루며 메신저와 설비에 신호를 보내지 않는다.

재현 문제를 좁힐 때는 `python tests/check_advanced.py`, 33강 이후 `python tests/check_advanced.py --dataset`으로 웹 수치, 임계값, 분할 및 중복 격리를 확인한다. 기본 8개와 데이터 검사 2개가 있다. 실제 재학습 수치가 달라지면 참조 JSON을 덮어쓰기 전에 환경, 입력 해시, 스레드 수와 시드를 비교한다.
