/* Runs inside the page. Contact sheets: two views of every room (from its two far ends), two of every stair, four outside. */
window.SHOTS=(()=>{const D=DBG,I=D.index,V=[],yaw=(a,b)=>Math.atan2(a[0]-b[0],a[1]-b[1]);
  for(const r of I.meta.rooms.filter(r=>!r.closed)){const N=D.nav(r.fl),S=r.kind==='stair'&&I.meta.stairs.find(s=>s.name===r.name),P=[];
    if(S){const a=D.at(S,S.W/2,S.L-.4),b=D.at(S,S.W/2,0);P.push([a,b,r.fl>S.k0?-.35:.15])}
    else if(r.kind==='lift'){const c=D.labelAt(r),d=D.doors.filter(d=>d.kind==='slide'&&d.fl===r.fl).sort((a,b)=>Math.hypot(a.c[0]-c[0],a.c[1]-c[1])-Math.hypot(b.c[0]-c[0],b.c[1]-c[1]))[0],e=d?d.c:[c[0],c[1]+1];P.push([c,e,0],[c,[2*c[0]-e[0],2*c[1]-e[1]],0])}
    else{const free=[];for(let j=0;j<N.h;j++)for(let i=0;i<N.w;i++){const x=N.x0+(i+.5)*.15,z=N.z0+(j+.5)*.15;if(N.d[j*N.w+i]>.36&&D.st&&inside(r.poly,x,z))free.push([x,z])}
      if(free.length){const m=[0,1].map(k=>free.reduce((s,p)=>s+p[k],0)/free.length),far=q=>free.reduce((a,b)=>Math.hypot(b[0]-q[0],b[1]-q[1])>Math.hypot(a[0]-q[0],a[1]-q[1])?b:a),a=far(m),b=far(a);P.push([a,b,-.04],[b,a,-.04])}}
    for(const[a,b,p]of P)V.push({n:I.meta.levels[r.fl].unit,t:r.fl+' '+(r.title||r.name),v:[a[0],a[1],r.fl,yaw(a,b),p]})}
  const X=I.meta.rooms.filter(r=>r.fl===0).flatMap(r=>r.poly),c=[0,1].map(k=>X.reduce((s,p)=>s+p[k],0)/X.length);for(const[x0,z0,x1,z1]of I.meta.outdoor)for(const p of[[x0+2,z1-2],[(x0+x1)/2,z1-2],[x1-2,z1-2],[(x0+x1)/2,z0+2]])V.push({n:'outside',t:'outside',v:[...p,0,p[1]===z0+2?yaw(p,[p[0]+3,z1]):yaw(p,c),.12]});
  function inside(q,x,z){let o=false;for(let i=0,j=q.length-1;i<q.length;j=i++){const[a,b]=q[i],[c,d]=q[j];if((b>z)!=(d>z)&&x<(c-a)*(z-b)/(d-b)+a)o=!o}return o}
  const groups=[];for(const v of V){let g=groups.filter(g=>g.n===v.n).pop();if(!g||g.L.length>=9){g={n:v.n,L:[]};groups.push(g)}g.L.push(v)}
  return{list:()=>groups.map((g,i)=>[g.n+'_'+(groups.slice(0,i).filter(q=>q.n===g.n).length+1),i]),
    view(a,night){const k={'+y':Math.PI,'-y':0,'+x':-Math.PI/2,'-x':Math.PI/2};groups.push({L:[{t:a.join(' '),v:[+a[0],+a[1],+a[2],k[a[3]]??+a[3],+a[4]||0]}],C:1,w:1280,h:760});return this.sheet(groups.length-1,night)},
    sheet(i,night){const L=groups[i].L,{C=3,w=640,h=380}=groups[i],c=document.createElement('canvas');c.width=w*C;c.height=h*Math.ceil(L.length/C);const g=c.getContext('2d');D.st.started=true;document.body.classList.add('in');D.st.night=!!night;D.st.nk=night;D.U.night.value=night;
      const el=D.renderer.domElement;D.renderer.setPixelRatio(1);D.renderer.setSize(w,h,false);D.camera.aspect=w/h;D.camera.fov=72;D.camera.updateProjectionMatrix();g.font='20px sans-serif';
      L.forEach((q,k)=>{D.go(...q.v);D.zoneTick(true);for(let j=0;j<60;j++)D.tick(.05);D.draw();const x=k%C*w,y=Math.floor(k/C)*h;g.drawImage(el,x,y,w,h);g.fillStyle='#000a';g.fillRect(x,y,g.measureText(q.t).width+16,28);g.fillStyle='#fff';g.fillText(q.t,x+8,y+21)});
      D.size(1);return c.toDataURL('image/jpeg',.88)}}})();0
