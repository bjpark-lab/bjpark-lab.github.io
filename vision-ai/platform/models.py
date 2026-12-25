"""61–64. A fixed synthetic camera. Class = lamp; pixel mask = illuminated glass."""
import argparse
import json
import os
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT=Path(__file__).resolve().parents[1]/"work/platform"
LAMP=ROOT/"lamp"
os.environ.setdefault("YOLO_OFFLINE","true")
os.environ["YOLO_CONFIG_DIR"]=str(ROOT/"local-yolo")
os.environ["MLFLOW_DISABLE_TELEMETRY"]="true"
os.environ["DO_NOT_TRACK"]="true"
os.environ["HF_HUB_DISABLE_TELEMETRY"]="1"
os.environ.setdefault("MPLBACKEND","Agg")


def frames(split):
    rng=np.random.default_rng(114 if split=="train" else 289)
    for i in range(80 if split=="train" else 24):
        state=i%2
        color=(235,74,42) if state else (36,196,126)
        image=Image.fromarray(rng.integers(28,58,(96,96,3),dtype="uint8"))
        mask=Image.new("L",image.size)
        x,y=rng.integers(31,66,2).tolist()
        r=int(rng.integers(10,20))
        draw=ImageDraw.Draw(image)
        draw.rectangle((4,4,91,91),outline=(101,110,115),width=2)
        draw.ellipse((x-r-4,y-r-4,x+r+4,y+r+4),fill=(15,18,20))
        draw.ellipse((x-r,y-r,x+r,y+r),fill=color)
        ImageDraw.Draw(mask).ellipse((x-r,y-r,x+r,y+r),fill=1)
        yield image,mask,state


def prepare():
    for split in ("train","val"):
        for i,(im,m,y) in enumerate(frames(split)):
            folder=LAMP/split/("red" if y else "green")
            folder.mkdir(parents=True,exist_ok=True)
            im.save(folder/f"{i:03}.png")
    print("lamp: 80 train / 24 val")


def classify(epochs):
    from ultralytics import YOLO,settings
    settings.update({"mlflow":False,"sync":False})
    prepare()
    model=YOLO("yolo11n-cls.yaml")
    model.train(data=str(LAMP),epochs=epochs,device="cpu",workers=0,batch=8,
                seed=17,pretrained=False,hsv_h=0,erasing=0,imgsz=96,amp=False,
                project=str(ROOT/"runs"),name="lamp",plots=False)
    best=YOLO(str(model.trainer.best))
    files=sorted((LAMP/"val").glob("*/*.png"))
    results=best.predict([str(p) for p in files],device="cpu",imgsz=96,verbose=False)
    rows=[dict(file=p.name,label=p.parent.name,pred=r.names[r.probs.top1],
               confidence=float(r.probs.top1conf)) for p,r in zip(files,results)]
    assert len(rows)==24
    print("validation correct",sum(r["label"]==r["pred"] for r in rows),"/ 24")
    (ROOT/"classification.json").write_text(json.dumps(rows,indent=2))


def segment(epochs):
    import torch
    from torch.nn.functional import interpolate
    from transformers import SegformerConfig, SegformerForSemanticSegmentation
    torch.manual_seed(17)
    torch.set_num_threads(2)
    cfg=SegformerConfig(num_labels=2,depths=[1,1,1,1],hidden_sizes=[16,32,64,96],
        num_attention_heads=[1,2,4,6],decoder_hidden_size=32,drop_path_rate=0.)
    net=SegformerForSemanticSegmentation(cfg)
    opt=torch.optim.AdamW(net.parameters(),lr=.002)
    def tensors(split):
        rows=list(frames(split))
        return (torch.from_numpy(np.stack([np.array(x) for x,_,_ in rows])).permute(0,3,1,2)/255.,
                torch.from_numpy(np.stack([np.array(m) for _,m,_ in rows])).long())
    x,y=tensors("train")
    for epoch in range(epochs):
        net.train()
        for j in torch.randperm(len(x)).split(8):
            loss=net(pixel_values=x[j],labels=y[j]).loss
            opt.zero_grad()
            loss.backward()
            opt.step()
        print(epoch+1,"last batch loss",round(loss.item(),4))
    net.eval()
    v,truth=tensors("val")
    with torch.no_grad():
        z=net(pixel_values=v).logits
        pred=interpolate(z,size=(96,96),mode="bilinear",align_corners=False).argmax(1)
    intersection=int((pred&truth).sum())
    union=int((pred|truth).sum())
    score=intersection/union
    torch.save(net.state_dict(),ROOT/"segformer.pt")
    (ROOT/"segmentation.json").write_text(json.dumps(dict(shape=list(z.shape),iou=score)))
    v0=(v[0].permute(1,2,0).numpy()*255).astype("uint8")
    def rgb(t):return np.repeat(t[0].numpy()[:,:,None],3,axis=2).astype("uint8")*255
    Image.fromarray(np.hstack([v0,rgb(truth),rgb(pred)])).save(ROOT/"mask.png")
    print("logits",list(z.shape),"foreground IoU",round(score,4))


if __name__=="__main__":
    ap=argparse.ArgumentParser()
    ap.add_argument("action",choices=["data","cls","seg"])
    ap.add_argument("--epochs",type=int,default=6)
    args=ap.parse_args()
    if args.epochs<1:ap.error("epochs must be positive")
    ROOT.mkdir(exist_ok=True,parents=True)
    if args.action=="data":prepare()
    else:(classify if args.action=="cls" else segment)(args.epochs)
