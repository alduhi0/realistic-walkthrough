"""Draws every ready texture by code (colour and normal map) into web/tex. Run with: node build.js textures"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy,numpy as np,math
from pat import *
D=os.path.dirname(os.path.abspath(__file__))+'/../web/tex/'
rng=np.random.default_rng(7)
def noise(n,beta=2.,ax=1.,ay=1.,lo=0,hi=1e9,m=None):
    m=m or n
    fy=np.fft.fftfreq(m)[:,None]*m*ay; fx=np.fft.rfftfreq(n)[None]*n*ax
    f=np.hypot(fx,fy); f[0,0]=1; a=f**(-beta/2); a[(f<lo)|(f>hi)]=0; a[0,0]=0
    z=np.fft.irfft2(a*np.exp(2j*np.pi*rng.random(a.shape)),s=(m,n)); return (z/z.std()).astype(np.float32)
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def hexc(h): return np.array([int(h[i:i+2],16)/255 for i in (0,2,4)],np.float32)
def mix(a,b,t): 
    t=t[...,None]; return a*(1-t)+b*t
def save(name,a,q=88):
    a=np.clip(a,0,1); H,W=a.shape[:2]
    im=bpy.data.images.new(name,W,H,alpha=False); im.colorspace_settings.name='Non-Color'
    px=np.ones((H,W,4),np.float32); px[...,:3]=a[::-1] if False else a; im.pixels.foreach_set(px.ravel())
    s=bpy.context.scene; s.view_settings.view_transform='Raw'; s.render.image_settings.file_format='WEBP'; s.render.image_settings.quality=q; s.render.image_settings.color_mode='RGB'
    im.save_render(D+name+'.webp',scene=s); bpy.data.images.remove(im)
def normal(name,h,strength,q=90):
    # h height in px-units; v axis up
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*.5*strength; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*.5*strength
    l=np.sqrt(dx*dx+dy*dy+1); save(name+'_n',np.stack([-dx/l,-dy/l,1/l],-1)*.5+.5,q)
only=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else None
def want(n): return not only or n in only
N=1024
v,u=np.mgrid[0:N,0:N].astype(np.float32)/N
if want('carpet'):
    base=hexc('0f4f50'); n1=noise(N,1.6,hi=60); n2=noise(N,.35,lo=90); 
    col=np.broadcast_to(base,(N,N,3))*(1+.085*n1+.11*n2)[...,None]
    d=line_dist(N,N,grid_segments(0,0,4,4,1),4,4)
    col=mix(col,hexc('1f6a66')*(1+.1*n2[...,None]),.5*(1-ss(.02,.045,d)))
    # woven band v in [0,.125]
    bw=.125; inb=1-ss(bw,bw+.002,v)
    bd=mix(np.broadcast_to(hexc('0a3338'),(N,N,3)),hexc('0c3d42'),np.full((N,N),.5,np.float32))
    segs=grid_segments(0,-1,8,2,1); dd=line_dist(N,N,segs,8,8)
    gold=hexc('c6a063'); iv=hexc('e9dcc0')
    bd=mix(bd,gold,1-ss(.035,.06,dd)); 
    cx=(u*8)%1-.5; cy=(v*8)-.5; r=np.hypot(cx,cy); bd=mix(bd,iv,1-ss(.07,.095,r))
    col=mix(col,bd*(1+.12*n2[...,None]),inb)
    for c0,w,c in ((.004,.0028,gold),(.0115,.0014,iv),(bw-.011,.0014,iv),(bw-.003,.0028,gold)):
        col=mix(col,c*(1+.12*n2[...,None]),1-ss(w,w+.0012,np.abs(v-c0)))
    save('carpet',col); tuft=noise(N,.3,lo=70); normal('carpet',tuft*.8+noise(N,2.2,hi=30)*2,.55,82)
if want('plaster'):
    n=noise(N,2.3); save('plaster',np.array([.93,.885,.81],np.float32)*(1+.016*n+.008*noise(N,.6,lo=80))[...,None],85)
    normal('plaster',noise(N,2.0,lo=5)*2.0+noise(N,.6,lo=120)*.25,.38,82)
def oaktex(n=N):
    # grain along u. 8 planks across v
    pl=np.floor(v*8); off=rng.random(8)[pl.astype(int)]; w=noise(n,3.0,ax=5,ay=1)
    rings=(v*8%1)*2.3+off*9+.32*w+.05*noise(n,2.2,ax=9,ay=1)
    g=.5+.5*np.sin(rings*2*np.pi*2.2); g=g**1.6
    fib=noise(n,.9,ax=26,ay=1,lo=25); pore=np.clip(noise(n,.5,ax=34,ay=1,lo=60)-1.15,0,2)
    tone=(rng.random(8)-.5)[pl.astype(int)]
    c=mix(np.broadcast_to(hexc('b57f4c'),(n,n,3)),hexc('8f5c31'),np.clip(g*.62+.1*fib,0,1))
    c=c*(1+.13*tone+.05*fib-.2*pore)[...,None]
    e=np.abs((v*8%1)-.5)
    return c,e,fib,pore,g
if want('oak'):
    c,e,fib,pore,g=oaktex(); save('oak',c); normal('oak',fib*.35-pore*.9-g*.4,.5,85)
if want('carved'):
    c,_,fib,_,_=oaktex(); d=line_dist(N,N,grid_segments(0,0,2,2,1),2,2)
    h=1-ss(.034,.052,d); groove=ss(.0,.014,d)  # strap with centre groove
    ao=.42+.58*ss(.0,.14,np.where(h>.5,.14,d-.04)*1.0)
    leaf=.5+.5*np.cos(d*90)
    col=c*(np.where(h>.5,1.08,ao*(.78+.14*leaf)))[...,None]*(.75+.25*groove)[...,None]
    save('carved',col); normal('carved',h*15+(1-h)*leaf*2.5+groove*h*3+fib*.2,.42)
if want('zellige'):
    d=line_dist(N,N,grid_segments(0,0,2,2,1),2,2); n=noise(N,2,hi=50)
    # color per region using coarse cell id
    cx=(u*2)%1-.5; cy=(v*2)%1-.5; r=np.hypot(cx,cy); r2=np.hypot(np.abs(cx)-.5,np.abs(cy)-.5)
    col=np.broadcast_to(hexc('1d6f70'),(N,N,3)).copy(); col=mix(col,hexc('2f8f88'),1-ss(.17,.18,r)); col=mix(col,hexc('0f4a55'),1-ss(.12,.13,r2))
    col=col*(1+.13*n+.05*noise(N,1))[...,None]; line=1-ss(.012,.02,d)
    col=mix(col,hexc('cfa765'),line); save('zellige',col); normal('zellige',ss(.012,.05,d)*5+noise(N,2.4,lo=4,hi=60)*.9+line*3,.5)
    save('zellige_m',np.repeat(line[...,None],3,2),80)
if want('ceil'):
    M=512; vv,uu=np.mgrid[0:M,0:M].astype(np.float32)/M; k=24
    r=np.hypot((uu*k)%1-.5,(vv*k)%1-.5); h=ss(.14,.2,r); save('ceil',np.array([.94,.915,.87],np.float32)*(1-.30*(1-h)+.01*noise(M,1.5))[...,None],88); normal('ceil',h*2,.5)
def blocks(nx,ny,j,bond=.5):
    y=v*ny; row=np.floor(y); x=u*nx+bond*(row%2); col=np.floor(x)%nx
    ex=np.minimum(x%1,1-x%1)/nx; ey=np.minimum(y%1,1-y%1)/ny
    return row.astype(int),col.astype(int),ex,ey
if want('limestone'): # tile 2.4 x 2.4 m
    r,c,ex,ey=blocks(2,4,0); t=rng.random((4,2))[r,c]; jt=np.minimum(ex,ey); J=1-ss(.0011,.0024,jt)
    n=noise(N,1.9); st=noise(N,1.5,ax=.3,ay=2.5,lo=2)
    col=mix(np.broadcast_to(hexc('d8c6a4'),(N,N,3)),hexc('c5b08b'),t)*(1+.035*n+.028*st)[...,None]
    pits=np.clip(noise(N,.8,ax=.5,lo=40)-1.7,0,1); col=col*(1-.25*pits-.4*J)[...,None]; save('limestone',col); normal('limestone',-J*4-pits*2+n*.4,.5)
if want('floor'): # 1.2x1.2 m, 2 tiles
    r,c,ex,ey=blocks(1,2,0,.5); t=rng.random((2,1))[r,c]; J=1-ss(.0008,.0016,np.minimum(ex,ey)); vein=1-np.abs(noise(N,2.4,ax=1.6))*1.1; vein=np.clip(vein,0,1)**5
    col=hexc('cbbda6')*(1+.05*(t-.5)+.028*noise(N,1.6)+.018*noise(N,.4,lo=100))[...,None]; col=mix(col,hexc('b39f80'),vein*.32)*(1-.38*J)[...,None]; save('floor',col); normal('floor',-J*3+noise(N,1.8,lo=10)*.15,.4)
if want('wet'): # 0.8 m, 8x8 glazed tiles
    r,c,ex,ey=blocks(8,8,0,0.); t=rng.random((8,8))[r,c]; J=1-ss(.0022,.004,np.minimum(ex,ey))
    col=mix(np.broadcast_to(hexc('cfe0da'),(N,N,3)),hexc('a9cdc4'),t)*(1+.03*noise(N,2))[...,None]; col=mix(col,hexc('d9d4c8')*.92,J); save('wet',col)
    tx=rng.normal(size=(8,8,2))[r,c]; normal('wet',-J*5+ (u*8%1)*tx[...,0]*1.3*(1-J)+(v*8%1)*tx[...,1]*1.3*(1-J)+noise(N,2.6,lo=4,hi=40)*.8,.5)
if want('paving'): # 1.2 m, 4 x 4 slabs
    r,c,ex,ey=blocks(4,4,0); t=rng.random((4,4))[r,c]; J=1-ss(.003,.006,np.minimum(ex,ey)); n=noise(N,.7,lo=20)
    col=hexc('8e8a82')*(1+.16*(t-.5)+.075*n+.05*noise(N,2))[...,None]*(1-.55*J)[...,None]; save('paving',col); normal('paving',-J*7+n*.6,.6)
if want('asphalt'):
    n=noise(N,.3,lo=60); col=hexc('45454a')*(1+.17*n+.06*noise(N,2.2))[...,None]; save('asphalt',col); normal('asphalt',n*1.1,.6,80)
if want('brick'): # 1.0 x 1.0: 4 x 13
    r,c,ex,ey=blocks(4,14,0); t=rng.random((14,4))[r,c]; t2=rng.random((14,4))[r,c]; J=1-ss(.0045,.008,np.minimum(ex,ey)); n=noise(N,1.2)
    col=mix(np.broadcast_to(hexc('8a4433'),(N,N,3)),hexc('5f3029'),t)*(1+.1*n+.12*(t2-.5))[...,None]; col=mix(col,hexc('a59a8b')*(1+.06*n[...,None]),J); save('brick',col); normal('brick',-J*6+n*.7,.6)
if want('sky'):
    W,H=2048,512; el=(np.arange(H,dtype=np.float32)+.5)/H*math.pi/2; az=(np.arange(W,dtype=np.float32)+.5)/W*2*math.pi
    P=1024; cl=noise(P,2.6); cl2=noise(P,2.0,lo=6)
    r=1/(np.tan(np.maximum(el,.03))+.12); X=(np.cos(az)[None]*r[:,None]*.11)%1; Y=(np.sin(az)[None]*r[:,None]*.11)%1
    q=(cl+.35*cl2)[(Y*P).astype(int)%P,(X*P).astype(int)%P]; 
    e=(np.sin(el)**.55)[:,None]; col=mix(np.broadcast_to(hexc('dfe6e8'),(H,W,3)),hexc('5f93cc'),np.broadcast_to(e,(H,W)))
    m=ss(.15,1.5,q)*ss(0,.12,np.sin(el))[:,None]; col=mix(col,hexc('fbf7f0')*(1-.10*ss(.9,2.2,q))[...,None],m*.88); save('sky',col,90)
if want('leaf'):
    M=256; vv,uu=np.mgrid[0:M,0:M].astype(np.float32)/M*2-1
    out=np.zeros((M,M,3),np.float32)
    for k in range(9):
        cx,cy=rng.uniform(-.6,.6,2); a=rng.uniform(0,6.28); x=(uu-cx)*math.cos(a)+(vv-cy)*math.sin(a); y=-(uu-cx)*math.sin(a)+(vv-cy)*math.cos(a)
        ins=(np.abs(y)<.17*np.cos(np.clip(x/.36,-1,1)*math.pi/2))&(np.abs(x)<.36); g=rng.uniform(.5,1)
        out[ins]=[1,g*(.85),.0]
        out[ins&(np.abs(y)<.012)]=[1,g*1.1,0]
    save('leaf',out,90)
print('TEXDONE')
if want('relief'):
    d=line_dist(N,N,grid_segments(0,0,2,2,1),2,2); h=1-ss(.03,.05,d); n=noise(N,1.9)
    col=mix(np.broadcast_to(hexc('b59f7b'),(N,N,3)),hexc('d8c6a4'),np.where(h>.5,1.,.55*ss(0,.2,d)))*(1+.04*n)[...,None]; save('relief',col); normal('relief',h*14+n*.4,.4)
