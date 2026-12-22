/* Shared by the tools: the repository root, and which files are work results that never get copied or shipped. */
const fs=require('fs'),path=require('path');
const ROOT=path.dirname(__dirname);
const GENERATED=[/(^|\/)__pycache__(\/|$)/,/^engine\/model\/out(\/|$)/,/^engine\/shots(\/|$)/,/^engine\/online-site(\/|$)/,/^engine\/[^/]+\.html$/,
  /^engine\/web\/index\.json$/,/^engine\/web\/[^/]+\.bin\.gz$/,/^engine\/web\/[^/]+_(day|lamp)\.webp$/,/\.blend1?$/];
const generated=rel=>GENERATED.some(r=>r.test(rel));
/* every file under dir (relative to ROOT, with / separators), generated ones left out */
function files(dir){const out=[];(function walk(d){for(const e of fs.readdirSync(path.join(ROOT,d),{withFileTypes:true})){const r=d?d+'/'+e.name:e.name;if(generated(r))continue;e.isDirectory()?walk(r):out.push(r)}})(dir);return out}
module.exports={ROOT,generated,files};
