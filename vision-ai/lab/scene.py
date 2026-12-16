"""재현 가능한 이송 장면. 정답은 렌더러가 따로 기록한다."""
from pathlib import Path
import hashlib
import json
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT / "work"
W, H, SIDE = 160, 96, 28
SLOTS = [26, 53, 80, 107, 134]
DT = 250  # ms
N = 7

def read(path):
    with path.open(encoding="utf-8") as f:
        return [json.loads(line) for line in f if line.strip()]

def save(path, rows):
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def box(x, y):
    return [x-14, y-14, x+14, y+14]

def scene(rng, cam, cycle, j, stuck):
    """실제 부품은 원형이다. 이동 중 부품도 탐지의 양성 예다."""
    bg = Image.new("RGB", (W, H), (21,36,47))
    d = ImageDraw.Draw(bg)
    d.rectangle((0,23,W,73), fill=(53,73,86))
    for x in range(-16 + j*4 % 16, W, 16):
        d.line((x,24,x-10,72), fill=(69,90,101), width=2)
    for y in [17,77]:
        d.rectangle((0,y,W,y+3), fill=(155,171,175))
        for x in SLOTS:
            d.ellipse((x-2,y,x+2,y+3), fill=(45,61,68))
    x = SLOTS[[1,2,3,3,3,3,3][j]]
    x += int(rng.integers(-2,3)) + (5 if cam=="D" else 0)
    y = 48 + {"A":0,"B":-2,"C":2,"D":6}[cam] + int(rng.integers(-2,3))
    xy = box(x,y)
    truth = None
    if j < 2 or stuck:
        truth = xy
        d.ellipse(xy, fill=(87,206,189),outline=(216,255,247),width=2)
        d.ellipse((x-9,y-9,x+9,y+9), fill=(37,111,126))
        d.line((x-6,y-2,x+4,y-7),fill=(125,223,212),width=2)
        if j>=2 and cycle%8 == 0:  # 2종의 가림
            d.rectangle((x-16,y-15,x+16,y-2),fill=(55,72,86))
    elif (cycle%5 == 1 and j==3) or (cycle%7==2 and j in [3,4]):
        d.ellipse(xy,fill=(82,173,171),outline=(192,233,237),width=2)
        d.rectangle((x-8,y-8,x+8,y+8),fill=(61,103,125))
    gain = {"A":1.0,"B":0.82,"C":1.13,"D":0.72}[cam]
    a = np.asarray(bg)*gain*rng.uniform(.92,1.09)+rng.normal(0,4,(H,W,3))
    return Image.fromarray(np.clip(a,0,255).astype("uint8")), truth

def generate():
    rng = np.random.default_rng(73)
    logs, frames, incidents = [], [], []
    for cam in "ABCD":
        for i in range(16 if cam=="D" else 32):
            split = "unseen" if cam=="D" else "train" if i<16 else "val" if i<24 else "test"
            key = f"{cam}{i:02}"
            stuck = i%4==0
            # 실제 전이 시각과 관측 가능한 시각을 분리한다.
            delay = 300 if i%8==0 else 65
            for state, t, arrival in [("MOVE",0,0),("END",500,500+delay)]:
                logs.append(dict(cycle=key,state=state,ts=t,arrival=arrival))
            incidents.append(dict(cycle=key,camera=cam,split=split,stuck=stuck,deadline=1250))
            for j in range(N):
                image, gt = scene(rng,cam,i,j,stuck)
                name = f"{key}_{j}"
                rel = f"data/images/{split}/{name}.jpg"
                p=WORK/rel
                p.parent.mkdir(parents=True,exist_ok=True)
                image.save(p,quality=91)
                ann = WORK/f"data/labels/{split}/{name}.txt"
                ann.parent.mkdir(parents=True,exist_ok=True)
                label = ""
                if gt:
                    x1,y1,x2,y2=gt
                    label=f"0 {(x1+x2)/2/W:.6f} {(y1+y2)/2/H:.6f} {(x2-x1)/W:.6f} {(y2-y1)/H:.6f}\n"
                ann.write_text(label,encoding="utf-8")
                # 1개 시험 사이클은 관측 누락. 원본은 장애 재현용으로만 보존한다.
                available = not (key=="C24" and j>=2)
                frames.append(dict(cycle=key,camera=cam,split=split,ts=j*DT,
                                   path=rel,sha256=sha(p),box=gt,available=available))
    save(WORK/"triggers.jsonl",frames)
    save(WORK/"events.jsonl",logs)
    save(WORK/"truth.jsonl",incidents)
    print("cycles",len(incidents),"expected",len(frames),"logs",len(logs))

if __name__=="__main__":
    generate()
