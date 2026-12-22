"""The building pieces used in layout.py: openings (op, win), doors, stairs, lifts, lamps, furniture, signs, and finish() which closes every level."""
from geo import *
import random
R=random.Random(5)
cols=[]      # prop colliders: level,x0,y0,x1,y1
stairs=[]    # walkable stairs, read by the viewer
outdoor=[]   # walkable ground outside the building on level 0: x0,y0,x1,y1
def op(u,w,kind='double',z1=2.2,**k): return dict(u=u,w=w,z0=0,z1=z1,kind=kind,**k)
def win(u,w,z0,z1,**k): return dict(u=u,w=w,z0=z0,z1=z1,kind='win',**k)
def awin(u,w=1.4,z0=.45,s=1.75,z1=2.8,**k): return dict(u=u,w=w,z0=z0,z1=z1,s=s,arch=True,kind='win',**k)
def H(f,y,x0,x1,ops=(),t=.14): wall(f,x0,y,x1,y,[{**o,'u':o['u']-x0} for o in ops],t)
def V(f,x,y0,y1,ops=(),t=.14): wall(f,x,y0,x,y1,[{**o,'u':o['u']-y0} for o in ops],t)
def col(f,x0,y0,x1,y1): cols.append([f,min(x0,x1),min(y0,y1),max(x0,x1),max(y0,y1)])
def u_(f): return unit(UN[f])
FACE={'+y':(0,1),'-y':(0,-1),'+x':(1,0),'-x':(-1,0)}
class Frame:
    """local axes for a piece that can face any of the four directions: v runs toward the side it faces, u across"""
    def __init__(s,x0,y0,x1,y1,face):
        ev=FACE[face]; eu=(ev[1],-ev[0]); s.ev=np.array((*ev,0.)); s.eu=np.array((*eu,0.)); s.o=np.array((x0 if eu[0]+ev[0]>0 else x1,y0 if eu[1]+ev[1]>0 else y1,0.))
        s.W=abs(eu[0])*(x1-x0)+abs(eu[1])*(y1-y0); s.L=abs(ev[0])*(x1-x0)+abs(ev[1])*(y1-y0)
    def inset(s,f):
        """half thickness of the walls on the four edges (u0,u1,v0,v1): fittings must stand in front of them, not inside"""
        out=[]
        for a,b in ((s.p(0,0),s.p(0,s.L)),(s.p(s.W,0),s.p(s.W,s.L)),(s.p(0,0),s.p(s.W,0)),(s.p(0,s.L),s.p(s.W,s.L))):
            m=((a+b)/2)[:2]; best=.07
            for w in walls[f]:
                q=m-w['a']; n=np.array((-w['d'][1],w['d'][0]))
                if abs(np.dot(q,n))<.02 and -.02<=np.dot(q,w['d'])<=w['L']+.02: best=max(best,w['t']/2)
            out.append(best)
        return out
    def p(s,u,v,h=0.): return s.o+s.eu*u+s.ev*v+np.array((0,0,h))
    def box(s,U,m,u,v,h0,w,d,h,skip=''): obox(U,m,s.p(u,v,h0+h/2),s.eu,s.ev,(0,0,1),w,d,h,skip)
    def rect(s,u0,v0,u1,v1): a,b=s.p(u0,v0),s.p(u1,v1); return rect(min(a[0],b[0]),min(a[1],b[1]),max(a[0],b[0]),max(a[1],b[1]))
    def col(s,f,u0,v0,u1,v1): a,b=s.p(u0,v0),s.p(u1,v1); col(f,a[0],a[1],b[0],b[1])
def reads(n): return (float(n[1]),float(-n[0]))   # reading direction for sign(): pass the direction the sign faces
def spot(u,p,d,pw,ang=70,blend=.7,c=(1,.78,.55),r=.04): u.lights.append(('spot',p,d,pw,c,ang,blend,r))
def point(u,p,pw,c=(1,.78,.55),r=.06): u.lights.append(('point',p,None,pw,c,0,0,r))
def down(u,x,y,h,pw=16,c=(1,.88,.74),ang=125):
    l=math.floor((h-.05)/FH); q=find(l,x,y) if u.name!='S' and l in rooms else None; pw*=q.lamp if q else 1.
    cyl(u,'white',(x,y,h-.012),(x,y,h),.062,12); cyl(u,'lit',(x,y,h-.016),(x,y,h-.0125),.043,12); spot(u,(x,y,h-.03),(0,0,-1),pw,ang,.8,c); u.glow.append([x,y,h-.03,.22,.35])
def line(u,x,y,h,ln,along,pw,c=(1,.9,.78)):
    """slim linear ceiling light: even, shadow-free light for the whole room"""
    sx,sy=(ln,.07) if along=='x' else (.07,ln)
    box(u,'white',x,y,h-.03,sx+.03,sy+.03,.03); box(u,'lit',x,y,h-.034,sx,sy,.004)
    u.lights.append(('area',(x,y,h-.045),(0,0,-1),pw,c,.1,sx,sy) if along=='x' else ('area',(x,y,h-.045),(0,0,-1),pw,c,.1,ln,-.07)); u.glow.append([x,y,h-.05,.3,.12])
def sconce(u,x,y,h,n,pw=5):
    nx,ny=n; cx,cy=x+nx*.085,y+ny*.085
    cyl(u,'brass',(cx,cy,h-.2),(cx,cy,h+.2),.042,12); box(u,'brass',x+nx*.02,y+ny*.02,h-.05,.05 if nx else .09,.09 if nx else .05,.1)
    for s in (1,-1): cyl(u,'lit',(cx,cy,h+s*.2),(cx,cy,h+s*.204),.034,10); spot(u,(cx,cy,h+s*.215),(-nx*.16,-ny*.16,s),pw,92,.9,(1,.72,.45),.025); u.glow.append([cx,cy,h+s*.21,.34,.5])
def ring(u,x,y,h,r,ceil,pw):
    pw*=1.7
    torus(u,'brass',(x,y,h),r,.022,.075,72); torus(u,'lit',(x,y,h-.013),r,.017,.014,72); torus(u,'lit',(x,y,h+.074),r,.012,.006,72)
    for i in range(3):
        a=i*2*math.pi/3+.5; cyl(u,'brass',(x+r*math.cos(a),y+r*math.sin(a),h+.07),(x+.1*math.cos(a),y+.1*math.sin(a),ceil),.005,5,False)
    cyl(u,'brass',(x,y,ceil-.05),(x,y,ceil),.17,24)
    n=max(8,int(r*8))
    for i in range(n):
        a=2*math.pi*i/n; p=(x+r*math.cos(a),y+r*math.sin(a)); point(u,(*p,h-.06),pw/n*.75,(1,.88,.74)); point(u,(*p,h+.13),pw/n*.25,(1,.88,.74)); u.glow.append([*p,h,.5,.22])
def leaf(u,w,h,style,hand):
    """leaf built at origin: hinge x=0, extends +x, thickness along y, returns parts"""
    u.cur={}
    if style=='lift':
        box(u,'steel',w/2,0,0,w-.004,.04,h); 
        for k in (.3,.7): box(u,'dark',w*k,0,0,.006,.0412,h,skip='tb')
    elif style=='plain':
        box(u,'white',w/2,0,.01,w-.01,.044,h-.015); 
        for s in (1,-1): cyl(u,'steel',(w-.08,s*.022,1.03),(w-.08,s*.07,1.03),.011,8); cyl(u,'steel',(w-.08,s*.065,1.03),(w-.21,s*.065,1.03),.011,8)
        for s in (1,-1): box(u,'steel',w/2,s*.0235,.02,w-.05,.002,.2)
    else:
        box(u,'oak',w/2,0,.01,w-.006,.046,h-.016); 
        m=.13; pw=w-2*m
        for s in (1,-1):
            y=s*.0235
            for (z0,z1) in ((.28,.86),(1.0,h-.16)):
                Q=[(m,y,z0),(w-m,y,z0),(w-m,y,z1),(m,y,z1)]; t=TS['carved']; uv=[(0,0),(pw/t,0),(pw/t,(z1-z0)/t),(0,(z1-z0)/t)]
                Q=[(a,b+s*.001,c) for a,b,c in Q]
                if s>0: Q=Q[::-1]; uv=uv[::-1]
                quad(u,'carved',Q,uv)
                for (a,b,c,d) in ((m-.02,z0-.02,pw+.04,.02),(m-.02,z1,pw+.04,.02),(m-.02,z0,.02,z1-z0),(w-m,z0,.02,z1-z0)): box(u,'walnut',a+c/2,s*.028,b,c,.014,d)
            x=w-.065; cyl(u,'brass',(x,s*.065,.8),(x,s*.065,1.45),.011,8)
            for z in (.86,1.39): cyl(u,'brass',(x,s*.02,z),(x,s*.065,z),.007,6,False)
            box(u,'brass',w/2,s*.0236,.02,w-.04,.002,.16)
    p=u.cur; u.cur=None; return p
def xform(parts,ox,oy,h,ang,mir):
    c,s=math.cos(ang),math.sin(ang); out={}
    for m,L in parts.items():
        o=[]
        for P,uv,N,n in L:
            f=lambda v:np.array((c*v[0]*mir-s*v[1],s*v[0]*mir+c*v[1],v[2])); Q=[f(p)+np.array((ox,oy,h)) for p in P]; M=[f(q) for q in N]; uv=list(uv)
            if mir<0: Q=Q[::-1]; M=M[::-1]; uv=uv[::-1]
            o.append((Q,uv,M,f(n)))
        out[m]=o
    return out
def door(u,fl,w,q,Z):
    """place door leaves in a wall opening"""
    k=q['kind']; 
    if k in('open','win'): return
    d=w['d']; ang=math.atan2(d[1],d[0]); c=w['a']+d*q['u']; W=q['w']-.075; h=q['z1']-.035; st=q.get('style','lift' if k=='slide' else 'oak')
    sw=q.get('swing',1); L=[]
    off=q.get('off',0.); N=np.array((-d[1],d[0])); c=c+N*off
    if k=='slide':
        for s in (-1,1): L.append((leaf(u,W/2+.04,h,'lift',0),c+d*s*(W/2+.04),-s,s*(W/2-.02)))
    elif k=='double':
        for s in (-1,1): L.append((leaf(u,W/2-.002,h,st,0),c+d*s*W/2,-s,0))
    else: L.append((leaf(u,W-.004,h,st,0),c-d*W/2,1,0))
    for p,o,mir,sl in L:
        u.dyn.append(dict(parts=xform(p,o[0],o[1],Z,ang,mir),pivot=[float(o[0]),float(o[1])],kind='slide' if k=='slide' else 'swing',
            ang=-mir*sw*1.45 if k!='slide' else 0,slide=[float(d[0]*sl),float(d[1]*sl)],c=[float(c[0]),float(c[1])],n=[float(N[0]),float(N[1])],w=float(q['w']),fl=fl,lock=bool(q.get('lock'))))
def hooks(U,r,w,side,o,d,n,a,b,ops,Z):
    ang=math.atan2(d[1],d[0]); P=lambda s,off:(o+d*s+n*off)
    gaps=sorted([(q['u']-q['w']/2-.1,q['u']+q['w']/2+.1) for q in ops if q['z0']<=0]); free=[]; s=a
    for l,e in gaps:
        if l-s>.02: free.append((s,l))
        s=e
    if b-s>.02: free.append((s,b))
    if r.ceil and r.h<3.6 and r.ceil!='steel': box(U,'white',*P((a+b)/2,.02),Z+r.h-.05,b-a,.04,.05,ang)
    for s,e in free:
        m=P((s+e)/2,0)
        if r.skirt: box(U,r.skirt,*P((s+e)/2,.008),Z,e-s,.016,.1,ang)
        if r.wains and e-s>.25:
            h=.92; box(U,'walnut',*P((s+e)/2,.006),Z+.1,e-s,.012,h-.1,ang,skip='b')
            k=int((e-s)/.078); p=(e-s)/k
            for i in range(k):
                q=P(s+(i+.5)*p,.028); box(U,'oak',*q,Z+.02,.047,.034,h-.02,ang,skip='tb')
            box(U,'oak',*P((s+e)/2,.034),Z+h,e-s,.068,.035,ang)
def casings(fl,U):
    Z=fl*FH
    for w in walls[fl]:
        d=w['d']; ang=math.atan2(d[1],d[0]); t=w['t']
        for q in w['ops']:
            c=w['a']+d*q['u']; m=q.get('case','oak')
            if q['kind']!='win' and m and not q.get('niche'):
                D=t+.05
                for s in (-1,1): box(U,m,*(c+d*s*(q['w']/2+.02)),Z,.12,D,q['z1']+.02,ang,skip='b')
                box(U,m,*c,Z+q['z1']-.04,q['w']+.16,D,.12,ang)
                if q['kind']!='slide' and q['z1']<2.4: box(U,'walnut',*c,Z+q['z1']+.08,q['w']+.24,D+.03,.025,ang)
            door(U,fl,w,q,Z)
def books(u,x,y,z,ln,ang):
    s=-ln/2; dx,dy=math.cos(ang),math.sin(ang)
    while s<ln/2-.06:
        t=R.uniform(.03,.055); h=R.uniform(.2,.265); m=R.choice(['book1','book2','book3','book1','book4'])
        if R.random()<.9:
            box(u,m,x+dx*(s+t/2),y+dy*(s+t/2),z,t*.94,.17,h,ang,skip='b')
            for k in (.18,.8): box(u,'brass',x+dx*(s+t/2),y+dy*(s+t/2),z+h*k,t*.95,.1715,.006,ang,skip='tb')
        s+=t+.001
def bookcase(u,f,x,y,ang,w=1.6,h=.98,sh=2):
    Z=f*FH; dx,dy=math.cos(ang),math.sin(ang); D=.26
    nx,ny=-dy,dx
    bx,by=x-nx*(D/2-.01),y-ny*(D/2-.01); box(u,'walnut',bx,by,Z+.05,w-.02,.02,h-.05,ang)
    for k in range(sh+1): box(u,'oak',x,y,Z+.08+k*(h-.11)/sh,w,D,.03,ang)
    for s in (-1,0,1): box(u,'oak',x+dx*s*(w/2-.015),y+dy*s*(w/2-.015),Z,.03,D-.003,h+.002,ang)
    for k in range(sh):
        for s in (-1,1): books(u,x+dx*s*w/4+nx*.015,y+dy*s*w/4+ny*.015,Z+.11+k*(h-.11)/sh,w/2-.1,ang)
    e=(abs(dx)*w+abs(dy)*D)/2,(abs(dy)*w+abs(dx)*D)/2; col(f,x-e[0],y-e[1],x+e[0],y+e[1])
def shoes(u,f,x,y,ang,w=1.6,h=1.15,n=5):
    Z=f*FH; dx,dy=math.cos(ang),math.sin(ang); nx,ny=-dy,dx; D=.33
    for k in range(n): box(u,'oak',x,y,Z+.1+k*(h-.12)/(n-1),w,D,.022,ang)
    for s in (-1,0,1): box(u,'walnut',x+dx*s*(w/2-.012),y+dy*s*(w/2-.012),Z,.024,D+.01,h+.01,ang)
    for k in range(n-1):
        for i in range(int(w/.27)):
            if R.random()>.52: continue
            s=-w/2+.15+i*.27
            if abs(s)<.12: continue
            m=R.choice(['shoe1','shoe2','shoe3'])
            for e in (-.05,.05):
                cx,cy=x+dx*(s+e),y+dy*(s+e); z=Z+.122+k*(h-.12)/(n-1)
                lathe(u,m,(cx-nx*.07,cy-ny*.07,z+.028),[(0,-.028),(.042,-.026),(.044,.02),(.036,.05),(.03,.05)],8); box(u,m,cx+nx*.03,cy+ny*.03,z,.075,.15,.045,ang); box(u,'dark',cx-nx*.02,cy-ny*.02,z-.0,.08,.25,.012,ang)
    e=(abs(dx)*w+abs(dy)*D)/2,(abs(dy)*w+abs(dx)*D)/2; col(f,x-e[0],y-e[1],x+e[0],y+e[1])
def bench(u,f,x,y,ang,w=1.5):
    Z=f*FH; dx,dy=math.cos(ang),math.sin(ang)
    for k in range(4): box(u,'oak',x-dy*(k-1.5)*.1,y+dx*(k-1.5)*.1,Z+.42,w,.085,.035,ang)
    for s in (-1,1): box(u,'dark',x+dx*s*(w/2-.15),y+dy*s*(w/2-.15),Z,.05,.36,.42,ang)
    e=(abs(dx)*w+abs(dy)*.4)/2,(abs(dy)*w+abs(dx)*.4)/2; col(f,x-e[0],y-e[1],x+e[0],y+e[1])
def plant(u,f,x,y,s=1.,Z=None):
    Z=f*FH if Z is None else Z; lathe(u,'pot',(x,y,Z),[(0,0),(.15*s,0),(.21*s,.42*s),(.19*s,.42*s),(.18*s,.37*s)],16); lathe(u,'soil',(x,y,Z),[(.185*s,.37*s),(0,.375*s)],16)
    for i in range(26):
        a=i*2.4; l=R.uniform(.45,.95)*s; tilt=R.uniform(.15,.95); b=np.array((x,y,Z+.37*s)); pr=None; ww=.035*s
        for k in range(5):
            t=k/4; rr=l*math.sin(tilt)*t**1.3; zz=l*(t*math.cos(tilt*.6)-.28*t*t*tilt); c=b+np.array((math.cos(a)*rr,math.sin(a)*rr,zz)); sd=np.array((-math.sin(a),math.cos(a),0))*ww*math.sin(math.pi*min(.97,.12+t*.86))
            if pr is not None: quad(u,'green',[pr[0]-pr[1],pr[0]+pr[1],c+sd,c-sd])
            pr=(c,sd)
    if f is not None: col(f,x-.2*s,y-.2*s,x+.2*s,y+.2*s)
def sign(u,key,c,eu,w,h,back=True,mat=None):
    """textured plane drawn by the viewer; eu = reading direction (left->right for the reader)"""
    c=np.asarray(c,float); e=nrm((*eu,0)); N=np.cross(e,(0,0,1)); up=np.array((0,0,1.))
    # plan frame is mirrored: reader's normal is e x up negated
    n=-N
    for f,ww in walls.items():   # a sign that looks into its own wall shows visitors a blank board
        if not f*FH-.1<=c[2]<(f+1)*FH-.1: continue
        for q in ww:
            a=c[:2]-q['a']; m=np.array((-q['d'][1],q['d'][0])); k=np.dot(a,m); fr=np.dot(n[:2],m)*(-np.sign(k) or 1)
            if 0<=np.dot(a,q['d'])<=q['L'] and abs(k)<q['t']/2+.12 and fr>.9 and u.name!='S': raise SystemExit(f"STOP: sign '{key}' at {c[0]:.2f},{c[1]:.2f} looks into the wall. Turn it: reads(direction of the reader's side).")
    if back: obox(u,'dark',c-n*.012,e,n,up,w+.02,.02,h+.02)
    P=[c-e*w/2-up*h/2,c+e*w/2-up*h/2,c+e*w/2+up*h/2,c-e*w/2+up*h/2]; uv=[(0,0),(1,0),(1,1),(0,1)]
    P=[p+n*.002 for p in P]; quad(u,'cv:'+key,P[::-1],uv[::-1],[n]*4)
def latwin(u,fl,w,q,mat='oak',cell=.36,bar=.026,dep=.045,glass='glass',off=0):
    Z=fl*FH; d=w['d']; l,e=-q['w']/2,q['w']/2; c=w['a']+d*q['u']; N=np.array((-d[1],d[0])); org=np.array((*(c+N*off),Z)); E=(d[0],d[1],0)
    ol=[(l,q['z0']),*arch(q['w'],q['s'],q['z1'],9),(e,q['z0'])] if q.get('arch') else [(l,q['z0']),(l,q['z1']),(e,q['z1']),(e,q['z0'])]
    lattice(u,mat,ol,org,E,(0,0,1),cell,bar,dep,(0,q['z0']))
    loop=ol+[ol[0]]; loop=[(p[0],p[1]) for p in loop]
    ribbon(u,mat,loop[::-1],org,E,(0,0,1),.05,-.04,.04); ribbon(u,mat,[(-a,b) for a,b in loop[::-1]],org,(-d[0],-d[1],0),(0,0,1),-.05,-.04,.04) if False else None
    if glass:
        G=org+np.array((*(N*-.0),0)); g=[G+np.array((d[0]*p[0],d[1]*p[0],p[1])) for p in ol]; m=G+np.array((0,0,(q['z0']+q['z1'])/2))
        for a,b in zip(g,g[1:]+g[:1]): quad(u,glass,[m,a,b],[(0,0)]*3)
def desk(u,f,x,y):
    Z=f*FH; box(u,'oak',x,y,Z+.7,1.3,.55,.03)
    for s in (-1,1):
        box(u,'dark',x+s*.6,y,Z,.03,.5,.7)
        box(u,'teal',x+s*.32,y-.55,Z+.42,.4,.4,.03); box(u,'teal',x+s*.32,y-.74,Z+.55,.4,.025,.3)
        for a in (-1,1):
            for b in (-1,1): cyl(u,'steel',(x+s*.32+a*.17,y-.55+b*.17,Z),(x+s*.32+a*.17,y-.55+b*.17,Z+(.42 if b>0 else .8)),.01,5,False)
    col(f,x-.65,y-.75,x+.65,y+.28)
def counter(u,f,x0,y0,x1,y1,top='steel',body='oak',h=.9):
    Z=f*FH; w,d=x1-x0,y1-y0; box(u,'dark',(x0+x1)/2,(y0+y1)/2,Z,w-.06,d-.06,.1); box(u,body,(x0+x1)/2,(y0+y1)/2,Z+.1,w-.03,d-.03,h-.14); box(u,top,(x0+x1)/2,(y0+y1)/2,Z+h-.04,w,d,.04); col(f,x0,y0,x1,y1)
def tap(u,x,y,z,n,m='brass'):
    nx,ny=n; cyl(u,m,(x,y,z),(x+nx*.06,y+ny*.06,z),.028,10); cyl(u,m,(x+nx*.05,y+ny*.05,z),(x+nx*.16,y+ny*.16,z+.03),.012,8); cyl(u,m,(x+nx*.16,y+ny*.16,z+.032),(x+nx*.17,y+ny*.17,z-.05),.011,8); cyl(u,m,(x+nx*.06,y+ny*.06,z+.02),(x+nx*.06,y+ny*.06,z+.07),.012,8); box(u,m,x+nx*.06,y+ny*.06,z+.065,.07,.07,.012)
# ------------------------------------------------------------------ stairs and lifts: building, light, collision and buttons in one call
def stair(name,x0,y0,x1,y1,face,k0,k1,title='',top=None,**k):
    """two flights with a half landing from level k0 up to k1. The rectangle is the whole stair room, you enter it from the side it faces.
    Needs about 2.5 m across and 5.5 m along. Put walls and the door in layout.py as for any room."""
    F=Frame(x0,y0,x1,y1,face); W,L=F.W,F.L; yl=1.15; ye=L-1.15; t=.07; xm=W/2; g=.06; n=max(6,round(FH/2/.172)); rise=FH/2/n; tr=(ye-yl)/(n-1)
    if tr<.24 or W<2.3: raise SystemExit(f'STOP: stair {name} is too small: step depth {tr:.2f} m (needs .24), width {W:.2f} m (needs 2.3). Make the room longer or wider.')
    for f in range(k0,k1+1):
        room(f,name,(x0,y0,x1,y1),title=title,kind='stair',dark=True,skirt=None,h=FH if f<k1 else top or FH-.4,ceil=None if f<k1 else 'plaster',floorpolys=[rect(x0,y0,x1,y1)] if f==k0 else [],**k)
        F.col(f,xm-.05,yl,xm+.05,ye)
    stairs.append(dict(name=name,o=[float(F.o[0]),float(F.o[1])],eu=[float(F.eu[0]),float(F.eu[1])],ev=[float(F.ev[0]),float(F.ev[1])],W=float(W),L=float(L),yl=yl,ye=float(ye),k0=k0,k1=k1))
    def build():
        for q in range(k0,k1):
            u=u_(q); Z=q*FH
            for side,(a,b,h0) in enumerate(((xm+g,W-t,Z),(t,xm-g,Z+FH/2))):
                for i in range(n-1):
                    vc=ye-(i+.5)*tr if side==0 else yl+(i+.5)*tr; h=h0+(i+1)*rise; s=1 if side==0 else -1
                    F.box(u,'limestone',(a+b)/2,vc,h-.28,b-a,tr+.002,.255); F.box(u,'floorslab',(a+b)/2,vc+.012*s,h-.025,b-a,tr+.024,.025); F.box(u,'brass',(a+b)/2,vc+(tr/2-.01)*s,h,b-a-.1,.018,.003); F.box(u,'oak',xm+s*g*.6,vc,h-.02,.03,.03,.95,skip='b')
                A=F.p(xm+.036*s,ye if side==0 else yl,h0+.97+rise*.3); B=F.p(xm+.036*s,yl if side==0 else ye,h0+.97+rise*(n-.7)); d=nrm(B-A); obox(u,'oak',(A+B)/2,d,F.eu,np.cross(d,F.eu),np.linalg.norm(B-A)+.1,.055,.05)
            F.box(u,'limestone',xm,(t+yl)/2-.02,Z+FH/2-.25,W-2*t,yl-t+.04,.22); F.box(u,'floorslab',xm,(t+yl)/2-.01,Z+FH/2-.03,W-2*t,yl-t+.06,.03)
            c=F.p(xm,yl/2); down(u,c[0],c[1],Z+FH/2-.26,12); c=F.p(xm,ye+.5); line(u,c[0],c[1],Z+FH-.28,min(1.6,W-.8),'x' if abs(F.eu[0]) else 'y',80)
            i0,i1,_,_=F.inset(q)
            for uu,nn,z in ((i0,F.eu,FH*.7),(W-i1,-F.eu,FH*.52)): c=F.p(uu,(yl+ye)/2); sconce(u,c[0],c[1],Z+z,(int(nn[0]),int(nn[1])),16)
            up=u_(q+1); Z+=FH; floorpoly(up,'floor',F.rect(0,ye,W,L),Z); floorpoly(u,'plaster',F.rect(0,ye,W,L),Z-.28,up=False); F.box(up,'limestone',xm,ye+.02,Z-.28,W-2*t,.04,.275)
        u=u_(k1); Z=k1*FH; m=max(2,int((W/2-.2)/.13))
        for i in range(m): F.box(u,'oak',xm+.1+i*(W/2-.2)/(m-1),ye+.03,Z,.03,.03,.95)
        F.box(u,'oak',(xm+W)/2,ye+.03,Z+.95,W/2,.06,.05); F.col(k1,xm,ye-.1,W,ye+.08)
        for v in (ye+.5,L*.5,yl): c=F.p(xm,v); down(u,c[0],c[1],Z+(top or FH-.4),18)
    later.append(build)
def lift(name,x0,y0,x1,y1,face,levels,title=''):
    """lift cab of about 2 x 2 m. Add op(x,1.1,'slide',2.1,case='steel') to the wall on the side it faces, on every level."""
    F=Frame(x0,y0,x1,y1,face); W,L=F.W,F.L
    for f in levels: room(f,name,(x0,y0,x1,y1),title=title,kind='lift',levels=list(levels),dark=True,h=2.5,wall='oak',ceil='steel',skirt='steel',gain=1.6)
    def build():
        for f in levels:
            u=u_(f); Z=f*FH; i0,_,b,_=F.inset(f); F.box(u,'mirror',W/2,b+.015,Z+.95,W-.4,.01,1.3); cyl(u,'steel',F.p(.2,b+.08,Z+.88),F.p(W-.2,b+.08,Z+.88),.018,10)
            F.box(u,'steel',i0+.01,L-.65,Z+.9,.02,.3,.75); sign(u,'lift:'+','.join(map(str,levels)),F.p(i0+.021,L-.65,Z+1.28),reads(F.eu),.24,.55,back=False)
            c=F.p(W/2,L/2); line(u,c[0],c[1],Z+2.5,W-.7,'x' if abs(F.eu[0]) else 'y',60)
    later.append(build)
later=[]
# ------------------------------------------------------------------ turns the description into surfaces; call once after all rooms, walls, stairs and lifts
def trayceil(u,r,Z,cove=230):
    x0,y0,x1,y1=r.tray; h=Z+r.h; t=.22
    floorpoly(u,r.ceil,r.poly,h,.7,up=False,holes=[rect(x0,y0,x1,y1)[::-1]]); floorpoly(u,r.ceil,rect(x0-.18,y0-.18,x1+.18,y1+.18),h+t,.8,up=False)
    for (a,b_,c,d) in ((x0,y0,x1,y0),(x1,y0,x1,y1),(x1,y1,x0,y1),(x0,y1,x0,y0)):
        cx,cy=(a+c)/2,(b_+d)/2; ln=math.hypot(c-a,d-b_); an=math.atan2(d-b_,c-a); box(u,'oak',cx,cy,h-.035,ln+.1,.1,.09,an)
        dx,dy=(c-a)/ln,(d-b_)/ln; nx,ny=-dy,dx
        box(u,'led',cx-nx*.1,cy-ny*.1,h+.06,ln,.02,.015,an,skip='b'); u.lights.append(('area',(cx-nx*.07,cy-ny*.07,h+.085),(nx*.9,ny*.9,.55),cove*ln/30,(1,.84,.66),.03,ln,.03))
        box(u,'white',cx-nx*.185,cy-ny*.185,h,ln+.4,.01,t,an)
def glazing(u,fl,w,q):
    """plain window: frame, middle bar, glass"""
    Z=fl*FH; d=w['d']; an=math.atan2(d[1],d[0]); c=w['a']+d*q['u']; h=q['z1']-q['z0']; W=q['w']; m=q.get('frame','white')
    for s in (-1,1): box(u,m,*(c+d*s*(W/2-.03)),Z+q['z0'],.06,.07,h,an)
    for z in (q['z0'],q['z1']-.06): box(u,m,*c,Z+z,W,.07,.06,an)
    if W>1.1: box(u,m,*c,Z+q['z0'],.05,.06,h,an)
    e=np.array((d[0],d[1],0.)); o=np.array((*c,Z)); a,b=o-e*W/2+(0,0,q['z0']),o+e*W/2+(0,0,q['z0']); quad(u,'glass',[a,b,b+(0,0,h),a+(0,0,h)])
def finish(facade='stucco',parapet=.5):
    FACADE.update(mat=facade,parapet=parapet); sky=unit('S')
    for f in sorted(rooms):
        u=u_(f); Z=f*FH; u.facade=sky if facade else None
        for r in rooms[f]:
            for p in (r.floorpolys if r.floorpolys is not None else [r.poly]): floorpoly(u,r.floor,p,Z,r.dens*(1.5 if 'carpet' in r.floor else 1))
            if r.tray: trayceil(u,r,Z)
            elif r.ceil: floorpoly(u,r.ceil,r.poly,Z+r.h,.6,up=False)
            x,y=np.mean(r.poly,0)
            if r.ceil and f>=0 and not any(inside(q.poly,x,y) for q in rooms.get(f+1,[])): floorpoly(sky,'paving',r.poly,Z+FH-.02,.2)
        build_walls(f,u,hooks); casings(f,u)
        for w in walls[f]:
            for q in w['ops']:
                if q['kind']!='win': continue
                if q.get('arch') or q.get('lattice'): latwin(u,f,w,q,'oak',q.get('cell',.4),.03,.06,q.get('glass','glass'))
                else: glazing(u,f,w,q)
    for g in later: g()
