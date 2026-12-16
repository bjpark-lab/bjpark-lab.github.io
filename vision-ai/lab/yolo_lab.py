"""선택 실습. CPU 기준선과 같은 사이클에 실제 YOLO 학습과 추론."""
import argparse, json
from pathlib import Path
from ultralytics import YOLO
from scene import WORK, read, save, sha
from run import evaluate

def main(a):
    rows=read(WORK/"manifest.jsonl")
    directory=WORK/"data"
    for split in ["train","val","test","unseen"]:
        paths=[str((WORK/r["path"]).resolve()) for r in rows if r["split"]==split and r["valid"]]
        (directory/(split+".txt")).write_text("\n".join(paths)+"\n",encoding="utf-8")
    cfg=directory/"scene.yaml"
    cfg.write_text("path: "+json.dumps(directory.resolve().as_posix())+
                   "\ntrain: train.txt\nval: val.txt\ntest: test.txt\nnames:\n  0: carrier\n",encoding="utf-8")
    if a.weights:
        ckpt=a.weights.resolve()
    else:
        # YAML로 시작하면 무작위 초기화. 필요한 경우 승인된 로컬 .pt로 --init을 지정한다.
        model=YOLO(a.init)
        model.train(data=str(cfg),epochs=a.epochs,imgsz=160,device=a.device,batch=8,
                    seed=73,workers=0,project=str(WORK/"runs"),name="carrier",
                    mosaic=0.0,fliplr=0.0,amp=False,pretrained=a.init.endswith(".pt"))
        ckpt=Path(model.trainer.best)
    model=YOLO(str(ckpt))
    split=a.split
    evaluation={"weights_sha256":sha(ckpt),"split":split,"all_boxes":None}
    if split in ["val","test"]:
        m=model.val(data=str(cfg),split=split,imgsz=160,device=a.device,workers=0,
                    project=str(WORK/"runs"),name="metrics")
        evaluation["all_boxes"]={"mAP50":float(m.box.map50),"mAP50_95":float(m.box.map)}
        print("all-box mAP50, mAP50-95",float(m.box.map50),float(m.box.map))
    # 1개 이송체 시나리오의 사건 평가는 프레임당 상위 후보 하나만 쓴다.
    subset=[r for r in rows if r["split"]==split]
    for r in subset:
        r.update(score=None,pred_box=None)
        if not r["valid"]:
            continue
        b=model.predict(str(WORK/r["path"]),device=a.device,imgsz=160,conf=.001,verbose=False)[0].boxes
        r["score"]=0.
        if len(b):
            i=int(b.conf.argmax().item())
            r.update(score=float(b.conf[i].item()),pred_box=b.xyxy[i].cpu().tolist())
    # 시험 추론 후에도 검증 점수를 보존한다. 가중치를 바꾸면 각 분할을 다시 추론한다.
    save(WORK/f"yolo-{split}.jsonl",subset)
    (WORK/f"yolo-{split}-model.json").write_text(json.dumps(evaluation,indent=2),encoding="utf-8")
    evaluate(split,a.threshold,a.k,"yolo")
    print("weights",ckpt)

if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--init",default="yolo11n.yaml")
    p.add_argument("--weights",type=Path,help="기존에 학습한 신뢰할 수 있는 best.pt")
    p.add_argument("--device",default="cpu")
    p.add_argument("--split",choices=["val","test","unseen"],default="val")
    p.add_argument("--epochs",type=int,default=8)
    p.add_argument("--threshold",type=float,default=.5)
    p.add_argument("--k",type=int,default=2)
    a=p.parse_args()
    if a.split!="val" and not a.weights:
        p.error("freeze validation settings before test, provide --weights")
    if not .001<=a.threshold<=1 or a.k<=0:
        p.error("threshold must be >= .001 and k positive")
    main(a)
