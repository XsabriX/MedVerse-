'use strict';
const fs=require('node:fs'),path=require('node:path');
const {publicConfig:validateConfig}=require('./public-config.cjs');
const root=path.resolve(__dirname,'..'),args=process.argv.slice(2);
const outArg=args.indexOf('--out'),out=path.resolve(outArg>=0?args[outArg+1]:path.join(root,'dist'));
const files=[...require('./public-files.cjs')];
const protectedCMS=args.includes('--cms-staging');
if(protectedCMS)files.push('admin-content-workspace.mjs','content-cms.mjs');
function publicConfig(){
  const url=process.env.SUPABASE_URL||'',key=process.env.SUPABASE_PUBLISHABLE_KEY||'';
  if(!args.includes('--connect')){
    if(protectedCMS)throw Error('The CMS requires a connected project');
    return {enabled:false,url:'',publishableKey:''};
  }
  return {...validateConfig(url,key),revisionSync:args.includes('--revision-sync'),
    cmsStaging:protectedCMS,accountSettings:args.includes('--account-settings')};
}
try{
  const config=publicConfig(),allowed=new Set([...files,'config.js','_headers']);
  if(out===root||out===path.dirname(root))throw Error('Choose a separate output directory');
  fs.mkdirSync(out,{recursive:true});
  if(fs.lstatSync(out).isSymbolicLink())throw Error('Output cannot be a symbolic link');
  function checkDir(dir,relative=''){
    for(const e of fs.readdirSync(dir,{withFileTypes:true})){
      const rel=relative?relative+'/'+e.name:e.name,full=path.join(dir,e.name);
      if(e.isSymbolicLink())throw Error('Output contains a symbolic link');
      if(e.isDirectory()){if(![...allowed].some(f=>f.startsWith(rel+'/')))throw Error('Unexpected output directory');checkDir(full,rel)}
      else if(!e.isFile()||!allowed.has(rel))throw Error('Output contains unexpected files. Choose an empty directory.');
    }
  }
  checkDir(out);
  for(const f of files){const dest=path.join(out,f);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(path.join(root,f),dest)}
  fs.writeFileSync(path.join(out,'config.js'),'window.MEDVERSE_CONFIG = '+JSON.stringify(config)+';\n');
  const crypto=require('node:crypto');
  const html=fs.readFileSync(path.join(out,'index.html'),'utf8').replace(/\b(src|href)="([^":?]+\.(?:js|css))"/g,(match,attr,name)=>allowed.has(name)?attr+'="'+name+'?v='+crypto.createHash('sha256').update(fs.readFileSync(path.join(out,name))).digest('hex').slice(0,12)+'"':match);
  fs.writeFileSync(path.join(out,'index.html'),html);
  const connect=config.enabled?config.url+' '+config.url.replace('https:','wss:'):'';
  fs.writeFileSync(path.join(out,'_headers'),`/*
  Cache-Control: no-cache
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  X-Frame-Options: DENY
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Content-Security-Policy: default-src 'self'; script-src 'self' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline'; img-src 'self' https: data:; connect-src 'self' ${connect}; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'
`);
  console.log('Built '+files.length+' application files in '+out+(config.enabled?' with public Supabase configuration':' (connection disabled)'));
}catch(e){console.error(e.message);process.exitCode=1}
