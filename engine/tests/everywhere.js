/* Runs inside the simulator page. Visits every spot a person can reach on foot, starting in the street,
   and reports sudden falls, ways out of the building, rooms nobody can enter and places where you get stuck. */
(async()=>{
  const D=DBG,I=D.index,FH=I.meta.FH,C=.1,HZ=.3,seen=new Map(),Q=[],falls=new Map(),edges=new Map(),out=new Map(),rooms=new Set(),LV=Object.keys(I.meta.levels).map(Number).sort((a,b)=>a-b);
  const inP=(q,x,z)=>{let o=false;for(let i=0,j=q.length-1;i<q.length;j=i++){const[a,b]=q[i],[c,d]=q[j];if((b>z)!=(d>z)&&x<(c-a)*(z-b)/(d-b)+a)o=!o}return o};
  const at=(l,x,z)=>I.meta.rooms.find(r=>r.fl===l&&inP(r.poly,x,z)),near=(m,x,z,y,t)=>{const k=[x,z].map(v=>Math.round(v)).join()+','+(Math.round(y/FH*2)/2);if(!m.has(k))m.set(k,t+` at x ${x.toFixed(1)} y ${z.toFixed(1)} height ${y.toFixed(1)}`)};
  const add=(x,z,y)=>{const k=Math.round(x/C)+'|'+Math.round(z/C)+'|'+Math.round(y/HZ);if(!seen.has(k)){seen.set(k,1);Q.push([x,z,y])}};
  const push=(x,z,y)=>{const l=Math.max(LV[0],Math.min(LV[LV.length-1],Math.round(y/FH))),r=at(l,x,z);if(r)rooms.add(l+':'+r.name);
    else if(l!==0||!D.outAt(x,z)){near(out,x,z,y,'outside every room');return}add(x,z,y)};
  const run=()=>{let n=0;while(Q.length){const[x,z,y]=Q.pop();if(++n>900000)return false;
    for(let a=0;a<12;a++){let X=x,Z=z,Y=y,ok=true;const ux=Math.cos(a*Math.PI/6)*.065,uz=Math.sin(a*Math.PI/6)*.065;
      for(let s=0;s<2;s++){const p=D.step(X,Z,X+ux,Z+uz,Y);if(p.edge)near(edges,p.edge[0],p.edge[1],p.edge[2],`stopped between ${p.edge[2].toFixed(1)} and ${p.edge[3].toFixed(1)}`);
        if(Math.abs(p.g-Y)>.31){near(falls,p.x,p.z,Y,`jumps from ${Y.toFixed(2)} to ${p.g.toFixed(2)}`);ok=false;break}X=p.x;Z=p.z;Y=p.g}
      if(ok)push(X,Z,Y)}}return true};
  push(...D.CONTENT.spawn.at,D.CONTENT.spawn.level*FH);const complete=run();
  const onFoot=new Set(rooms);for(const r of I.meta.rooms)if(r.kind==='lift'||r.closed)onFoot.add(r.fl+':'+r.name);
  const never=I.meta.rooms.filter(r=>!onFoot.has(r.fl+':'+r.name)).map(r=>r.fl+':'+r.name+' '+(r.title||''));
  return {complete,spots:seen.size,rooms:rooms.size+' of '+I.meta.rooms.length,falls:[...falls.values()],edges:[...edges.values()],out:[...out.values()],never};
})()
