/* Walking for everyone: click a spot and walk there, on-screen arrows, stairs and lifts on one button, guided tour.
   Loaded before app.js and shares its top-level names. */
const HALF=Math.PI/2,NAV={},CELL=.15;let path=null,timers=[],tour=null,free=false,lookTo=null,ringM=null,stairBusy=false;
const turnTo=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
function nav(l){
  if(NAV[l])return NAV[l];
  const x0=l?-1:-13,x1=l?15:28,z0=1,z1=l?36:50,w=Math.ceil((x1-x0)/CELL),h=Math.ceil((z1-z0)/CELL),d=new Float32Array(w*h).fill(.75),M=.75;
  const mark=(a,b,c,e,f)=>{for(let j=Math.max(0,Math.floor((b-M-z0)/CELL));j<Math.min(h,(e+M-z0)/CELL);j++)for(let i=Math.max(0,Math.floor((a-M-x0)/CELL));i<Math.min(w,(c+M-x0)/CELL);i++){const v=f(x0+(i+.5)*CELL,z0+(j+.5)*CELL),k=j*w+i;if(v<d[k])d[k]=v}};
  for(const[a,b,c,e,t]of IDX.meta.walls[l]){const dx=c-a,dz=e-b,L=dx*dx+dz*dz;mark(Math.min(a,c),Math.min(b,e),Math.max(a,c),Math.max(b,e),(x,z)=>{const u=clamp(((x-a)*dx+(z-b)*dz)/L,0,1);return Math.hypot(x-a-u*dx,z-b-u*dz)-t})}
  for(const[f,a,b,c,e]of IDX.meta.cols)if(f===l)mark(a,b,c,e,(x,z)=>Math.hypot(x-clamp(x,a,c),z-clamp(z,b,e)));
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const x=x0+(i+.5)*CELL,z=z0+(j+.5)*CELL;if(STW(x,z)||(l<1&&SCH(x,z))||!(roomAt(l,x,z)||(l===0&&z>34.9)))d[j*w+i]=0}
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
    if(stop){wall=true;break}if(!door)for(const d of DS)if(Math.hypot(a-d.c[0],b-d.c[1])<.62&&Math.hypot(pl.x-d.c[0],pl.z-d.c[1])>.8){door=d;break}if(!(roomAt(l,a,b)||(l===0&&b>34.8)))break;x=a;z=b}
  
  if(door&&(door.o<.5||wall||hit>max)){const n=nav(l),[c,e]=door.c,ax=n.at(c+.95,e)+n.at(c-.95,e)<n.at(c,e+.95)+n.at(c,e-.95),s=ax?Math.sign(uz)||1:Math.sign(ux)||1,nx=ax?0:s,nz=ax?s:0;
    for(let k=1.7;k>.7;k-=.2)if(n.at(c+nx*k,e+nz*k)>.3)return{x:c+nx*k,z:e+nz*k,door:true,yaw:Math.atan2(-nx,-nz),floor:false}}
  return{x,z,wall,floor:!wall&&hit<=max}}
function ring(p){if(!ringM){if(!p)return;ringM=new T.Mesh(new T.RingGeometry(.2,.27,40).rotateX(-PI/2),new T.MeshBasicMaterial({color:0xffd48a,transparent:true,opacity:.85,depthWrite:false,toneMapped:false,fog:false}));ringM.renderOrder=5;scene.add(ringM)}
  ringM.visible=!!p;if(p)ringM.position.set(p.x,(level()===0&&p.z>39.05?-.13:level()*FH)+.025,p.z)}
function clickWalk(cx,cy){
  if(tour)endTour();const a=aim(cx,cy),r=st.room;hint(false);if(stairBusy||pl.lift)return;
  const S=stairAt();if(S&&S.at!=='floor'){const up=S.at==='half'?(a.x<S.mid)===(S.hi<S.lo):(a.z<pl.z)===(S.at==='low');stairs(up?1:-1);return}
  if(S&&(STW(a.x,a.z)||SCH(a.x,a.z)&&level()<1)){const up=(a.x>S.mid)===(S.lo>S.hi);if(up?S.canUp:S.canDown){stairs(up?1:-1);return}}
  const n=nav(level()),c0=a.wall?nearest(n,a.x-Math.sin(-pl.yaw)*.3,a.z+Math.cos(pl.yaw)*.3,.62):-1,c=c0>=0?c0:nearest(n,a.x,a.z);if(c>=0){const i=c%n.w;a.x=n.x0+(i+.5)*CELL;a.z=n.z0+((c-i)/n.w+.5)*CELL}
  walkTo(a.x,a.z,a.door?{yaw:a.yaw,pitch:0}:undefined);if(path)ring(a)}
/* stairs: two flights around a half landing. lo = flight that leaves the lower floor, hi = flight that reaches the upper one.
   Works from wherever you stand, so stopping half way never sends you back or past the floor you wanted. */
function stairAt(){const r=st.room,n=r?r.name:'';let S;
  if(/^st[AB]/.test(n)){const o=n==='stA'?0:6.6;S={lo:5.22+o,hi:3.78+o,mid:4.5+o,end:13.45,half:8.8,z0:9.35,z1:12.95,min:-1,max:2}}
  else if(n==='school')S={lo:3.13,hi:4.67,mid:3.9,end:34.25,half:29.55,z0:30.05,z1:33.75,min:-1,max:0};else return null;
  const y=pl.y;if(pl.z>S.z1-.05||(Math.abs(y/FH-Math.round(y/FH))<.02)){S.at='floor';S.k=Math.round(y/FH)}else{S.k=Math.floor(y/FH);S.at=pl.z<S.z0+.05?'half':y-S.k*FH<FH/2?'low':'high'}
  S.up=S.at==='floor'?S.k+1:S.k+1;S.down=S.at==='floor'?S.k-1:S.k;S.canUp=S.up<=S.max;S.canDown=S.down>=S.min;return S}
async function stairs(dir){const S=stairAt();if(!S||stairBusy||(dir>0?!S.canUp:!S.canDown))return false;
  const a=[S.lo,S.end],b=[S.lo,S.half],c=[S.hi,S.half],d=[S.hi,S.end],P=dir>0?{floor:[a,b,c,d],low:[b,c,d],half:[c,d],high:[d]}[S.at]:{floor:[d,c,b,a],high:[c,b,a],half:[b,a],low:[a]}[S.at];
  stairBusy=true;acts();const go_=follow(P,{stairs:dir,sp:1.45,yaw:S===null?0:Math.PI,pitch:-.03}),me=path,ok=await go_;if(!path||path===me){stairBusy=false;acts()}return ok}
let stairKey='';function stairTick(){const S=stairAt(),k=S?S.at+S.k:'';if(k!==stairKey){stairKey=k;if(!stairBusy)acts()}}
/* sitting on the carpet */
let seated=false;function sit(v){if(seated===v)return;seated=v;acts()}
function posture(dt){pl.h+=((seated?.82:1.66)-pl.h)*(1-Math.exp(-dt*2.6))}
/* buttons that belong to the place you are standing in */
function acts(){const e=$('act'),r=st.room,n=r?r.name:'',l=level(),B=[];if(!st.started||tour){e.hidden=true;return}
  if(/^lift/.test(n))for(const f of[-1,0,1,2])B.push([tr(FL[f]),()=>ride(f),f===l]);
  else if(stairAt()&&!stairBusy){const S=stairAt();if(S.canUp)B.push([tr('اطلع إلى')+' '+tr(FL[S.up]),()=>stairs(1)]);if(S.canDown)B.push([tr('انزل إلى')+' '+tr(FL[S.down]),()=>stairs(-1)])}
  else if(n==='hall'||n==='whall')B.push([tr(seated?'قم':'اجلس على السجاد'),()=>{halt();sit(!seated)}]);
  e.replaceChildren(...B.map(([t,f,c])=>{const b=document.createElement('button');b.textContent=t;b.onclick=f;if(c)b.setAttribute('aria-current','true');return b}));e.hidden=!B.length}
function hint(v){$('hint').hidden=!v}
/* guided tour */
const STOPS=[
 {at:[11.0,38.6],yaw:.12,pitch:.12,say:'واجهة المسجد على الشارع. البوابة اللي قدامك للرجال.',s:5},
 {at:[11.3,31.6],yaw:0,say:'حوش الرجال المكشوف، ومنه تدخل للمصلى والمصاعد والوضوء.',s:4},
 {at:[8.6,7.2],yaw:.5,pitch:-.08,say:'وضوء الرجال، في آخر الممر.',s:5},
 {at:[7.6,24.6],yaw:2*HALF,pitch:.05,say:'مصلى الرجال في الأرضي، والمحراب قدامك.',s:6},
 {at:[6.2,25.2],yaw:HALF,pitch:0,say:'هنا كانت الأبواب على حوش النساء. انحذفت وصار الجدار كامل.',s:6},
 {at:[7.8,32.2],yaw:2*HALF,pitch:.12,say:'المحراب والمنبر.',s:5},
 {at:[8.9,17.15],yaw:2*HALF,say:'الآن نطلع بالمصعد إلى الدور الأول.',s:1.5,lift:1},
 {at:[10.9,19.6],yaw:2*HALF-.75,pitch:.02,say:'مصلى الرجال في الدور الأول.',s:5},
 {at:[6.3,31.6],yaw:2*HALF,pitch:.14,say:'المحراب ونوافذ المشربية على الشارع.',s:6},
 {at:[6.3,25],yaw:2*HALF,pitch:.04,sit:true,say:'اجلس شوي وشوف المكان. الجولة خلصت، وتقدر تكمل بنفسك.',s:5}];
async function startTour(){halt();go(11.6,43.5,0,0,.06);const me=tour={};hint(false);acts();document.body.classList.add('touring');$('bTour').setAttribute('aria-pressed','true');
  for(const[i,s]of STOPS.entries()){capI=i;cap(TT('tour',i,s.say));await walkTo(...s.at,{yaw:s.yaw,pitch:s.pitch,sp:1.75});if(tour!==me)return;if(s.sit)sit(true);await wait(s.s);if(tour!==me)return;
    if(s.lift!==undefined){ride(s.lift);while(pl.lift){await wait(.2);if(tour!==me)return}await wait(.9);if(tour!==me)return}}
  endTour()}
function endTour(){if(!tour)return;tour=null;cap('');document.body.classList.remove('touring');$('bTour').setAttribute('aria-pressed','false');if(path){const p=path;path=null;p.done(false)}acts()}
let capI=-1;function recap(){if(tour&&capI>=0)cap(TT('tour',capI,STOPS[capI].say))}
function cap(t){$('cap').textContent=t;$('cap').hidden=!t}
function moveUI(){
  $('bTour').onclick=()=>{if(!st.started)enter();tour?endTour():startTour()};$('bHelp').onclick=()=>hint($('hint').hidden);$('hintX').onclick=()=>hint(false);
  $('enterTour').onclick=()=>{enter();startTour()};
  const F=$('bFull');if(!document.fullscreenEnabled)F.hidden=true;F.onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{});
  for(const b of $('pad').children){const k=b.dataset.k,off=()=>{keys[k]=0;b.classList.remove('on')};b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);halt();hint(false);keys[k]=1;b.classList.add('on')});for(const t of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(t,off);b.oncontextmenu=e=>e.preventDefault()}}
