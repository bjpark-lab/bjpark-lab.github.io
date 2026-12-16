"""40–42. CPU or CUDA measurement and fixed-shape ONNX parity checks."""
import argparse
from time import perf_counter
import numpy as np
import torch
from torch.profiler import profile, ProfilerActivity
from surface import OUT, save
from masks import TinyUNet


def run(args):
    torch.manual_seed(73)
    torch.set_num_threads(2)
    gpu=args.device=="cuda"
    if gpu and not torch.cuda.is_available():
        raise RuntimeError("CUDA device unavailable. Run with --device cpu to measure FP32.")
    net=TinyUNet().eval()
    if args.trained:
        net.load_state_dict(torch.load(OUT/"unet.pt",map_location="cpu",weights_only=True))
    net.to(args.device)
    x=torch.randn(1,1,384,160,device=args.device)
    def sync():
        if gpu: torch.cuda.synchronize()
    @torch.inference_mode()
    def bench(b,half):
        batch=x.repeat(b,1,1,1)
        ref=net(batch)
        with torch.autocast(args.device,dtype=torch.float16,enabled=half):
            for _ in range(4): net(batch)
            sync()
            if gpu: torch.cuda.reset_peak_memory_stats()
            samples=[]
            for _ in range(30):
                start=perf_counter()
                out=net(batch)
                sync()
                samples.append((perf_counter()-start)*1e3)
        return dict(batch=b,precision="amp-fp16" if half else "fp32",p50_batch_ms=float(np.median(samples)),
                    p95_batch_ms=float(np.percentile(samples,95)),images_sec=1000*b/float(np.mean(samples)),
                    max_abs=float((out.float()-ref).abs().max()),
                    peak_allocated_mib=torch.cuda.max_memory_allocated()/2**20 if gpu else None)
    if args.action=="profile":
        activities=[ProfilerActivity.CPU]+([ProfilerActivity.CUDA] if gpu else [])
        with torch.inference_mode():
            net(x)
            with profile(activities=activities,record_shapes=True,profile_memory=True) as p:
                for _ in range(4): net(x)
                sync()
        p.export_chrome_trace(str(OUT/"trace.json"))
        print(p.key_averages().table(sort_by="self_cuda_time_total" if gpu else "self_cpu_time_total",row_limit=8))
        result=bench(1,False)
    elif args.action=="batch":
        result=[bench(b,fp) for b in (1,4) for fp in ([False,True] if gpu else [False])]
        if not gpu: print("CPU FP32 only. GPU values are not estimated.")
    else:
        import onnx
        import onnxruntime as ort
        net=net.cpu()
        x=x.cpu()
        path=OUT/"tiny.onnx"
        torch.onnx.export(net,x,str(path),opset_version=17,dynamo=False,
                          input_names=["frame"],output_names=["logits"])
        onnx.checker.check_model(onnx.load(str(path)))
        settings=ort.SessionOptions()
        settings.intra_op_num_threads=2
        engine=ort.InferenceSession(str(path),settings,providers=["CPUExecutionProvider"])
        result=[]
        with torch.no_grad():
            for a in [x,torch.zeros_like(x),torch.ones_like(x)]:
                ref=net(a).numpy()
                other=engine.run(None,{"frame":a.numpy()})[0]
                np.testing.assert_allclose(ref,other,atol=1e-4,rtol=1e-4)
                result.append(dict(max_abs=float(abs(ref-other).max()),
                                   sign_flips=int(((ref>0)!=(other>0)).sum())))
    save(args.action+".json",dict(device="cpu" if args.action=="onnx" else args.device,
                               trained=args.trained,result=result))
    print(result)


if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("action",choices=["profile","batch","onnx"])
    parser.add_argument("--device",choices=["cpu","cuda"],default="cpu")
    parser.add_argument("--trained",action="store_true",help="use the weights from lesson 43")
    run(parser.parse_args())
