"""설비 영상 실습. 명령은 vision-ai/에서 python lab/run.py all 로 실행한다."""
import argparse, json
from collections import defaultdict
import numpy as np
from PIL import Image, ImageDraw
from scene import WORK, DT, read, save, sha, generate
from detector import WINDOWS, fit, features, predict, iou

def asof(logs,t):
    known=[e for e in logs if e["ts"]<=t and e["arrival"]<=t]
    return max(known,key=lambda e:e["ts"])["state"] if known else "UNKNOWN"

def prepare():
    events=defaultdict(list)
    for item in read(WORK/"events.jsonl"):
        events[item["cycle"]].append(item)
    rows=read(WORK/"triggers.jsonl")
    for r in rows:
        p=WORK/r["path"]
        r["state"]=asof(events[r["cycle"]],r["ts"])
        r["valid"]=r["available"] and p.is_file() and sha(p)==r["sha256"]
        if r["valid"]:
            try:
                with Image.open(p) as im:
                    im.load()
                    r["valid"]=im.size==(160,96)
            except OSError:
                r["valid"]=False
    save(WORK/"manifest.jsonl",rows)
    print("usable",sum(r["valid"] for r in rows),"/",len(rows))

def train():
    x,y=[],[]
    for r in read(WORK/"manifest.jsonl"):
        if r["split"]!="train" or not r["valid"]:
            continue
        with Image.open(WORK/r["path"]) as im:
            x.extend(features(im.convert("RGB")))
        y.extend(int(iou(b,r["box"])>=.5) for b in WINDOWS)
    w=fit(np.array(x),np.array(y))
    np.savez(WORK/"detector.npz",w=w)
    print("train patches",len(y),"weights",len(w))

def infer():
    rows=read(WORK/"manifest.jsonl")
    with np.load(WORK/"detector.npz",allow_pickle=False) as m:
        w=m["w"]
    for r in rows:
        if r["valid"]:
            with Image.open(WORK/r["path"]) as im:
                r.update(predict(im.convert("RGB"),w))
        else:
            r.update(score=None,pred_box=None)
    save(WORK/"predictions.jsonl",rows)
    print("inference",sum(r["valid"] for r in rows))

def decisions(frames,truth,threshold,k,gate=True):
    """연속 k회. 관측 불가나 시간 간격이 끊기면 누적을 초기화한다."""
    groups=defaultdict(list)
    for r in frames:
        groups[r["cycle"]].append(r)
    out=[]
    for event in truth:
        seq=sorted(groups[event["cycle"]],key=lambda r:r["ts"])
        first=None
        prev=None
        streak=0
        for r in seq:
            if prev is not None and r["ts"]-prev!=DT:
                streak=0
            hit=r["valid"] and r["score"]>=threshold and (not gate or r["state"]=="END")
            streak=streak+1 if hit else 0
            if first is None and streak>=k:
                first=r["ts"]
            prev=r["ts"]
        timely=first is not None and 500<=first<=event["deadline"]
        out.append({**event,"first_ms":first,"timely":timely,
                    "observed":sum(int(f["valid"]) for f in seq),
                    "expected":len(seq),"threshold":threshold,"k":k})
    return out

def metrics(events):
    positive=sum(e["stuck"] for e in events)
    hits=sum(e["stuck"] and e["timely"] for e in events)
    # 조기 경보도 무효다. 늦은 진성은 적시 검출 실패이지만 가성 수에서 제외한다.
    false=sum(e["first_ms"] is not None and (not e["stuck"] or e["first_ms"]<500) for e in events)
    return dict(cycles=len(events),timely=hits,positive=positive,miss_or_late=positive-hits,
                false=false,per_1000=round(1000*false/len(events),2) if events else None)

def box_metrics(rows,threshold):
    valid=[f for f in rows if f["valid"]]
    n_gt=sum(f["box"] is not None for f in valid)
    # 한 프레임에 객체와 후보가 각각 최대 1개인 실습 전용 AP50
    ordered=sorted(valid,key=lambda f:-f["score"])
    hits=np.array([iou(r["box"],r["pred_box"])>=.5 for r in ordered],dtype=int)
    chosen=sum(f["score"]>=threshold for f in ordered)
    tp=int(hits[:chosen].sum())
    precision=np.cumsum(hits)/np.arange(1,len(hits)+1)
    envelope=np.maximum.accumulate(precision[::-1])[::-1] if len(hits) else []
    return dict(gt=n_gt,tp=tp,fp=chosen-tp,fn=n_gt-tp,
                precision=round(tp/chosen,4) if chosen else None,
                recall=round(tp/n_gt,4) if n_gt else None,
                AP50_all_points=round(float(np.dot(hits,envelope))/n_gt,4) if n_gt else None)

def evaluate(split,threshold,k,source="predictions",sweep=False):
    path=WORK/(f"yolo-{split}.jsonl" if source=="yolo" else "predictions.jsonl")
    rows=[r for r in read(path) if r["split"]==split]
    truth=[r for r in read(WORK/"truth.jsonl") if r["split"]==split]
    if not rows or len(rows)!=sum(1 for r in read(WORK/"manifest.jsonl") if r["split"]==split):
        raise ValueError("incomplete prediction split. Run the matching inference first.")
    if sweep:
        for th in [.4,.65,.8,.9,.95,.99]:
            for count in [1,2,3]:
                print(th,count,metrics(decisions(rows,truth,th,count)))
        return
    events=decisions(rows,truth,threshold,k)
    result=dict(split=split,source=source,threshold=threshold,k=k,
                boxes=box_metrics(rows,threshold),events=metrics(events))
    print(json.dumps(result,indent=2))
    save(WORK/f"{source}-{split}-cycles.jsonl",events)
    (WORK/f"{source}-{split}-report.json").write_text(json.dumps(result,indent=2))
    return result

def preview():
    frames=[r for r in read(WORK/"predictions.jsonl") if r["cycle"]=="A28"]
    strip=Image.new("RGB",(160*len(frames),118),"#142330")
    for j,r in enumerate(frames):
        with Image.open(WORK/r["path"]) as im:
            im=im.convert("RGB")
        draw=ImageDraw.Draw(im)
        if r["box"]:
            draw.rectangle(r["box"],outline="white")
        if r["score"]>=.8:
            draw.rectangle(r["pred_box"],outline="#ffbd51",width=2)
        strip.paste(im,(j*160,0))
        ImageDraw.Draw(strip).text((j*160+4,99),f'{r["ts"]}ms {r["state"]} {r["score"]:.2f}')
    strip.save(WORK/"preview.png")

if __name__=="__main__":
    cli=argparse.ArgumentParser()
    cli.add_argument("command",choices=["all","generate","prepare","train","infer","sweep","eval","preview"])
    cli.add_argument("--split",choices=["val","test","unseen"],default="val")
    cli.add_argument("--threshold",type=float,default=.8)
    cli.add_argument("--k",type=int,default=2)
    cli.add_argument("--source",choices=["predictions","yolo"],default="predictions")
    a=cli.parse_args()
    if not 0<=a.threshold<=1 or a.k<1:
        cli.error("check threshold and k")
    if a.command=="all":
        generate()
        prepare()
        train()
        infer()
        preview()
        evaluate("val",a.threshold,a.k)
    elif a.command in ["eval","sweep"]:
        evaluate("val" if a.command=="sweep" else a.split,a.threshold,a.k,a.source,a.command=="sweep")
    else:
        {"generate":generate,"prepare":prepare,"train":train,"infer":infer,"preview":preview}[a.command]()
