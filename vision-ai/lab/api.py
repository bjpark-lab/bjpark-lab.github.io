"""CPU 가중치를 한 번 로드해 이미지 한 장의 상위 후보를 반환한다."""
from io import BytesIO
from fastapi import FastAPI, Request, HTTPException
from PIL import Image
import numpy as np
from scene import WORK, W, H, sha
from detector import predict

app=FastAPI(title="Vision Lab")
model=WORK/"detector.npz"
weights=np.load(model,allow_pickle=False)["w"]
version=sha(model)[:12]

@app.get("/live")
def live():
    return {"alive":True}

@app.get("/ready")
def ready():
    if weights.shape!=(109,) or not np.isfinite(weights).all():
        raise HTTPException(503,"invalid weights")
    return {"version":version,"size":[W,H]}

@app.post("/predict")
async def single(request:Request):
    chunks=bytearray()
    async for chunk in request.stream():
        if len(chunks)+len(chunk)>1000000:
            raise HTTPException(413,"image too large")
        chunks.extend(chunk)
    try:
        with Image.open(BytesIO(chunks),formats=["JPEG","PNG"]) as im:
            if im.size!=(W,H):
                raise ValueError()
            rgb=im.convert("RGB")
    except (OSError,ValueError,Image.DecompressionBombError):
        raise HTTPException(422,"send a 160x96 JPEG or PNG as raw bytes")
    return {"model":version,**predict(rgb,weights)}
