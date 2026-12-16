"""Frozen ImageNet ResNet18. Cache features in row order without fitting to held-out data."""
import numpy as np
import torch
from torchvision.models import resnet18, ResNet18_Weights
from surface import OUT, data


def encoder():
    model=resnet18(weights=ResNet18_Weights.IMAGENET1K_V1).eval()
    return torch.nn.Sequential(*list(model.children())[:7]).eval()


def batch(x):
    # Use the complete image rather than the default ImageNet center crop.
    t=torch.from_numpy(x).float().unsqueeze(1)/255
    return (t-t.new_tensor([.485,.456,.406])[None,:,None,None])/t.new_tensor([.229,.224,.225])[None,:,None,None]


@torch.inference_mode()
def extract():
    torch.set_num_threads(2)
    model=encoder()
    d=data()
    stack=[]
    for start in range(0,len(d["key"]),8):
        x=batch(d["image"][start:start+8])
        a=model[:6](x)              # stride 8
        b=model[6](a)               # stride 16
        z=torch.cat([torch.nn.functional.avg_pool2d(a,2),b],dim=1)
        stack.append(z.permute(0,2,3,1).numpy().astype(np.float16))
    z=np.concatenate(stack)
    print("images, grid height, grid width, channels",z.shape)
    np.savez(OUT/"features.npz",key=d["key"],features=z)


def load(d):
    with np.load(OUT/"features.npz",allow_pickle=False) as f:
        assert np.array_equal(f["key"],d["key"])
        return f["features"].astype(np.float32)


if __name__=="__main__":
    extract()
