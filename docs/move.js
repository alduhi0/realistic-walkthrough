/* Walking for everyone: click a spot and walk there, on-screen arrows, stairs and lifts on one button, guided tour.
   Loaded before app.js and shares its top-level names. */
const HALF=Math.PI/2,NAV={},CELL=.15;let path=null,timers=[],tour=null,free=false,lookTo=null,ringM=null,stairBusy=false;
const turnTo=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
function nav(l){
  if(NAV[l])return NAV[l];
  const P=[...IDX.meta.rooms.filter(r=>r.fl===l).flatMap(r=>r.poly),...(l?[]:IDX.meta.outdoor.flatMap(([a,b,c,d])=>[[a,b],[c,d]]))],X=P.map(p=>p[0]),Z=P.map(p=>p[1]),x0=Math.min(...X)-1,x1=Math.max(...X)+1,z0=Math.min(...Z)-1,z1=Math.max(...Z)+1,w=Math.ceil((x1-x0)/CELL),h=Math.ceil((z1-z0)/CELL),d=new Float32Array(w*h).fill(.75),M=.75;
  const mark=(a,b,c,e,f)=>{for(let j=Math.max(0,Math.floor((b-M-z0)/CELL));j<Math.min(h,(e+M-z0)/CELL);j++)for(let i=Math.max(0,Math.floor((a-M-x0)/CELL));i<Math.min(w,(c+M-x0)/CELL);i++){const v=f(x0+(i+.5)*CELL,z0+(j+.5)*CELL),k=j*w+i;if(v<d[k])d[k]=v}};
  for(const[a,b,c,e,t]of IDX.meta.walls[l]){const dx=c-a,dz=e-b,L=dx*dx+dz*dz;mark(Math.min(a,c),Math.min(b,e),Math.max(a,c),Math.max(b,e),(x,z)=>{const u=clamp(((x-a)*dx+(z-b)*dz)/L,0,1);return Math.hypot(x-a-u*dx,z-b-u*dz)-t})}
  for(const[f,a,b,c,e]of IDX.meta.cols)if(f===l)mark(a,b,c,e,(x,z)=>Math.hypot(x-clamp(x,a,c),z-clamp(z,b,e)));
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const x=x0+(i+.5)*CELL,z=z0+(j+.5)*CELL;if(stairHit(x,z,l)||!(roomAt(l,x,z)||(l===0&&outAt(x,z))))d[j*w+i]=0}
  return NAV[l]={x0,z0,w,h,d,at:(x,z)=>{const i=Math.floor((x-x0)/CELL),j=Math.floor((z-z0)/CELL);return i<0||j<0||i>=w||j>=h?0:d[j*w+i]}}}
const OPEN=.3;
function nearest(n,x,z,OPEN=.3){const ci=Math.floor((x-n.x0)/CELL),cj=Math.floor((z-n.z0)/CELL);let best=-1,bd=1e9;for(let r=0;r<16;r++){for(let j=cj-r;j<=cj+r;j++)for(let i=ci-r;i<=ci+r;i++){if(Math.max(Math.abs(i-ci),Math.abs(j-cj))!==r||i<0||j<0||i>=n.w||j>=n.h)continue;if(n.d[j*n.w+i]<OPEN)continue;const q=(i-ci)**2+(j-cj)**2;if(q<bd){bd=q;best=j*n.w+i}}if(best>=0)return best}return -1}
function clear(n,a,b){const L=Math.hypot(b[0]-a[0],b[1]-a[1]),k=Math.ceil(L/.07);for(let i=1;i<k;i++)if(n.at(lerp(a[0],b[0],i/k),lerp(a[1],b[1],i/k))<OPEN+.02)return false;return true}
function route(l,x,z,X,Z){
  const n=nav(l),s=nearest(n,x,z),e=nearest(n,X,Z);if(s<0||e<0)return null;
  const g=new Float32Array(n.w*n.h).fill(1e9),from=new Int32Array(n.w*n.h).fill(-1),ei=e%n.w,ej=(e-ei)/n.w,H=[],K=[];
  const push=(v,k)=>{let i=H.length;H.push(v);K.push(k);while(i){const p=(i-1)>>1;if(K[p]<=k)break;H[i]=H[p];K[i]=K[p];i=p}H[i]=v;K[i]=k};
  const pop=()=>{const r=H[0],v=H.pop(),k=K.pop(),m=H.length;if(m){let i=0;for(;;){let c=2*i+1;if(c>=m)break;if(c+1<m&&K[c+1]<K[c])c++;if(K[c]>=k)break;H[i]=H[c];K[i]=K[c];i=c}H[i]=v;K[i]=k}return r};
  const hh=v=>{const i=v%n.w,j=(v-i)/n.w;return Math.hypot(i-ei,j-ej)};g[s]=0;push(s,hh(s));const shut=new Uint8Array(n.w*n.h);
  while(H.length){const v=pop();if(shut[v])continue;shut[v]=1;if(v===e)break;const i=v%n.w,j=(v-i)/n.w;
    for(let dj=-1;dj<2;dj++)for(let di=-1;di<2;di++){if(!di&&!dj)continue;const a=i+di,b=j+dj;if(a<0||b<0||a>=n.w||b>=n.h)continue;const u=b*n.w+a,c=n.d[u];if(c<OPEN||shut[u])continue;const q=g[v]+(di&&dj?1.414:1)*(1+Math.max(0,.65-c)*5);if(q<g[u]){g[u]=q;from[u]=v;push(u,q+hh(u))}}}
  if(g[e]>=1e9)return null;
  const P=[];for(let v=e;v>=0;v=from[v]){const i=v%n.w,j=(v-i)/n.w;P.unshift([n.x0+(i+.5)*CELL,n.z0+(j+.5)*CELL])}
  const O=[];let i=0;while(i<P.length-1){let j=Math.min(P.length-1,i+90);while(j>i+1&&!clear(n,P[i],P[j]))j--;O.push(P[j]);i=j}return O.length?O:[P[0]]}
/* a path is a list of points; done(true) on arrival, done(false) if the person takes over */
function follow(pts,o={}){if(path)path.done(false);free=false;lookTo=null;sit(false);return new Promise(done=>{path={pts,i:0,done,sp:o.sp||2,yaw:o.yaw,pitch:o.pitch,t:0,best:1e9,stairs:o.stairs}})}
function walkTo(x,z,o){const r=route(level(),pl.x,pl.z,x,z);if(!r)return Promise.resolve(false);return follow(r,o)}
function halt(){if(path){const p=path;path=null;stairBusy=false;p.done(false);acts()}if(tour)endTour();lookTo=null;ring(null)}
function auto(dt){ // returns the wanted velocity, or null
  if(!path)return null;const p=path;let q=p.pts[p.i],dx=q[0]-pl.x,dz=q[1]-pl.z,r=Math.hypot(dx,dz);const lastP=p.i===p.pts.length-1;
  if(r<(lastP?.09:.16)){p.i++;p.t=0;p.best=1e9;if(p.i>=p.pts.length){path=null;ring(null);if(p.yaw!==undefined)lookTo={yaw:p.yaw,pitch:p.pitch||0,t:0};p.done(true);return[0,0]}q=p.pts[p.i];dx=q[0]-pl.x;dz=q[1]-pl.z;r=Math.hypot(dx,dz)}
  if(r<p.best-.02){p.best=r;p.t=0}else if((p.t+=dt)>1.6){path=null;ring(null);stairBusy=false;p.done(false);return[0,0]}
  if(!free){const nx=p.stairs&&p.pts[p.i+1]&&r<.95?p.pts[p.i+1]:q,w=Math.atan2(pl.x-nx[0],pl.z-nx[1]),e=turnTo(pl.yaw,w);if(r>.35)pl.yaw+=e*(1-Math.exp(-dt*(p.stairs?3.8:2.6)));pl.pitch+=((p.stairs?(p.stairs<0?-.42:.06):-.04)-pl.pitch)*(1-Math.exp(-dt*1.5));
    if(r>.35&&Math.abs(e)>1.5&&!p.stairs)return[dx/r*.35,dz/r*.35]}
  const sp=p.sp*(p.i===p.pts.length-1?clamp(r*2.2,.3,1):1)*(keys.ShiftLeft?1.6:1);return[dx/r*sp,dz/r*sp]}
function easeLook(dt){if(!lookTo)return;const k=1-Math.exp(-dt*2.4);pl.yaw+=turnTo(pl.yaw,lookTo.yaw)*k;pl.pitch+=(lookTo.pitch-pl.pitch)*k;if((lookTo.t+=dt)>3)lookTo=null}
function tickTimers(dt){for(const t of timers)t.s-=dt;const d=timers.filter(t=>t.s<=0);timers=timers.filter(t=>t.s>0);d.forEach(t=>t.f())}
const wait=s=>new Promise(f=>timers.push({s,f}));
/* where does a click on the picture lead? follow the view line over the plan until a wall stops it or it meets the floor */
function aim(cx,cy){
  const v=new T.Vector3(cx/innerWidth*2-1,1-cy/innerHeight*2,.5).unproject(camera).sub(camera.position).normalize(),h=Math.hypot(v.x,v.z)||1e-6,l=level(),fy=ground(pl.x,pl.z,pl.y);
  const hit=v.y<-.01?(camera.position.y-fy)/-v.y*h:1e9,max=Math.min(hit,l===0&&!st.room?22:13),ux=v.x/h,uz=v.z/h;let x=pl.x,z=pl.z,wall=false,door=null;const DS=[];for(const d of doors)if(d.fl===l&&!DS.some(o=>o.c[0]===d.c[0]&&o.c[1]===d.c[1]))DS.push(d);
  const W=IDX.meta.walls[l];
  for(let s=.1;s<=max;s+=.08){const a=pl.x+ux*s,b=pl.z+uz*s;let stop=false;for(const[p,q,c,e,t]of W){const dx=c-p,dz=e-q,u=clamp(((a-p)*dx+(b-q)*dz)/(dx*dx+dz*dz),0,1);if(Math.hypot(a-p-u*dx,b-q-u*dz)<t+.03){stop=true;break}}
    if(stop){wall=true;break}if(!door)for(const d of DS)if(Math.hypot(a-d.c[0],b-d.c[1])<.62&&Math.hypot(pl.x-d.c[0],pl.z-d.c[1])>.8){door=d;break}if(!(roomAt(l,a,b)||(l===0&&outAt(a,b))))break;x=a;z=b}
  
  if(door&&(door.o<.5||wall||hit>max)){const n=nav(l),[c,e]=door.c,ax=n.at(c+.95,e)+n.at(c-.95,e)<n.at(c,e+.95)+n.at(c,e-.95),s=ax?Math.sign(uz)||1:Math.sign(ux)||1,nx=ax?0:s,nz=ax?s:0;
    for(let k=1.7;k>.7;k-=.2)if(n.at(c+nx*k,e+nz*k)>.3)return{x:c+nx*k,z:e+nz*k,door:true,yaw:Math.atan2(-nx,-nz),floor:false}}
  return{x,z,wall,floor:!wall&&hit<=max}}
function ring(p){if(!ringM){if(!p)return;ringM=new T.Mesh(new T.RingGeometry(.2,.27,40).rotateX(-PI/2),new T.MeshBasicMaterial({color:0xffd48a,transparent:true,opacity:.85,depthWrite:false,toneMapped:false,fog:false}));ringM.renderOrder=5;scene.add(ringM)}
  ringM.visible=!!p;if(p)ringM.position.set(p.x,level()*FH+.025,p.z)}
function clickWalk(cx,cy){
  if(tour)endTour();const a=aim(cx,cy),r=st.room;hint(false);if(stairBusy||pl.lift)return;
  const S=stairAt();if(S&&S.at!=='floor'){const A=loc(S,a.x,a.z),P=loc(S,pl.x,pl.z),up=S.at==='half'?A[0]<S.W/2:(A[1]<P[1])===(S.at==='low');stairs(up?1:-1);return}
  if(S&&stairHit(a.x,a.z,level())){const up=loc(S,a.x,a.z)[0]>S.W/2;if(up?S.canUp:S.canDown){stairs(up?1:-1);return}}
  const n=nav(level()),c0=a.wall?nearest(n,a.x-Math.sin(-pl.yaw)*.3,a.z+Math.cos(pl.yaw)*.3,.62):-1,c=c0>=0?c0:nearest(n,a.x,a.z);if(c>=0){const i=c%n.w;a.x=n.x0+(i+.5)*CELL;a.z=n.z0+((c-i)/n.w+.5)*CELL}
  walkTo(a.x,a.z,a.door?{yaw:a.yaw,pitch:0}:undefined);if(path)ring(a)}
/* stairs: two flights around a half landing. lo = flight that leaves the lower floor, hi = flight that reaches the upper one.
   Works from wherever you stand, so stopping half way never sends you back or past the floor you wanted. */
function stairAt(){const r=st.room,Q=r?.kind==='stair'&&IDX.meta.stairs.find(s=>s.name===r.name);if(!Q)return null;const S={...Q,min:Q.k0,max:Q.k1},v=loc(S,pl.x,pl.z)[1],y=pl.y;
  if(v>S.ye-.05||(Math.abs(y/FH-Math.round(y/FH))<.02)){S.at='floor';S.k=Math.round(y/FH)}else{S.k=Math.floor(y/FH);S.at=v<S.yl+.05?'half':y-S.k*FH<FH/2?'low':'high'}
  S.up=S.k+1;S.down=S.at==='floor'?S.k-1:S.k;S.canUp=S.up<=S.max;S.canDown=S.down>=S.min;return S}
async function stairs(dir){const S=stairAt();if(!S||stairBusy||(dir>0?!S.canUp:!S.canDown))return false;
  const v=S.yl*.55,e=(S.ye+S.L)/2,a=at(S,S.W*.75,e),b=at(S,S.W*.75,v),c=at(S,S.W*.25,v),d=at(S,S.W*.25,e),P=dir>0?{floor:[a,b,c,d],low:[b,c,d],half:[c,d],high:[d]}[S.at]:{floor:[d,c,b,a],high:[c,b,a],half:[b,a],low:[a]}[S.at];
  stairBusy=true;acts();const go_=follow(P,{stairs:dir,sp:1.45,yaw:Math.atan2(-S.ev[0],-S.ev[1]),pitch:-.03}),me=path,ok=await go_;if(!path||path===me){stairBusy=false;acts()}return ok}
let stairKey='';function stairTick(){const S=stairAt(),k=S?S.at+S.k:'';if(k!==stairKey){stairKey=k;if(!stairBusy)acts()}}
/* sitting on the carpet */
let seated=false;function sit(v){if(seated===v)return;seated=v;acts()}
function posture(dt){pl.h+=((seated?.82:1.66)-pl.h)*(1-Math.exp(-dt*2.6))}
/* buttons that belong to the place you are standing in */
function acts(){const e=$('act'),r=st.room,n=r?r.name:'',l=level(),B=[];if(!st.started||tour){e.hidden=true;return}
  if(r?.kind==='lift')for(const f of r.levels)B.push([FL[f],()=>ride(f),f===l]);
  else if(stairAt()&&!stairBusy){const S=stairAt();if(S.canUp)B.push([W_.up+FL[S.up],()=>stairs(1)]);if(S.canDown)B.push([W_.down+FL[S.down],()=>stairs(-1)])}
  else if(r?.kind==='hall')B.push([seated?W_.stand:W_.sit,()=>{halt();sit(!seated)}]);
  e.replaceChildren(...B.map(([t,f,c])=>{const b=document.createElement('button');b.textContent=t;b.onclick=f;if(c)b.setAttribute('aria-current','true');return b}));e.hidden=!B.length}
function hint(v){$('hint').hidden=!v}
/* guided tour */
async function startTour(){halt();const b=CONTENT.spawn;go(...b.at,b.level,yawOf(b.look),.03);const me=tour={};hint(false);acts();document.body.classList.add('touring');$('bTour').setAttribute('aria-pressed','true');
  for(const s of CONTENT.tour){cap(s.say);await walkTo(...s.at,{yaw:yawOf(s.look),pitch:s.pitch,sp:1.75});if(tour!==me)return;if(s.sit)sit(true);await wait(s.s);if(tour!==me)return;
    if(s.lift!==undefined){ride(s.lift);while(pl.lift){await wait(.2);if(tour!==me)return}await wait(.9);if(tour!==me)return}}
  endTour()}
function endTour(){if(!tour)return;tour=null;cap('');document.body.classList.remove('touring');$('bTour').setAttribute('aria-pressed','false');if(path){const p=path;path=null;p.done(false)}acts()}
function cap(t){$('cap').textContent=t;$('cap').hidden=!t}
function moveUI(){
  $('bTour').onclick=()=>{if(!st.started)enter();tour?endTour():startTour()};$('bHelp').onclick=()=>hint($('hint').hidden);$('hintX').onclick=()=>hint(false);
  $('enterTour').onclick=()=>{enter();startTour()};
  const F=$('bFull');if(!document.fullscreenEnabled)F.hidden=true;F.onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{});
  for(const b of $('pad').children){const k=b.dataset.k,off=()=>{keys[k]=0;b.classList.remove('on')};b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);halt();hint(false);keys[k]=1;b.classList.add('on')});for(const t of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(t,off);b.oncontextmenu=e=>e.preventDefault()}}
