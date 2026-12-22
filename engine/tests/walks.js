/* Runs inside the simulator page. Walks between many random pairs of places on every floor, the way a click does,
   and reports every walk that stops short although a route exists. */
(async()=>{const D=DBG,I=D.index;let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647,bad=[],n={walks:0,noroute:0};D.st.started=true;
  for(const l of Object.keys(I.meta.levels).map(Number)){const N=D.nav(l),free=[];for(let j=0;j<N.h;j++)for(let i=0;i<N.w;i++)if(N.d[j*N.w+i]>=.34)free.push([N.x0+(i+.5)*.15,N.z0+(j+.5)*.15]);
    for(let k=0;k<60;k++){const a=free[Math.floor(rnd()*free.length)],b=free[Math.floor(rnd()*free.length)];if(!D.route(l,...a,...b)){n.noroute++;continue}
      n.walks++;D.go(a[0],a[1],l,rnd()*6);D.logic(.03);D.walkTo(...b);let t=0;while(D.path&&t<150){D.logic(1/30);t+=1/30}await 0;
      const d=Math.hypot(D.pl.x-b[0],D.pl.z-b[1]);if(d>.4||Math.abs(D.pl.y-l*I.meta.FH)>.1)bad.push(`level ${l} ${a.map(v=>v.toFixed(1))} to ${b.map(v=>v.toFixed(1))}: stopped at ${D.pl.x.toFixed(1)},${D.pl.z.toFixed(1)} height ${D.pl.y.toFixed(2)}`)}}
  return {...n,bad}})()
