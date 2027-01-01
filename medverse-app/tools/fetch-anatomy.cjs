'use strict';
// Retrieve licensed, pinned anatomy data at build time. No student data is sent.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const manifest=require('./anatomy-manifest.json'),root=path.resolve(__dirname,'..'),dir=path.join(root,'assets/anatomy');
const blobHash=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
function catalog(raw){
  const a=JSON.parse(raw.toString('utf8'));
  return Buffer.from(JSON.stringify({version:a.version,source:a.source,scope:a.scope,parts:a.parts,concepts:a.concepts,chunks:a.chunks})+'\n');
}
async function run(){
  fs.mkdirSync(dir,{recursive:true});
  for(const file of manifest.files){
    const target=path.join(dir,file.name),isCatalog=file.name==='atlas.json';
    if(fs.existsSync(target)){
      const existing=fs.readFileSync(target);
      if((isCatalog?digest(existing):blobHash(existing))!==(isCatalog?manifest.catalogSha256:file.sha))
        throw Error('Existing asset failed verification: '+file.name);
      continue;
    }
    const url='https://raw.githubusercontent.com/'+manifest.repository+'/'+manifest.commit+'/public/models/'+file.name;
    const response=await fetch(url,{signal:AbortSignal.timeout(120000)});
    if(!response.ok)throw Error('Download failed for '+file.name+' ('+response.status+')');
    const raw=Buffer.from(await response.arrayBuffer());
    if(raw.length!==file.bytes||blobHash(raw)!==file.sha)throw Error('Source hash mismatch: '+file.name);
    const data=isCatalog?catalog(raw):raw;
    if(isCatalog&&digest(data)!==manifest.catalogSha256)throw Error('Catalog hash mismatch');
    fs.writeFileSync(target,data,{flag:'wx'});
  }
  console.log('Verified '+manifest.files.length+' licensed anatomy assets.');
}
run().catch(e=>{console.error(e.message);process.exitCode=1});
