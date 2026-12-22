/* Every word a visitor reads, the signs, the guided tour and the rules the test must prove. Places are [x, y] in plan metres. */
const CONTENT={
 lang:'en',            // 'en' or 'ar' (right to left). Add a language in words.js
 title:'Sample building',
 intro:'You are standing in the street. Walk to the door; it opens when you come close.',
 spawn:{at:[2,19],level:0,look:'-y'},   // look: the side you face: '+x' '-x' '+y' '-y'
 signs:{ // text of sign('key',...) in layout.py: [large line, small line]
  hall:['Main hall','Hauptraum'],library:['Library','Bibliothek'],stair:['Stair','Treppe'],
  name:{style:'name',text:['Sample House','COMMUNITY CENTRE']}},
 tour:[ // at, look, seconds, text; lift:n rides to level n; sit:true sits down
  {at:[2,15.6],look:'-y',s:3,say:'The entrance.'},
  {at:[4.5,7.6],look:'-y',s:4,say:'The main hall on the ground floor.'},
  {at:[5,12.4],look:'+y',s:1.5,lift:1,say:'Now we take the lift to the first floor.'},
  {at:[7,7.4],look:'-y',s:4,sit:true,say:'The library. The tour ends here; carry on by yourself.'}],
 tips:[ // optional notes for the owner, each with a place to stand: [x, y, level, look]
  {h:'Second way out',p:'The hall has one door. A fire engineer has to confirm the escape routes.',go:[4.5,6,0,'+y']}],
 routes:[ // checked by "node build.js test": ok:true must be walkable, ok:false must be impossible without going outside
  {name:'street to hall',level:0,from:[2,18],to:[4.5,5],ok:true},
  {name:'studio to hall',level:0,from:[11.5,7.5],to:[4.5,5],ok:true}]
};
