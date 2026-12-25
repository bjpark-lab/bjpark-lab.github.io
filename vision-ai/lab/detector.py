"""NumPy 로지스틱 회귀로 고정된 이송 레인의 5개 위치를 탐색한다."""
import numpy as np
from PIL import Image
from scene import SLOTS, W, H, box

WINDOWS = [box(x,48) for x in SLOTS]

def iou(a,b):
    if not a or not b:
        return 0.0
    def area(t):
        return max(0,t[2]-t[0])*max(0,t[3]-t[1])
    inter = area([max(a[0],b[0]), max(a[1],b[1]), min(a[2],b[2]), min(a[3],b[3])])
    return inter/max(area(a)+area(b)-inter,1)

def features(image):
    if image.size!=(W,H):
        raise ValueError(f"expected {W}x{H} RGB scene")
    # 후보 창마다 6×6 RGB + 절편. 학습과 추론은 같은 변환을 공유한다.
    patches = [np.asarray(image.crop(b).resize((6,6),Image.Resampling.BOX),dtype=float) for b in WINDOWS]
    x = (np.stack(patches).reshape(len(WINDOWS),-1)-80)/128
    return np.c_[x,np.ones(len(x))]

def prob(z):
    return 1/(1+np.exp(-np.clip(z,-40,40)))

def fit(x,y,steps=120,lr=.3):
    if len(set(y))!=2:
        raise ValueError("positive and negative patches required")
    w = np.zeros(x.shape[1])
    weight = np.where(y, .5/y.mean(), .5/(1-y.mean()))
    for step in range(steps):
        p=prob(x@w)
        grad=x.T@((p-y)*weight)/len(y)
        w-=lr*grad
        if step in (0,steps-1):
            loss=np.average((np.logaddexp(0,x@w)-y*(x@w)),weights=weight)
            print(f"step={step+1} weighted_BCE={loss:.4f}")
    return w

def predict(image,w):
    probs=prob(features(image)@w)
    k=int(np.argmax(probs))
    return dict(score=round(float(probs[k]),6),pred_box=WINDOWS[k])
