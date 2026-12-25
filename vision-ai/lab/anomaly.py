"""고정 ROI의 정상 패치와 거리 비교. PatchCore의 개념을 단순화한 RGB 기준선."""
import numpy as np
from PIL import Image
from scene import WORK, read
from detector import features


def patches(row):
    with Image.open(WORK / row["path"]) as im:
        return features(im.convert("RGB"))[3, :-1].reshape(6, 6, 3)


def nearest(row, refs):
    # 각 정상 장면과 36칸 전체를 비교한다. 칸마다 다른 참조를 고르지 않는다.
    diff = ((refs - patches(row)) ** 2).mean(axis=-1)
    index = int(diff.mean(axis=(1, 2)).argmin())
    return index, diff[index]


def examples():
    rows = [r for r in read(WORK / "manifest.jsonl") if r["valid"] and r["state"] == "END"]
    normal = {e["cycle"] for e in read(WORK / "truth.jsonl")
              if e["split"] == "train" and not e["stuck"]}
    bank = [r for r in rows if r["split"] == "train" and r["cycle"] in normal]
    refs = np.stack([patches(r) for r in bank])
    for camera in "ABC":
        records = [r for r in rows if r["split"] == "val" and r["camera"] == camera]
        matches = ((row, *nearest(row, refs)) for row in records)
        row, index, heat = max(matches, key=lambda item: item[2].mean())
        yield camera, row, bank[index], heat


if __name__ == "__main__":
    for camera, row, reference, heat in examples():
        path = WORK / f"distance-{camera}.png"
        pixels = (np.clip(heat / .15, 0, 1) * 255).astype("uint8")
        Image.fromarray(pixels).resize((180, 180), Image.Resampling.NEAREST).save(path)
        print(row["path"], round(float(heat.mean()), 4), "distance map", path.name)
