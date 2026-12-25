"""37–38. Only synthetic train images go into the optional CVAT task."""
import argparse
import csv
import json
import shutil
import zipfile
from collections import defaultdict
from pathlib import Path
import cv2
import numpy as np
from surface import ROOT, OUT, csvfile, get_zip, decode

TASK=OUT/"cvat"


def make():
    (TASK/"images").mkdir(parents=True,exist_ok=True)
    (TASK/"labels").mkdir(exist_ok=True)
    rows=[json.loads(s) for s in (ROOT/"work/manifest.jsonl").read_text().splitlines()]
    rows=[r for r in rows if r["split"]=="train" and r["valid"]][:14]
    assert len(rows)==14
    images,ann=[],[]
    with zipfile.ZipFile(TASK/"images.zip","w") as z:
        for i,r in enumerate(rows,1):
            path=ROOT/"work"/r["path"]
            shutil.copyfile(path,TASK/"images"/path.name)
            z.write(path,path.name)
            images.append(dict(id=i,file_name=path.name,width=160,height=96))
            label=""
            if r["box"]:
                x,y,u,v=r["box"]
                w,h=u-x,v-y
                assert 0<=x<u<=160 and 0<=y<v<=96
                ann.append(dict(id=len(ann)+1,image_id=i,category_id=1,bbox=[x,y,w,h],
                                area=w*h,iscrowd=0,segmentation=[]))
                label=f"0 {(x+w/2)/160:.8f} {(y+h/2)/96:.8f} {w/160:.8f} {h/96:.8f}\n"
                _,cx,cy,ww,hh=map(float,label.split())
                assert np.allclose([(cx-ww/2)*160,(cy-hh/2)*96,ww*160,hh*96],[x,y,w,h],atol=1e-4)
            (TASK/"labels"/(path.stem+".txt")).write_text(label)
    (TASK/"instances.json").write_text(json.dumps(dict(images=images,annotations=ann,
        categories=[dict(id=1,name="carrier",supercategory="part")]),indent=2))
    print("synthetic task",len(images),"frames",len(ann),"boxes")


def by_file(f):
    d=json.loads(f.read_text(encoding="utf-8-sig"))
    names={r["id"]:Path(r["file_name"]).name for r in d["images"]}
    if len(names)!=len(d["images"]) or len(set(names.values()))!=len(names):
        raise ValueError("Duplicate image IDs or names.")
    if any((r["width"],r["height"])!=(160,96) for r in d["images"]):
        raise ValueError("Wrong frame size")
    result={v:[] for v in names.values()}
    categories={r["id"]:r["name"] for r in d["categories"]}
    for a in d["annotations"]:
        if categories[a["category_id"]]!="carrier": raise ValueError("unexpected class")
        x,y,w,h=a["bbox"]
        if not(0<=x<x+w<=160 and 0<=y<y+h<=96): raise ValueError("invalid box")
        result[names[a["image_id"]]].append([x,y,x+w,y+h])
    return result


def compare(file):
    truth=by_file(TASK/"instances.json")
    review=by_file(file)
    if set(truth)!=set(review): raise ValueError("image list changed")
    rows=[]
    for name in truth:
        a,b=truth[name],review[name]
        if len(a)!=len(b) or len(a)>1: status="review_count"
        elif not a: status="empty"
        else:
            x,y,u,v=a[0]
            p,q,s,t=b[0]
            inter=max(0,min(u,s)-max(x,p))*max(0,min(v,t)-max(y,q))
            status=inter/((u-x)*(v-y)+(s-p)*(t-q)-inter)
        rows.append(dict(file=name,reference=len(a),reviewed=len(b),iou_or_reason=status))
    csvfile("box-review.csv",rows)
    print("Compared",len(rows),"frames. See box-review.csv")


def audit():
    with (OUT/"duplicate-pairs.csv").open(encoding="utf-8-sig") as f:
        pairs=list(csv.DictReader(f))
    with get_zip() as z:
        for r in pairs:
            a,m=decode(z,r["first"])
            b,n=decode(z,r["second"])
            assert np.array_equal(a,b)
            if np.any(m!=n):
                print(r["first"],r["second"],"different pixels",int((m!=n).sum()),"IoU",r["mask_iou"])
                viz=cv2.cvtColor(a,cv2.COLOR_GRAY2BGR)
                viz[(m&n)>0]=(120,230,40)
                viz[m>n]=(10,170,255)
                viz[n>m]=(240,60,230)
                cv2.imwrite(str(OUT/(r["first"].replace("/","-")+"-diff.png")),viz)
    index=defaultdict(set)
    with (OUT/"inventory.csv").open(encoding="utf-8-sig") as f:
        for row in csv.DictReader(f):
            if row["split"]!="review": index[row["sha256"]].add(row["split"])
    assert len(index)==367 and all(len(v)==1 for v in index.values())
    print("usable unique images",len(index))


if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("mode",choices=["make","compare","audit"])
    p.add_argument("--input",type=Path,help="COCO instances JSON exported from the local review task")
    a=p.parse_args()
    if a.mode=="make": make()
    elif a.mode=="compare": compare(a.input or TASK/"instances.json")
    else: audit()
