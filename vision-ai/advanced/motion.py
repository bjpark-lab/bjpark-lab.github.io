"""47–48. Single-axis motion, missing frames and delayed status. Offline replay only."""
import argparse
import numpy as np
from surface import csvfile, save

DT=.1
TIMES=list(range(0,1601,100))
NAMES=["normal","stuck","glare","gap","late","sensor_fault"]


def trajectory(q=16.,r=4.):
    rng=np.random.default_rng(73)
    F=np.array([[1.,DT],[0.,1.]])
    G=np.array([DT*DT/2,DT])
    H=np.array([1.,0.])
    x=np.array([18.,0.])
    P=np.diag([9.,900.])
    rows=[]
    for i,t in enumerate(TIMES):
        true=18+60*min(t,900)/1000
        if i:
            x=F@x
            P=F@P@F.T+q*np.outer(G,G)
        prior=float(x[0])
        z=true+rng.normal(0,2.)
        if t==1200: z+=45
        if t in [500,600,700]: z=None
        S=H@P@H+r
        innovation=None if z is None else float(z-H@x)
        used=z is not None and abs(innovation)<=3*np.sqrt(S)
        if used:
            K=P@H/S
            x=x+K*innovation
            A=np.eye(2)-np.outer(K,H)
            P=A@P@A.T+r*np.outer(K,K)
        rows.append(dict(ms=t,truth=float(true),measurement=z,prior=prior,accepted=bool(used),
                         x=float(x[0]),velocity=float(x[1]),sigma=float(np.sqrt(P[0,0]))))
    return rows


def fixtures():
    cases=[]
    for name in NAMES:
        stuck=name in ("stuck","gap","late","sensor_fault")
        arrival=1300 if name=="late" else 850
        score=[.93 if t<800 or stuck or (name=="glare" and 900<=t<=1100) else .08 for t in TIMES]
        if name=="gap":
            score=[None if 800<=t<=1300 else v for t,v in zip(TIMES,score)]
        # A separate simulated presence sensor. Its reading is available immediately here.
        contact=[int(t<800 or (stuck and name!="sensor_fault")) for t in TIMES]
        cases.append(dict(name=name,stuck=stuck,arrival=arrival,score=score,contact=contact))
    return cases


def replay(case,k,mode,extra_ms=0):
    run=0
    for t,v,c in zip(TIMES,case["score"],case["contact"]):
        known=t>=case["arrival"]+extra_ms and t>=800
        hit=(v is not None and v>=.8 and (mode=="vision" or known)
             and (mode!="fusion" or bool(c)))
        run=run+1 if hit else 0
        if run==k:
            if t<800 or not case["stuck"]: return t,"false"
            return t,"timely" if t<=1200 else "late"
    return None,"miss" if case["stuck"] else "quiet"


def main(a):
    if a.lesson==47:
        rows=trajectory(a.q,a.r)
        csvfile("track.csv",rows)
        for row in rows:
            print(row["ms"],round(row["x"],2),round(row["sigma"],2),row["accepted"])
        save("track.json",rows)
    else:
        cases=fixtures()
        rows=[]
        for case in cases:
            row=dict(case=case["name"])
            for mode in ["vision","gated","fusion"]:
                ms,status=replay(case,a.k,mode,a.extra_ms)
                row[mode]=status
                row[mode+"_ms"]=ms
            rows.append(row)
            print(row)
        csvfile("policy.csv",rows)
        save("motion.json",cases)


if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("lesson",choices=[47,48],type=int)
    p.add_argument("--q",type=float,default=16.)
    p.add_argument("--r",type=float,default=4.)
    p.add_argument("--k",choices=range(1,5),type=int,default=2)
    p.add_argument("--extra-ms",type=int,default=0)
    a=p.parse_args()
    if a.q<0 or a.r<=0 or a.extra_ms<0: p.error("q and extra-ms must be nonnegative, r must be positive")
    main(a)
