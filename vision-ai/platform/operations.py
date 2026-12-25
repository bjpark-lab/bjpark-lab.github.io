"""73–80. Offline triage, per-tenant admission and simulated approvals. No equipment I/O."""
from collections import Counter,deque
import argparse
import json
from pathlib import Path
from load_lab import simulate,OUT
from pipeline import build,samples

def inventory():
    groups=[dict(id="A",requests=12,quota=6),dict(id="B",requests=4,quota=4)]
    burst=[v["id"] for v in groups for _ in range(v["requests"])]
    # One window, capacity 10. Rejected requests stay visible as backlog.
    fair=[]
    queue={g["id"]:deque([g["id"]]*min(g["quota"],g["requests"])) for g in groups}
    while any(queue.values()):
        for q in queue.values():
            if q: fair.append(q.popleft())
    return {"arrival":dict(Counter(burst)),"fifo":dict(Counter(burst[:10])),
            "reserved":dict(Counter(fair)),"backlog":len(burst)-len(fair)}


def incident(fault):
    cases={
        "normal":(True,False,False,"MONITOR"),
        "oom":(False,False,False,"RESTORE_SMALL_MODEL"),
        "lag":(True,True,False,"SEPARATE_REPLAY"),
        "camera":(True,False,True,"INSPECT_INPUT"),
        "missing":(True,True,True,"INSPECT_INPUT")}
    ready,stale,gap,expected=cases[fault]
    if not ready: action="RESTORE_SMALL_MODEL"
    elif gap: action="INSPECT_INPUT"
    elif stale: action="SEPARATE_REPLAY"
    else:action="MONITOR"
    assert action==expected
    return dict(case=fault,servable=ready,late=stale,gap=gap,
                quality="VALID" if action=="MONITOR" else "UNKNOWN",suggestion=action)


def fuse(known,visible,contact):
    if not known:return "WAIT_END"
    if visible is None:return "UNOBSERVED"
    if contact is None or visible!=contact:return "REVIEW"
    return "RESIDUAL" if visible else "CLEAR"


def evidence(event_id):
    records={"S01":(True,True,True),"S02":(True,True,False),"S03":(True,None,True),
             "S04":(False,True,True),"S05":(True,False,False)}
    if event_id not in records:raise ValueError("unknown synthetic event")
    values=records[event_id]
    return dict(event=event_id,end_known=values[0],visible=values[1],
                contact=values[2],state=fuse(*values),revision=3,
                references=[event_id+"-frame",event_id+"-log"])


def review(event_id):
    facts=evidence(event_id)
    advice={"WAIT_END":"wait for timestamp","UNOBSERVED":"inspect camera",
            "REVIEW":"inspect disagreement","RESIDUAL":"request operator review",
            "CLEAR":"monitor"}[facts["state"]]
    return {"facts":facts,"suggestion":advice,"authority":"read-only"}


def approve(event_id,revision,age,person,ledger):
    # Branches only write to an in-memory training ledger.
    rec=evidence(event_id)
    if not person:return "WAIT_APPROVAL"
    if rec["state"]!="RESIDUAL":return "REVIEW_EVIDENCE"
    if revision!=rec["revision"] or not 0<=age<=30:return "EXPIRED"
    key=(event_id,revision)
    if key in ledger:return "DUPLICATE"
    ledger.add(key)
    return "SIMULATED_REVIEW_RECORDED"


def prometheus():
    # Static gauge snapshot. No per-frame labels.
    lines=[]
    for k in ("requests","late","p95_ms"):
        lines.append(f"# TYPE vision_replay_{k} gauge")
        for case,opts in [("spread",{}),("burst",{"burst":True})]:
            s,_=simulate(**opts)
            lines.append(f'vision_replay_{k}{{scenario="{case}"}} {s[k]}')
    return "\n".join(lines)+"\n"


def run(n):
    if n==73:
        return dict(visible_slots=2,requested_slots=3,placed=min(2,3),pending=max(0,3-2),
                    note="simulation, not a Kubernetes observation")
    if n==74:
        OUT.mkdir(parents=True,exist_ok=True)
        text=prometheus()
        (OUT/"snapshot.prom").write_text(text)
        return text
    if n==75:return inventory()
    if n==76:return [incident(f) for f in ("normal","oom","lag","camera","missing")]
    if n==77:return [evidence(f"S0{i}") for i in range(1,6)]
    if n==78:return [review(f"S0{i}") for i in range(1,6)]
    if n==79:
        ledger=set()
        return [approve(*a,ledger) for a in [
            ("S01",3,5,False),("S02",3,5,True),("S01",2,5,True),
            ("S01",3,31,True),("S01",3,5,True),("S01",3,5,True)]]
    if n==80:
        report={"simulation_only":True,"spread":simulate()[0],"burst":simulate(burst=True)[0],
                "training":build(samples()),"tenants":inventory(),"approvals":run(79)}
        OUT.mkdir(parents=True,exist_ok=True)
        (OUT/"review.json").write_text(json.dumps(report,indent=2))
        return report
    raise ValueError(n)


if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("lesson",type=int,choices=range(73,81))
    x=run(p.parse_args().lesson)
    print(x if isinstance(x,str) else json.dumps(x,indent=2))
