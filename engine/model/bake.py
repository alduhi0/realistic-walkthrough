"""Renders the light of one part of the building in Blender Cycles: daylight and lamp light into light-map pictures (big surfaces) and into vertex colours (furniture). Called by build.js render/update."""
import sys,os,time,ctypes
D=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,D)
A=sys.argv[sys.argv.index('--')+1:]; MODE=A[0]; TARGETS=A[1].split(','); RN=MODE=='render'; SC=float(A[2]) if len(A)>2 and not RN else 1.; SQ=float(A[3]) if len(A)>3 and not RN else 1.
try: ctypes.windll.kernel32.SetPriorityClass(ctypes.windll.kernel32.GetCurrentProcess(),0x4000)
except Exception: pass
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
import build
from build import *
OUT=D+'/out/'
os.makedirs(OUT,exist_ok=True)
hx=lambda h:[((int(h[i:i+2],16)/255)/12.92 if int(h[i:i+2],16)/255<.04045 else ((int(h[i:i+2],16)/255+.055)/1.055)**2.4) for i in (0,2,4)]
ALB={k:m['bake'].lstrip('#') for k,m in MATS.items()}
SKIP=('glass','frost','lit','led')
sc=bpy.context.scene; mats={}
def mat(m):
    if m not in mats:
        x=bpy.data.materials.new(m); x.use_nodes=True; n=x.node_tree; n.nodes.clear(); o=n.nodes.new('ShaderNodeOutputMaterial'); d=n.nodes.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value=(*hx(ALB.get(m,'8a8a88')),1); n.links.new(d.outputs[0],o.inputs[0]); mats[m]=x
    return mats[m]
def mesh(name,V,F,M,uvl=None,ml=None):
    me=bpy.data.meshes.new(name); V=np.asarray(V,np.float32); B_=np.stack([V[:,0],-V[:,1],V[:,2]],1)
    me.vertices.add(len(V)); me.vertices.foreach_set('co',B_.ravel())
    ls=np.array([len(f) for f in F]); lo=np.concatenate([[0],np.cumsum(ls)[:-1]]); li=np.concatenate([np.asarray(f) for f in F])
    me.loops.add(len(li)); me.loops.foreach_set('vertex_index',li.astype(np.int32)); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',lo.astype(np.int32)); me.polygons.foreach_set('loop_total',ls.astype(np.int32))
    for m in ml: me.materials.append(mat(m))
    me.polygons.foreach_set('material_index',np.asarray(M,np.int32))
    if uvl is not None:
        l=me.uv_layers.new(name='lm'); l.data.foreach_set('uv',np.asarray(uvl,np.float32)[li].ravel())
    me.update(calc_edges=True); ob=bpy.data.objects.new(name,me); sc.collection.objects.link(ob); return ob
def bigmesh(u):
    V=[];F=[];M=[];UV=[];ml=[]
    for q in u.big:
        if q['mat'] in SKIP: continue
        if q['mat'] not in ml: ml.append(q['mat'])
        b=len(V); V.extend(q['P']); UV.extend(q['lm'])
        for (a,c,d) in q['T']: F.append((b+a,b+d,b+c)); M.append(ml.index(q['mat']))
    return mesh(u.name+'_big',V,F,M,UV,ml)
def prop_iter(u):
    """fixed order: props by material, then dyn leaves"""
    for m in u.props: yield m,u.props[m]
    for d in u.dyn:
        for m in d['parts']: yield m,d['parts'][m]
def propmesh(u,proxy=False):
    V=[];F=[];M=[];ml=[]
    for m,Q in prop_iter(u):
        if not proxy and (m in SKIP): continue
        if m not in ml: ml.append(m)
        k=ml.index(m)
        for j,(P,uv,N,n) in enumerate(Q):
            if not proxy and m=='leaf' and j%2: continue
            b=len(V); P=np.asarray(P)
            if proxy:
                c=P.mean(0); d=c-P; l=np.linalg.norm(d,axis=1,keepdims=True)+1e-9; P=P+d/l*np.minimum(l*.3,.11)+np.asarray(n)*.0025
            V.extend(P); L_=len(P); F.append(tuple(range(b+L_-1,b-1,-1))); M.append(k)
    return mesh(u.name+('_proxy' if proxy else '_prop'),V,F,M,None,ml)
def add_light(l,col_):
    k,p,d,pw,c,ang,bl,r=(l+(0,)*8)[:8]
    if k=='area': _,p,d,pw,c,r,sx,sy=l
    L_=bpy.data.lights.new('l',{'spot':'SPOT','point':'POINT','area':'AREA'}[k]); L_.energy=pw; L_.color=c
    if k=='spot': L_.spot_size=math.radians(min(ang,170)); L_.spot_blend=bl; L_.shadow_soft_size=r
    elif k=='point': L_.shadow_soft_size=r
    else: L_.shape='RECTANGLE'; L_.size=sx if sy>0 else -sy; L_.size_y=sy if sy>0 else sx
    o=bpy.data.objects.new('l',L_); o.location=(p[0],-p[1],p[2])
    if d is not None:
        v=Vector((d[0],-d[1],d[2])); q=v.to_track_quat('-Z','Y')
        if k=='area' and abs(d[1])>abs(d[0])*0+1e-6 and False: pass
        o.rotation_euler=q.to_euler()
        if k=='area':
            # long side horizontal, perpendicular to the direction
            z=-v.normalized(); x=Vector((0,0,1)).cross(z)
            x=Vector((1,0,0)) if x.length<1e-4 else x.normalized()
            y=z.cross(x)
            if abs(d[0])<1e-6 and abs(d[1])<1e-6: x=Vector((1,0,0)); y=Vector((0,1,0))
            from mathutils import Matrix
            o.rotation_euler=Matrix((x,y,z)).transposed().to_euler()
    col_.objects.link(o)
BM={};PM={}
for n,u in units.items(): BM[n]=bigmesh(u); PM[n]=propmesh(u)
LV={n:l for l,n in UN.items()}
def in_stair(p): return any(s['o'] and 0<=(p[0]-s['o'][0])*s['eu'][0]+(p[1]-s['o'][1])*s['eu'][1]<=s['W'] and 0<=(p[0]-s['o'][0])*s['ev'][0]+(p[1]-s['o'][1])*s['ev'][1]<=s['L'] for s in stairs)
def lights_for(n):
    """a level gets its own lamps, the lamps of the stairs above and below it, and street lamps on the ground floor"""
    L_=list(units[n].lights)
    if n=='S': return L_+[l for k in LV if LV[k]>=0 and k in units for l in units[k].lights if l[0]!='spot']
    for k in units:
        if k!='S' and k!=n and abs(LV[k]-LV[n])==1: L_+=[l for l in units[k].lights if in_stair(l[1])]
    return L_+(units['S'].lights if LV[n]==0 and 'S' in units else [])
cy=sc.cycles; sc.render.engine='CYCLES'; cy.device='CPU'; cy.max_bounces=4; cy.diffuse_bounces=4; cy.use_light_tree=True; cy.sample_clamp_indirect=2; cy.sample_clamp_direct=0; cy.caustics_reflective=cy.caustics_refractive=False
bk=sc.render.bake; bk.use_pass_direct=bk.use_pass_indirect=True; bk.use_pass_color=False; bk.use_clear=True; bk.margin=4; bk.margin_type='EXTEND'
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; nt=w.node_tree; bg=nt.nodes['Background']
# soft sky gradient: warm white horizon, blue zenith
tc=nt.nodes.new('ShaderNodeTexCoord'); sx=nt.nodes.new('ShaderNodeSeparateXYZ'); rp_=nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(tc.outputs['Generated'],sx.inputs[0]); nt.links.new(sx.outputs[2],rp_.inputs[0]); nt.links.new(rp_.outputs[0],bg.inputs[0])
e=rp_.color_ramp.elements; e[0].position=0; e[0].color=(.95,.92,.86,1); e[1].position=.8; e[1].color=(.42,.60,.95,1)
sun=bpy.data.lights.new('sun','SUN'); sun.energy=11; sun.angle=math.radians(.9); sun.color=(1,.87,.70); so=bpy.data.objects.new('sun',sun); _s=CONF.get('sun',[.337,.833,.438]); tosun=Vector((_s[0],-_s[1],_s[2])); so.rotation_euler=tosun.to_track_quat('Z','Y').to_euler(); sc.collection.objects.link(so)
def denoise(im,path):
    """OIDN through the compositor"""
    N=im.size[0]; s=bpy.data.scenes.new('cmp'); s.use_nodes=True; t=s.node_tree; t.nodes.clear(); i=t.nodes.new('CompositorNodeImage'); i.image=im; d=t.nodes.new('CompositorNodeDenoise'); d.use_hdr=True; o=t.nodes.new('CompositorNodeComposite'); t.links.new(i.outputs[0],d.inputs[0]); t.links.new(d.outputs[0],o.inputs[0])
    s.render.resolution_x=s.render.resolution_y=N; s.render.image_settings.file_format='OPEN_EXR'; s.render.image_settings.color_depth='32'; s.render.filepath=path; s.view_settings.view_transform='Raw'
    cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); s.collection.objects.link(cam); s.camera=cam; s.render.use_compositing=True
    bpy.ops.render.render(write_still=True,scene='cmp'); bpy.data.scenes.remove(s)
RES={n:dict(lamp=(1024,96 if n=='S' else 160),day=(1536,48 if n=='S' else 110)) for n in units}
layers=lambda n:('lamp','day') if n=='S' or LEVELS[LV[n]].get('day') else ('lamp',)
def bake_unit(n,layer):
    u=units[n]; t=time.time(); lc=bpy.data.collections.new('lc'); sc.collection.children.link(lc)
    if layer=='lamp':
        for l in lights_for(n): add_light(l,lc)
    so.hide_render=layer!='day'; bg.inputs[1].default_value=1.5 if layer=='day' else (.0 )
    ob=BM[n]; N=int(RES[n][layer][0]*SC)
    if 'big' in MODE:
        im=bpy.data.images.new('lm',N,N,float_buffer=True,alpha=False); im.colorspace_settings.name='Linear Rec.709'
        for s in ob.material_slots:
            nd=s.material.node_tree.nodes.new('ShaderNodeTexImage'); nd.image=im; s.material.node_tree.nodes.active=nd
        bpy.context.view_layer.update(); [o.select_set(False) for o in bpy.context.view_layer.objects if o]
        ob.select_set(True); bpy.context.view_layer.objects.active=ob; cy.samples=max(4,int(RES[n][layer][1]*SQ)); bk.target='IMAGE_TEXTURES'
        bpy.ops.object.bake(type='DIFFUSE'); a=np.empty(N*N*4,np.float32); im.pixels.foreach_get(a)
        print(n,layer,'big %.0fs'%(time.time()-t),'p50 %.3f p90 %.3f p99.5 %.3f'%tuple(np.percentile(a.reshape(-1,4)[:,:3].max(1),(50,90,99.5))),flush=True)
        np.save(OUT+f'{n}_{layer}_raw.npy',a.reshape(N,N,4).astype(np.float32))
        for s in ob.material_slots:
            for nd in [x for x in s.material.node_tree.nodes if x.type=='TEX_IMAGE']: s.material.node_tree.nodes.remove(nd)
        bpy.data.images.remove(im)
    if 'prop' in MODE:
        t=time.time(); px=propmesh(u,True); ca=px.data.color_attributes.new('irr','FLOAT_COLOR','CORNER'); px.data.color_attributes.active_color=ca; bk.target='VERTEX_COLORS'; cy.samples=max(8,int((128 if layer=='lamp' else 72)*SQ))
        bpy.context.view_layer.update(); [o.select_set(False) for o in bpy.context.view_layer.objects if o]
        px.select_set(True); bpy.context.view_layer.objects.active=px; bpy.ops.object.bake(type='DIFFUSE')
        a=np.empty(len(ca.data)*4,np.float32); ca.data.foreach_get('color',a); np.save(OUT+f'{n}_{layer}_v.npy',a.reshape(-1,4)[:,:3]); print(n,layer,'prop %.0fs'%(time.time()-t),len(a)//4,'p50 %.3f p99 %.3f'%tuple(np.percentile(a,(50,99))),flush=True)
        bpy.data.objects.remove(px)
    for o in list(lc.objects): bpy.data.objects.remove(o)
    bpy.data.collections.remove(lc)
if MODE=='blend':
    # editable copy of the whole building to look at in Blender: one collection per floor
    NAMES={**{n:LEVELS[l]['title'] for n,l in LV.items()},'S':'Outside'}
    for n in units:
        c=bpy.data.collections.new(NAMES[n]); sc.collection.children.link(c)
        for o in (BM[n],PM[n]): sc.collection.objects.unlink(o); c.objects.link(o)
        lc=bpy.data.collections.new(NAMES[n]+' lights'); c.children.link(lc)
        for l in units[n].lights: add_light(l,lc)
    for m in mats.values(): m.diffuse_color=(*m.node_tree.nodes['Diffuse BSDF'].inputs[0].default_value[:3],1)
    bg.inputs[1].default_value=1.5; sc.view_settings.view_transform='AgX'; bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(D+'/../'+CONF['name']+'.blend'),compress=True)
else:
    for n in TARGETS:
        for layer in layers(n): bake_unit(n,layer)
if MODE not in('render','blend'):
    from fingerprint import stamp
    stamp(TARGETS)
print('BAKEDONE')
