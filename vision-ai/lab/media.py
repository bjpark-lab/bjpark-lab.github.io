"""합성 클립 생성 또는 사용자가 준비한 로컬 영상 + 상대시각 로그 읽기."""
import argparse, json, shutil, subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
from PIL import Image
from detector import predict
from scene import WORK, read, save
from run import asof
import numpy as np

def decode(path,logs,cycle):
    out=WORK/"decoded"
    out.mkdir(exist_ok=True)
    cmd=["ffprobe","-v","error","-select_streams","v:0","-show_frames",
         "-show_entries","frame=best_effort_timestamp_time","-of","json",str(path)]
    frames=json.loads(subprocess.check_output(cmd))["frames"]
    times=[float(x["best_effort_timestamp_time"]) for x in frames]
    if not times:
        raise ValueError("no video frames")
    events=[e for e in read(logs) if e["cycle"]==cycle]
    if not events:
        raise ValueError("cycle missing from log")
    rows=[]
    with TemporaryDirectory() as tmp:
        subprocess.run(["ffmpeg","-loglevel","error","-i",str(path),"-map","0:v:0",
                        "-vsync","0",f"{tmp}/%06d.png"],check=True)
        images=sorted(Path(tmp).glob("*.png"))
        if len(images)!=len(times):
            raise ValueError("PTS and decoded count differ")
        w=np.load(WORK/"detector.npz",allow_pickle=False)["w"]
        for i,(p,t) in enumerate(zip(images,times)):
            ms=round(1000*(t-times[0]))
            with Image.open(p) as im:
                rgb=im.convert("RGB")
            dst=out/p.name
            rgb.save(dst)
            row=dict(frame=i,ts=ms,state=asof(events,ms),cycle=cycle,file=str(dst.relative_to(WORK)))
            if rgb.size==(160,96):
                row.update(predict(rgb,w))
            rows.append(row)
    save(out/"aligned.jsonl",rows)
    print(json.dumps(rows[:8],indent=2))
    return rows

if __name__=="__main__":
    cli=argparse.ArgumentParser()
    cli.add_argument("--video",type=Path)
    cli.add_argument("--events",type=Path,default=WORK/"events.jsonl")
    cli.add_argument("--cycle",default="A16")
    a=cli.parse_args()
    if not all(shutil.which(x) for x in ["ffmpeg","ffprobe"]):
        cli.error("install FFmpeg and ffprobe first")
    video=a.video
    if video is None:
        video=WORK/"example.mp4"
        if a.cycle!="A16":
            cli.error("sample video uses cycle A16")
        subprocess.run(["ffmpeg","-loglevel","error","-y","-framerate","4","-i",
                       str(WORK/"data/images/val/A16_%d.jpg"),"-c:v","mpeg4","-q:v","3",
                       "-pix_fmt","yuv420p",str(video)],check=True)
    decode(video.resolve(),a.events,a.cycle)
