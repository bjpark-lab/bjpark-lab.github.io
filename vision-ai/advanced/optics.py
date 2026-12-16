"""25–28. Inspect a known synthetic frame in the original coordinate system."""
import argparse
import cv2 as cv
import numpy as np
from surface import OUT, ROOT, save


def project(box, width, height, side):
    scale=min(side/width,side/height)
    rw,rh=round(width*scale),round(height*scale)
    dx,dy=(side-rw)//2,(side-rh)//2
    gain=np.array([rw/width,rh/height]*2)
    offset=np.array([dx,dy]*2)
    new=np.asarray(box)*gain+offset
    restored=(new-offset)/gain
    return new,restored,(rw,rh,dx,dy)


def run(n):
    image=cv.imread(str(ROOT/"work/data/images/val/A16_4.jpg"))
    if image is None:
        raise FileNotFoundError("Run python lab/run.py all first.")
    h,w=image.shape[:2]
    gray=cv.cvtColor(image,cv.COLOR_BGR2GRAY)
    hsv=cv.cvtColor(image,cv.COLOR_BGR2HSV)
    if n==25:
        y,x=np.unravel_index(int(hsv[:,:,1].argmax()),gray.shape)
        rgb=cv.cvtColor(image,cv.COLOR_BGR2RGB)
        assert np.array_equal(rgb[y,x],image[y,x,::-1])
        dim=np.rint(image*.65).astype("uint8")
        result=dict(x=int(x),y=int(y),bgr=image[y,x].tolist(),rgb=rgb[y,x].tolist(),
                    hsv=hsv[y,x].tolist(),dim_hsv=cv.cvtColor(dim,cv.COLOR_BGR2HSV)[y,x].tolist())
        strip=np.hstack([image,rgb,dim]) # Centre intentionally misinterprets RGB as BGR.
    elif n==26:
        a=gray.copy()
        a[22:74,75]=240
        panels=[]
        values=[]
        for k in (1,3,7,15):
            g=cv.GaussianBlur(a,(k,k),0)
            edge=cv.Canny(g,40,100)
            panels.append(np.vstack([g,edge]))
            values.append(dict(kernel=k,contrast=int(g[48,75])-int(g[48,71]),
                               edge_pixels=int((edge>0).sum())))
        strip=np.hstack(panels)
        result=values
    elif n==27:
        mask=np.zeros((96,160),np.uint8)
        mask[25:73,40:120]=255
        mask[45:47,:]=0
        mask[12:14,130:132]=255
        mask[26:72,19]=255
        def stats(m):
            n,_,attr,_=cv.connectedComponentsWithStats(m,connectivity=8)
            return dict(components=n-1,areas=sorted(attr[1:,4].tolist()))
        panels=[mask]
        result={"raw":stats(mask)}
        for op,name in [(cv.MORPH_OPEN,"open"),(cv.MORPH_CLOSE,"close")]:
            m=cv.morphologyEx(mask,op,np.ones((3,3),np.uint8))
            panels.append(m)
            result[name]=stats(m)
        strip=np.hstack(panels)
    else:
        b=np.array([93.,34.,121.,62.])
        dst,orig,(rw,rh,dx,dy)=project(b,w,h,224)
        assert np.allclose(b,orig)
        strip=np.full((224,224,3),114,np.uint8)
        strip[dy:dy+rh,dx:dx+rw]=cv.resize(image,(rw,rh))
        v=np.rint(dst).astype(int)
        cv.rectangle(strip,tuple(v[:2].tolist()),tuple(v[2:].tolist()),(0,240,255),1)
        result=dict(resized=[rw,rh],padding=[dx,dy],network=dst.tolist(),restored=orig.tolist(),
                    bad_y=float(dst[1]/(rh/h)),max_abs=float(np.max(abs(b-orig))))
    assert cv.imwrite(str(OUT/f"lesson{n}.png"),strip)
    save(f"lesson{n}.json",result)
    print(result)


if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("lesson",type=int,choices=range(25,29))
    run(p.parse_args().lesson)
