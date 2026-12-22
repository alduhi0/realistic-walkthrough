"""Writes what the viewer loads: meshes, light pictures (webp), colliders, stairs, doors and lamps per part, into web/ (index.json, *.bin.gz, *_day.webp, *_lamp.webp). Stops if a part changed but was not rendered."""
import sys,os,json,gzip
D=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,D)
import bpy
from build import *
from bakeorder import prop_iter
from fingerprint import changed
O=D+'/out/'; W=D+'/../web/'; os.makedirs(W,exist_ok=True)
def loadexr(p):
    im=bpy.data.images.load(p); im.colorspace_settings.name='Non-Color'; N=im.size[0]; a=np.empty(N*N*4,np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); return a.reshape(N,N,4)[...,:3]
def savewebp(a,p,q):
    H_,W_=a.shape[:2]; im=bpy.data.images.new('x',W_,H_,alpha=False); im.colorspace_settings.name='Non-Color'; px=np.ones((H_,W_,4),np.float32); px[...,:3]=a; im.pixels.foreach_set(px.ravel())
    s=bpy.context.scene; s.view_settings.view_transform='Raw'; s.render.image_settings.file_format='WEBP'; s.render.image_settings.quality=q; s.render.image_settings.color_mode='RGB'; im.save_render(p,scene=s); bpy.data.images.remove(im)
def enc(a,r):
    e=np.sqrt(np.clip(a/r,0,1)); return e
rng=np.random.default_rng(1)
def heal(a,Ls):
    """corners buried inside a neighbouring part come back black: lift them from the rest of their face"""
    a=a.copy(); Ls=np.array(Ls); st=np.concatenate([[0],np.cumsum(Ls)[:-1]])
    for k in (3,4):
        s=st[Ls==k]; ix=s[:,None]+np.arange(k); q=a[ix]; l=q.max(2); m=l.max(1,keepdims=True); bad=l<.12*m; g=(~bad)[...,None]; mean=(q*g).sum(1,keepdims=True)/np.maximum(g.sum(1,keepdims=True),1); q=np.where(bad[...,None],mean*.5,q); a[ix]=q
    return a
def weld(a,Q):
    """average the light of coincident corners on the same plane so subdivided faces shade continuously"""
    P=np.concatenate([np.asarray(x[0]) for m,q in Q for x in q]); N_=np.concatenate([np.asarray(x[2]) for m,q in Q for x in q]); Ls=[len(x[0]) for m,q in Q for x in q]; st=np.concatenate([[0],np.cumsum(Ls)[:-1]])
    ix=np.concatenate([np.arange(s+l-1,s-1,-1) for s,l in zip(st,Ls)])   # corner order is reversed inside each face
    k=np.concatenate([np.round(P[ix]*500),np.round(N_[ix]*4)],1).astype(np.int64); _,g=np.unique(k,axis=0,return_inverse=True); g=g.ravel(); c=np.bincount(g); return np.stack([(np.bincount(g,a[:,i])/c)[g] for i in range(3)],1)
LEVEL={n:l for l,n in UN.items()}
def roomof(n,p): return find(LEVEL[n],p[0],p[1]) if n in LEVEL and LEVEL[n] in rooms else None
def nodaylight(n,c): r=roomof(n,c); return bool(r and r.dark)
def gain(n,c,nn):
    """room(gain=2) makes the lamps of one room stronger without rendering again: light adds up linearly"""
    r=roomof(n,np.asarray(c)+np.asarray(nn)*.12); return r.gain if r else 1.
def soft(b,ok,sg):
    k=np.exp(-np.arange(-3*sg,3*sg+1)**2/(2*sg*sg)); r=3*sg; A=np.pad(b*ok[...,None],((r,r),(r,r),(0,0))); W=np.pad(ok.astype(float),r)
    for ax in (0,1): A=np.apply_along_axis(np.convolve,ax,A,k,'same'); W=np.apply_along_axis(np.convolve,ax,W,k,'same')
    return (A/np.maximum(W,1e-6)[...,None])[r:-r,r:-r]
def tidy(n,u,a,layer):
    """smooth leftover render grain inside each surface (never across surfaces or real light edges) and drop sun leaks in rooms without windows"""
    N=a.shape[0]; ids=np.zeros((N,N),np.int32); a=a.copy()
    for i,q in enumerate(u.big):
        lm=np.asarray(q['lm'])*N; x0,y0=np.floor(lm.min(0)).astype(int)-1; x1,y1=np.ceil(lm.max(0)).astype(int)+1; x0=max(x0,0); y0=max(y0,0); s=np.s_[y0:y1,x0:x1]; ids[s]=i+1
        if layer=='lamp' and n in LEVEL:
            b=a[s]; l=b.mean(2); nn=np.asarray(q['n'],float); g=gain(n,np.asarray(q['P'],float).mean(0),nn)
            if nn[2]<-.5 and np.percentile(l,95)<4*max(np.median(l),1e-3): b=soft(b,l>1e-5,5)   # flat ceilings only get bounced light: keep them even
            a[s]=b*g
        if layer=='day':
            P=np.asarray(q['P'],float); nn=np.asarray(q['n'],float); c=P.mean(0)+nn*.25
            if nodaylight(n,c): a[s]=0
            elif n in LEVEL and nn[2]<-.5:
                b=a[s]; a[s]=np.minimum(b,np.percentile(b.reshape(-1,3),80,axis=0)*1.15)
    L=np.log(a.mean(2)+.03); ok=(ids>0)&(a.max(2)>1e-6); S=np.zeros_like(a); W_=np.zeros((N,N),np.float32); rad=6; sg=3.2; rg_=.24 if layer=='lamp' else .2
    for dy in range(-rad,rad+1):
        for dx in range(-rad,rad+1):
            if dx*dx+dy*dy>rad*rad: continue
            sh=lambda v:np.roll(v,(dy,dx),(0,1)); w=np.exp(-(dx*dx+dy*dy)/(2*sg*sg)-(sh(L)-L)**2/(2*rg_*rg_)).astype(np.float32)*((sh(ids)==ids)&sh(ok)); S+=sh(a)*w[...,None]; W_+=w
    return np.where((ok&(W_>0))[...,None],S/np.maximum(W_,1e-6)[...,None],a)
bad=changed()
if bad: print('STOP: geometry or lights changed but not rendered yet:',','.join(bad)); sys.exit(3)
index={}
meta['materials']={k:{a:b for a,b in m.items() if a!='bake'} for k,m in MATS.items()}
OLD=json.load(open(W+'index.json',encoding='utf8'))['units'] if os.path.exists(W+'index.json') else {}
for n,u in units.items():
    if not os.path.exists(O+f'{n}_lamp.exr') and n in OLD: index[n]=OLD[n]; continue   # not rendered again yet: keep what is there
    blobs=[]; off=0; meshes=[]
    allP=np.concatenate([np.concatenate([q['P'] for q in u.big]),*[np.concatenate([np.asarray(x[0]) for x in Q]) for m,Q in prop_iter(u)]]); lo=allP.min(0); hi=allP.max(0); sz=hi-lo
    def add(a):
        global off
        b=a.tobytes(); b+=b'\0'*((4-len(b)%4)%4); o=off; blobs.append(b); off+=len(b); return o
    rg={}
    for layer in('day','lamp'):
        f=O+f'{n}_{layer}.exr'
        if os.path.exists(f):
            a=tidy(n,u,loadexr(f),layer); r=float(np.percentile(a.max(2),99.7))*1.15+1e-4; r=min(r,14.); rg[layer]=r
            e=enc(a,r); e=e+(rng.random(e.shape)-.5)/255*.8; savewebp(e,W+f'{n}_{layer}.webp',93)
    vc={}
    for layer in('day','lamp'):
        f=O+f'{n}_{layer}_v.npy'
        if os.path.exists(f):
            v0=np.load(f)
            if layer=='day' and n in LEVEL:
                o_=0
                for m,Q in prop_iter(u):
                    for x in Q:
                        L_=len(x[0])
                        if abs(np.asarray(x[0])).max()>0 and nodaylight(n,np.asarray(x[0]).mean(0)): v0[o_:o_+L_]=0
                        o_+=L_
            if layer=='lamp' and n in LEVEL:
                o_=0
                for m,Q in prop_iter(u):
                    for x in Q: L_=len(x[0]); v0[o_:o_+L_]*=gain(n,np.asarray(x[0]).mean(0),x[3]); o_+=L_
            a=weld(heal(v0,[len(x[0]) for m,Q in prop_iter(u) for x in Q]),list(prop_iter(u))); r=rg.setdefault(layer+'v',float(np.percentile(a,99.7))*1.1+1e-4); vc[layer]=enc(a,r)
    # big
    bm={}
    for q in u.big: bm.setdefault(q['mat'],[]).append(q)
    def pack_mesh(mat,P,Nn,UV,I,lm=None,cd=None,cl=None,dyn=-1):
        P=np.asarray(P,float); pq=np.round((P-lo)/sz*65535).astype(np.uint16); pp=np.zeros((len(P),4),np.uint16); pp[:,0]=pq[:,0]; pp[:,1]=pq[:,2]; pp[:,2]=pq[:,1]
        N_=np.asarray(Nn,float); nn=np.zeros((len(P),4),np.int8); nn[:,0]=np.round(N_[:,0]*127); nn[:,1]=np.round(N_[:,2]*127); nn[:,2]=np.round(N_[:,1]*127)
        m=dict(mat=mat,nv=len(P),ni=len(I)*3,p=add(pp),n=add(nn),uv=add(np.asarray(UV,np.float32)),i=add(np.asarray(I,np.uint32)))
        if lm is not None: m['lm']=add(np.round(np.asarray(lm)*65535).astype(np.uint16))
        else:
            for k,c in(('cd',cd),('cl',cl)):
                z=np.zeros((len(P),4),np.uint8); z[:,:3]=np.round(c*255) if c is not None else 0; m[k]=add(z)
        if dyn>=0: m['dyn']=dyn
        meshes.append(m)
    for mat,Q in bm.items():
        P=[];N_=[];UV=[];LM=[];I=[]
        for q in Q:
            b=len(P); Z_=np.asarray(q['P'],float)
            P.extend(Z_); N_.extend([q['n']]*len(q['P'])); s=np.floor(q['uv'].min(0)); UV.extend(q['uv']-s); LM.extend(q['lm']); I.extend([(b+a,b+d,b+c) for a,c,d in q['T']])
        pack_mesh(mat,P,N_,UV,I,lm=LM)
    cur=0
    groups=[(m,u.props[m],-1) for m in u.props]+[(m,d['parts'][m],k) for k,d in enumerate(u.dyn) for m in d['parts']]
    for mat,Q,dyn in groups:
        P=[];N_=[];UV=[];I=[]; ix=[]
        for (p,uv,nl,nn) in Q:
            b=len(P); L_=len(p); P.extend(p); N_.extend(nl); UV.extend(uv);
            for k in range(1,L_-1): I.append((b,b+k+1,b+k))
            ix.extend([cur+L_-1-k for k in range(L_)]); cur+=L_
        ix=np.array(ix); g=lambda l:vc[l][ix] if l in vc else None
        pack_mesh(mat,P,N_,UV,I,cd=g('day'),cl=g('lamp'),dyn=dyn)
    print(n,'verts',cur,'meshes',len(meshes))
    data=b''.join(blobs); open(W+n+'.bin.gz','wb').write(gzip.compress(data,9))
    index[n]=dict(lo=[lo[0],lo[2],lo[1]],sz=[sz[0],sz[2],sz[1]],meshes=meshes,range=rg,glow=[[round(float(x),3) for x in g] for g in u.glow],dyn=[{k:v for k,v in d.items() if k!='parts'} for d in u.dyn],lm={l:os.path.exists(W+f'{n}_{l}.webp') for l in('day','lamp')})
json.dump(dict(units=index,meta=meta),open(W+'index.json','w',encoding='utf8'),ensure_ascii=False,default=float)
print('EXPORTDONE')
