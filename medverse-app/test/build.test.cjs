const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process');
test('connected content staging includes only review tools and keeps clinical previews and untested export inaccessible',()=>{
  const out=fs.mkdtempSync(path.join(os.tmpdir(),'medverse-content-test-'));
  try{
    const build=path.join(__dirname,'../tools/build.cjs');
    assert.throws(()=>cp.execFileSync(process.execPath,[build,'--cms-staging','--out',out],{stdio:'pipe'}));
    cp.execFileSync(process.execPath,[build,'--connect','--cms-staging','--out',out],
      {env:{...process.env,SUPABASE_URL:'https://fixture.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_fixture'}});
    const config=fs.readFileSync(path.join(out,'config.js'),'utf8');
    assert.match(config,/"cmsStaging":true/);
    assert.match(config,/"accountSettings":false/);
    assert.doesNotMatch(config,/"preview":true/);
    assert.deepEqual(fs.readdirSync(out).filter(f=>f.endsWith('.mjs')).sort(),['admin-content-workspace.mjs','content-cms.mjs']);
    assert.match(fs.readFileSync(path.join(out,'index.html'),'utf8'),/arena\.js\?v=[0-9a-f]{12}/);
    assert.match(fs.readFileSync(path.join(out,'_headers'),'utf8'),/Cache-Control: no-cache/);
  }finally{fs.rmSync(out,{recursive:true,force:true})}
});
test('build contains only public files and defaults to disconnected',()=>{
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'medverse-test-')),out=path.join(tmp,'site');
  try{
    cp.execFileSync(process.execPath,[path.join(__dirname,'../tools/build.cjs'),'--out',out]);
    const walk=(dir,prefix='')=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name),prefix+e.name+'/'):[prefix+e.name]);
    assert.deepEqual(walk(out).sort(),[...require('../tools/public-files.cjs'),'_headers','config.js'].sort());
    assert.match(fs.readFileSync(path.join(out,'config.js'),'utf8'),/"enabled":false/);
    fs.writeFileSync(path.join(out,'unexpected.txt'),'fixture');
    assert.throws(()=>cp.execFileSync(process.execPath,[path.join(__dirname,'../tools/build.cjs'),'--out',out],{stdio:'pipe'}));
  }finally{fs.rmSync(tmp,{recursive:true,force:true})}
});
test('connected builds reject missing or privileged keys',()=>{
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'medverse-test-'));
  try{
    assert.throws(()=>cp.execFileSync(process.execPath,[path.join(__dirname,'../tools/build.cjs'),'--connect','--out',path.join(tmp,'site')],
      {env:{...process.env,SUPABASE_URL:'https://example.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_secret_fixture'},stdio:'pipe'}));
  }finally{fs.rmSync(tmp,{recursive:true,force:true})}
});
