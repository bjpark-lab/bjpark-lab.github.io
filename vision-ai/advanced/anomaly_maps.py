"""45–46. Educational approximations, not implementations of the benchmark protocols."""
import argparse
import cv2
import numpy as np
from sklearn.decomposition import PCA
from sklearn.metrics import average_precision_score
from sklearn.neighbors import NearestNeighbors

from features import load
from surface import data, OUT, save


def memory(train, val):
    # First sample a candidate pool. Then cover its geometry by greedy farthest-first selection.
    flat=train.reshape(-1,train.shape[-1])
    rng=np.random.default_rng(73)
    candidates=flat[rng.choice(len(flat),3000,replace=False)]
    ids=[0]
    nearest=np.full(len(candidates),np.inf)
    for _ in range(255):
        nearest=np.minimum(nearest,((candidates-candidates[ids[-1]])**2).sum(1))
        ids.append(int(nearest.argmax()))
    bank=candidates[ids]
    nn=NearestNeighbors(n_neighbors=1,algorithm="brute").fit(bank)
    dist,_=nn.kneighbors(val.reshape(-1,val.shape[-1]))
    return dist.reshape(val.shape[:3])


def gaussian(train, val):
    # One regularised covariance at every location.
    mean=train.mean(0)
    x=(train-mean).astype("float64")
    cov=np.einsum("nhwi,nhwj->hwij",x,x)/(len(x)-1)
    cov+=.05*np.eye(x.shape[-1])
    delta=val-mean
    d2=np.einsum("nhwi,hwij,nhwj->nhw",delta,np.linalg.inv(cov),delta)
    return np.sqrt(np.maximum(0,d2))


def run(name):
    d=data()
    z=load(d)
    normal=(d["split"]=="train") & (d["label"]==0)
    dev=d["split"]=="val"
    assert not np.intersect1d(d["group"][normal],d["group"][dev]).size
    n,h,w,c=z.shape
    # No validation observations in PCA or reference selection.
    pca=PCA(n_components=12,svd_solver="randomized",whiten=True,random_state=73)
    pca.fit(z[normal].reshape(-1,c))
    def reduce(a):
        return pca.transform(a.reshape(-1,c)).reshape(len(a),h,w,12)
    train=reduce(z[normal])
    val=reduce(z[dev])
    method=memory if name=="memory" else gaussian
    fields=method(train,val)
    # Simulate a one-cell downward shift without wrapping the bottom row.
    shifted=np.concatenate([val[:,:1],val[:,:-1]],axis=1)
    moved=method(train,shifted)
    y=d["label"][dev]
    s=fields.max(axis=(1,2))
    t=moved.max(axis=(1,2))
    result=dict(train_visible_negative=int(normal.sum()),val_images=len(s),
                val_image_ap=float(average_precision_score(y,s)),
                normal_max_median=float(np.median(s[y==0])),
                shifted_normal_max_median=float(np.median(t[y==0])))
    peak=np.where(y==1)[0][0]
    x=d["image"][dev][peak]
    hot=cv2.resize(fields[peak],x.shape[::-1])
    color=cv2.applyColorMap(cv2.normalize(hot,None,0,255,cv2.NORM_MINMAX).astype("uint8"),cv2.COLORMAP_TURBO)
    cv2.imwrite(str(OUT/(name+"-map.png")),np.hstack([cv2.cvtColor(x,cv2.COLOR_GRAY2BGR),color]))
    np.save(OUT/(name+"-grid.npy"),fields)
    save(name+".json",result)
    print(result)


if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("method",choices=["memory","gaussian"])
    run(p.parse_args().method)
