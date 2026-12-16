"""검증셋에서 다시 계산할 수 있는 점수와 상태만 브라우저에 제공한다."""
import json
import base64
from scene import read,WORK,ROOT
rows=read(WORK/"predictions.jsonl")
out=[]
for e in read(WORK/"truth.jsonl"):
    if e["split"]!="val":
        continue
    frames=[r for r in rows if r["cycle"]==e["cycle"]]
    out.append([e["cycle"],int(e["stuck"]),[r["score"] for r in frames],
                [int(r["state"]=="END") for r in frames]])
(ROOT/"replay.js").write_text("window.REPLAY = "+json.dumps(out,indent=1)+";\n",encoding="utf-8")
samples={}
for case in ["A16","A17","A23","B16","B20"]:
    samples[case]=[[base64.b64encode((WORK/r["path"]).read_bytes()).decode(),r["pred_box"]]
                   for r in rows if r["cycle"]==case]
(ROOT/"frames.js").write_text("window.FRAMES = "+json.dumps(samples,indent=1)+";\n",encoding="utf-8")
