"""Turns layout.py into Blender-ready parts: checks the layout, then packs every surface into the light-map picture of its part (pack, GAP)."""
import sys,os,json,time,pickle
D=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,D)
import bpy
from layout import *
import checks; checks.run(units)
GAP=14   # free space between two surfaces in the light picture: smaller, and the light of one bleeds onto the edge of the next
def pack(u,N):
    it=[(q['sz'][0]*q['dens'],q['sz'][1]*q['dens'],i) for i,q in enumerate(u.big)]
    def attempt(k):
        R_=[]
        for w,h,i in it:
            a,b=max(4,math.ceil(w*k))+GAP,max(4,math.ceil(h*k))+GAP; rot=b>a; R_.append((min(a,b),max(a,b),i,rot))
        R_.sort(reverse=True); out={}; sky=[(0,0,N)]
        for h,w,i,rot in R_:
            best=None
            for j in range(len(sky)):
                X=sky[j][0]
                if X+w>N: break
                yy=0; W=w; t=j
                while W>0 and t<len(sky): yy=max(yy,sky[t][1]); W-=sky[t][2]; t+=1
                if W>0: continue
                if yy+h<=N and (best is None or yy<best[0]): best=(yy,X)
            if best is None: return None
            yy,X=best; out[i]=(X,yy,w,h,rot); new=[]
            for (sx,sy,sw) in sky:
                if sx+sw<=X or sx>=X+w: new.append((sx,sy,sw)); continue
                if sx<X: new.append((sx,sy,X-sx))
                if sx+sw>X+w: new.append((X+w,sy,sx+sw-X-w))
            new.append((X,yy+h,w)); new.sort(); m=[]
            for s in new:
                if m and m[-1][1]==s[1]: m[-1]=(m[-1][0],s[1],m[-1][2]+s[2])
                else: m.append(s)
            sky=m
        return out
    lo,hi=1.,150.; best=None
    for _ in range(11):
        k=(lo+hi)/2; r=attempt(k)
        if r: best=r; lo=k
        else: hi=k
    u.k=lo; u.N=N
    for i,q in enumerate(u.big):
        X,Y_,w,h,rot=best[i]; t=(q['A']-q['lo'])/np.maximum(q['sz'],1e-6)
        if rot: t=t[:,::-1]
        q['lm']=np.stack([(X+(GAP+1)/2+t[:,0]*(w-GAP-1))/N,(Y_+(GAP+1)/2+t[:,1]*(h-GAP-1))/N],1)
units={n:u for n,u in units.items() if u.big}
for n,u in units.items():
    pack(u,2048); nq=sum(len(v) for v in u.props.values()); ar=sum(float(np.prod(q['sz'])) for q in u.big)
    print(n,'big',len(u.big),'area %.0f'%ar,'texel/m %.1f'%u.k,'props',nq,'dyn',len(u.dyn),'lights',len(u.lights),flush=True)
rm=[dict(fl=f,name=r.name,title=r.title,poly=[[float(a),float(c)] for a,c in r.poly],floor=r.floor,h=r.h,kind=r.kind,**{k:getattr(r,k) for k in('closed','color','levels','probe') if getattr(r,k)}) for f in rooms for r in rooms[f]]
meta=dict(rooms=rm,walls={str(f):[[round(float(v),3) for v in s] for s in wall_solids(f)] for f in walls},cols=[[float(v) for v in c] for c in cols],stairs=stairs,outdoor=[[float(v) for v in c] for c in outdoor],levels={str(k):v for k,v in LEVELS.items()},sun=CONF.get('sun',[.337,.833,.438]),FH=FH)
