"""29–32. A fixed convolution, YOLO11n features, illustrative losses and NMS."""
import argparse
import cv2 as cv
import numpy as np
import torch
import torch.nn.functional as F
from surface import OUT, ROOT, save


def run(n,weights):
    torch.manual_seed(73)
    torch.set_num_threads(2)
    if n in [29,30]:
        im=cv.imread(str(ROOT/"work/data/images/val/A16_4.jpg"))
        if im is None: raise FileNotFoundError("Run python lab/run.py all first.")
    if n==29:
        a=torch.tensor(cv.cvtColor(im,cv.COLOR_BGR2GRAY)).float()[None,None]/255
        kernel=torch.tensor([[-1.,0,1],[-2,0,2],[-1,0,1]])[None,None]
        panels=[]
        result=[]
        for stride in [1,2,4]:
            v=F.conv2d(a,kernel,stride=stride,padding=1)[0,0].abs().numpy()
            result.append({"stride":stride,"size":list(v.shape),"max":float(v.max())})
            panels.append(cv.resize(np.clip(v*100,0,255).astype("uint8"),(160,96),interpolation=cv.INTER_NEAREST))
        cv.imwrite(str(OUT/"edges.png"),np.hstack(panels))
    elif n==30:
        from ultralytics import YOLO
        net=YOLO(weights or "yolo11n.yaml").model.eval()
        maps=[]
        # Capture the actual list of multiscale features entering the Detect head.
        def capture(module,args):
            maps.extend(t.detach().clone() for t in args[0])
        hook=net.model[-1].register_forward_pre_hook(capture)
        x=cv.copyMakeBorder(im,32,32,0,0,cv.BORDER_CONSTANT,value=(114,114,114))
        with torch.inference_mode():
            net(torch.tensor(x[:,:,::-1].copy()).permute(2,0,1)[None].float()/255)
        hook.remove()
        result={"initialization":weights or "random YAML, shapes only",
                "shapes":[list(t.shape) for t in maps],"strides":[160//t.shape[-1] for t in maps]}
        assert len(maps)==3
        panels=[]
        for m in maps:
            f=m.abs().mean(1)[0].numpy()
            panels.append(cv.resize(cv.normalize(f,None,0,255,cv.NORM_MINMAX).astype("uint8"),(160,160)))
        cv.imwrite(str(OUT/"pyramid.png"),np.hstack(panels))
    elif n==31:
        from torchvision.ops import complete_box_iou
        truth=torch.tensor([[0.,0.,28.,28.]])
        # Two illustrative positive locations, not the full Ultralytics loss.
        logits=torch.tensor([1.,2.])
        q=torch.tensor([.9,.35])
        bce=F.binary_cross_entropy_with_logits(logits,q,reduction="none")
        ciou=complete_box_iou(torch.tensor([[0.,0.,28.,28.],[4.,0.,32.,28.]]),truth)
        bins=torch.tensor([-4.,-4.,1.,0.,-4.],requires_grad=True)
        loss=-torch.log_softmax(bins,0).dot(torch.tensor([0.,0.,.75,.25,0.]))
        loss.backward()
        result=dict(bce=bce.tolist(),ciou_loss=(1-ciou[:,0]).tolist(),
                    dfl=float(loss.detach()),gradient=bins.grad.tolist(),
                    expectation=float((bins.detach().softmax(0)*torch.arange(5)).sum()))
    else:
        from torchvision.ops import box_iou,nms
        b=torch.tensor([[0.,0,20,20],[4.,0,24,20],[28.,0,48,20]])
        s=torch.tensor([.90,.82,.55])
        result={"iou":float(box_iou(b,b)[0,1]),"kept":{}}
        for cut in [.5,.6]:
            idx=torch.where(s>=cut)[0]
            for th in [.5,.7]:
                result["kept"][f"score={cut} iou={th}"]=idx[nms(b[idx],s[idx],th)].tolist()
    save(f"lesson{n}.json",result)
    print(result)


if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("lesson",type=int,choices=range(29,33))
    p.add_argument("--weights",help="optional trusted YOLO11n .pt for lesson 30")
    a=p.parse_args()
    run(a.lesson,a.weights)
