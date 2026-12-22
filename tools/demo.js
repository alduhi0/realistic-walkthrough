/* node tools/demo.js [project folder]
   Puts the web version of a finished project into docs/, which GitHub Pages shows as the live demo.
   Refuses a project whose light is still rough or whose web version is missing. Also takes its first day picture
   from shots/ as docs/preview.jpg, the picture at the top of README.md. Then commit and push. */
const fs=require('fs'),path=require('path'),{ROOT}=require('./common');
const P=path.resolve(process.argv[2]||path.join(ROOT,'project')),site=path.join(P,'online-site'),docs=path.join(ROOT,'docs');
const die=m=>{console.error(m);process.exit(1)};
if(!fs.existsSync(site))die(`no ${site}: run  node build.js update  in the project first`);
let q={};try{q=JSON.parse(fs.readFileSync(path.join(P,'model/out/quality.json'),'utf8'))}catch{}
const rough=Object.keys(q).filter(k=>q[k]!=='full');if(rough.length)die(`light in ${rough.join(', ')} is not full quality: run  node build.js update  (without fast) first`);
for(const f of fs.readdirSync(docs))if(!['.nojekyll','preview.jpg','mosque'].includes(f))   // docs/mosque is the real-project example, made elsewhere
  fs.rmSync(path.join(docs,f),{recursive:true});
fs.cpSync(site,docs,{recursive:true});
const shot=fs.existsSync(path.join(P,'shots'))&&fs.readdirSync(path.join(P,'shots')).find(f=>/_1_day\.jpg$/.test(f)&&!f.startsWith('outside'));
if(shot)fs.copyFileSync(path.join(P,'shots',shot),path.join(docs,'preview.jpg'));
console.log(`docs/ now holds the demo from ${P}${shot?' and preview.jpg from shots/'+shot:''}. Open docs/index.html to check, then commit and push.`);
