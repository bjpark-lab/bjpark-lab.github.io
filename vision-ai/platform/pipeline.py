"""65–72. Standard-library training gates. Fixture measurements are synthetic."""
import argparse
import hashlib
import json
import os
import random
from pathlib import Path

OUT=Path(os.environ.get("VISION_LAB_OUT",Path(__file__).resolve().parents[1]/"work/platform"))
CONTRACT={
    "detection":("bbox_xyxy","weights","event_recall"),
    "segmentation":("semantic_mask","weights","foreground_iou"),
    "classification":("class_id","threshold","event_recall"),
    "anomaly":("approved_normal","memory","normal_fp_rate"),
}
# Order defines the operational priority of each gate.
def decide(quality=True,critical=False,drift=False,ready=False,degraded=False,
           approved=False,busy=False):
    if critical:return "REVIEW_CRITICAL"
    if not quality:return "CHECK_INPUT"
    if busy:return "WAIT"
    if ready and (degraded or approved):return "TRAIN_CANDIDATE"
    if drift or degraded or approved:return "REQUEST_REVIEW"
    return "MONITOR"


def digest(obj):
    return hashlib.sha256(json.dumps(obj,sort_keys=True,separators=(",",":")).encode()).hexdigest()


def samples():
    """One independent fixture per event; feature = synthetic red-channel statistic."""
    rng=random.Random(71)
    rows=[]
    for i in range(120):
        label=i%4==0
        x=rng.randint(129,217) if label else rng.randint(36,139)
        rows.append(dict(event=f"event-{i:03}",camera="AB"[(i//4)%2],feature=x,
                         label=int(label),split="train" if i<72 else "validation" if i<96 else "audit",
                         approved=True,revision=1))
    return rows


def check(rows):
    seen=set()
    for r in rows:
        if r["event"] in seen:raise ValueError("duplicate or split leakage: "+r["event"])
        seen.add(r["event"])
        if r["approved"] is not True:raise ValueError("unapproved label")
        if not (r["split"] in {"train","validation","audit"} and r["label"] in (0,1)
                and 0<=r["feature"]<=255 and r["revision"]>=1):raise ValueError("schema")
    for s in ("train","validation","audit"):
        if {r["label"] for r in rows if r["split"]==s}!={0,1}:raise ValueError("missing class")
    return digest(rows)


def metric(rows,cut):
    fn=[r["event"] for r in rows if r["label"] and r["feature"]<cut]
    fp=[r["event"] for r in rows if not r["label"] and r["feature"]>=cut]
    return dict(n=len(rows),fn=len(fn),fp=len(fp),missed=fn,false_ids=fp)


def build(rows):
    data_id=check(rows)
    fit=[r for r in rows if r["split"]=="train"]
    val=[r for r in rows if r["split"]=="validation"]
    # Minimise 5 FN + FP on train, tie-break at highest threshold.
    def cost(t):
        m=metric(fit,t)
        return 5*m["fn"]+m["fp"],-t
    cut=min(range(257),key=cost)
    old=metric(val,165)
    new=metric(val,cut)
    new_misses=sorted(set(new["missed"])-set(old["missed"]))
    passed=(not new_misses and new["fp"]<=old["fp"]+1)
    bundle=dict(task="lamp",family="classification",schema=1,threshold=cut,
                preprocessing="red-stat-v1",policy="review-only-v1",data_id=data_id,
                source_sha=hashlib.sha256(Path(__file__).read_bytes()).hexdigest())
    return dict(candidate_id=digest(bundle),bundle=bundle,existing=old,candidate=new,
                new_misses=new_misses,result="SHADOW_ONLY" if passed else "REJECT",
                audit_used=False)


def select_review(rows):
    pool=[r for r in rows if r["split"]=="train"]
    uncertain=sorted(pool,key=lambda r:abs(r["feature"]-165))[:6]
    # The independent audit is kept outside the training candidates.
    audit=[r for r in rows if r["split"]=="audit"]
    return {"boundary":[r["event"] for r in uncertain],
            "audit":[r["event"] for r in random.Random(13).sample(audit,6)],
            "audit_inclusion_probability":6/len(audit)}


def psi(ref,recent):
    # Four fixed equal-width bins, smoothed counts. Inputs are scalar intensities.
    import math
    def prob(xs):
        counts=[.5]*4
        for x in xs:counts[min(3,int(x)//64)]+=1
        return [c/sum(counts) for c in counts]
    return sum((p-q)*math.log(p/q) for p,q in zip(prob(ref),prob(recent)))


def release(new_errors=0,approved=False):
    # A state-machine exercise. Never modifies an active model or any equipment.
    if not approved:return ["SHADOW","AWAIT_APPROVAL"]
    return ["SHADOW","APPROVED","CANARY", "RESTORE_BUNDLE_V1" if new_errors else "EXTEND_SIMULATION"]


def put(name,data):
    OUT.mkdir(parents=True,exist_ok=True)
    target=OUT/name
    tmp=target.with_suffix(".tmp")
    tmp.write_text(json.dumps(data,indent=2)+"\n")
    tmp.replace(target)
    return data


def run(n):
    rows=samples()
    if n==65:return {k:dict(zip(("label","state","metric"),v)) for k,v in CONTRACT.items()}
    if n==66:
        v1=check(rows)
        revised=[dict(r,revision=2) if i==0 else r for i,r in enumerate(rows)]
        return put("snapshot.json",dict(v1=v1,v2=check(revised),inputs=rows))
    if n==67:return select_review(rows)
    if n==68:
        checks=[]
        for r in [rows+[dict(rows[0],split="audit")],[dict(rows[0],approved=False)]+rows[1:]]:
            try:check(r)
            except ValueError as error:checks.append(str(error))
        return dict(injected=checks,accepted=check(rows))
    if n==69:
        x=[r["feature"] for r in rows[:72]]
        return dict(same=psi(x,x),shift=psi(x,[min(255,v+50) for v in x]),
                    drift_only=decide(drift=True,ready=True),
                    critical=decide(critical=True),confirmed=decide(degraded=True,ready=True))
    if n==71:
        # These signalling inputs are provided by the fixture, not inferred from the labels.
        gate=decide(quality=True,degraded=True,ready=True)
        if gate!="TRAIN_CANDIDATE":return dict(gate=gate)
        return put("candidate.json",build(rows))
    if n==72:return dict(pending=release(),regression=release(1,True),passed=release(0,True))
    raise ValueError(n)


if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("lesson",type=int,choices=[65,66,67,68,69,71,72])
    r=run(p.parse_args().lesson)
    print(json.dumps({k:v for k,v in r.items() if k!="inputs"},indent=2))
