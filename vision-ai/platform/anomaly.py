"""63–64. Anomalib 2.2 torch modules. Small controlled path test; not a benchmark."""
import argparse
import hashlib
import io
import json
import urllib.request
import zipfile
from models import frames,ROOT
import numpy as np
import torch
import torch.nn.functional as F

ASSETS={
    "resnet18.pth":("https://download.pytorch.org/models/resnet18-f37072fd.pth",
        "f37072fd47e89c5e827621c5baffa7500819f7896bbacec160b1a16c560e07ec"),
    "teacher.zip":("https://github.com/open-edge-platform/anomalib/releases/download/efficientad_pretrained_weights/efficientad_pretrained_weights.zip",
        "c09aeaa2b33f244b3261a5efdaeae8f8284a949470a4c5a526c61275fe62684a")}


def asset(name,download):
    path=ROOT/name
    url,signature=ASSETS[name]
    if not path.exists() and download:
        with urllib.request.urlopen(url,timeout=120) as r:raw=r.read()
        if hashlib.sha256(raw).hexdigest()!=signature:raise ValueError("unexpected download")
        path.write_bytes(raw)
    if not path.exists():raise FileNotFoundError(f"Place {name} in {ROOT} or use --download")
    if hashlib.sha256(path.read_bytes()).hexdigest()!=signature: raise ValueError("SHA mismatch")
    return path


def tensors():
    def load(split):
        x,y=zip(*[(np.asarray(image),state) for image,_,state in frames(split)])
        return torch.tensor(np.stack(x)).float().permute(0,3,1,2)/255.,np.array(y)
    x,y=load("train")
    v,labels=load("val")
    # Simulate an unseen state using red lamps. Only green lamps enter the model.
    return x[y==0][:16],v,labels


def patch(x,v,download):
    from anomalib.models.image.patchcore.torch_model import PatchcoreModel
    model=PatchcoreModel(layers=["layer2","layer3"],backbone="resnet18",pre_trained=False,num_neighbors=1)
    weights=torch.load(asset("resnet18.pth",download),map_location="cpu",weights_only=True)
    extractor=model.feature_extractor.feature_extractor
    extractor.load_state_dict({k:weights[k] if k in weights else v if k.endswith("num_batches_tracked") else weights[k] for k,v in extractor.state_dict().items()},strict=True)
    def norm(x):
        return (x-x.new_tensor([.485,.456,.406])[None,:,None,None])/x.new_tensor([.229,.224,.225])[None,:,None,None]
    model.train()
    model.feature_extractor.eval()
    with torch.no_grad():
        model(norm(x))
        model.subsample_embedding(.05)
        model.eval()
        print("memory bank",list(model.memory_bank.shape))
        torch.save(model.state_dict(),ROOT/"patch.pt")
        return model(norm(v)).pred_score.flatten()


def efficient(x,v,download,steps):
    from anomalib.models.image.efficient_ad.torch_model import EfficientAdModel
    model=EfficientAdModel()
    with zipfile.ZipFile(asset("teacher.zip",download)) as z:
        raw=z.read("efficientad_pretrained_weights/pretrained_teacher_small.pth")
    model.teacher.load_state_dict(torch.load(io.BytesIO(raw),map_location="cpu",weights_only=True))
    model.teacher.requires_grad_(False)
    def large(a):return F.interpolate(a,(256,256),mode="bilinear",align_corners=False)
    model.train()
    model.teacher.eval()
    with torch.no_grad():
        features=torch.cat([model.teacher(large(a)) for a in x.split(2)])
        model.mean_std["mean"].copy_(features.mean((0,2,3),keepdim=True))
        model.mean_std["std"].copy_(features.std((0,2,3),keepdim=True).clamp_min(1e-5))
    opt=torch.optim.Adam([*model.student.parameters(),*model.ae.parameters()],lr=1e-4)
    for i in range(steps):
        a=large(x[[i%len(x)]])
        # Synthetic noise substitutes for the external penalty dataset in this exercise only.
        loss_parts=model(a,torch.rand_like(a))
        loss=sum(loss_parts)
        opt.zero_grad()
        loss.backward()
        opt.step()
        print("step",i+1,"loss terms",[round(float(t.detach()),4) for t in loss_parts])
    model.eval()
    torch.save(model.state_dict(),ROOT/"efficient.pt")
    with torch.no_grad():
        return torch.cat([model(large(a),normalize=False).pred_score.flatten() for a in v.split(2)])


def main():
    p=argparse.ArgumentParser()
    p.add_argument("method",choices=["patch","efficient"])
    p.add_argument("--download",action="store_true")
    p.add_argument("--steps",type=int,default=3)
    a=p.parse_args()
    if a.steps<1:p.error("positive steps required")
    torch.manual_seed(79)
    torch.set_num_threads(2)
    np.random.seed(79)
    ROOT.mkdir(exist_ok=True,parents=True)
    x,v,y=tensors()
    scores=patch(x,v,a.download) if a.method=="patch" else efficient(x,v,a.download,a.steps)
    assert len(scores)==len(v) and torch.isfinite(scores).all()
    out=dict(method=a.method,train_green=len(x),validation=len(y),
             green_median=float(np.median(scores.numpy()[y==0])),
             red_median=float(np.median(scores.numpy()[y==1])))
    print(out)
    (ROOT/(a.method+".json")).write_text(json.dumps(out,indent=2))


if __name__=="__main__":main()
