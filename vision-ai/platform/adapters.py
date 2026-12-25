"""65. Convert real lab artifacts into comparable envelopes, never compare unlike metrics."""
import argparse
import json
from pathlib import Path
from pipeline import digest,put
from models import ROOT

def detection():
    v=json.loads((ROOT.parent/"predictions-val-report.json").read_text())["events"]
    return "bbox_xyxy","cycles","timely_recall",v["timely"]/v["positive"],v["positive"],"base-val"

def segmentation():
    v=json.loads((ROOT/"segmentation.json").read_text())
    return "semantic_mask","foreground pixels","micro_iou",v["iou"],None,"lamp-val"

def classification():
    v=json.loads((ROOT/"classification.json").read_text())
    return "class_id","frames","accuracy",sum(r["label"]==r["pred"] for r in v)/len(v),len(v),"lamp-val"

def anomaly(name):
    v=json.loads((ROOT/(name+".json")).read_text())
    return "approved_normal","frames","normal_score_median",v["green_median"],v["validation"]//2,"lamp-val-green"

METHODS={"detection":detection,"segmentation":segmentation,"classification":classification,
         "patch":lambda:anomaly("patch"),"efficient":lambda:anomaly("efficient")}

def adapt(kind):
    label,unit,metric,value,count,split=METHODS[kind]()
    card=dict(version=1,method=kind,label=label,unit=unit,metric=metric,value=value,
              denominator=count,split=split,usage="exercise-only")
    return {**card,"report_sha256":digest(card)}

if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("methods",choices=list(METHODS),nargs="+")
    args=p.parse_args()
    reports=[adapt(k) for k in args.methods]
    print(json.dumps(put("adapters.json",reports),indent=2))
