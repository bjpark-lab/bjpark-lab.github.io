"""Lessons 35, 36 and 39. Image labels vs patch supervision. Lock on validation."""
import argparse
import json

import cv2
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score
from sklearn.preprocessing import StandardScaler
from features import data, load
from surface import OUT, csvfile, save


def counts(y, scores, threshold):
    positive=scores>=threshold
    return dict(tp=int(y[positive].sum()),fp=int((1-y[positive]).sum()),
                fn=int(y[~positive].sum()),tn=int((1-y[~positive]).sum()))


def select(y, s, budget=2):
    # Maximise TP, then minimise FP, then take the highest observed cut.
    candidates=[]
    for t in np.unique(np.r_[s,np.nextafter(float(max(s)),np.inf)]):
        m=counts(y,s,t)
        if m["fp"]<=budget:
            candidates.append((m["tp"],-m["fp"],float(t)))
    return max(candidates)[2]


def scorecard(d, scores, split, threshold):
    idx=d["split"]==split
    y,s=d["label"][idx],scores[idx]
    return dict(**counts(y,s,threshold),ap=float(average_precision_score(y,s)),
                positives=int(y.sum()),total=int(idx.sum()))


def head(train_x, train_y, pool):
    # All learned scaling statistics come from fitting rows.
    normalize=StandardScaler().fit(train_x)
    clf=LogisticRegression(C=.02,class_weight="balanced",max_iter=600,random_state=73)
    clf.fit(normalize.transform(train_x),train_y)
    return clf.predict_proba(normalize.transform(pool))[:,1]


def models(d, z, mining):
    train=d["split"]=="train"
    means=z.mean((1,2))
    scores={"global":head(means[train],d["label"][train],means)}
    # One weak target per 16x16 receptive-field centre cell.
    n,h,w,c=z.shape
    pos=d["mask"].reshape(n,h,16,w,16).any(axis=(2,4))
    ignore=np.stack([cv2.dilate(a.astype("uint8"),np.ones((3,3),np.uint8))>0 for a in pos])
    rng=np.random.default_rng(73)
    neg=np.zeros_like(pos)
    for i in np.where(train)[0]:
        selected=rng.choice(np.flatnonzero(~ignore[i]),12,replace=False)
        neg[i].flat[selected]=True
    train_pos=pos & train[:,None,None]
    train_idx=np.flatnonzero(train_pos|neg)
    y=pos.ravel()
    x=z.reshape(-1,c)
    def fit(extra):
        which=np.concatenate([train_idx,np.asarray(extra,dtype=int)])
        return head(x[which],y[which],x).reshape(n,h,w)
    maps={"patch":fit([])}
    if mining:
        # Only known negative images from the dedicated mining groups can donate negatives.
        mine=np.where((d["split"]=="mine")&(d["label"]==0))[0]
        assert len(mine)>=16
        flat=maps["patch"][mine].reshape(len(mine),-1)
        ranking=np.argsort(-flat.max(1))[:16]
        hard=mine[ranking]*h*w+flat[ranking].argmax(1)
        random=rng.choice(mine,16,replace=False)*h*w+rng.integers(h*w,size=16)
        csvfile("mine.csv",[dict(method=method,key=d["key"][j//(h*w)],
                                   row=(j//w)%h,col=j%w,old_score=maps["patch"].flat[j])
                            for method,inds in [("random",random),("hard",hard)] for j in inds])
        maps["random"]=fit(random)
        maps["hard"]=fit(hard)
    for name, a in maps.items():
        scores[name]=a.max((1,2))
    return scores,maps


def review(d, val, scores, maps, cut):
    # Save only development examples for error analysis.
    dst=OUT/"inspect"
    dst.mkdir(exist_ok=True)
    rows=[]
    for i in np.where(val)[0]:
        label=d["label"][i]
        score=scores["patch"][i]
        status=("TP" if label else "FP") if score>=cut else ("FN" if label else "TN")
        key=d["key"][i]
        rows.append(dict(key=key,label=label,score=score,status=status,reason="",reviewer=""))
        base=cv2.cvtColor(d["image"][i],cv2.COLOR_GRAY2BGR)
        heat=cv2.resize(maps["patch"][i].astype("float32"),base.shape[1::-1])
        color=cv2.applyColorMap((heat*255).astype("uint8"),cv2.COLORMAP_TURBO)
        gt=base.copy()
        gt[d["mask"][i]]=(70,235,100)
        view=np.hstack([base,gt,cv2.addWeighted(base,.5,color,.5,0)])
        cv2.imwrite(str(dst/(key.replace("/","-")+".png")),view)
    csvfile("review-val.csv",sorted(rows,key=lambda r:-r["score"]))


def run(step):
    d=data()
    z=load(d)
    val=d["split"]=="val"
    y=d["label"][val]
    scores,maps=models(d,z,step in ["mine","test"])
    frozen={}
    for name,s in scores.items():
        t=select(y,s[val])
        frozen[name]=dict(cut=t,val=scorecard(d,s,"val",t))
        print(name,frozen[name])
    if step=="review":
        review(d,val,scores,maps,frozen["patch"]["cut"])
    if step=="mine":
        save("lock.json",frozen)
        save("validation.json",dict(y=y.tolist(),scores={k:s[val].tolist() for k,s in scores.items()}))
    if step=="test":
        lock=json.loads((OUT/"lock.json").read_text())
        if lock!=frozen:
            raise ValueError("Validation recipe changed. Freeze and document a new experiment first.")
        for name,s in scores.items():
            frozen[name]["test"]=scorecard(d,s,"test",lock[name]["cut"])
            print("test",name,frozen[name]["test"])
        save("experiment.json",frozen)


if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("step",choices=["fit","review","mine","test"])
    run(p.parse_args().step)
