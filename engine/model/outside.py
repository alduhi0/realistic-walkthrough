"""Street, neighbours, trees and lamps. All of it goes into part S, which is rendered separately from the building."""
from scene import *
S=unit('S'); L='limestone'; X=(1,0,0); Y=(0,1,0)
def ext(mat,loops,org,eu,n,dens=.5,uvo=(0,0)):
    """flat wall facing n, drawn in (along eu, height) coordinates"""
    big(S,mat,loops,org,eu,(0,0,1),dens,uvo,flip=bool(np.dot(np.cross(eu,(0,0,1)),n)<0))
def fence(x0,y0,x1,y1):
    """invisible limit: visitors cannot walk past it"""
    col(0,x0,y0,x1,y1)
def ground(x0,y0,x1,y1,mat='paving',h=-.005,dens=.4): floorpoly(S,mat,rect(x0,y0,x1,y1),h,dens)
def win_std(x,y,z,w,h,ny,frame='white',trim=L):
    s=ny; box(S,'pane',x,y+s*.004,z,w,.008,h)
    for k in (-1,0,1): box(S,frame,x+k*(w/2-.03*abs(k)),y+s*.03,z,.06,.06,h)
    for hh in (0,h*.68,h-.06): box(S,frame,x,y+s*.03,z+hh,w,.055,.06)
    box(S,trim,x,y+s*.08,z-.1,w+.24,.18,.1); box(S,trim,x,y+s*.03,z+h,w+.2,.07,.2)
def house(x0,x1,y,ny,mat='stucco2',floors=3,gh=3.9,fh=3.4,step=2.5,trim=L):
    """neighbour front on the line y, looking toward ny (1 or -1)"""
    H_=gh+fh*(floors-1)+.6; ext(mat,[rect(x0,0,x1,H_)],(0,y,0),X,(0,ny,0),.35); n=max(1,int((x1-x0)/step)); p=(x1-x0)/n
    box(S,L,(x0+x1)/2,y+ny*.03,0,x1-x0,.08,.7); box(S,trim,(x0+x1)/2,y+ny*.12,H_,x1-x0+.1,.34,.28); box(S,trim,(x0+x1)/2,y+ny*.04,gh-.35,x1-x0,.1,.16)
    for k in range(floors):
        for i in range(n):
            x=x0+(i+.5)*p
            if k==0 and i==n//2: box(S,'walnut',x,y+ny*.03,0,1.3,.08,2.7); box(S,trim,x,y+ny*.04,2.68,1.6,.12,.25); continue
            win_std(x,y,(1.0 if k==0 else gh+(k-1)*fh+.55),1.15,1.95 if k else 1.75,ny,trim=trim)
    q=[np.array((x0,y,H_+.25)),np.array((x1,y,H_+.25)),np.array((x1,y-ny*5,H_+3.6)),np.array((x0,y-ny*5,H_+3.6))]
    quad(S,'roof',q if np.cross(q[1]-q[0],q[3]-q[0])[2]>0 else q[::-1])
def lamp(x,y):
    cyl(S,'dark',(x,y,0),(x,y,4.4),.05,10); cyl(S,'dark',(x,y,0),(x,y,.8),.08,10); lathe(S,'lit',(x,y,4.42),[(.09,0),(.15,.28),(.15,.3)],14); lathe(S,'dark',(x,y,4.72),[(.2,0),(.2,.03),(0,.14)],14)
    point(S,(x,y,4.35),800,(1,.74,.45),.12); S.glow.append([x,y,4.55,1.3,.6]); col(0,x-.1,y-.1,x+.1,y+.1)
def tree(x,y,s=1.):
    tips=[]
    def br(p,d,l,r,k):
        q=p+d*l; cyl(S,'bark',p,q,r,7 if k>1 else 5,False)
        if k<2: tips.append(q); tips.append(p+d*l*.5)
        if k==0: return
        for i in range(3):
            a=R.uniform(0,6.28); t=R.uniform(.35,.8); v=nrm(d+t*np.array((math.cos(a),math.sin(a),R.uniform(-.1,.35)))); br(q,v,l*R.uniform(.62,.8),r*.62,k-1)
    br(np.array((x,y,0.)),np.array((0.02,0,1.)),2.6*s,.13*s,4)
    for p in tips:
        for _ in range(3):
            c=p+np.array([R.gauss(0,.25) for _ in range(3)]); a=nrm([R.gauss(0,1) for _ in range(3)]); b_=nrm(np.cross(a,[R.gauss(0,1) for _ in range(3)])); z=R.uniform(.3,.5)
            quad(S,'leaf',[c-a*z-b_*z,c+a*z-b_*z,c+a*z+b_*z,c-a*z+b_*z],[(0,0),(1,0),(1,1),(0,1)])
    box(S,'soil',x,y,-.01,1.3,1.3,.02); col(0,x-.2,y-.2,x+.2,y+.2)
def land(x0,y0,x1,y1,mat='grass',h=-.06,dens=.2):
    """ground around the building, left open under it so that a basement stays clear"""
    X_=sorted({x0,x1,*[float(p[0]) for r in rooms.get(0,[]) for p in r.poly if x0<p[0]<x1]}); Y_=sorted({y0,y1,*[float(p[1]) for r in rooms.get(0,[]) for p in r.poly if y0<p[1]<y1]}); done=[]
    for a,c in zip(X_,X_[1:]):
        s=None
        for b,d in [*zip(Y_,Y_[1:]),(None,None)]:
            free=b is not None and not any(inside(r.poly,(a+c)/2,(b+d)/2) for r in rooms.get(0,[]))
            if free: s=b if s is None else s; e=d
            elif s is not None:
                if done and done[-1][2]==a and done[-1][1]==s and done[-1][3]==e: done[-1][2]=c   # same strip as the one to the left: join them
                else: done.append([a,s,c,e])
                s=None
    for q in done: ground(*q,mat,h,dens)
def street(y,x0,x1,walk=4.,road=7.5,opposite=True,neighbours=5.,face=.15):
    """pavement, road and houses across it, in front of a building whose front wall is on the line y (street toward +y).
    y is the wall line from layout.py and face half the thickness of that wall. neighbours = gap to the houses beside it (0 = none).
    The walkable part is x0..x1; the scenery goes further so nobody sees an edge."""
    a,b=x0-22,x1+22; yf=y+face; y1=y+walk; y2=y1+road; y3=y2+3.
    ground(a,yf-.02,b,y1); land(a,y-30,b,yf); ground(a,y1,b,y2,'asphalt',-.03,.3); ground(a,y2,b,y3,'paving',-.005,.3)
    for q in (y1,y2): box(S,L,(a+b)/2,q,-.1,b-a,.12,.12)
    for i in range(int((b-a)/3.4)): box(S,'white',a+1+i*3.4,(y1+y2)/2,-.0295,1.6,.12,.002,skip='b')
    outdoor.append([x0,y,x1,y3]); fence(x0-1,y,x0,y3); fence(x1,y,x1+1,y3); fence(x0-1,y3-.6,x1+1,y3)
    if neighbours:
        X0=min(p[0] for r in rooms[0] for p in r.poly)-neighbours; X1=max(p[0] for r in rooms[0] for p in r.poly)+neighbours
        for p,q,n,s,m in ((max(a,X0-13),X0,1,X0,'stucco2'),(X1,min(b,X1+13),-1,X1,'brick')): house(p,q,yf,1,m,3); ext(m,[rect(yf-11,0,yf,11.3)],(s,0,0),Y,(n,0,0),.35); ext(m,[rect(p,0,q,11.3)],(0,yf-11,0),X,(0,-1,0),.35)
    if opposite:
        k=0; q=a
        while q<b: house(q,min(q+12,b),y3,-1,('stucco2','brick','stucco')[k%3],2+k%2); q+=12; k+=1
    for q,n,m in ((a,1,'brick'),(b,-1,'stucco2')): ext(m,[rect(y-5,0,y3+5,10)],(q,0,0),Y,(n,0,0),.15)
