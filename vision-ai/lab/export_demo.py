"""합성 검증 프레임만 공개 페이지에 내보낸다. --yolo로 두 모델을 함께 비교한다."""
import argparse
import base64
import json
from scene import read, WORK, ROOT, sha

def export(include_yolo):
    rows=[r for r in read(WORK/"predictions.jsonl") if r["split"]=="val"]
    keys=[(r["cycle"],r["ts"],r["sha256"]) for r in rows]
    if len(set(keys))!=168 or any(not r["valid"] or sha(WORK/r["path"])!=r["sha256"] for r in rows):
        raise ValueError("Regenerate the complete synthetic validation fixture.")
    out=[]
    for e in read(WORK/"truth.jsonl"):
        if e["split"]!="val":
            continue
        frames=[r for r in rows if r["cycle"]==e["cycle"]]
        if [r["ts"] for r in frames]!=list(range(0,1750,250)):
            raise ValueError("Expected seven frames in chronological order.")
        out.append([e["cycle"],int(e["stuck"]),[r["score"] for r in frames],
                    [int(r["state"]=="END") for r in frames]])
    replay="window.REPLAY = "+json.dumps(out,indent=1)+";\n"
    if include_yolo:
        det=read(WORK/"yolo-val.jsonl")
        if [(r["cycle"],r["ts"],r["sha256"]) for r in det]!=keys:
            raise ValueError("YOLO and baseline input frames differ. Repeat validation inference.")
        scores={e[0]:[[r["score"],r["pred_box"]] for r in det if r["cycle"]==e[0]] for e in out}
        replay+="window.YOLO_VAL = "+json.dumps(scores,separators=(",",":"),allow_nan=False)+";\n"
    samples={}
    for case in ["A16","A17","A23","B16","B20"]:
        samples[case]=[[base64.b64encode((WORK/r["path"]).read_bytes()).decode(),r["pred_box"]]
                       for r in rows if r["cycle"]==case]
    (ROOT/"replay.js").write_text(replay,encoding="utf-8")
    (ROOT/"frames.js").write_text("window.FRAMES = "+json.dumps(samples,indent=1)+";\n",encoding="utf-8")

if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--yolo",action="store_true",help="include YOLO validation predictions")
    export(parser.parse_args().yolo)
