/* Runs inside the page. Presses every button the way a visitor does: enter, lifts, stairs, sitting, plan, notes, night, tour. */
(async()=>{const D=DBG,I=D.index,W=D.W_,FH=I.meta.FH,LV=Object.keys(I.meta.levels).map(Number).sort((a,b)=>a-b),FL=l=>I.meta.levels[l].title,$=i=>document.getElementById(i),bad=[];let n=0;
  const ok=(g,t)=>{n++;if(!g)bad.push(t)},run=async(s,until)=>{for(let t=0;t<s;t+=1/30){D.logic(1/30);await 0;if(until&&until())return true}return !until},btn=t=>[...$('act').children].find(b=>b.textContent.includes(t)),height=l=>Math.abs(D.pl.y-l*FH)<.05;
  for(const u of Object.values(I.units))for(const m of u.meshes)if(m.mat.startsWith('cv:')){const k=m.mat.slice(3);ok(k==='exit'||k.startsWith('lift:')||D.CONTENT.signs[k],`sign "${k}" has no text in content.js`)}
  if(!$('go').hidden&&!document.body.classList.contains('in'))$('enter').click();ok(D.st.started,'enter button');
  $('bHelp').click();const h=$('hint').hidden;$('bHelp').click();ok($('hint').hidden!==h,'help button');$('hintX').click();ok($('hint').hidden,'close help');
  for(const r of I.meta.rooms.filter(r=>r.kind==='lift')){const[x,z]=D.labelAt(r);for(const b of r.levels)if(b!==r.fl){const T=`lift ${r.name} from ${r.fl} to ${b}`;D.go(x,z,r.fl,0);await run(.2);const q=btn(FL(b));if(!q){ok(0,T+': no button');continue}
    q.click();await run(12,()=>!D.pl.lift);await run(1);ok(!D.pl.lift&&height(b)&&D.st.room?.name===r.name,T);
    const N=D.nav(b);let out=null;for(let j=0;j<N.h;j++)for(let i=0;i<N.w;i++)if(N.d[j*N.w+i]>.4){const p=[N.x0+(i+.5)*.15,N.z0+(j+.5)*.15],d=Math.hypot(p[0]-x,p[1]-z);if(d>1.9&&d<4&&D.route(b,x,z,...p)&&(!out||d<out[2]))out=[...p,d]}
    if(!out){ok(0,T+': no way out of the cab');continue}D.walkTo(out[0],out[1]);await run(20,()=>!D.path);ok(Math.hypot(D.pl.x-out[0],D.pl.z-out[1])<.6,T+': walk out of the cab')}}
  for(const S of I.meta.stairs){const s='stair '+S.name,[x,z]=D.at(S,S.W/2,S.L-.5);for(let l=S.k0;l<S.k1;l++){D.go(x,z,l,0);await run(.3);const u=btn(W.up);ok(u,`${s} level ${l}: no up button`);if(!u)continue;u.click();await run(60,()=>!D.path);ok(height(l+1),`${s} up from ${l}: height ${D.pl.y.toFixed(2)}`);
      const d=btn(W.down);if(!d){ok(0,`${s} level ${l+1}: no down button`);continue}d.click();await run(4);D.keys.KeyS=1;await run(.3);D.keys.KeyS=0;await run(1);const m=D.pl.y;await run(3);ok(Math.abs(D.pl.y-m)<.05,s+': slides while standing half way');
      const e=btn(W.down);ok(e,`${s}: no button half way down to ${l}`);if(e){e.click();await run(60,()=>!D.path);ok(height(l),`${s} down to ${l}: height ${D.pl.y.toFixed(2)}`)}}}
  for(const r of I.meta.rooms.filter(r=>r.kind==='hall')){const[x,z]=D.labelAt(r);D.go(x,z,r.fl,0);await run(.3);btn(W.sit)?.click();await run(3);ok(D.pl.h<1,'sit in '+r.fl+' '+r.name);btn(W.stand)?.click();await run(3);ok(D.pl.h>1.5,'stand in '+r.fl+' '+r.name)}
  const map=$('map');for(const l of LV)for(const r of I.meta.rooms.filter(r=>r.fl===l&&r.title)){const T=l+' '+r.name;$('plan').hidden&&$('bPlan').click();[...$('floors').children].find(b=>+b.dataset.f===l).click();const c=D.labelAt(r),B=D.frameOf(),b=map.getBoundingClientRect(),s=map.width/(B.x1-B.x0);
      map.onclick({clientX:b.left+(c[0]-B.x0)*s*b.width/map.width,clientY:b.top+(c[1]-B.z0)*s*b.height/map.height});await run(.4);ok($('plan').hidden&&D.st.room?.name===r.name&&Math.abs(D.pl.y-l*FH)<.3,`plan: click on ${T} leads to ${D.st.room?.name} height ${D.pl.y.toFixed(1)}`);
      const q=[D.pl.x,D.pl.z];let free=false;for(const k of['KeyW','KeyS','KeyA','KeyD']){D.keys[k]=1;await run(.5);D.keys[k]=0;if(Math.hypot(D.pl.x-q[0],D.pl.z-q[1])>.3)free=true}ok(free,'plan: stuck after a click on '+T)}
  $('plan').hidden=true;
  if(D.CONTENT.tips.length){$('bTips').click();ok(!$('tips').hidden,'notes open');for(const b of $('tiplist').querySelectorAll('button')){$('tips').hidden=false;b.click();const y=D.pl.y;await run(1);ok(Math.abs(D.pl.y-y)<.5,`note ${+b.dataset.i+1}: height ${y.toFixed(1)} to ${D.pl.y.toFixed(1)}`)}$('tips').hidden=true}
  const was=D.st.night;$('bNight').click();ok(D.st.night!==was,'night button');await run(2);$('bNight').click();await run(2);
  const U=D.CONTENT.tour;if(U.length){let lv=D.CONTENT.spawn.level;const want=U.map(s=>{const w=[s.at,lv];if(s.lift!==undefined)lv=s.lift;return w}),hit=new Set();$('bTour').click();ok(D.tour,'tour starts');
    for(let t=0;D.tour&&t<900;t+=1/30){D.logic(1/30);await 0;await 0;want.forEach(([p,l],i)=>{if(Math.hypot(D.pl.x-p[0],D.pl.z-p[1])<.6&&Math.abs(D.pl.y-l*FH)<.3)hit.add(i)})}
    ok(!D.tour,'tour never ends');want.forEach((w,i)=>ok(hit.has(i),'tour does not reach stop '+(i+1)));$('bTour').click();await run(3);$('bTour').click();ok(!D.tour&&!D.path,'tour stops on request')}
  return{checked:n,bad}})()
