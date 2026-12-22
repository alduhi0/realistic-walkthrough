"""Turns a downloaded picture pair into a texture of this project:  node build.js texture <name> <folder or colour picture> [metres]
Finds colour and normal map by file name, converts DirectX normals, tests the seams, writes web/tex/<name>.webp and <name>_n.webp and adds the material."""
import sys,os,re,json; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy,numpy as np
D=os.path.dirname(os.path.abspath(__file__)); name,src=sys.argv[sys.argv.index('--')+1:][:2]; size=float((sys.argv[sys.argv.index('--')+3:] or ['1'])[0]); N=1024
if not re.fullmatch(r'[a-z][a-z0-9]*',name): raise SystemExit('STOP: the name may only have small letters and digits')
L=[os.path.join(src,f) for f in sorted(os.listdir(src))] if os.path.isdir(src) else [src]; L=[f for f in L if f.lower().endswith(('.jpg','.jpeg','.png','.webp','.exr','.tif','.tiff'))]
pick=lambda *w:next((f for k in w for f in L if re.search(k,os.path.basename(f).lower())),None)
col=pick(r'(diff|albedo|base_?colou?r|[_-]col(or|our)?[_.-])') or (L[0] if len(L)==1 else None); nor=pick(r'(nor_gl|normalgl|normal_gl)',r'(nor_dx|normaldx|normal_dx)',r'(normal|nor)[_.-]')
if not col: raise SystemExit('STOP: no colour picture found in '+src)
def load(p):
    im=bpy.data.images.load(os.path.abspath(p)); im.colorspace_settings.name='Non-Color'
    if im.size[0]!=im.size[1]: print(f'NOTE {os.path.basename(p)} is {im.size[0]}x{im.size[1]}: it will be squeezed to a square')
    global raw; W,H=im.size; a=np.empty(W*H*4,np.float32); im.pixels.foreach_get(a); raw=a.reshape(H,W,4)[...,:3]   # seams are tested before the size changes
    im.scale(N,N); a=np.empty(N*N*4,np.float32); im.pixels.foreach_get(a); return a.reshape(N,N,4)[...,:3]
def seam(a):
    """1 = the edge looks like any other line of the picture; more than about 2 is visible as a grid"""
    g=a.mean(2); r=[]
    for k in (0,1):
        d=np.abs(np.diff(g,axis=k)).mean(); e=np.abs(np.take(g,0,k)-np.take(g,-1,k)).mean(); r.append(e/max(d,1e-5))
    return max(r)
def save(p,a,q):
    im=bpy.data.images.new('x',N,N,alpha=False); im.colorspace_settings.name='Non-Color'; px=np.ones((N,N,4),np.float32); px[...,:3]=np.clip(a,0,1); im.pixels.foreach_set(px.ravel())
    s=bpy.context.scene; s.view_settings.view_transform='Raw'; s.render.image_settings.file_format='WEBP'; s.render.image_settings.quality=q; s.render.image_settings.color_mode='RGB'; im.save_render(D+'/../web/tex/'+p+'.webp',scene=s)
c=load(col); s=seam(raw); save(name,c,86)
if nor:
    n=load(nor)
    if re.search(r'dx|directx',os.path.basename(nor).lower()): n[...,1]=1-n[...,1]
else: n=np.broadcast_to(np.array([.5,.5,1.],np.float32),(N,N,3)); print('NOTE no normal map found: the surface stays flat')
save(name+'_n',n,86)
P=D+'/../materials.json'; M=json.load(open(P,encoding='utf8')); m=(c.reshape(-1,3)**2.2).mean(0)**(1/2.2)
M[name]={'tex':name,'bump':.8,'color':'#ffffff','rough':.7,'metal':0,'size':size,'bake':'#'+''.join(f'{int(round(float(v)*255)):02x}' for v in m)}
open(P,'w',encoding='utf8').write('{\n'+',\n'.join(f' "{k}": {json.dumps(v)}' for k,v in M.items())+'\n}\n')
print(f"TEXTUREDONE {name}: colour {os.path.basename(col)}, relief {os.path.basename(nor) if nor else 'none'}, seam {s:.1f} {'ok' if s<2 else 'VISIBLE SEAM: choose a tileable picture'}, one repeat = {size} m")
