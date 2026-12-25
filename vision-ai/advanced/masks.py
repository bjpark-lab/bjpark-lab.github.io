"""43. KSDD semantic mask with a small U-Net. 44. Two separate instances with YOLO."""
import argparse
import json
import math
from pathlib import Path

import cv2
import numpy as np
import torch
from torch import nn
import torch.nn.functional as F
from surface import data, OUT, save


def block(a,b):
    return nn.Sequential(nn.Conv2d(a,b,3,padding=1),nn.ReLU(),nn.Conv2d(b,b,3,padding=1),nn.ReLU())


class TinyUNet(nn.Module):
    def __init__(self):
        super().__init__()
        self.low=block(1,8)
        self.mid=block(8,16)
        self.deep=block(16,32)
        self.up2=block(48,16)
        self.up1=block(24,8)
        self.out=nn.Conv2d(8,1,1)

    def forward(self,x):
        a=self.low(x)
        b=self.mid(F.max_pool2d(a,2))
        c=self.deep(F.max_pool2d(b,2))
        d=self.up2(torch.cat([b,F.interpolate(c,scale_factor=2)],1))
        return self.out(self.up1(torch.cat([a,F.interpolate(d,scale_factor=2)],1)))


def semantic(epochs,device):
    torch.manual_seed(73)
    torch.set_num_threads(2)
    d=data()
    model=TinyUNet().to(device)
    opt=torch.optim.Adam(model.parameters(),lr=.002)
    images=(torch.tensor(d["image"][:,None]).float()/255-.5)*2
    truth=torch.tensor(d["mask"][:,None]).float()
    positives=np.where((d["split"]=="train")&(d["label"]==1))[0]
    negatives=np.where((d["split"]=="train")&(d["label"]==0))[0]
    rng=np.random.default_rng(73)
    for epoch in range(epochs):
        model.train()
        # Sample positive-centred crops and random background crops in equal numbers.
        losses=[]
        for _ in range(20):
            x,y=[],[]
            for j in range(8):
                if j<4:
                    i=rng.choice(positives)
                    yy,xx=rng.choice(np.argwhere(d["mask"][i]))
                    r=int(np.clip(yy-rng.integers(12,84),0,288))
                    c=int(np.clip(xx-rng.integers(12,84),0,64))
                else:
                    i=rng.choice(negatives)
                    r,c=rng.integers(289),rng.integers(65)
                x.append(images[i,:,r:r+96,c:c+96])
                y.append(truth[i,:,r:r+96,c:c+96])
            x,y=torch.stack(x).to(device),torch.stack(y).to(device)
            z=model(x)
            p=z.sigmoid()
            dice=(2*(p*y).sum()+1)/(p.sum()+y.sum()+1)
            loss=F.binary_cross_entropy_with_logits(z,y,pos_weight=z.new_tensor([10.]))+1-dice
            opt.zero_grad()
            loss.backward()
            opt.step()
            losses.append(loss.item())
        print(epoch+1,round(np.mean(losses),4))
    torch.save(model.state_dict(),OUT/"unet.pt")
    idx=np.where(d["split"]=="val")[0]
    model.eval()
    with torch.inference_mode():
        prob=torch.cat([model(b.to(device)).sigmoid().cpu() for b in images[idx].split(4)])[:,0].numpy()
    m=d["mask"][idx]
    pred=prob>=.5
    n=(~m.reshape(len(m),-1).any(1))
    tp=int((pred&m).sum())
    result=dict(epochs=epochs,cut=.5,micro_dice=2*tp/int(pred.sum()+m.sum()),
                pixel_iou=tp/int((pred|m).sum()),normal_images=int(n.sum()),
                normal_images_with_any_pixel=int(pred[n].any(axis=(1,2)).sum()))
    # Each image can produce at most one alert. Record localisation separately.
    sweep=[]
    for threshold in [.3,.5,.7,.9]:
        peaks=[]
        for binary in (prob>=threshold):
            _,_,stats,_=cv2.connectedComponentsWithStats(binary.astype("uint8"),connectivity=8)
            peaks.append(int(stats[1:,cv2.CC_STAT_AREA].max(initial=0)))
        for size in [1,4,16,64,128,256,512,1024]:
            alert=np.asarray(peaks)>=size
            sweep.append(dict(threshold=threshold,min_area=size,tp=int((alert&~n).sum()),
                              fp=int((alert&n).sum()),fn=int((~alert&~n).sum())))
    result["image_sweep"]=sweep
    result["val_positive_images"]=int((~n).sum())
    save("unet-val.json",result)
    print({k:v for k,v in result.items() if k!="image_sweep"})
    j=np.where(~n)[0][0]
    cv2.imwrite(str(OUT/"mask-view.png"),np.hstack([d["image"][idx[j]],m[j]*np.uint8(255),
                                                    (prob[j]*255).astype("uint8"),pred[j]*np.uint8(255)]))


def instances(epochs,device):
    from ultralytics import YOLO
    rng=np.random.default_rng(91)
    path=OUT/"disks"
    for split,count in [("train",48),("val",12)]:
        for sub in ("images","labels"):
            (path/sub/split).mkdir(parents=True,exist_ok=True)
        for j in range(count):
            im=rng.integers(24,56,(160,160,3),dtype=np.uint8)
            lines=[]
            for x in (40,120):
                cx=x+int(rng.integers(-6,7))
                cy=int(rng.integers(39,122))
                r=int(rng.integers(12,28))
                angles=np.arange(24)*2*math.pi/24
                poly=np.column_stack([cx+r*np.cos(angles),cy+r*np.sin(angles)]).round().astype("int32")
                cv2.fillPoly(im,[poly],(125,215,85))
                lines.append("0 "+" ".join(f"{v/160:.6f}" for v in poly.ravel()))
            cv2.imwrite(str(path/"images"/split/f"{j}.png"),im)
            (path/"labels"/split/f"{j}.txt").write_text("\n".join(lines)+"\n")
    cfg=path/"disks.yaml"
    cfg.write_text("path: "+json.dumps(path.resolve().as_posix())+"\ntrain: images/train\nval: images/val\nnames: [disk]\n")
    model=YOLO("yolo11n-seg.yaml")
    model.train(data=str(cfg),imgsz=160,batch=8,device=device,epochs=epochs,seed=73,
                pretrained=False,workers=0,mosaic=0,amp=False,project=str(OUT/"runs"),name="disk")
    fitted=YOLO(str(model.trainer.best))
    result=fitted.predict(str(path/"images/val/0.png"),imgsz=160,conf=.25,device=device)[0]
    print("GT instances",2,"predicted",0 if result.masks is None else len(result.masks))
    cv2.imwrite(str(OUT/"instances.png"),result.plot())


if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("method",choices=["semantic","instances"])
    p.add_argument("--device",default="cpu")
    p.add_argument("--epochs",type=int,default=8)
    a=p.parse_args()
    if a.epochs<1: p.error("epochs must be positive")
    (semantic if a.method=="semantic" else instances)(a.epochs,a.device)
