"""Optional pieces for a mosque: mihrab, minbar, book stand, ablution room. Use: from mosque import *"""
from scene import *
def mihrab(u,f,x,y):
    """qibla wall inner face at y"""
    Z=f*FH; W,HH=2.5,3.38; aw,s,ap=1.46,1.62,2.78; yf=y-.2; org=(x,yf,Z)
    # looking toward +y, use eu=-x? plane frame eu=(-1,0,0), ev=up, eu x ev = (0,1,0)*? -> check sign with flip
    eu=(-1,0,0); ln=arch(aw,s,ap,12)
    loop=[(-W/2,0),(-aw/2,0),*ln,(aw/2,0),(W/2,0),(W/2,HH),(-W/2,HH)]
    n=np.cross(eu,(0,0,1)); big(u,'carved',[loop],org,eu,(0,0,1),2.2,(.28,.0),flip=n[1]>0)
    E=np.array((1.,0,0)) if np.cross((1,0,0),(0,0,1))[1]<0 else np.array((-1.,0,0))
    for sd in (-1,1): box(u,'oak',x+sd*(W/2+.03),y-.115,Z,.09,.23,HH)
    box(u,'oak',x,y-.12,Z+HH,W+.2,.25,.1); box(u,'walnut',x,y-.14,Z+HH+.1,W+.28,.28,.035)
    full=[(-aw/2,0),*ln,(aw/2,0)]
    ribbon(u,'oak',full,org,E,(0,0,1),.075,0,.035); ribbon(u,'brass',[(p[0]*1.115,p[1]+(.085 if p[1]>0 else 0)) for p in full],org,E,(0,0,1),.012,0,.02)
    # intrados + glowing edge
    yb=y+.1; 
    for a,b in zip(full,full[1:]):
        A=lambda p,yy:np.array((x+p[0],yy,Z+p[1]))
        for (y0,y1,m) in ((yf,yf+.12,'oak'),(yf+.12,yf+.15,'led'),(yf+.15,yb,'zellige')):
            Q=[A(a,y0),A(b,y0),A(b,y1),A(a,y1)]; c=np.array((x,yf,Z+1.3))
            if np.dot(np.cross(Q[1]-Q[0],Q[3]-Q[0]),c-Q[0])<0: Q=Q[::-1]
            quad(u,m,Q)
        mx=(a[0]+b[0])/2; mz=(a[1]+b[1])/2; L=math.hypot(a[0]-b[0],a[1]-b[1])
        k=max(1,int(L/.3))
        for i in range(k):
            t=(i+.5)/k; px=a[0]+(b[0]-a[0])*t; pz=a[1]+(b[1]-a[1])*t; point(u,(x+px*.93,yf+.17,Z+min(pz,ap-.08)),2.0*L/k,(1,.66,.32),.02)
            u.glow.append([x+px*.97,yf+.1,Z+pz,.34,.2])
    e0=(1,0,0); fl_=np.cross(e0,(0,0,1))[1]>0
    big(u,'zellige',[[(-aw/2,0),*ln,(aw/2,0)]],(x,yb,Z),e0,(0,0,1),2.,(0,0),flip=fl_)
    sign(u,'ayah',(x,yf-.006,Z+3.1),(-1,0),2.1,.27,back=False)
    spot(u,(x-.5,y-1.5,Z+3.45),(.12,1,-1.15),26,60,.8); spot(u,(x+.5,y-1.5,Z+3.45),(-.12,1,-1.15),26,60,.8)
    box(u,'carpet2',x,y-.02,Z,aw,.3,.012,skip='b')
    # microphone
    mx=x+.28; cyl(u,'dark',(mx,y-.55,Z),(mx,y-.55,Z+.02),.11,16); cyl(u,'dark',(mx,y-.55,Z),(mx,y-.55,Z+1.35),.009,8); cyl(u,'dark',(mx,y-.55,Z+1.35),(mx-.14,y-.62,Z+1.45),.007,6); lathe(u,'steel',(mx-.15,y-.625,Z+1.455),[(0,-.03),(.022,-.02),(.024,.02),(0,.034)],10)
    col(f,x-W/2,y-.25,x-aw/2,y); col(f,x+aw/2,y-.25,x+W/2,y); col(f,mx-.1,y-.65,mx+.1,y-.45)
def minbar(u,f,x,y):
    Z=f*FH; w=.82; D=1.45; st=[(0,.28,.2),(.28,.56,.4),(.56,D,.6)]
    for a,b,h in st: box(u,'oak',x,y-D+(a+b)/2,Z,w-.08,b-a,h,skip='b'); box(u,'walnut',x,y-D+(a+b)/2-.01,Z+h,w-.07,b-a+.02,.028)
    for s in (-1,1):
        X=x+s*w/2; pf=[(-D,0),(0,0),(0,1.5),(-.82,1.5),(-D,.95)]
        for q in (-1,1):
            n=np.cross((0,1,0),(0,0,1)); big(u,'carved',[pf],(X+q*.022,y,Z),(0,1,0),(0,0,1),2.,(0,0),flip=(n[0]>0)!=(q>0))
        for p,k in zip(pf,pf[1:]+pf[:1]):
            if p[1]==0 and k[1]==0: continue
            a=np.array((X,y+p[0],Z+p[1])); b=np.array((X,y+k[0],Z+k[1])); t=nrm(b-a); obox(u,'oak',(a+b)/2,t,(1,0,0),np.cross(t,(1,0,0)),np.linalg.norm(b-a)+.06,.075,.06)
        lathe(u,'brass',(X,y-D,Z+.98),[(0,0),(.03,.0),(.02,.03),(.04,.07),(.025,.11),(0,.14)],12)
    box(u,'oak',x,y-.03,Z+.6,w,.06,1.15); 
    P=[(x-w/2+.06,y-.063,Z+.75),(x+w/2-.06,y-.063,Z+.75),(x+w/2-.06,y-.063,Z+1.7),(x-w/2+.06,y-.063,Z+1.7)]; N=np.cross(np.subtract(P[1],P[0]),np.subtract(P[3],P[0])); t=TS['carved']; uv=[(0,0),(.7/t,0),(.7/t,.95/t),(0,.95/t)]
    if N[1]>0: P=P[::-1]; uv=uv[::-1]
    quad(u,'carved',P,uv); box(u,'green_cush',x,y-.3,Z+.628,w-.12,.42,.07)
    col(f,x-w/2-.04,y-D-.05,x+w/2+.04,y)
def rihal(u,f,x,y,ang=0):
    Z=f*FH; dx,dy=math.cos(ang),math.sin(ang); nx,ny=-dy,dx
    for s in (-1,1):
        up=nrm((nx*s*.62,ny*s*.62,.8)); obox(u,'oak',np.array((x,y,Z+.17))+np.array((nx*s*.02,ny*s*.02,0)),(dx,dy,0),np.cross((dx,dy,0),up),up,.26,.014,.4)
    for s in (-1,1):
        al=nrm((nx*s*.8,ny*s*.8,.5)); obox(u,'paper',np.array((x,y,Z+.29))+al*.105,(dx,dy,0),al,np.cross((dx,dy,0),al),.27,.2,.018); obox(u,'book2',np.array((x,y,Z+.278))+al*.108,(dx,dy,0),al,np.cross((dx,dy,0),al),.285,.212,.006)
def wudu(u,f,x0,x1,y0,y1,flip):
    Z=f*FH; xs=x0+.07 if not flip else x1-.07; s=1 if not flip else -1
    ys=y0+2.35; ye=y1-.35
    box(u,'limestone',xs+s*.02,(ys+ye)/2,Z,.04,ye-ys,1.15); box(u,'limestone',xs+s*.16,(ys+ye)/2,Z,.24,ye-ys,.3); box(u,'limestone',xs+s*.6,(ys+ye)/2,Z,.06,ye-ys,.12); box(u,'walnut',xs+s*.06,(ys+ye)/2,Z+1.15,.14,ye-ys,.03)
    n=int((ye-ys)/.72); p=(ye-ys)/n
    for i in range(n):
        y=ys+(i+.5)*p; tap(u,xs+s*.04,y,Z+.78,(s,0)); lathe(u,'limestone',(xs+s*.98,y,Z),[(0,0),(.15,0),(.17,.04),(.17,.36),(.15,.4),(0,.4)],18)
    col(f,xs,ys,xs+s*.64,ye); col(f,xs+s*.82,ys,xs+s*1.14,ye)
    # cubicles
    n=2; w=(x1-x0-.14)/n; yc=y0+1.75
    for i in range(n+1):
        if 0<i<n: box(u,'lam',x0+.07+i*w,y0+.9,Z+.12,.03,1.66,1.95)
    for i in range(n):
        cx=x0+.07+(i+.5)*w; box(u,'lam',cx-w/2+.15,yc,Z+.12,.3,.03,1.95); box(u,'lam',cx+w/2-.15,yc,Z+.12,.3,.03,1.95); box(u,'oak',cx,yc,Z+.12,w-.62,.028,1.93); cyl(u,'brass',(cx+.25,yc+.014,Z+1.05),(cx+.25,yc+.06,Z+1.05),.022,10)
    box(u,'brass',(x0+x1)/2,yc,Z+2.06,x1-x0-.14,.035,.03); col(f,x0,y0,x1,yc+.04)
    # wash basin opposite
    xo=x1-.07 if not flip else x0+.07; s=-s; yb=y0+3.0
    box(u,'oak',xo+s*.24,yb,Z+.72,.48,1.5,.1); box(u,'floorslab',xo+s*.24,yb,Z+.82,.5,1.54,.03)
    for q in (-.38,.38):
        lathe(u,'ceramic',(xo+s*.26,yb+q,Z+.85),[(.1,0),(.17,.06),(.19,.11),(.175,.11),(.15,.06),(0,.02)],22); tap(u,xo+s*.0,yb+q,Z+1.04,(s,0)); 
    box(u,'mirror',xo+s*.012,yb,Z+1.2,.02,1.5,.85); box(u,'lit',xo+s*.02,yb,Z+2.08,.03,1.5,.02); u.lights.append(('area',(xo+s*.08,yb,Z+2.08),(s*.5,0,-1),14,(1,.9,.78),.05,1.5,.02))
    col(f,xo,yb-.77,xo+s*.5,yb+.77)
    for y in np.linspace(y0+.9,y1-.8,4): down(u,(x0+x1)/2,y,Z+3.0,22,(1,.9,.78),110)
