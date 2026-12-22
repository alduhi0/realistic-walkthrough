"""Cleans every freshly rendered light map (out/*_raw.npy -> out/*.exr)."""
import bpy,glob,os,sys,numpy as np
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); D=HERE+'/out/'
from build import units
sh=lambda v,dy,dx:np.roll(v,(dy,dx),(0,1))
def hidden(n,N):
    """spots of a wall or ceiling that sit behind a cornice, lamp or cupboard render black; find them in the lamp map, for a map of N x N"""
    a=np.load(D+n+'_lamp_raw.npy')[...,:3].max(2); z=(a<1e-4).astype(np.int8); k=sum(sh(z,dy,dx) for dy in(-1,0,1) for dx in(-1,0,1)); m=(z>0)&(k>=5)
    m=sum(sh(m.astype(np.int8),dy,dx) for dy in(-1,0,1) for dx in(-1,0,1))>0; i=((np.arange(N)+.5)*len(a)/N).astype(int); return m[np.ix_(i,i)]
def fill(n,a):
    """give those spots the light of their own surface next to them, so the blur cannot spread black stains"""
    N=len(a); H=hidden(n,N); a=a.copy()
    for q in units[n].big:
        lm=np.asarray(q['lm'])*N; x0,y0=np.maximum(np.floor(lm.min(0)).astype(int)-1,0); x1,y1=np.ceil(lm.max(0)).astype(int)+1; s=np.s_[y0:y1,x0:x1]; b=a[s][...,:3].copy(); ok=~H[s]
        if ok.mean()<.1 or ok.all(): continue
        P=np.pad(b*ok[...,None],((1,1),(1,1),(0,0))); W=np.pad(ok.astype(np.float32),1)
        for _ in range(max(b.shape[:2])):
            S=sum(sh(P,dy,dx) for dy in(-1,0,1) for dx in(-1,0,1)); C=sum(sh(W,dy,dx) for dy in(-1,0,1) for dx in(-1,0,1)); k=(W==0)&(C>0); k[0]=k[-1]=False; k[:,0]=k[:,-1]=False
            if not k.any(): break
            P[k]=S[k]/C[k][:,None]; W[k]=1
        a[s][...,:3]=P[1:-1,1:-1]
    return a
for p in sorted(glob.glob(D+'*_raw.npy')):
    q=p.replace('_raw.npy','.exr')
    if os.path.exists(q) and os.path.getmtime(q)>os.path.getmtime(p): continue
    n=os.path.basename(p).split('_')[0]; a=np.load(p); a=a if n=='S' else fill(n,a); N=a.shape[0]
    # fill empty texels from neighbours so the denoiser does not darken island borders
    m=a[...,:3].max(2)>1e-6; b=a[...,:3].copy()
    for _ in range(6):
        s=np.zeros_like(b); c=np.zeros(m.shape,np.float32)
        for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)): mm=np.roll(m,(dy,dx),(0,1)); s+=np.roll(b,(dy,dx),(0,1))*mm[...,None]; c+=mm
        k=(~m)&(c>0); b[k]=s[k]/c[k][:,None]; m=m|k
    a[...,:3]=b; a[...,3]=1
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene
    im=bpy.data.images.new('i',N,N,float_buffer=True,alpha=False); im.colorspace_settings.name='Linear Rec.709'; im.pixels.foreach_set(a.ravel()); im.update()
    s.use_nodes=True; t=s.node_tree; t.nodes.clear(); i=t.nodes.new('CompositorNodeImage'); i.image=im; d=t.nodes.new('CompositorNodeDenoise'); d.use_hdr=True; o=t.nodes.new('CompositorNodeComposite'); t.links.new(i.outputs[0],d.inputs[0]); t.links.new(d.outputs[0],o.inputs[0])
    s.render.resolution_x=s.render.resolution_y=N; s.render.resolution_percentage=100; s.render.image_settings.file_format='OPEN_EXR'; s.render.image_settings.color_depth='32'; s.render.filepath=q; s.view_settings.view_transform='Raw'
    c=bpy.data.objects.new('c',bpy.data.cameras.new('c')); s.collection.objects.link(c); s.camera=c; bpy.ops.render.render(write_still=True); print('DN',q,flush=True)
