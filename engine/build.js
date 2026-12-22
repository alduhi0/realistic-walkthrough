/* One tool for the whole project. Run from this folder:  node build.js <command>
   update [fast]     render what changed in model/, then rebuild every output (default). Without "fast" it also renders again
                     in full quality what so far has only rough light. Cut off? Run it again: finished parts are kept
   check             only say which parts changed
   render F1 [fast]  render the named parts (units in project.json, or S = outside; comma separated). "fast" = rough light for a quick look
   web               rebuild outputs after editing web/ (no rendering, seconds)
   export            write the viewer data again without rendering (after room gain=, level "day", materials.json)
   textures          redraw web/tex from model/tex.py, then rebuild
   texture NAME FOLDER [metres]   take a downloaded colour + normal picture into the project
   shots             pictures of every room, day and night, into shots/ : look at them before you show anybody
   shots 6,16,0,-y   one picture from x 6, y 16, level 0, looking toward -y (a fifth number looks up or down)
   test              open the finished file in a browser and walk everywhere in it
   blend             write a copy of the building to open in Blender
   serve             live version on http://localhost:8123 */
const fs=require('fs'),path=require('path'),os=require('os'),{spawnSync,spawn}=require('child_process');
const D=__dirname,W=path.join(D,'web'),M=path.join(D,'model'),OUT=path.join(M,'out'),ROOT=path.dirname(D);
const CONF=JSON.parse(fs.readFileSync(path.join(D,'project.json'),'utf8')),FILE=path.join(D,CONF.name+'.html'),ONLINE=path.join(D,'online-site'),UNITS=['S',...Object.values(CONF.levels).map(l=>l.unit)];
const [cmd='update',...args]=process.argv.slice(2),read=f=>fs.readFileSync(path.join(W,f),'utf8'),die=m=>{console.error(m);process.exit(1)};

function blender(){
  if(process.env.BLENDER)return process.env.BLENDER;
  const base='C:/Program Files/Blender Foundation';
  if(fs.existsSync(base)){const v=fs.readdirSync(base).sort().reverse(),e=[...v.filter(x=>x.endsWith('4.2')),...v].map(x=>`${base}/${x}/blender.exe`).find(fs.existsSync);if(e)return e}
  const mac='/Applications/Blender.app/Contents/MacOS/Blender';return fs.existsSync(mac)?mac:'blender'}
function py(script,a=[],ok=/./){
  const r=spawnSync(blender(),['-b','--factory-startup','-P',path.join(M,script),'--',...a],{encoding:'utf8',maxBuffer:1<<28});
  if(r.error)die('Blender not found. Install Blender 4.2, or set BLENDER to the full path of its program.');
  const t=r.stdout+r.stderr;if(/Traceback|^STOP/m.test(t)||!ok.test(t))die(t.split('\n').filter(l=>!l.startsWith('Fra:')).slice(-25).join('\n'));return t}
const changed=()=>py('fingerprint.py',[],/CHANGED=/).match(/CHANGED=(.*)/)[1].trim().split(',').filter(Boolean);

/* what out/ holds for each part: 'full', 'fast' (rough light) or 'open' (a render that was cut off) */
const QF=path.join(OUT,'quality.json'),quality=()=>{try{return JSON.parse(fs.readFileSync(QF,'utf8'))}catch{return{}}},mark=(n,q)=>{fs.mkdirSync(OUT,{recursive:true});fs.writeFileSync(QF,JSON.stringify({...quality(),[n]:q}))},rough=()=>{const q=quality();return UNITS.filter(n=>q[n]==='fast')};
function todo(fast){const c=changed(),q=quality();return UNITS.filter(n=>c.includes(n)||q[n]==='open'||!fast&&q[n]==='fast')}
function render(list,fast){
  for(const n of list){const t=Date.now();mark(n,'open');console.log(`rendering ${n} …`);
    py('bake.py',['big,prop',n,fast?'.5':'.85',fast?'.1':'.45'],/BAKEDONE/);py('denoise.py');
    for(const f of fs.readdirSync(OUT))if(f.endsWith('_raw.npy'))fs.unlinkSync(path.join(OUT,f));
    mark(n,fast?'fast':'full');
    console.log(`${n} done in ${((Date.now()-t)/6e4).toFixed(1)} min`)}
  console.log('exporting …');py('export.py',[],/EXPORTDONE/)}

const SCRIPTS=['three.js','content.js','words.js','move.js','app.js'],TAGS=SCRIPTS.map(s=>`<script src="${s}"></script>`).join('');
/* only the pictures the building uses */
function used(ix,x){const t=new Set(['sky','leaf']);for(const u of Object.values(ix.units))for(const m of u.meshes)t.add(ix.meta.materials[m.mat]?.tex);return t.has(x.replace(/(_n)?\.webp$/,''))}
function web(){
  const ix=JSON.parse(read('index.json')),ids=['index.json',...fs.readdirSync(path.join(W,'tex')).filter(x=>used(ix,x)).map(x=>'tex/'+x)];
  for(const n in ix.units){ids.push(n+'.bin.gz');for(const l of['day','lamp'])if(ix.units[n].lm[l])ids.push(`${n}_${l}.webp`)}
  const shell=read('shell.html');if(!shell.includes(TAGS)||!shell.includes('<!--DATA-->'))die('web/shell.html lost its script tags or the DATA mark');
  // 1. one file that works without internet
  const data=ids.map(id=>`<script type="text/plain" id="d:${id}">${fs.readFileSync(path.join(W,id)).toString('base64')}</script>`).join('\n');
  const js=SCRIPTS.map(n=>'<script>'+read(n).replace(/<\/script/g,'<\\/script')+'</script>').join('');
  fs.writeFileSync(FILE,shell.replace('<!--DATA-->',()=>data).replace(TAGS,()=>js));
  // 2. the same thing in small files for a web host (a page there may be 16 MB at most)
  fs.rmSync(ONLINE,{recursive:true,force:true});fs.mkdirSync(path.join(ONLINE,'tex'),{recursive:true});
  for(const id of ids)if(id.endsWith('.gz'))fs.writeFileSync(path.join(ONLINE,id.replace('.gz','')+'.json'),JSON.stringify(fs.readFileSync(path.join(W,id)).toString('base64')));else fs.copyFileSync(path.join(W,id),path.join(ONLINE,id));
  for(const s of SCRIPTS)fs.copyFileSync(path.join(W,s),path.join(ONLINE,s));
  fs.writeFileSync(path.join(ONLINE,'index.html'),shell.replace('<html ','<html data-b64="1" ').replace(',viewport-fit=cover','').replace('</title>',()=>'</title>'));
  console.log(`written: ${path.basename(FILE)} (${(fs.statSync(FILE).size/1e6).toFixed(1)} MB), online-site/`)}

function serve(port=8123){
  const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webp':'image/webp'};
  const s=require('http').createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);
    r.setHeader('Cache-Control','no-store');
    if(u==='/'){r.setHeader('Content-Type','text/html');return r.end(read('shell.html'))}
    const x=u.startsWith('/online-site/')?path.join(D,u):path.join(W,u);if(!x.startsWith(D)){r.statusCode=403;return r.end()}
    fs.readFile(x,(e,d)=>{if(e){r.statusCode=404;return r.end()}r.setHeader('Content-Type',types[path.extname(x)]||'application/octet-stream');r.end(d)})});
  s.listen(port,'127.0.0.1',()=>console.log(`open http://localhost:${port}   (Ctrl+C to stop)`));return s}

/* opens the finished file in a browser without a window and hands a function that runs code inside the page */
async function page(work,gl){
  const exe=process.env.BROWSER_EXE||['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome','/usr/bin/chromium'].find(fs.existsSync);if(!exe)die('set BROWSER_EXE to the full path of Edge or Chrome');
  const prof=fs.mkdtempSync(path.join(os.tmpdir(),'walk-')),S=ms=>new Promise(r=>setTimeout(r,ms)),port=9300+Math.floor(Math.random()*600);
  const p=spawn(exe,['--headless=new','--use-angle=swiftshader','--enable-unsafe-swiftshader','--user-data-dir='+prof,'--window-size=1280,720','--remote-debugging-port='+port,require('url').pathToFileURL(FILE).href],{stdio:'ignore'});let c,err;
  try{let t;for(let i=0;i<30&&!t;i++){await S(1000);try{t=(await(await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x=>x.url.startsWith('file:'))}catch{}}
    if(!t)throw Error('the browser did not open');
    const w=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>w.onopen=r);let id=0;const P={},log=[];w.onmessage=m=>{const d=JSON.parse(m.data);if(d.method==='Runtime.exceptionThrown')log.push(d.params.exceptionDetails.exception?.description||d.params.exceptionDetails.text);if(d.method==='Runtime.consoleAPICalled'&&d.params.type==='error')log.push(d.params.args.map(a=>a.description||a.value).join(' '));P[d.id]?.(d.result)};
    c=(method,params={})=>new Promise(r=>{P[++id]=r;w.send(JSON.stringify({id,method,params}))});await c('Runtime.enable');
    const ev=async e=>{const r=await c('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||'page error');return r.result.value};
    let ok=false;for(let i=0;i<60&&!ok;i++){await S(1500);ok=await ev('!!window.DBG')}if(!ok)throw Error('the building did not load: '+(log.join(' | ')||'no message'));
    await work(ev,log);
  }catch(e){err=e}
  if(c)await Promise.race([c('Browser.close'),S(2000)]);p.kill();await S(800);try{fs.rmSync(prof,{recursive:true,force:true})}catch{}
  if(err)throw err}

async function test(){
  let bad=0;const own=f=>fs.readFileSync(path.join(D,'tests',f),'utf8'),say=(t,L)=>{bad+=L.length;console.log((L.length?'FAIL ':'ok   ')+t);L.slice(0,15).forEach(x=>console.log('       '+x))};
  try{await page(async(ev,log)=>{console.log('ok   opens from disk');
    for(const[g,n]of await ev(own('routes.js')))say(n,g?[]:['the building does the opposite: look at the doors between these two places']);
    const e=await ev(own('everywhere.js'));say(`every spot on foot (${e.spots} spots, ${e.rooms} rooms)`,[...e.falls,...e.out.map(x=>'out: '+x),...e.never.map(x=>'no way in: '+x),...(e.complete?[]:['not finished'])]);
    const k=await ev(own('walks.js'));say(k.walks+' random walks',k.walks?k.bad:['none possible']);const b=await ev(own('buttons.js'));say(b.checked+' button checks: lifts, stairs, sitting, plan, notes, night, tour',b.bad);
    say('no errors in the page',log)})}
  catch(e){bad++;console.log('FAIL '+e.message)}
  console.log(bad?`${bad} problem(s)`:'all good'+(rough().length?', but '+rough().join(', ')+' still has rough light: run  node build.js update  and test again':''));process.exit(bad?1:0)}

async function shots(){
  const dir=path.join(D,'shots');if(args[0]){fs.mkdirSync(dir,{recursive:true});await page(async ev=>{await ev(fs.readFileSync(path.join(D,'tests','shots.js'),'utf8'));fs.writeFileSync(path.join(dir,'view.jpg'),Buffer.from((await ev(`SHOTS.view(${JSON.stringify(args[0].split(','))},${args.includes('night')?1:0})`)).split(',')[1],'base64'));console.log('shots/view.jpg')});process.exit(0)}
  fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir);
  await page(async ev=>{await ev(fs.readFileSync(path.join(D,'tests','shots.js'),'utf8'));
    const sheets=await ev('SHOTS.list()');for(const[name,n]of sheets)for(const night of[0,1]){const u=await ev(`SHOTS.sheet(${n},${night})`),f=name+(night?'_night':'_day')+'.jpg';fs.writeFileSync(path.join(dir,f),Buffer.from(u.split(',')[1],'base64'));console.log('shots/'+f)}});
  process.exit(0)}

const parts=()=>{const l=(args[0]||'').toUpperCase().split(',').filter(Boolean);if(!l.length||l.some(x=>!UNITS.includes(x)))die(`name the parts: ${UNITS.join(' ')}, for example  node build.js render ${UNITS[1]}`);return l};
const run={
  update(){const fast=args.includes('fast'),c=todo(fast);console.log(c.length?'to render: '+c.join(', '):'nothing to render');render(c,fast);web();if(rough().length)console.log('rough light in '+rough().join(', ')+': run  node build.js update  before you show it')},
  check(){const c=todo(true),q=rough();console.log(c.length?'changed, needs rendering: '+c.join(', '):'nothing changed since the last render');if(q.length)console.log('only rough light so far: '+q.join(', '))},
  render(){render(parts(),args.includes('fast'));web()},
  web,serve:()=>serve(),test,shots,
  export(){py('export.py',[],/EXPORTDONE/);web()},
  textures(){py('tex.py');web()},
  texture(){if(args.length<2)die('node build.js texture NAME FOLDER [metres per repeat]');console.log(py('import_texture.py',[args[0],path.resolve(args[1]),args[2]||'1'],/TEXTUREDONE/).split('\n').filter(l=>/TEXTUREDONE|^NOTE/.test(l)).join('\n'))},
  blend(){py('bake.py',['blend',UNITS[1]],/BAKEDONE/);console.log(`written: ${CONF.name}.blend`)}};
(run[cmd]||(()=>die('commands: '+Object.keys(run).join(', '))))();
