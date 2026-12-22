/* Runs inside the page. Proves CONTENT.routes: places that must be connected, and places that must stay separated. */
(async()=>{const D=DBG,r=[];D.st.started=true;document.body.classList.add('in');
  for(const q of D.CONTENT.routes){D.go(q.from[0],q.from[1],q.level,0);for(let i=0;i<9;i++)D.logic(1/30);const o0=D.outAt(...q.from);D.walkTo(...q.to);let k=0,street=false;
    while(D.path&&k<120){D.logic(1/30);k+=1/30;if(q.level===0&&D.outAt(D.pl.x,D.pl.z)&&!o0)street=true}await 0;await 0;
    const there=Math.hypot(D.pl.x-q.to[0],D.pl.z-q.to[1])<.9&&(q.ok||!street);r.push([there===q.ok,q.name+(q.ok?'':' stay separate')])}
  return r})()
