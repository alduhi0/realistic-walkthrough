"""Geometric star pattern (Hankin method on a 4.8.8 tiling), used by tex.py and for carved doors and screens."""
import numpy as np, math
PH=math.radians(30)
def cell_segments(phi=PH, ext=True):
    """Hankin star pattern on the 4.8.8 tiling, unit cell [0,1]^2. returns [(x,y,X,Y)]"""
    out=[]; s,c=math.sin(phi),math.cos(phi)
    def poly(cx,cy,ap,n,rot,half):
        for k in range(n):
            a=rot+2*math.pi*k/n
            T=math.tan(half); t=ap*T/(s+T*c)
            for sg in (1,-1):
                lx,ly=ap-t*c, sg*t*s
                f=lambda x,y:(cx+x*math.cos(a)-y*math.sin(a), cy+x*math.sin(a)+y*math.cos(a))
                out.append((*f(ap,0),*f(lx,ly)))
    poly(.5,.5,.5,8,0,math.radians(45 if ext else 22.5))
    ap=math.sqrt(.5)-.5
    for X in (0,1):
        for Y in (0,1): poly(X,Y,ap,4,math.pi/4,math.radians(45))
    return out
def grid_segments(x0,y0,x1,y1,cell,ox=0,oy=0,**k):
    base=cell_segments(**k); res=set()
    for i in range(math.floor((x0-ox)/cell)-1,math.ceil((x1-ox)/cell)+1):
        for j in range(math.floor((y0-oy)/cell)-1,math.ceil((y1-oy)/cell)+1):
            for s in base:
                q=[ox+(i+s[0])*cell,oy+(j+s[1])*cell,ox+(i+s[2])*cell,oy+(j+s[3])*cell]
                a=(round(q[0],4),round(q[1],4)); b=(round(q[2],4),round(q[3],4))
                if a>b:a,b=b,a
                res.add((a,b))
    return [(*a,*b) for a,b in sorted(res)]
def line_dist(W,H,segs,sx=1.,sy=1.):
    """distance (in unit of seg coords) image; domain [0,sx]x[0,sy]"""
    x=(np.arange(W,dtype=np.float32)+.5)/W*sx; y=(np.arange(H,dtype=np.float32)+.5)/H*sy
    d=np.full((H,W),9.,np.float32)
    for (a,b,c,e) in segs:
        m=.3*max(sx,sy)/2
        i0,i1=np.searchsorted(x,[min(a,c)-m,max(a,c)+m]); j0,j1=np.searchsorted(y,[min(b,e)-m,max(b,e)+m])
        if i0>=i1 or j0>=j1: continue
        X=x[i0:i1][None]; Y=y[j0:j1][:,None]
        dx,dy=c-a,e-b; t=np.clip(((X-a)*dx+(Y-b)*dy)/(dx*dx+dy*dy+1e-12),0,1)
        r=np.hypot(X-a-t*dx,Y-b-t*dy); v=d[j0:j1,i0:i1]; np.minimum(v,r,out=v)
    return d
