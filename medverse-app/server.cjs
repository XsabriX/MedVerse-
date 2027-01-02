'use strict';
const http=require('node:http'), fs=require('node:fs'), path=require('node:path');
const root=__dirname, args=new Set(process.argv.slice(2));
const allowed=new Set([...require('./tools/public-files.cjs'),...(args.has('--demo')?require('./tools/anatomy-files.cjs'):[]),'config.js']);
const demoFiles=new Set(['test/mock-supabase.js','test/demo-config.js','clinical-preview.js','clinical-workspaces.js',
  'hospital-cases.mjs','hospital-workspace.mjs','study-engine.mjs','lab-data.mjs','lab-workspace.mjs','station-workspace.mjs',
  'library-store.mjs','library-workspace.mjs','community-workspace.mjs','study-service.mjs','progression.mjs',
  'treatment-plans.mjs','treatment-workspace.mjs','activity-store.mjs','release-readiness.mjs','content-cms.mjs','admin-content-workspace.mjs']);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8',
  '.json':'application/json','.gz':'application/gzip','.md':'text/plain; charset=utf-8','.txt':'text/plain; charset=utf-8'};
const port=Number(process.env.PORT||4173);
let connection=null;
if(args.has('--connect')){
  const {publicConfig}=require('./tools/public-config.cjs');
  let url=process.env.SUPABASE_URL,key=process.env.SUPABASE_PUBLISHABLE_KEY;
  if(!url||!key){
    const source=fs.readFileSync(path.join(root,'config.local.js'),'utf8');
    const match=source.match(/^window\.MEDVERSE_CONFIG\s*=\s*(\{.*\})\s*;?\s*$/s);
    if(!match)throw Error('Invalid local configuration');
    const local=JSON.parse(match[1]);url=local.url;key=local.publishableKey;
  }
  connection=publicConfig(url,key);
}
http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost'), name=url.pathname==='/'?'index.html':url.pathname.slice(1);
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);return res.end()}
  if(name==='test/bank-fixture.js'&&args.has('--demo')&&process.env.MEDVERSE_TEST_BANK){
    const qs=JSON.parse(fs.readFileSync(process.env.MEDVERSE_TEST_BANK,'utf8'));
    res.writeHead(200,{'Content-Type':mime['.js'],'Cache-Control':'no-store'});
    return res.end('window.MEDVERSE_TEST_QUESTIONS='+JSON.stringify(qs.map(q=>({...q,approved:true,chapter_id:'fixture-chapter'})))+';');
  }
  if(name==='demo'&&args.has('--demo')){
    let html=fs.readFileSync(path.join(root,'index.html'),'utf8')
      .replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js@[^"]+/, '/test/mock-supabase.js')
      .replace('src="config.js"','src="/test/demo-config.js"');
    if(process.env.MEDVERSE_TEST_BANK)html=html.replace('<head>','<head><script src="/test/bank-fixture.js"></script>');
    res.writeHead(200,{'Content-Type':mime['.html'],'Cache-Control':'no-store'});return res.end(html);
  }
  if(name==='config.js'&&connection){
    res.writeHead(200,{'Content-Type':mime['.js'],'Cache-Control':'no-store'});
    return res.end('window.MEDVERSE_CONFIG = '+JSON.stringify(connection)+';\n');
  }
  if(!allowed.has(name)&&!(args.has('--demo')&&demoFiles.has(name))){res.writeHead(404);return res.end('Not found')}
  const file=path.join(root,name);
  try{
    const data=fs.readFileSync(file);
    res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
    res.end(req.method==='HEAD'?undefined:data);
  }catch{res.writeHead(404);res.end('Not found')}
}).listen(port,'127.0.0.1',()=>console.log('MedVerse development server on http://127.0.0.1:'+port+(args.has('--demo')?' (isolated demo at /demo)':'')));
