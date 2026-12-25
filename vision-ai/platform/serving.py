"""49–57. CPU, decoder and Triton labs. Uses only synthetic imagery and loopback."""
import argparse
import concurrent.futures as cf
from pathlib import Path
import json
import subprocess
import time
import urllib.request

ROOT=Path(__file__).resolve().parents[1]/"work/platform"
VIDEO=ROOT/"bars.mkv"


def device():
    import torch
    gpu=torch.cuda.is_available()
    d="cuda" if gpu else "cpu"
    torch.set_num_threads(2)
    x=torch.rand(512,512,device=d)
    def sync():
        if gpu:torch.cuda.synchronize()
    for _ in range(4):x@x
    sync()
    if gpu:torch.cuda.reset_peak_memory_stats()
    start=time.perf_counter()
    for _ in range(20):result=x@x
    submitted=time.perf_counter()
    sync()
    print("device",d,"submitted ms",round((submitted-start)*1000,2),
          "completed ms",round((time.perf_counter()-start)*1000,2),
          "peak allocated bytes",torch.cuda.max_memory_allocated() if gpu else "N/A")


def cpu_job(n):
    return sum((i*n)%97 for i in range(50000))


def wait_job(n):
    time.sleep(.012)
    return n


async def async_wait():
    import asyncio
    sem=asyncio.Semaphore(4)
    async def one(i):
        async with sem:
            await asyncio.sleep(.012)
            return i
    return await asyncio.gather(*(one(i) for i in range(24)))


def precision():
    import numpy as np
    values=np.array([-.012,-.001,0,.001,.012,.1,.91,2.8],dtype=np.float32)
    print("FP16 max error",float(abs(values-values.astype(np.float16).astype(np.float32)).max()))
    for high in [1.,3.]:
        scale=high/127
        result=np.clip(np.round(values/scale),-127,127)*scale
        print("range",high,"max error",float(abs(values-result).max()),
              "decision changes",int(((result>0)!=(values>0)).sum()))


def concurrency():
    for f in [cpu_job,wait_job]:
        for pool in [None,cf.ThreadPoolExecutor,cf.ProcessPoolExecutor]:
            start=time.perf_counter()
            if pool is None:out=list(map(f,range(24)))
            else:
                with pool(max_workers=4) as p:out=list(p.map(f,range(24)))
            print(f.__name__,pool.__name__ if pool else "serial",sum(out),
                  round((time.perf_counter()-start)*1000,2),"ms incl. startup")


    import asyncio
    start=time.perf_counter()
    print("wait_job asyncio",sum(asyncio.run(async_wait())),round((time.perf_counter()-start)*1000,2),"ms")


def video():
    subprocess.run(["ffmpeg","-loglevel","error","-y","-f","lavfi","-i",
         "testsrc2=size=320x180:rate=20","-t","3","-c:v","ffv1",str(VIDEO)],check=True)
    probe=subprocess.check_output(["ffprobe","-v","error","-select_streams","v:0",
        "-show_entries","frame=best_effort_timestamp_time","-of","json",str(VIDEO)])
    ts=[round(float(r["best_effort_timestamp_time"])*1000) for r in json.loads(probe)["frames"]]
    assert len(ts)==60 and ts[-1]==2950
    (ROOT/"pts.json").write_text(json.dumps(ts))
    print("frames",len(ts),"first ms",ts[:4],"last ms",ts[-1])


def decode():
    if not VIDEO.exists():video()
    for name,filters in [("all","null"),("roi","crop=160:90:80:44"),
                         ("sample+roi","fps=5,crop=160:90:80:44")]:
        start=time.perf_counter()
        raw=subprocess.check_output(["ffmpeg","-loglevel","error","-i",str(VIDEO),"-vf",filters,
                                "-pix_fmt","rgb24","-f","rawvideo","-"])
        print(name,len(raw),"bytes",round((time.perf_counter()-start)*1000,2),"ms")
    print("Sampling is downstream of the decoder in this example.")


def repo(batch,delay):
    import numpy as np
    import onnx
    import onnxruntime as ort
    import torch
    class Signal(torch.nn.Module):
        def __init__(self,k):
            super().__init__()
            self.k=k
        def forward(self,x):
            return x[:,self.k:self.k+1].mean((2,3))
    for k,name in enumerate(["red","green"]):
        path=ROOT/"repo"/name
        (path/"1").mkdir(parents=True,exist_ok=True)
        f=path/"1/model.onnx"
        model=Signal(k).eval()
        x=torch.linspace(0,1,3*32*32).reshape(1,3,32,32)
        torch.onnx.export(model,x,str(f),opset_version=17,dynamo=False,
            input_names=["FRAME"],output_names=["SCORE"],
            dynamic_axes={"FRAME":{0:"N"},"SCORE":{0:"N"}})
        onnx.checker.check_model(onnx.load(f))
        cfg=f'''name: "{name}"
platform: "onnxruntime_onnx"
max_batch_size: {batch}
input [{{name: "FRAME" data_type: TYPE_FP32 dims: [3, 32, 32]}}]
output [{{name: "SCORE" data_type: TYPE_FP32 dims: [1]}}]
instance_group [{{kind: KIND_CPU count: 1}}]
dynamic_batching {{ max_queue_delay_microseconds: {delay} }}
'''
        (path/"config.pbtxt").write_text(cfg)
        engine=ort.InferenceSession(str(f),providers=["CPUExecutionProvider"])
        for b in {1,batch}:
            inp=x.repeat(b,1,1,1)
            out=engine.run(None,{"FRAME":inp.numpy()})[0]
            np.testing.assert_allclose(out,model(inp).numpy(),atol=1e-5)
        print(name,"ORT batches",sorted({1,batch}),"checked",cfg)


def call(name):
    body={"inputs":[{"name":"FRAME","datatype":"FP32","shape":[1,3,32,32],
                     "data":[.25]*1024+[.75]*1024+[0.]*1024}]}
    url="http://127.0.0.1:8100/v2/models/"+name+"/infer"
    req=urllib.request.Request(url,json.dumps(body).encode(),{"Content-Type":"application/json"})
    t=time.perf_counter()
    with urllib.request.urlopen(req,timeout=10) as r: score=json.load(r)["outputs"][0]["data"][0]
    assert abs(score-{"red":.25,"green":.75}[name])<1e-5
    return (time.perf_counter()-t)*1e3


def triton():
    for name in ("red","green"):call(name)
    for names in (["red"]*40,["red","green"]*20):
        start=time.perf_counter()
        with cf.ThreadPoolExecutor(max_workers=8) as p:ms=sorted(p.map(call,names))
        print(sorted(set(names)),len(ms),"requests","p95 ms",round(ms[37],2),
              "req/s",round(len(ms)/(time.perf_counter()-start),2))


if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("action",choices=["device","concurrency","video","decode","repo","triton","precision"])
    p.add_argument("--batch",type=int,choices=[1,2,4,8,16],default=4)
    p.add_argument("--delay-us",type=int,default=2000)
    a=p.parse_args()
    if a.delay_us<0:p.error("non-negative delay required")
    ROOT.mkdir(parents=True,exist_ok=True)
    if a.action=="repo":repo(a.batch,a.delay_us)
    else:{"precision":precision,"device":device,"concurrency":concurrency,"video":video,"decode":decode,"triton":triton}[a.action]()
