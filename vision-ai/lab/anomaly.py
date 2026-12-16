"""고정 ROI의 정상 패치와 거리 비교. PatchCore의 개념을 단순화한 RGB 기준선."""
import numpy as np
from PIL import Image
from scene import WORK,read
from detector import features

def patches(row):
    with Image.open(WORK/row["path"]) as im:
        return features(im.convert("RGB"))[3,:-1].reshape(6,6,3)
rows=read(WORK/"manifest.jsonl")
def bank(split):
    return [r for r in rows if r["split"]==split and r["valid"] and r["state"]=="END"]
# 정상 학습 사이클에서만 참조 이미지를 가져온다.
normal={e["cycle"] for e in read(WORK/"truth.jsonl") if e["split"]=="train" and not e["stuck"]}
refs=np.stack([patches(r) for r in bank("train") if r["cycle"] in normal])
# 참조 이미지별로 평균 제곱 거리 계산. 가장 비슷한 정상과 비교한다.
def compare(r):
    diff=((refs-patches(r))**2).mean(axis=-1)
    nearest=diff.mean(axis=(1,2)).argmin()
    distance=diff[nearest]
    return distance.mean(),distance

for camera in "ABC":
    records=[r for r in bank("val") if r["camera"]==camera]
    scored=[(compare(r)[0],r) for r in records]
    score,r=max(scored,key=lambda pair:pair[0])
    _,heat=compare(r)
    path=WORK/f"distance-{camera}.png"
    Image.fromarray((np.clip(heat/.15,0,1)*255).astype("uint8")).resize((180,180),Image.Resampling.NEAREST).save(path)
    print(r["path"],round(float(score),4),"distance map",path.name)
