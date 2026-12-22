/* node tools/try.js
   Copies engine/ to project/ to try it: the code is replaced, renders already made in project/ are kept,
   so the next  node build.js update  in project/ renders only what changed. project/ is ignored by git. */
const fs=require('fs'),path=require('path'),{ROOT,files}=require('./common');
const dst=path.join(ROOT,'project');let n=0;
for(const f of files('engine')){const to=path.join(dst,f.slice(7));fs.mkdirSync(path.dirname(to),{recursive:true});fs.copyFileSync(path.join(ROOT,f),to);n++}
console.log(`copied ${n} files to project/. Next:  cd project  then  node build.js update fast  and  node build.js test`);
