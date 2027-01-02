'use strict';
// Build with the existing local public configuration without printing it.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..'),out=process.argv[2];
if(!out)throw Error('Usage: node tools/build-local-connected.cjs <new-output-directory>');
const raw=fs.readFileSync(path.join(root,'config.local.js'),'utf8').match(/(\{.*\})/s);
if(!raw)throw Error('Local public configuration is missing');
const c=JSON.parse(raw[1]);
require('./public-config.cjs').publicConfig(c.url,c.publishableKey);
const r=cp.spawnSync(process.execPath,[path.join(__dirname,'build.cjs'),'--connect',...(process.argv.includes('--revision-sync')?['--revision-sync']:[]),'--out',path.resolve(out)],{
  stdio:'inherit',env:{...process.env,SUPABASE_URL:c.url,SUPABASE_PUBLISHABLE_KEY:c.publishableKey}
});
process.exitCode=r.status??1;
