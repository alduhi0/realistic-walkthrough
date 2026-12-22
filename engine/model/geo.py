"""Geometry kernel: Unit (one part), Room, wall(), and the shapes everything is made of. Plan coordinates: x right, y toward the street, h up, in metres."""
# geometry kernel. plan coords: x right, y toward street, h up
import math, os, json, numpy as np
from mathutils.geometry import tessellate_polygon
from mathutils import Vector
from pat import grid_segments
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONF=json.load(open(ROOT+'/project.json',encoding='utf8')); MATS=json.load(open(ROOT+'/materials.json',encoding='utf8'))
FH=float(CONF['floor_height']); LEVELS={int(k):v for k,v in CONF['levels'].items()}; UN={k:v['unit'] for k,v in LEVELS.items()}
TS={k:m['size'] for k,m in MATS.items() if m.get('size')}   # metres covered by one repeat of the picture
class Unit:
    def __init__(s,name): s.name=name; s.big=[]; s.props={}; s.dyn=[]; s.lights=[]; s.glow=[]; s.cur=None; s.facade=None
units={}
def unit(n):
    if n not in units: units[n]=Unit(n)
    return units[n]
def nrm(v): v=np.asarray(v,float); return v/np.linalg.norm(v)
# ---- lightmapped polygons
def big(u,mat,loops,org,eu,ev,dens=1.,uvo=(0,0),flip=False):
    """loops: [[(a,b)..],hole..] in plane coords; world=org+a*eu+b*ev ; normal = eu x ev (flip for opposite)"""
    org,eu,ev=[np.asarray(q,float) for q in (org,eu,ev)]
    pts=[p for l in loops for p in l]
    tr=tessellate_polygon([[Vector((p[0],p[1],0)) for p in l] for l in loops])
    A=np.array(pts,float); n=np.cross(eu,ev); n=n/np.linalg.norm(n)
    if flip: n=-n
    T=[]
    for a,b,c in tr:
        ar=(A[b]-A[a])[0]*(A[c]-A[a])[1]-(A[b]-A[a])[1]*(A[c]-A[a])[0]
        if abs(ar)<1e-9: continue
        if (ar>0)==flip: b,c=c,b
        T.append((a,b,c))
    lo=A.min(0); sz=A.max(0)-lo
    u.big.append(dict(mat=mat,P=org+A[:,:1]*eu+A[:,1:]*ev,n=n,T=T,uv=(A+np.array(uvo))/TS.get(mat,1.),lo=lo,sz=sz,A=A,dens=dens))
def rect(a,b,c,d): return [(a,b),(c,b),(c,d),(a,d)]
# horizontal polygons (plan coords x,y) : in (x,y,h) frame x × y = h up?  we use handed frame (x,h,y): see export
def floorpoly(u,mat,poly,h,dens=1.,up=True,uvo=(0,0),holes=()):
    big(u,mat,[poly,*holes],(0,0,h),(1,0,0),(0,1,0),dens,uvo,flip=not up)
# ---- vertex lit quads
def quad(u,mat,P,uv=None,n=None,uvk=None):
    P=[np.asarray(p,float) for p in P]
    N=np.cross(P[1]-P[0],P[-1]-P[0]); l=np.linalg.norm(N)
    if l<1e-12: return
    N=N/l
    if uv is None:
        t=TS.get(uvk or mat,1.); e=P[1]-P[0]; f=P[-1]-P[0]; a,b=np.linalg.norm(e),np.linalg.norm(f)
        o=(abs(P[0][0]*.37+P[0][1]*.71+P[0][2]*.13))%1
        w=[(o,o),(o+a/t,o),(o+a/t,o+b/t),(o,o+b/t)]
        if b>a and mat in('oak','walnut'): w=[(q,p) for p,q in w]
        uv=w[:len(P)]
    tgt=u.cur if u.cur is not None else u.props
    nl=[N]*len(P) if n is None else n; L_=tgt.setdefault(mat,[])
    if len(P)==4 and not mat.startswith('cv:') and mat not in('leaf','led','lit','glass','frost'):
        S_=2.2 if u.name=='S' else .75; a=max(np.linalg.norm(P[1]-P[0]),np.linalg.norm(P[2]-P[3])); b=max(np.linalg.norm(P[3]-P[0]),np.linalg.norm(P[2]-P[1])); na=max(1,math.ceil(a/S_-.25)); nb=max(1,math.ceil(b/S_-.25))
        if na*nb>1:
            bl=lambda V,s,t:(np.asarray(V[0])*(1-s)+np.asarray(V[1])*s)*(1-t)+(np.asarray(V[3])*(1-s)+np.asarray(V[2])*s)*t
            for i in range(na):
                for j in range(nb):
                    c=[(i/na,j/nb),((i+1)/na,j/nb),((i+1)/na,(j+1)/nb),(i/na,(j+1)/nb)]; L_.append(([bl(P,*q) for q in c],[tuple(bl(uv,*q)) for q in c],[bl(nl,*q) for q in c],N))
            return
    L_.append((P,uv,nl,N))
def obox(u,mat,c,ax,ay,az,w,d,h,skip=''):
    """box centred at c with axes"""
    c=np.asarray(c,float); X=nrm(ax)*w/2; Y=nrm(ay)*d/2; Z=nrm(az)*h/2
    f=lambda a,b,e:c+a*X+b*Y+e*Z
    F={'t':[f(-1,-1,1),f(1,-1,1),f(1,1,1),f(-1,1,1)],'b':[f(-1,1,-1),f(1,1,-1),f(1,-1,-1),f(-1,-1,-1)],
       'f':[f(1,1,-1),f(-1,1,-1),f(-1,1,1),f(1,1,1)],'k':[f(-1,-1,-1),f(1,-1,-1),f(1,-1,1),f(-1,-1,1)],
       'r':[f(1,-1,-1),f(1,1,-1),f(1,1,1),f(1,-1,1)],'l':[f(-1,1,-1),f(-1,-1,-1),f(-1,-1,1),f(-1,1,1)]}
    s=np.dot(np.cross(X,Y),Z)>0
    for k,q in F.items():
        if k in skip: continue
        quad(u,mat,q if s else q[::-1])
def box(u,mat,x,y,h0,w,d,h,rot=0,skip=''):
    c,s=math.cos(rot),math.sin(rot); obox(u,mat,(x,y,h0+h/2),(c,s,0),(-s,c,0),(0,0,1),w,d,h,skip)
def lathe(u,mat,c,prof,seg=14,axis=(0,0,1),a0=0,a1=2*math.pi,inside=False):
    c=np.asarray(c,float); az=nrm(axis); t=(1,0,0) if abs(az[0])<.9 else (0,1,0); ax=nrm(np.cross(t,az)); ay=np.cross(az,ax)
    pts=[]; 
    for i in range(seg+1):
        a=a0+(a1-a0)*i/seg; d=math.cos(a)*ax+math.sin(a)*ay; pts.append((d,[c+r*d+z*az for r,z in prof]))
    for i in range(seg):
        for j in range(len(prof)-1):
            (d0,p0),(d1,p1)=pts[i],pts[i+1]; dr,dz=prof[j+1][0]-prof[j][0],prof[j+1][1]-prof[j][1]; L=math.hypot(dr,dz) or 1
            n0=d0*dz/L-az*dr/L; n1=d1*dz/L-az*dr/L
            q=[p0[j],p1[j],p1[j+1],p0[j+1]]; n=[n0,n1,n1,n0]
            if inside: q=q[::-1]; n=[-v for v in n[::-1]]
            if np.linalg.norm(q[0]-q[1])<1e-9: q=q[1:]; n=n[1:]
            elif np.linalg.norm(q[2]-q[3])<1e-9: q=q[:3]; n=n[:3]
            uv=[(i/seg,0),((i+1)/seg,0),((i+1)/seg,1),(i/seg,1)][:len(q)]
            nn=np.cross(q[1]-q[0],q[-1]-q[0])
            if np.linalg.norm(nn)<1e-12: continue
            quad(u,mat,q,uv,n)
def cyl(u,mat,a,b,r,seg=10,caps=True):
    a=np.asarray(a,float); b=np.asarray(b,float); L=np.linalg.norm(b-a); lathe(u,mat,a,([(0,0)] if caps else [])+[(r,0),(r,L)]+([(0,L)] if caps else []),seg,b-a)
def torus(u,mat,c,R,w,h,seg=64):
    lathe(u,mat,c,[(R-w,0),(R+w,0),(R+w,h),(R-w,h),(R-w,0)],seg)
# ---- arches
def arch(w,s,a,n=9,u0=0.):
    """pointed arch outline from (-w/2,s) over the apex to (w/2,s)"""
    r=a-s; P=[(-w/2,s),(-w/2,s+.62*r),(-w*.19,a-.17*r),(0,a)]; L=[]
    for i in range(n+1):
        t=i/n; b=((1-t)**3,3*t*(1-t)**2,3*t*t*(1-t),t**3); L.append((sum(b[k]*P[k][0] for k in range(4)),sum(b[k]*P[k][1] for k in range(4))))
    return [(u0+x,y) for x,y in L+[(-x,y) for x,y in L[-2::-1]]]
def inside(poly,x,y):
    ok=False; j=len(poly)-1
    for i in range(len(poly)):
        (a,b),(c,d)=poly[i],poly[j]
        if (b>y)!=(d>y) and x<(c-a)*(y-b)/(d-b)+a: ok=not ok
        j=i
    return ok
def clip_seg(poly,s):
    """parts of segment inside (possibly concave) polygon"""
    ax,ay,bx,by=s; ts=[0,1]
    for i in range(len(poly)):
        (c,d),(e,f)=poly[i],poly[(i+1)%len(poly)]; den=(bx-ax)*(f-d)-(by-ay)*(e-c)
        if abs(den)<1e-12: continue
        t=((c-ax)*(f-d)-(d-ay)*(e-c))/den; q=((c-ax)*(by-ay)-(d-ay)*(bx-ax))/den
        if 0<t<1 and -1e-9<=q<=1+1e-9: ts.append(t)
    ts.sort(); o=[]
    for a,b in zip(ts,ts[1:]):
        if b-a<1e-6: continue
        m=(a+b)/2
        if inside(poly,ax+m*(bx-ax),ay+m*(by-ay)): o.append((ax+a*(bx-ax),ay+a*(by-ay),ax+b*(bx-ax),ay+b*(by-ay)))
    return o
def lattice(u,mat,poly,org,eu,ev,cell,bar,dep,off=(0,0)):
    xs=[p[0] for p in poly]; ys=[p[1] for p in poly]; org,eu,ev=map(lambda q:np.asarray(q,float),(org,eu,ev)); en=np.cross(eu,ev)
    k=0
    for s in grid_segments(min(xs),min(ys),max(xs),max(ys),cell,*off):
        for a,b,c,d in clip_seg(poly,s):
            L=math.hypot(c-a,d-b)
            if L<.012: continue
            dx,dy=(c-a)/L,(d-b)/L; X=dx*eu+dy*ev; Y=-dy*eu+dx*ev; k+=1
            obox(u,mat,org+(a+c)/2*eu+(b+d)/2*ev,X,Y,en,L+bar*.5,bar,dep+.0006*(k%5),skip='lr')
def ribbon(u,mat,line,org,eu,ev,w,d0,d1):
    """flat moulding following a 2d polyline: width w outward(left side), from depth d0 to d1 along normal"""
    org,eu,ev=map(lambda q:np.asarray(q,float),(org,eu,ev)); en=np.cross(eu,ev); n=len(line); N=[]
    for i in range(n):
        a=np.array(line[max(i-1,0)],float); b=np.array(line[min(i+1,n-1)],float); t=(b-a)/np.linalg.norm(b-a); N.append((-t[1],t[0]))
    f=lambda i,k,d:org+(line[i][0]+N[i][0]*k)*eu+(line[i][1]+N[i][1]*k)*ev+en*d
    for i in range(n-1):
        quad(u,mat,[f(i,0,d1),f(i+1,0,d1),f(i+1,w,d1),f(i,w,d1)]) ; quad(u,mat,[f(i,0,d0),f(i+1,0,d0),f(i+1,0,d1),f(i,0,d1)]); quad(u,mat,[f(i+1,w,d0),f(i,w,d0),f(i,w,d1),f(i+1,w,d1)])
# ---- rooms & walls
class Room:
    def __init__(s,fl,name,poly,**k):
        if len(poly)==4 and not isinstance(poly[0],(tuple,list)): x,y,X,Y=poly; poly=[(x,y),(X,y),(X,Y),(x,Y)]
        s.fl,s.name,s.poly=fl,name,poly; s.h=min(3.55,FH-.4); s.wall='plaster'; s.floor='floor'; s.ceil='ceil'; s.wains=False; s.skirt='walnut'; s.dens=1.; s.title=''; s.floorpolys=None; s.tray=None; s.case='oak'; s.kind='room'; s.lamp=3.4; s.gain=1.; s.dark=False; s.closed=False; s.color=''; s.levels=None; s.probe=None
        s.__dict__.update(k)
rooms={}; walls={}
def room(fl,name,poly,**k): r=Room(fl,name,poly,**k); rooms.setdefault(fl,[]).append(r); return r
def wall(fl,ax,ay,bx,by,ops=(),t=.14):
    a=np.array((ax,ay),float); b=np.array((bx,by),float); L=float(np.linalg.norm(b-a))
    walls.setdefault(fl,[]).append(dict(a=a,b=b,t=t,ops=list(ops),d=(b-a)/L,L=L))
def find(fl,x,y):
    for r in rooms[fl]:
        if inside(r.poly,x,y): return r
def solid(w,x,y,e=0):
    d=w['b']-w['a']; L=np.linalg.norm(d); d=d/L; p=np.array((x,y))-w['a']; u=p@d; v=p@np.array((-d[1],d[0])); return -w['t']/2-e<u<L+w['t']/2+e and abs(v)<w['t']/2+e
def runs(f,a,b,st=.03):
    n=max(2,int((b-a)/st)); q=[a+(b-a)*(i+.5)/n for i in range(n)]; v=[f(x) for x in q]; out=[]; s=a
    for i in range(n-1):
        if v[i] is not v[i+1]:
            l,r=q[i],q[i+1]
            for _ in range(14):
                m=(l+r)/2
                if f(m) is v[i]: l=m
                else: r=m
            out.append((s,l,v[i])); s=l
    out.append((s,b,v[-1])); return [o for o in out if o[2] is not None and o[1]-o[0]>.004]
OUTSIDE=object(); FACADE=dict(mat='stucco',dens=.8,parapet=.5)   # outer face of every wall that has no room behind it
def build_walls(fl,U,hooks):
    Z=fl*FH
    for k,w in enumerate(walls[fl]):
        d=w['b']-w['a']; L=np.linalg.norm(d); d=d/L; t=w['t']; near=[o for o in walls[fl] if o is not w]
        w['L']=L; w['d']=d
        N_=np.array((-d[1],d[0])); D_=d
        # two long sides and two ends. The ends matter where walls of different thickness meet or a wall stops free in a room
        for o,d,n,side,s0,s1,cap in ((w['a']+N_*t/2,D_,N_,1,-t/2,L+t/2,0),(w['a']-N_*t/2,D_,-N_,-1,-t/2,L+t/2,0),(w['a']-D_*t/2,N_,-D_,1,-t/2,t/2,1),(w['b']+D_*t/2,N_,D_,1,-t/2,t/2,1)):
            def f(s):
                p=o+d*s+n*.004
                if any(solid(q,*p) for q in near): return None
                if not cap and any(abs(q['d']@D_)>.999 and solid(q,*(p-n*.008)) for q in walls[fl][:k]): return None   # two walls in one line overlap at the joint: one face is enough
                if cap and any(solid(q,*(p-n*.008)) for q in near): return None   # the other wall already has its face here
                return find(fl,*(o+d*s+n*.06)) or (OUTSIDE if fl>=0 else None)
            for a,b,r in runs(f,s0,s1):
                ops=[] if cap else sorted([q for q in w['ops'] if a-.01<q['u']-q['w']/2 and q['u']+q['w']/2<b+.01],key=lambda q:q['u'])
                if r is OUTSIDE:
                    if U.facade is None: continue
                    r=Room(fl,'',[(0,0),(1,0),(0,1)],h=FH+(FACADE['parapet'] if fl==max(rooms) else 0),wall=FACADE['mat'],ceil=None,skirt=None,dens=FACADE['dens']); UU=U.facade
                else: UU=U
                H=r.h; loop=[(a,0)]; holes=[]
                for q in ops:
                    l,e=q['u']-q['w']/2,q['u']+q['w']/2; top=min(q['z1'],H-.02)
                    if q.get('arch'):
                        ln=arch(q['w'],q['s'],q['z1'],9,q['u'])
                        if q['z0']<=0: loop+=[(l,0),*ln,(e,0)]
                        else: holes.append([(l,q['z0']),*ln,(e,q['z0'])][::-1])
                    elif q['z0']<=0: loop+=[(l,0),(l,top),(e,top),(e,0)]
                    else: holes.append([(l,q['z0']),(l,top),(e,top),(e,q['z0'])])
                loop+=[(b,0),(b,H),(a,H)]
                E=(d[0],d[1],0); O=(o[0],o[1],Z); uvo=(float(w['a']@d),0)
                nn=np.cross(E,(0,0,1)); fl_=np.dot(nn[:2],n)<0
                if r.h>0: big(UU,r.wall,[loop,*holes],O,E,(0,0,1),r.dens*.8,uvo,flip=fl_)
                if UU is U: hooks(U,r,w,side,o,d,n,a,b,ops,Z)
        d=D_
        # reveals
        for q in w['ops']:
            if q.get('noreveal'): continue
            l,e=q['u']-q['w']/2,q['u']+q['w']/2; N=np.array((-d[1],d[0])); m=q.get('rev','plaster')
            ln=([(l,q['z0']),*arch(q['w'],q['s'],q['z1'],9,q['u']),(e,q['z0'])] if q.get('arch') else [(l,q['z0']),(l,q['z1']),(e,q['z1']),(e,q['z0'])])
            P=lambda p,s:(*(w['a']+d*p[0]+N*s*t/2),Z+p[1])
            seq=list(zip(ln,ln[1:]))+([(ln[-1],ln[0])] if q['z0']>0 else [])
            c=np.array([*(w['a']+d*q['u']),Z+(q['z0']+q['z1'])/2])
            for p,k in seq:
                Q=[np.array(z) for z in (P(p,-1),P(k,-1),P(k,1),P(p,1))]
                if np.dot(np.cross(Q[1]-Q[0],Q[3]-Q[0]),c-Q[0])<0: Q=Q[::-1]
                quad(U,m,Q)
def wall_solids(fl):
    out=[]
    for w in walls[fl]:
        s=-w['t']/2; seg=[]
        for q in sorted([q for q in w['ops'] if q['z0']<=.3 and not q.get('niche')],key=lambda q:q['u']): seg.append((s,q['u']-q['w']/2)); s=q['u']+q['w']/2
        seg.append((s,w['L']+w['t']/2))
        for a,b in seg:
            if b-a>.01: out.append([*(w['a']+w['d']*a),*(w['a']+w['d']*b),w['t']/2])
    return out
