/* node tools/release.js
   Makes the files to give to other people, from this repository, into dist/ (ignored by git):
     realistic-walkthrough.skill        Claude skill: rename to .zip, unpack into .claude/skills/
     realistic-walkthrough-agent.zip    for any agent program: unpack, put the plan in plan/, open the folder
     البرومبت-كلاود.md                  the prompt that goes with the skill
   Nothing generated (renders, tests, HTML) goes in. */
const fs=require('fs'),path=require('path'),zlib=require('zlib'),{ROOT,files}=require('./common');
const DIST=path.join(ROOT,'dist');fs.rmSync(DIST,{recursive:true,force:true});fs.mkdirSync(DIST);
function zip(out,entries){ // entries: [name in zip, file on disk]
  const L=[],C=[];let off=0;const t=new Date(),time=(t.getHours()<<11)|(t.getMinutes()<<5)|(t.getSeconds()>>1),date=((t.getFullYear()-1980)<<9)|((t.getMonth()+1)<<5)|t.getDate();
  for(const[name,file] of entries){
    const raw=fs.readFileSync(file),z=zlib.deflateRawSync(raw,{level:9}),n=Buffer.from(name,'utf8'),crc=zlib.crc32(raw);
    const h=Buffer.alloc(30);h.writeUInt32LE(0x04034b50,0);h.writeUInt16LE(20,4);h.writeUInt16LE(0x800,6);h.writeUInt16LE(8,8);h.writeUInt16LE(time,10);h.writeUInt16LE(date,12);
    h.writeUInt32LE(crc,14);h.writeUInt32LE(z.length,18);h.writeUInt32LE(raw.length,22);h.writeUInt16LE(n.length,26);L.push(h,n,z);
    const c=Buffer.alloc(46);c.writeUInt32LE(0x02014b50,0);c.writeUInt16LE(20,4);c.writeUInt16LE(20,6);c.writeUInt16LE(0x800,8);c.writeUInt16LE(8,10);c.writeUInt16LE(time,12);c.writeUInt16LE(date,14);
    c.writeUInt32LE(crc,16);c.writeUInt32LE(z.length,20);c.writeUInt32LE(raw.length,24);c.writeUInt16LE(n.length,28);c.writeUInt32LE(off,42);C.push(c,n);off+=30+n.length+z.length}
  const cd=Buffer.concat(C),e=Buffer.alloc(22);e.writeUInt32LE(0x06054b50,0);e.writeUInt16LE(entries.length,8);e.writeUInt16LE(entries.length,10);e.writeUInt32LE(cd.length,12);e.writeUInt32LE(off,16);
  fs.writeFileSync(out,Buffer.concat([...L,cd,e]));console.log(`${path.relative(ROOT,out)}  ${entries.length} files, ${(fs.statSync(out).size/1e6).toFixed(1)} MB`)}
const pick=(top,list)=>list.flatMap(x=>fs.statSync(path.join(ROOT,x)).isDirectory()?files(x):[x]).map(f=>[top+'/'+f,path.join(ROOT,f)]);
const base=['LICENSE','THIRD-PARTY.md','engine','references'];
zip(path.join(DIST,'realistic-walkthrough.skill'),pick('realistic-walkthrough',['SKILL.md',...base]));
zip(path.join(DIST,'realistic-walkthrough-agent.zip'),[...pick('realistic-walkthrough-agent',['AGENTS.md','CLAUDE.md','GEMINI.md','SKILL.md',...base,'plan']),
  ['realistic-walkthrough-agent/ابدأ-هنا.md',path.join(ROOT,'prompts/agent-ابدأ-هنا.md')]]);
fs.copyFileSync(path.join(ROOT,'prompts/claude-skill-البرومبت.md'),path.join(DIST,'البرومبت-كلاود.md'));
