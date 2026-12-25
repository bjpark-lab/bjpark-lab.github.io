"""KolektorSDD fine annotations. Download for individual non-commercial study only."""
from pathlib import Path
import argparse
import csv
import hashlib
import json
import re
import shutil
import urllib.request
import zipfile

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "work/deep"
OUT.mkdir(exist_ok=True, parents=True)
URL = "https://go.vicos.si/kolektorsdd"
DIGEST = "65dc621693418585de9c4467d1340ea7958a6181816f0dc2883a1e8b61f9d4dc"
ARCHIVE = OUT / "KolektorSDD.zip"
H, W = 384, 160
cv2.setNumThreads(1)


def save(name, value):
    (OUT/name).write_text(json.dumps(value, ensure_ascii=False, allow_nan=False, indent=2)+"\n",
                         encoding="utf-8")


def csvfile(name, rows):
    with (OUT/name).open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=rows[0])
        writer.writeheader()
        writer.writerows(rows)


def get_zip(fetch=False):
    if not ARCHIVE.exists() and fetch:
        tmp = ARCHIVE.with_suffix(".download")
        with urllib.request.urlopen(URL, timeout=120) as r, tmp.open("wb") as f:
            shutil.copyfileobj(r, f)
        if hashlib.sha256(tmp.read_bytes()).hexdigest() != DIGEST:
            raise ValueError("Unexpected archive. Check the official KSDD fine annotations release.")
        tmp.replace(ARCHIVE)
    if not ARCHIVE.exists():
        raise FileNotFoundError("Read advanced/README.md, then run python advanced/surface.py --download")
    if hashlib.sha256(ARCHIVE.read_bytes()).hexdigest() != DIGEST:
        raise ValueError("Use KSDD fine annotations. Wrong SHA-256.")
    return zipfile.ZipFile(ARCHIVE)


def decode(z, key):
    img = cv2.imdecode(np.frombuffer(z.read(key+".jpg"), np.uint8), 0)
    mask = cv2.imdecode(np.frombuffer(z.read(key+"_label.bmp"), np.uint8), 0)
    if img is None or mask is None or img.shape != mask.shape:
        raise ValueError(key)
    return img, (mask > 0).astype(np.uint8)


def prepare(fetch):
    # Two complete folder pairs have identical grayscale pixels, including conflicting masks.
    quarantine = {1,26,27,34}
    groups = np.random.default_rng(73).permutation(sorted(set(range(1,51))-quarantine))
    assignment = dict(zip(groups, ["train"]*24+["mine"]*6+["val"]*8+["test"]*8))
    images, masks, rows = [], [], []
    seen, pairs = {}, []
    with get_zip(fetch) as z:
        keys = sorted(s[:-4] for s in z.namelist() if re.fullmatch(r"kos\d+/Part\d+\.jpg", s))
        for key in keys:
            image, m = decode(z, key)
            group = int(key[3:5])
            split = assignment.get(group,"review")
            sha = hashlib.sha256(image.tobytes()).hexdigest()
            if sha in seen:
                previous, old_split = seen[sha]
                if old_split!="review" or split!="review":
                    raise ValueError("Unexpected duplicate: "+key)
                _, other = decode(z, previous)
                union=int((m|other).sum())
                pairs.append(dict(first=previous,second=key,disagree_pixels=int((m!=other).sum()),
                                  mask_iou=float((m&other).sum()/union) if union else None))
            else:
                seen[sha]=(key,split)
            # Preserve even thin mask pixels. INTER_AREA on float counts partial coverage.
            small = cv2.resize(image, (W, H), interpolation=cv2.INTER_AREA)
            target = cv2.resize(m.astype(np.float32), (W, H), interpolation=cv2.INTER_AREA) > 0
            assert target.any() == m.any()
            rows.append(dict(key=key, group=group, split=split, label=int(m.any()),
                             width=image.shape[1], height=image.shape[0], pixels=int(m.sum()), sha256=sha))
            images.append(small)
            masks.append(target)
    assert len(rows)==399 and sum(r["label"] for r in rows)==52
    assert len(pairs)==16 and sum(v["disagree_pixels"]>0 for v in pairs)==2
    csvfile("duplicate-pairs.csv", pairs)
    csvfile("inventory.csv", rows)
    idx=[i for i,r in enumerate(rows) if r["split"]!="review"]
    images,masks,rows=([v[i] for i in idx] for v in (images,masks,rows))
    np.savez_compressed(OUT/"surface.npz", image=np.array(images), mask=np.array(masks),
                        **{k:np.array([r[k] for r in rows]) for k in ["key","group","split","label"]})
    counts = {}
    for part in ["train","mine","val","test"]:
        a = [r for r in rows if r["split"]==part]
        counts[part] = {"groups":len({r["group"] for r in a}),"images":len(a),
                        "visible":sum(r["label"] for r in a)}
    save("splits.json", counts)
    print(counts)


def data():
    with np.load(OUT/"surface.npz", allow_pickle=False) as d:
        return {k:d[k] for k in d.files}


if __name__ == "__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--download",action="store_true",help="KolektorSDD, CC BY-NC-SA 4.0")
    prepare(parser.parse_args().download)
