"""54–60. Discrete-event model of homogeneous GPUs. No device benchmark is implied."""
import argparse
import csv
import heapq
import json
import math
from collections import defaultdict, deque
from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / "work" / "platform"


def percentile(a, p):
    return sorted(a)[max(0, math.ceil(p*len(a))-1)] if a else None


def simulate(cameras=600, models=12, period=1000, gpus=2, batch=4, wait=8,
             base=3, per=1, deadline=80, burst=False, rounds=5):
    """Same camera issues one request each period. Cameras sharing a model may batch.
    FCFS by oldest unassigned request. A worker reserves the oldest model for at
    most 'wait' ms after its first arrival (an illustrative scheduling policy).
    """
    if min(cameras, models, period, gpus, batch, per, deadline, rounds) < 1 or min(wait,base)<0:
        raise ValueError("invalid scenario")
    queues = defaultdict(deque)
    for r in range(rounds):
        for i in range(cameras):
            arrival = r*period + (0 if burst else i*period//cameras)
            queues[i % models].append((arrival, i))
    heads = [(q[0][0],q[0][1],m) for m,q in queues.items()]
    heapq.heapify(heads)
    workers = [(0,i) for i in range(gpus)]
    rows, batches, last, intervals = [], 0, {}, []
    while heads:
        first, _, model = heapq.heappop(heads)
        free, device = heapq.heappop(workers)
        q = queues[model]
        # Dispatch early if the batch is already full.
        limit = first + wait
        if len(q) >= batch:
            limit = min(limit,q[batch-1][0])
        start = max(free,limit)
        items=[]
        while q and len(items)<batch and q[0][0]<=start:
            items.append(q.popleft())
        end = start + base + per*len(items)
        heapq.heappush(workers,(end,device))
        if q: heapq.heappush(heads,(*q[0],model))
        batches+=1
        for t,cam in items:
            rows.append(dict(camera=cam,model=model,arrival=t,device=device,batch=batches,
                             size=len(items),start=start,finish=end,latency=end-t,
                             late=int(end-t>deadline)))
    for r in sorted(rows,key=lambda r:r["finish"]):
        if r["late"]: continue
        c=r["camera"]
        if c in last: intervals.append(r["finish"]-last[c])
        last[c]=r["finish"]
    assert len(rows)==cameras*rounds
    return dict(requests=len(rows),batches=batches,mean_batch=len(rows)/batches,
                p95_ms=percentile([r["latency"] for r in rows],.95),
                late=sum(r["late"] for r in rows),timely_cameras=len(last),
                valid_gap_p95_ms=percentile(intervals,.95),
                eligible_gaps=len(intervals),last_finish_ms=max(t for t,_ in workers)),rows


def main():
    p=argparse.ArgumentParser(description=__doc__)
    for k,d in dict(cameras=600,models=12,period=1000,gpus=2,batch=4,wait=8,base=3,
                    per=1,deadline=80,rounds=5).items():
        p.add_argument("--"+k,type=int,default=d)
    p.add_argument("--burst",action="store_true")
    args=vars(p.parse_args())
    summary,rows=simulate(**args)
    OUT.mkdir(parents=True,exist_ok=True)
    report=dict(parameters=args,simulation=summary)
    (OUT/"load.json").write_text(json.dumps(report,indent=2)+"\n")
    with (OUT/"requests.csv").open("w",newline="") as f:
        w=csv.DictWriter(f,fieldnames=rows[0].keys())
        w.writeheader()
        w.writerows(sorted(rows,key=lambda r:(r["arrival"],r["camera"])))
    print(json.dumps(report,indent=2))


if __name__=="__main__":
    main()
