/* The viewer: loads the parts, builds three.js materials from the baked light, mirrors, signs, day and night, collision and the main loop. */
const T=THREE,$=s=>document.getElementById(s),PI=Math.PI,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t;
let FL={},UN={},LV=[],MT={},SUN;   // level names, level parts, level numbers, materials: all from the model
const st={night:false,nk:0,started:false,zone:null,outside:true,exp:1};
let IDX,FH,renderer,scene,camera,units={},doors=[],probes=new Map(),tex={};
const U={kD:{value:1},kL:{value:1},night:{value:0},occRef:{value:.35},time:{value:0},sky:{value:new T.Color()}};
/* ---------- data ---------- */
async function bin(id,gz){ // data comes from the page itself (single file) or from a folder while developing
  const e=$('d:'+id);
  if(e){const s=atob(e.textContent),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);e.remove();return gz?gunzip(a):a}
  if(gz&&document.documentElement.dataset.b64){const s=atob(await (await fetch(id.replace('.gz','')+'.json')).json()),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return gunzip(a)} // online build
  const a=new Uint8Array(await (await fetch(id)).arrayBuffer());return gz?gunzip(a):a}
async function gunzip(a){return new Uint8Array(await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())}
async function image(id){const b=new Blob([await bin(id)],{type:'image/webp'});return createImageBitmap(b,{imageOrientation:'flipY',colorSpaceConversion:'none',premultiplyAlpha:'none'})}
async function texture(id,srgb,rep=true){const t=new T.Texture(await image(id));t.flipY=false;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())}t.needsUpdate=true;return t}
/* ---------- materials ---------- */
const HEAD=`
uniform float kD,kL,night,occRef,fill;
#ifdef LMAP
uniform sampler2D tDay,tLamp;uniform float rD,rL;varying vec2 vLm;
#else
uniform float rD,rL;varying vec3 vD,vL;
#endif
varying vec3 vWP;
float hash1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
`;
const MAPS=`
#if defined( RE_IndirectDiffuse )
#ifdef LMAP
vec3 eD=texture2D(tDay,vLm).rgb,eL=texture2D(tLamp,vLm).rgb;
#else
vec3 eD=vD,eL=vL;
#endif
eD*=eD*rD;eL*=eL*rL*vec3(.96,1.,1.08);
vec3 nightSky=vec3(.30,.42,.75)*dot(eD,vec3(.3333));
vec3 eAll=mix(eD*kD,nightSky*.022,night)+eL*kL+vec3(1.,.96,.9)*fill;
#ifdef USE_NORMALMAP_TANGENTSPACE
vec3 ngeo=normalize(vNormal);
#ifdef DOUBLE_SIDED
ngeo*=faceDirection;
#endif
vec3 dn=normal-ngeo;vec3 upV=normalize((viewMatrix*vec4(.25,1.,.35,0.)).xyz);
eAll*=clamp(1.+dot(dn,upV)*1.1+dot(dn,normalize(vViewPosition))*.5,.35,1.8);
#endif
irradiance+=eAll*PI;
float lumE=dot(eAll,vec3(.2126,.7152,.0722));
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
radiance+=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness)*clamp(lumE/occRef,ENVMIN,1.25);
#endif
`;
function patch(m,o){m.defines={...(m.defines||{}),...(o.lm?{LMAP:''}:{}),ENVMIN:o.name==='steel'?'.5':'.08'};m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{kD:o.kD||U.kD,kL:U.kL,night:U.night,occRef:U.occRef,fill:o.fill||U.fill,rD:{value:o.rD},rL:{value:o.rL}},o.lm?{tDay:{value:o.day},tLamp:{value:o.lamp}}:{});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+(o.lm?'attribute vec2 lm;varying vec2 vLm;':'attribute vec4 cd,cl;varying vec3 vD,vL;')+'varying vec3 vWP;').replace('#include <begin_vertex>','#include <begin_vertex>\n'+(o.lm?'vLm=lm;':'vD=cd.rgb;vL=cl.rgb;')+'vWP=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+HEAD).replace('#include <lights_fragment_maps>',MAPS);
  if(o.name==='pane')s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','vec2 wc=floor(vWP.xy/vec2(2.45,3.3));float on=step(.62,hash1(wc+floor(vWP.z*.1)));totalEmissiveRadiance+=night*on*vec3(1.,.66,.33)*(.35+.3*hash1(wc+7.));');
  if(o.name==='leaf')s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','vec2 lf=texture2D(alphaMap,vAlphaMapUv).rg;if(lf.r<.45)discard;diffuseColor.rgb*=.55+.75*lf.g;').replace('#include <alphamap_fragment>','');
 };m.customProgramCacheKey=()=>(o.lm?'L':'V')+(o.name==='pane'||o.name==='leaf'?o.name:'');return m}
const signs={};
/* ---------- real mirrors: the nearest one shows the room, drawn a second time from behind the glass ---------- */
const mirrors=[],MU={map:{value:null},mat:{value:new T.Matrix4()},pl:{value:new T.Vector4(0,0,0,1e6)},c:{value:new T.Vector3(0,-99,0)}};let mirRT,mirCam,mirM;
function mirrorMat(){return mirM||=new T.ShaderMaterial({uniforms:MU,vertexShader:'varying vec3 w;varying vec4 q;uniform mat4 mat;void main(){w=(modelMatrix*vec4(position,1.)).xyz;q=mat*vec4(w,1.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
  fragmentShader:'varying vec3 w;varying vec4 q;uniform sampler2D map;uniform vec4 pl;uniform vec3 c;void main(){vec3 k=abs(dot(w,pl.xyz)-pl.w)<.03&&distance(w,c)<1.6?texture2DProj(map,q).rgb*vec3(.93,.955,.95):vec3(.5,.46,.4);gl_FragColor=vec4(k,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'})}
function addMirrors(pos,ix){const v=i=>new T.Vector3(pos[i*3],pos[i*3+1],pos[i*3+2]);let L=[];
  const put=q=>{const o=L.find(o=>o.n.dot(q.n)>.99&&Math.abs(o.d-q.d)<.01&&o.b.clone().expandByScalar(.06).intersectsBox(q.b));if(o)o.b.union(q.b);else L.push(q)};
  for(let i=0;i<ix.length;i+=3){const A=v(ix[i]),B=v(ix[i+1]),C=v(ix[i+2]),n=B.clone().sub(A).cross(C.clone().sub(A));if(n.length()<1e-5)continue;n.normalize();put({n,d:n.dot(A),b:new T.Box3().setFromPoints([A,B,C])})}
  for(let k=-1;k!==L.length;){k=L.length;const M=L;L=[];M.forEach(put)}
  for(const o of L){const s=o.b.getSize(new T.Vector3()).toArray().sort((x,y)=>y-x);if(s[1]>.4){o.c=o.b.getCenter(new T.Vector3());mirrors.push(o)}}}
const fru=new T.Frustum(),prj=new T.Matrix4();
function reflect(){
  camera.updateMatrixWorld();fru.setFromProjectionMatrix(prj.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));const e=camera.position;let m=null,bd=7;
  for(const o of mirrors){const s=o.n.dot(e)-o.d,d=o.c.distanceTo(e);if(s>.02&&d<bd&&Math.abs(o.c.y-e.y)<2&&fru.intersectsBox(o.b)){m=o;bd=d}}
  if(!m)return;
  if(!mirRT){mirRT=new T.WebGLRenderTarget(512,512,{type:T.HalfFloatType,samples:4});mirCam=new T.PerspectiveCamera();MU.map.value=mirRT.texture}
  const h=Math.min(720,Math.round(renderer.domElement.height*.75)),w=Math.round(h*Math.min(2,camera.aspect));if(mirRT.width!==w||mirRT.height!==h)mirRT.setSize(w,h);
  const c=mirCam,s=2*(m.n.dot(e)-m.d),dir=camera.getWorldDirection(new T.Vector3()),up=new T.Vector3(0,1,0).applyQuaternion(camera.quaternion);
  c.position.copy(e).addScaledVector(m.n,-s);dir.reflect(m.n);c.up.copy(up.reflect(m.n));c.lookAt(dir.add(c.position));c.projectionMatrix.copy(camera.projectionMatrix);c.updateMatrixWorld();
  MU.mat.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);MU.pl.value.set(m.n.x,m.n.y,m.n.z,m.d);MU.c.value.copy(m.c);
  // start drawing exactly at the glass, so the wall behind it stays out of the picture
  const P=c.projectionMatrix,E=P.elements,k=new T.Plane(m.n.clone(),-m.d-.01).applyMatrix4(c.matrixWorldInverse),v=new T.Vector4(k.normal.x,k.normal.y,k.normal.z,k.constant),q=new T.Vector4((Math.sign(v.x)+E[8])/E[0],(Math.sign(v.y)+E[9])/E[5],-1,(1+E[10])/E[14]);v.multiplyScalar(2/v.dot(q));E[2]=v.x;E[6]=v.y;E[10]=v.z+1;E[14]=v.w;c.projectionMatrixInverse.copy(P).invert();
  MU.map.value=null;mirM.visible=false;renderer.setRenderTarget(mirRT);renderer.clear();renderer.render(scene,c);renderer.setRenderTarget(null);mirM.visible=true;MU.map.value=mirRT.texture}
function material(name,o){
  if(name==='lit')return new T.MeshBasicMaterial({color:new T.Color(1,.84,.62).multiplyScalar(3.2)});
  if(name==='led')return new T.MeshBasicMaterial({color:new T.Color(1,.62,.26).multiplyScalar(2.4)});
  if(name==='mirror')return mirrorMat();
  if(name==='glass'){const m=new T.MeshBasicMaterial({color:0xbfd4dd,transparent:true,opacity:.1,depthWrite:false,side:T.DoubleSide});return m}
  if(name==='frost')return new T.ShaderMaterial({uniforms:{night:U.night,kD:U.kD},side:T.DoubleSide,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;uniform float night,kD;void main(){vec3 d=mix(vec3(.75,.84,.95),vec3(1.,.97,.9),smoothstep(0.,3.,mod(p.y,4.2)))*1.25;gl_FragColor=vec4(mix(d,vec3(.035,.05,.09),night),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
  if(name.startsWith('cv:')){const k=name.slice(3);const t=signs[k]||(signs[k]=makeSign(k));
    if(CONTENT.signs[k]?.style)return patch(new T.MeshStandardMaterial({map:t,roughness:.42,metalness:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),{...o,name});
    return new T.MeshBasicMaterial({map:t,color:new T.Color(1,1,1).multiplyScalar(k==='exit'?1.25:.95)})}
  const d=MT[name]||{color:'#ff00ff',rough:.5,metal:0},p={color:d.color,roughness:d.rough,metalness:d.metal};
  if(d.tex){p.map=tex[d.tex];p.normalMap=tex[d.tex+'_n'];p.normalScale=new T.Vector2(d.bump??1,d.bump??1)}
  if(name==='leaf'){p.side=T.DoubleSide;p.alphaMap=tex.leaf}
  if(name==='green')p.side=T.DoubleSide;
  return patch(new T.MeshStandardMaterial(p),{...o,name})}
/* ---------- signs ---------- */
function cv(w,h,f,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
const AF='"Sakkal Majalla","Traditional Arabic","Geeza Pro","Noto Naskh Arabic","Amiri",serif',UF='"Segoe UI",Tahoma,"Geeza Pro","Noto Sans Arabic",Arial,sans-serif';
function makeSign(k){
  const two=(a,b,ic)=>cv(760,160,(g,w,h)=>{g.fillStyle='#123f40';g.fillRect(0,0,w,h);g.strokeStyle='#c9a25e';g.lineWidth=4;g.strokeRect(9,9,w-18,h-18);g.textAlign='center';g.direction='rtl';g.fillStyle='#f7eedb';g.font='600 72px '+UF;g.textBaseline='middle';g.fillText(a,w/2,58,w-60);g.fillStyle='#d8b673';g.font='400 34px '+UF;g.direction='ltr';g.fillText(b,w/2,122,w-60)});
  const C=CONTENT.signs[k];if(Array.isArray(C))return two(...C);
  if(C?.style==='gold')return cv(1680,216,(g,w,h)=>{g.fillStyle='#2b1a0e';g.fillRect(0,0,w,h);g.strokeStyle='#c99c52';g.lineWidth=5;g.strokeRect(8,8,w-16,h-16);g.textAlign='center';g.textBaseline='middle';g.font='700 160px '+AF;g.shadowColor='#2a1606';g.shadowBlur=6;g.shadowOffsetY=4;const q=g.createLinearGradient(0,20,0,h);q.addColorStop(0,'#ffe9b4');q.addColorStop(.5,'#e3b968');q.addColorStop(1,'#b98437');g.fillStyle=q;g.fillText(C.text,w/2,h*.47,w-60)});
  if(C?.style==='name')return cv(1500,274,(g,w,h)=>{g.fillStyle='#123f40';g.fillRect(0,0,w,h);g.strokeStyle='#c9a25e';g.lineWidth=6;g.strokeRect(12,12,w-24,h-24);g.textAlign='center';g.textBaseline='middle';g.fillStyle='#f3dca6';g.font='700 '+(/[\u0600-\u06ff]/.test(C.text[0])?170:130)+'px '+AF;g.fillText(C.text[0],w/2,108,w-80);g.font='600 40px '+UF;g.fillText(C.text[1]||'',w/2,222,w-80)});
  if(k==='exit')return cv(256,128,(g,w,h)=>{g.fillStyle='#0a8f4a';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.fillRect(150,18,58,92);g.fillStyle='#0a8f4a';g.fillRect(158,26,42,84);g.strokeStyle=g.fillStyle='#fff';g.lineWidth=10;g.lineCap='round';g.beginPath();g.arc(128,34,10,0,7);g.fill();g.beginPath();g.moveTo(122,50);g.lineTo(112,76);g.lineTo(130,90);g.lineTo(122,110);g.moveTo(112,76);g.lineTo(98,94);g.lineTo(80,94);g.moveTo(122,52);g.lineTo(142,64);g.moveTo(120,52);g.lineTo(98,62);g.stroke();g.lineWidth=8;g.beginPath();g.moveTo(66,64);g.lineTo(22,64);g.moveTo(40,46);g.lineTo(22,64);g.lineTo(40,82);g.stroke()});
  if(k.startsWith('lift:')){const L=k.slice(5).split(',').map(Number).sort((a,b)=>b-a);return cv(240,550,(g,w,h)=>{g.fillStyle='#17191b';g.fillRect(0,0,w,h);g.fillStyle='#ffb45a';g.font='600 70px '+UF;g.textAlign='center';g.textBaseline='middle';g.fillText('⇅',w/2,60);const p=420/L.length;L.forEach((t,i)=>{const y=120+(i+.5)*p,r=Math.min(40,p*.4);g.fillStyle='#d7d2c8';g.beginPath();g.arc(w/2,y,r,0,7);g.fill();g.fillStyle='#17191b';g.font='700 '+r*1.1+'px '+UF;g.direction='ltr';g.fillText(t,w/2,y+2)})})}
  if(C?.style==='board')return cv(1300,625,(g,w,h)=>{g.fillStyle='#23443a';g.fillRect(0,0,w,h);g.strokeStyle='#b98a52';g.lineWidth=18;g.strokeRect(9,9,w-18,h-18);g.fillStyle='#f2efe4e0';g.textAlign='center';C.text.forEach((t,i)=>{g.font='700 100px '+AF;g.fillText(t,w/2,190+i*150,w-100)})});
  return cv(8,8,(g)=>{g.fillStyle='#555';g.fillRect(0,0,8,8)})}
/* ---------- build ---------- */
async function loadUnit(n){
  const d=IDX.units[n],buf=(await bin(n+'.bin.gz',true)).buffer,g=new T.Group(),blk=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1);blk.needsUpdate=true;
  const L={};for(const l of['day','lamp'])L[l]=d.lm[l]?await texture(`${n}_${l}.webp`,false,false):blk;
  for(const l of['day','lamp'])if(L[l]!==blk){L[l].generateMipmaps=false;L[l].minFilter=T.LinearFilter}
  const r=d.range,flat=!d.lm.lamp;d.dyn.forEach((x,i)=>{x.g=new T.Group();x.g.position.set(x.pivot[0],0,x.pivot[1]);g.add(x.g);x.unit=n;x.o=0;doors.push(x)});
  const cache={};
  for(const m of d.meshes){
    const geo=new T.BufferGeometry(),q=new Uint16Array(buf,m.p,m.nv*4),pos=new Float32Array(m.nv*3),dy=m.dyn!==undefined?d.dyn[m.dyn]:null;
    for(let i=0;i<m.nv;i++)for(let k=0;k<3;k++)pos[i*3+k]=q[i*4+k]/65535*d.sz[k]+d.lo[k]-(dy&&k!==1?dy.pivot[k?1:0]:0);
    geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('normal',new T.BufferAttribute(new Int8Array(buf,m.n,m.nv*4),4,true));geo.setAttribute('uv',new T.BufferAttribute(new Float32Array(buf,m.uv,m.nv*2),2));
    if(m.lm!==undefined)geo.setAttribute('lm',new T.BufferAttribute(new Uint16Array(buf,m.lm,m.nv*2),2,true));
    else{const cd=new Uint8Array(buf,m.cd,m.nv*4),cl=new Uint8Array(buf,m.cl,m.nv*4);if(flat&&!r.lampv){cl.fill(150)}geo.setAttribute('cd',new T.BufferAttribute(cd,4,true));geo.setAttribute('cl',new T.BufferAttribute(cl,4,true))}
    geo.setIndex(new T.BufferAttribute(new Uint32Array(buf,m.i,m.ni),1));
    const lm=m.lm!==undefined&&!flat,key=m.mat+(lm?'L':'V');
    if(m.lm!==undefined&&flat){const c=new Uint8Array(m.nv*4).fill(150);geo.setAttribute('cd',new T.BufferAttribute(c,4,true));geo.setAttribute('cl',new T.BufferAttribute(c,4,true))}
    const mt=cache[key]||=material(m.mat,{lm,day:L.day,lamp:L.lamp,rD:(lm?r.day:r.dayv)||.001,rL:(lm?r.lamp:r.lampv)||(flat?1.2:.001),fill:n==='S'?U.noFill:U.fill,kD:n==='S'?U.kDo:{value:Object.values(IDX.meta.levels).find(q=>q.unit===n)?.day||1}});
    if(m.mat==='mirror')addMirrors(pos,geo.index.array);
    const me=new T.Mesh(geo,mt);me.matrixAutoUpdate=false;if(m.mat==='glass')me.renderOrder=5;(dy?dy.g:g).add(me);
  }
  // soft glow around fixtures
  if(d.glow.length){const G=new T.BufferGeometry(),p=[],a=[];for(const[x,y,h,s,k]of d.glow){p.push(x,h,y);a.push(s,k)}G.setAttribute('position',new T.Float32BufferAttribute(p,3));G.setAttribute('a',new T.Float32BufferAttribute(a,2));const m=new T.Points(G,glowMat);m.frustumCulled=false;m.renderOrder=9;g.add(m)}
  units[n]=g;scene.add(g)}
U.fill={value:.05};U.noFill={value:0};U.kDg={value:1};U.kDo={value:1};
const glowMat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{k:U.kL,hpx:{value:500},ex:{value:1}},vertexShader:'attribute vec2 a;varying float v;uniform float hpx;void main(){vec4 p=modelViewMatrix*vec4(position,1.);float d=-p.z;v=a.y*smoothstep(.3,1.5,d);p.xyz*=1.-min(.12/max(d,.2),.5);gl_Position=projectionMatrix*p;gl_PointSize=min(a.x*hpx*projectionMatrix[1][1]/max(d,.1),420.);}',fragmentShader:'varying float v;uniform float k,ex;void main(){float r=length(gl_PointCoord-.5)*2.;float g=pow(max(0.,1.-r),2.6);gl_FragColor=vec4(vec3(1.,.72,.42)*g*v*k*ex*.55,1.);}'});
function sky(){
  const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{t:{value:tex.sky},night:U.night},vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',fragmentShader:`varying vec3 d;uniform sampler2D t;uniform float night;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
  void main(){vec3 n=normalize(d);float el=asin(clamp(n.y,0.,1.)),az=atan(n.z,n.x);vec2 uv=vec2(az/6.28318+.5,el/1.5708);vec3 c=texture2D(t,vec2(uv.x,min(uv.y,.995))).rgb;vec3 sd=normalize(vec3(${SUN[0]},${SUN[2]},${SUN[1]}));float s=max(dot(n,sd),0.);vec3 day=pow(c,vec3(2.2))*1.5+vec3(1.,.8,.55)*(pow(s,900.)*14.+pow(s,24.)*.4);
  vec3 ni=mix(vec3(.055,.06,.09),vec3(.008,.013,.035),smoothstep(0.,.7,n.y));vec2 g=uv*vec2(420.,105.);vec2 id=floor(g);float r=h(id);ni+=step(.9965,r)*smoothstep(.35,.0,length(fract(g)-.5))*.7*smoothstep(.1,.4,n.y);
  gl_FragColor=vec4(mix(day,ni,night),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`});
  const s=new T.Mesh(new T.SphereGeometry(50,32,24),m);s.frustumCulled=false;s.renderOrder=-10;scene.add(s);return s}
/* ---------- world queries ---------- */
const pl={x:CONTENT.spawn.at[0],y:0,z:CONTENT.spawn.at[1],yaw:yawOf(CONTENT.spawn.look),pitch:.03,vx:0,vz:0,bob:0,h:1.66,lift:null};
const inPoly=(q,x,z)=>{let o=false;for(let i=0,j=q.length-1;i<q.length;j=i++){const[a,b]=q[i],[c,d]=q[j];if((b>z)!=(d>z)&&x<(c-a)*(z-b)/(d-b)+a)o=!o}return o};
const level=()=>clamp(Math.round(pl.y/FH),LV[0],LV[LV.length-1]);
function roomAt(l,x,z){for(const r of IDX.meta.rooms)if(r.fl===l&&inPoly(r.poly,x,z))return r;return null}
/* stairs in their own axes: u across, v from the half landing (0) to the entrance side (L) */
const loc=(S,x,z)=>{const a=x-S.o[0],b=z-S.o[1];return[a*S.eu[0]+b*S.eu[1],a*S.ev[0]+b*S.ev[1]]},at=(S,u,v)=>[S.o[0]+S.eu[0]*u+S.ev[0]*v,S.o[1]+S.eu[1]*u+S.ev[1]*v];
function stairHit(x,z,l){for(const S of IDX.meta.stairs)if(l>=S.k0-.12&&l<=S.k1+.12){const[u,v]=loc(S,x,z);if(u>0&&u<S.W&&v>0&&v<S.ye)return S}return null}
const outAt=(x,z)=>IDX.meta.outdoor.some(([a,b,c,d])=>x>=a&&x<=c&&z>=b&&z<=d);
/* height of the floor under a point, for somebody who is at height y */
function ground(x,z,y){const S=stairHit(x,z,y/FH);
  if(S){const[u,v]=loc(S,x,z);let b=null;const t=h=>{if(b===null||Math.abs(h-y)<Math.abs(b-y))b=h};
    for(let k=S.k0;k<S.k1;k++){const q=clamp((S.ye-v)/(S.ye-S.yl),0,1);if(v<S.yl)t(k*FH+FH/2);else if(u>S.W/2)t(k*FH+q*FH/2);else t(k*FH+FH-q*FH/2)}
    if(Math.abs(b-y)>=.4&&Math.abs(S.k0*FH-y)<Math.abs(b-y))b=S.k0*FH;return b}
  const l=Math.round(y/FH);return Math.abs(y-l*FH)>1.2?y:l*FH}
function collide(p,l){const R=.27;
  for(let it=0;it<3;it++){let hit=false;
    for(const[a,b,c,d,t]of IDX.meta.walls[l]){const dx=c-a,dz=d-b,L=dx*dx+dz*dz,u=clamp(((p.x-a)*dx+(p.z-b)*dz)/L,0,1),ex=p.x-a-u*dx,ez=p.z-b-u*dz,r=Math.hypot(ex,ez),m=R+t;if(r<m&&r>1e-5){p.x+=ex/r*(m-r);p.z+=ez/r*(m-r);hit=true}}
    for(const[f,x0,z0,x1,z1]of IDX.meta.cols)if(f===l){const cx=clamp(p.x,x0,x1),cz=clamp(p.z,z0,z1),ex=p.x-cx,ez=p.z-cz,r=Math.hypot(ex,ez);if(r<R){if(r>1e-5){p.x+=ex/r*(R-r);p.z+=ez/r*(R-r)}else{const q=[p.x-x0,x1-p.x,p.z-z0,z1-p.z],i=q.indexOf(Math.min(...q));i<2?p.x+=i?q[1]+R:-q[0]-R:p.z+=i>2?q[3]+R:-q[2]-R}hit=true}}
    if(!hit)break}}
/* one step on foot: walls push back, a place without a floor (no room, no outdoor ground) and a step higher than .3 m stop you, so nobody can fall, leave the model or pop up through a stair */
function step(x,z,X,Z,y){const l=clamp(Math.round(y/FH),LV[0],LV[LV.length-1]),g=ground(x,z,y);let edge=null;
  for(const[a,b]of[[X,Z],[X,z],[x,Z]]){const p={x:a,z:b};collide(p,l);if(!roomAt(l,p.x,p.z)&&!(l===0&&outAt(p.x,p.z)))continue;const h=ground(p.x,p.z,y);if(Math.abs(h-g)<=.3)return{x:p.x,z:p.z,g:h,edge};edge??=[p.x,p.z,g,h]}
  return{x,z,g,edge}}
/* ---------- reflections captured from the place you are standing in ---------- */
let pm,cube,cubeRT;
function probe(r,l){
  const key=(r?r.name+l:'street')+(st.night?'n':'d');if(probes.has(key))return probes.get(key);
  let c;if(!r)c=[pl.x,pl.z];else if(r.probe)c=r.probe;else{let x=0,z=0;for(const q of r.poly){x+=q[0];z+=q[1]}c=[x/r.poly.length,z/r.poly.length];if(!inPoly(r.poly,...c))c=[pl.x,pl.z];}
  if(!cube){cubeRT=new T.WebGLCubeRenderTarget(128,{type:T.HalfFloatType,generateMipmaps:false});cube=new T.CubeCamera(.1,120,cubeRT);pm=new T.PMREMGenerator(renderer)}
  cube.position.set(c[0],(r?l*FH:0)+1.5,c[1]);const e=scene.environment;scene.environment=null;const tm=renderer.toneMapping,xp=renderer.toneMappingExposure;skyM.position.copy(cube.position);cube.update(renderer,scene);const t0=pm.fromCubemap(cubeRT.texture);scene.environment=t0.texture;cube.update(renderer,scene);scene.environment=e; // twice, so metal sees metal lit and not black
  const t=pm.fromCubemap(cubeRT.texture).texture;t0.dispose();probes.set(key,t);return t}
/* ---------- movement, doors, lifts ---------- */
const keys={};
function pole(){return[(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),(keys.KeyD?1:0)-(keys.KeyA?1:0)]}
function walk(dt){
  let[f,r]=pole();const turn=(keys.ArrowLeft||keys.KeyQ?1:0)-(keys.ArrowRight||keys.KeyE?1:0);pl.turn=(pl.turn||0)+(turn*1.5-(pl.turn||0))*(1-Math.exp(-dt*8));pl.yaw+=pl.turn*dt;let n=Math.hypot(f,r);if((n||turn)&&(path||tour||lookTo))halt();if(n){sit(false);hint(false)}const au=auto(dt);if(au)n=1;if(n>1){f/=n;r/=n}
  const sp=(keys.ShiftLeft||keys.ShiftRight?3.4:1.9),s=Math.sin(pl.yaw),c=Math.cos(pl.yaw),tx=au?au[0]:(-s*f+c*r)*sp,tz=au?au[1]:(-c*f-s*r)*sp,k=1-Math.exp(-dt*9);
  pl.vx+=(tx-pl.vx)*k;pl.vz+=(tz-pl.vz)*k;const v=Math.hypot(pl.vx,pl.vz);if(v<.01&&!n)return;
  const p=step(pl.x,pl.z,pl.x+pl.vx*dt,pl.z+pl.vz*dt,pl.y);const d=Math.hypot(p.x-pl.x,p.z-pl.z);pl.x=p.x;pl.z=p.z;
  pl.bob+=d*1.35*PI}
function doorsTick(dt){const l=pl.y/FH;for(const d of doors){const near=Math.abs(l-d.fl)<.45&&Math.hypot(pl.x-d.c[0],pl.z-d.c[1])<(d.kind==='slide'?1.9:2.15)&&!(pl.lift&&d.kind==='slide');const t=near?1:0;if(Math.abs(d.o-t)>.001){d.o+=(t-d.o)*(1-Math.exp(-dt*(d.kind==='slide'?3.2:4)));if(Math.abs(d.o-t)<.004)d.o=t;
    if(d.kind==='slide')d.g.position.set(d.pivot[0]+d.slide[0]*d.o,0,d.pivot[1]+d.slide[1]*d.o);else d.g.rotation.y=-d.ang*d.o}}}
function ride(to){const l=level();if(pl.lift||to===l)return;pl.lift={t:0,from:l,to,dur:1.4+Math.abs(to-l)*1.3}}
function liftTick(dt){const q=pl.lift;if(!q)return;q.t+=dt;if(!q.m&&q.t>1.1+(q.dur-1.1)/2){q.m=1;pl.y=q.to*FH;visible()}if(q.t>q.dur+.5){pl.lift=null;acts();zoneTick(true)}}
/* ---------- visibility, zones ---------- */
function visible(){const l=level(),r=st.room,k=r?r.kind:'',open=!r||k==='outdoor'||k==='covered',S=k==='stair'&&IDX.meta.stairs.find(s=>s.name===r.name);
  for(const q in UN)if(units[UN[q]])units[UN[q]].visible=+q===l||open&&+q>=0||!!S&&+q>=S.k0&&+q<=S.k1;if(units.S)units.S.visible=l>=0;skyM.visible=l>=0}
let toastT;
function zoneTick(force){const l=level();let r=roomAt(l,pl.x,pl.z);if(r!==st.room||force){st.room=r;visible();const t=probe(r,l);scene.environment=t;
   const name=r?r.title:W_.outside;if(name&&st.started){$('where').innerHTML='<b>'+name+'</b><span>'+(r?FL[l]:W_.outside2)+'</span>'}
   acts()}
  }
function light(dt){const n=st.night?1:0;if(Math.abs(st.nk-n)>.001){st.nk+=clamp(n-st.nk,-dt*1.1,dt*1.1)}U.night.value=st.nk;
  const r=st.room,o=!r?1:r.kind==='outdoor'?.5:r.kind==='covered'?.12:0;U.kDo.value=TUNE.kDo;U.kL.value=TUNE.kL;
  const e=lerp(lerp(TUNE.ein,TUNE.eout,o),lerp(TUNE.ein,TUNE.eoutn,o),st.nk);st.exp+=(e-st.exp)*(1-Math.exp(-dt*2.2));renderer.toneMappingExposure=st.exp;glowMat.uniforms.ex.value=lerp(.35,1,Math.max(st.nk,1-o));
  scene.fog.color.setRGB(...(st.nk>.5?[.02,.025,.045]:[.72,.78,.84]))}
const TUNE={kDo:1,kL:1,ein:1.05,eout:.42,eoutn:1.3};
/* ---------- loop ---------- */
let skyM,last=0,dpr=1,acc=[],fit=0;
function logic(dt){
  if(st.started){if(!panelOpen()&&!pl.lift)walk(dt);posture(dt);easeLook(dt);tickTimers(dt);const g=ground(pl.x,pl.z,pl.y);if(!pl.lift)pl.y+=(g-pl.y)*(1-Math.exp(-dt*12))}
  liftTick(dt);doorsTick(dt);zoneTick();if(st.started)stairTick();light(dt);
}
function frame(now){requestAnimationFrame(frame);const raw=now-last;last=now;if(document.hidden)return;logic(Math.min(.05,raw/1000));
  const v=Math.hypot(pl.vx,pl.vz),a=Math.min(1,v/1.9)*.016;let sh=0;if(pl.lift&&pl.lift.t<pl.lift.dur)sh=Math.sin(now*.05)*.0015;
  camera.position.set(pl.x,pl.y+pl.h-Math.abs(Math.sin(pl.bob))*a+sh,pl.z);camera.rotation.set(pl.pitch,pl.yaw,0,'YXZ');skyM.position.copy(camera.position);
  reflect();renderer.render(scene,camera);
  if(st.started&&raw<400&&raw>0){acc.push(raw);if(acc.length>=45){acc.sort((x,y)=>x-y);const m=acc[22];acc=[];const mx=Math.min(devicePixelRatio||1,1.6);if(m>34&&dpr>.62){dpr=Math.max(.62,dpr*.87);size()}else if(m<18.5&&dpr<mx&&fit++<14){dpr=Math.min(mx,dpr*1.07);size()}st.ms=m}}
}
function size(){const w=innerWidth,h=innerHeight;camera.aspect=w/h;camera.fov=w<h?78:66;camera.updateProjectionMatrix();renderer.setPixelRatio(dpr);renderer.setSize(w,h);glowMat.uniforms.hpx.value=h*dpr/2}
/* ---------- interface ---------- */
const panelOpen=()=>!$('plan').hidden;
function go(x,z,l,yaw,pitch=0){halt();sit(false);stairBusy=false;pl.x=x;pl.z=z;pl.y=l*FH;pl.yaw=yaw;pl.pitch=pitch;pl.vx=pl.vz=0;pl.lift=null;const f=$('fade');f.style.transition='none';f.style.opacity=1;f.offsetWidth;f.style.transition='opacity .9s';f.style.opacity=0;zoneTick(true)}
let mapF=0;
function frameOf(){const X=[],Z=[];for(const r of IDX.meta.rooms)for(const[a,b]of r.poly){X.push(a);Z.push(b)}const O=IDX.meta.outdoor.length?3:0;return{x0:Math.min(...X)-.6,x1:Math.max(...X)+.6,z0:Math.min(...Z)-.6,z1:Math.max(...Z)+.6+O}}
function drawPlan(){const c=$('map'),g=c.getContext('2d'),B=frameOf(),s=c.width/(B.x1-B.x0);c.height=(B.z1-B.z0)*s;g.setTransform(s,0,0,s,-B.x0*s,-B.z0*s);g.fillStyle='#f7f3e8';g.fillRect(B.x0,B.z0,99,99);
  if(mapF===0)for(const[a,b,x,z]of IDX.meta.outdoor){g.fillStyle='#4a5a58';g.fillRect(a,b,x-a,z-b)}
  for(const r of IDX.meta.rooms)if(r.fl===mapF){g.beginPath();r.poly.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fillStyle=r.color||'#e6e8e2';g.fill()}
  g.strokeStyle='#23433d';g.lineCap='square';for(const[a,b,cc,d,t]of IDX.meta.walls[mapF]||[]){g.lineWidth=t*2;g.beginPath();g.moveTo(a,b);g.lineTo(cc,d);g.stroke()}
  g.fillStyle='#23433d';g.textAlign='center';g.textBaseline='middle';g.direction=document.documentElement.dir;const k=(B.x1-B.x0)/15.4;
  for(const r of IDX.meta.rooms)if(r.fl===mapF&&r.title){const[x,z,w]=labelAt(r);g.font=(w<3.2*k?.4:.62)*k+'px Tahoma';const t=r.title.split(' '),L=w<3.2*k?t:[r.title];L.forEach((q,i)=>g.fillText(q,x,z+(i-(L.length-1)/2)*.55*k,w-.2))}
  if(level()===mapF){g.save();g.translate(clamp(pl.x,B.x0+.5,B.x1-.5),clamp(pl.z,B.z0+.5,B.z1-.5));g.rotate(-pl.yaw);g.fillStyle='#c0392b';g.scale(k,k);g.beginPath();g.moveTo(0,-.75);g.lineTo(.5,.55);g.lineTo(0,.25);g.lineTo(-.5,.55);g.fill();g.restore()}
  [...$('floors').children].forEach(b=>b.setAttribute('aria-current',+b.dataset.f===mapF))}
/* a point that is surely inside the room, with the free width there */
function labelAt(r){const X=r.poly.map(p=>p[0]),Z=r.poly.map(p=>p[1]),cx=(Math.min(...X)+Math.max(...X))/2,cz=(Math.min(...Z)+Math.max(...Z))/2;let b=null;for(let i=1;i<24;i++)for(let j=1;j<24;j++){const x=lerp(Math.min(...X),Math.max(...X),i/24),z=lerp(Math.min(...Z),Math.max(...Z),j/24);if(!inPoly(r.poly,x,z))continue;const q=Math.hypot(x-cx,z-cz);if(!b||q<b[2])b=[x,z,q]}if(!b)return[cx,cz,1];let a=b[0],c=b[0];while(inPoly(r.poly,a-.1,b[1]))a-=.1;while(inPoly(r.poly,c+.1,b[1]))c+=.1;return[(a+c)/2,b[1],c-a]}
function openPlan(){mapF=level();$('plan').hidden=false;$('tips').hidden=true;document.exitPointerLock?.();drawPlan()}
$('map').onclick=e=>{const c=$('map'),b=c.getBoundingClientRect(),B=frameOf(),s=c.width/(B.x1-B.x0),x=(e.clientX-b.left)/b.width*c.width/s+B.x0,z=(e.clientY-b.top)/b.height*c.height/s+B.z0,r=roomAt(mapF,x,z);if(!r&&!(mapF===0&&outAt(x,z)))return;const p={x,z};const S=stairHit(x,z,mapF);if(S)[p.x,p.z]=at(S,S.W/2,S.L-.55);collide(p,mapF);const y=pl.yaw;go(p.x,p.z,mapF,y);$('plan').hidden=true};
function tips(){$('tiplist').innerHTML=CONTENT.tips.map((t,i)=>`<li><h3><i>${i+1}</i>${t.h}</h3><p>${t.p}</p>${t.go?`<button data-i="${i}">${W_.show}</button>`:''}</li>`).join('');$('tiplist').onclick=e=>{const i=e.target.dataset.i;if(i!==undefined){const[x,z,l,y,p]=CONTENT.tips[i].go;go(x,z,l,yawOf(y),p);if(innerWidth<900)$('tips').hidden=true}}}
function enter(){if(!st.started){st.started=true;document.body.classList.add('in');zoneTick(true)}renderer.domElement.focus()}
function lock(){try{const p=renderer.domElement.requestPointerLock?.();p?.catch?.(()=>{})}catch(e){}}
function ui(){
  $('enter').onclick=()=>{enter();hint(true)};moveUI();$('bNight').onclick=()=>{st.night=!st.night;$('bNight').setAttribute('aria-pressed',st.night);setTimeout(()=>zoneTick(true),950)};
  $('bPlan').onclick=()=>$('plan').hidden?openPlan():($('plan').hidden=true);$('bTips').onclick=()=>{$('tips').hidden=!$('tips').hidden;$('plan').hidden=true;document.exitPointerLock?.()};
  document.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>$(b.dataset.x).hidden=true);
  $('floors').onclick=e=>{if(e.target.dataset.f){mapF=+e.target.dataset.f;drawPlan()}};
  const el=renderer.domElement;let drag=null;
  el.tabIndex=0;el.style.outline='none';
  const look=(dx,dy,k)=>{pl.yaw-=dx*k;pl.pitch=clamp(pl.pitch-dy*k,-1.45,1.45);free=true;lookTo=null};
  el.addEventListener('pointerdown',e=>{if(!st.started||drag)return;window.focus();el.focus();el.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,m:0,t:performance.now()}});
  el.addEventListener('pointermove',e=>{if(document.pointerLockElement===el){if(Math.abs(e.movementX)<250)look(e.movementX,e.movementY,.0021);return}
    if(drag){if(drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.m+=Math.abs(dx)+Math.abs(dy);if(drag.m>7){el.style.cursor='grabbing';look(-dx,-dy,e.pointerType==='mouse'?.0035:.005)}drag.x=e.clientX;drag.y=e.clientY;return}
    if(st.started&&e.pointerType==='mouse'&&!path&&!tour&&!pl.lift){const a=aim(e.clientX,e.clientY);ring(a.floor?a:null)}});
  const up=e=>{if(!drag||drag.id!==e.pointerId)return;const d=drag;drag=null;el.style.cursor='';if(e.type==='pointerup'&&d.m<=7&&!document.pointerLockElement)clickWalk(e.clientX,e.clientY)};el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
  el.addEventListener('pointerleave',()=>{if(!path)ring(null)});
  addEventListener('keydown',e=>{keys[e.code]=1;if(/^Arrow|Space/.test(e.code)&&st.started)e.preventDefault();if(e.repeat||!st.started)return;if(e.code==='KeyM')$('bPlan').click();if(e.code==='KeyN')$('bNight').click();if(e.code==='KeyT')$('bTips').click();if(e.code==='KeyF')$('bFull').click();if(e.code==='KeyL')document.pointerLockElement?document.exitPointerLock():lock();if(e.code==='KeyH')document.body.classList.toggle('bare');const r=st.room;if(r?.kind==='lift'){const k=/^Digit\d$/.test(e.code)?+e.code[5]:NaN;if(r.levels.includes(k))ride(k)}});addEventListener('keyup',e=>keys[e.code]=0);addEventListener('blur',()=>{for(const k in keys)keys[k]=0});addEventListener('resize',size)}
/* ---------- start ---------- */
(async()=>{try{
  IDX=JSON.parse(new TextDecoder().decode(await bin('index.json')));FH=IDX.meta.FH;MT=IDX.meta.materials;SUN=IDX.meta.sun;for(const l in IDX.meta.levels){FL[l]=IDX.meta.levels[l].title;UN[l]=IDX.meta.levels[l].unit;LV.push(+l)}LV.sort((a,b)=>a-b);pl.y=CONTENT.spawn.level*FH;$('floors').innerHTML=LV.map(l=>`<button data-f="${l}">${FL[l]}</button>`).join('');
  renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.toneMapping=T.ACESFilmicToneMapping;renderer.outputColorSpace=T.SRGBColorSpace;$('stage').append(renderer.domElement);
  scene=new T.Scene();scene.fog=new T.Fog(0xb8c7d6,38,120);camera=new T.PerspectiveCamera(66,1,.05,160);
  const names=[...new Set(Object.values(IDX.units).flatMap(u=>u.meshes).map(m=>MT[m.mat]?.tex).filter(Boolean))],jobs=[];for(const n of names)jobs.push([n,true],[n+'_n',false]);jobs.push(['leaf',false],['sky',false]);let done=0;const tot=jobs.length+Object.keys(IDX.units).length,prog=()=>{$('bar').style.transform=`scaleX(${++done/tot})`};
  for(const[n,s]of jobs){tex[n]=await texture('tex/'+n+'.webp',s,n!=='sky');prog()}tex.sky.wrapS=T.RepeatWrapping;tex.sky.generateMipmaps=false;tex.sky.minFilter=T.LinearFilter;
  skyM=sky();for(const n in IDX.units){await loadUnit(n);prog()}
  scene.updateMatrixWorld(true);ui();tips();dpr=Math.min(devicePixelRatio||1,1);size();const q=new URLSearchParams(location.search);zoneTick(true);requestAnimationFrame(t=>{last=t;frame(t)});$('loading').hidden=true;$('go').hidden=false;window.DBG={mirrors,get index(){return IDX},W_,CONTENT,loc,at,labelAt,frameOf,outAt,step,logic,keys,route,walkTo,startTour,stairs,aim,nav,get path(){return path},get tour(){return tour},tick:dt=>{doorsTick(dt);light(dt)},draw:()=>{camera.position.set(pl.x,pl.y+pl.h,pl.z);camera.rotation.set(pl.pitch,pl.yaw,0,'YXZ');skyM.position.copy(camera.position);glowMat.uniforms.hpx.value=renderer.domElement.height/2;reflect();renderer.render(scene,camera)},st,pl,go,U,TUNE,units,doors,get env(){return scene.environment},probes,renderer,scene,camera,zoneTick,ride,ground,collide,size:(k)=>{dpr=k;size()}}
 }catch(e){console.error(e);$('loading').textContent=W_.fail+e.message+' (Edge / Chrome)'}})();
