"""검증셋의 정책을 같은 사이클끼리 비교한다."""
import json
from scene import WORK,read
from run import decisions,metrics
frames=[r for r in read(WORK/"predictions.jsonl") if r["split"]=="val"]
truth=[r for r in read(WORK/"truth.jsonl") if r["split"]=="val"]
a=decisions(frames,truth,.8,2)
b=decisions(frames,truth,.4,2)
pairs={"both":[],"A_only":[],"B_only":[],"neither":[]}
rows=[]
for x,y in zip(a,b,strict=True):
    assert x["cycle"]==y["cycle"]
    if x["stuck"]:
        label={(True,True):"both",(True,False):"A_only",(False,True):"B_only",(False,False):"neither"}
        pairs[label[x["timely"],y["timely"]]].append(x["cycle"])
    rows.append(dict(cycle=x["cycle"],stuck=x["stuck"],A=x["first_ms"],B=y["first_ms"]))
report={"A":metrics(a),"B":metrics(b),"incident_pairs":pairs}
print(json.dumps(report,indent=2))
(WORK/"comparison.json").write_text(json.dumps({**report,"first_ms":rows},indent=2))
