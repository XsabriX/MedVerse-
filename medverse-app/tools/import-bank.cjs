#!/usr/bin/env node
'use strict';
// Local staging only. This tool never writes to Supabase.
const fs=require('node:fs'), path=require('node:path'), zlib=require('node:zlib');
const MAX=64*1024*1024;
function csv(text) {
  text=text.replace(/^\uFEFF/,'');const rows=[];let row=[],field='',quoted=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(quoted){if(c==='"'&&text[i+1]==='"'){field+='"';i++}else if(c==='"')quoted=false;else field+=c}
    else if(c==='"'&&field==='')quoted=true;
    else if(c===','){row.push(field);field=''}
    else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(field);rows.push(row);row=[];field=''}
    else field+=c;
  }
  if(quoted)throw Error('Unclosed CSV quote');
  if(field||row.length){row.push(field);rows.push(row)}return rows;
}
function zipEntry(buf,name) {
  let end=-1;
  for(let i=buf.length-22;i>=Math.max(0,buf.length-65557);i--)if(buf.readUInt32LE(i)===0x06054b50){end=i;break}
  if(end<0)throw Error('Invalid XLSX ZIP');
  let p=buf.readUInt32LE(end+16), count=buf.readUInt16LE(end+10);
  for(let i=0;i<count;i++){
    if(p+46>buf.length||buf.readUInt32LE(p)!==0x02014b50)throw Error('Invalid ZIP directory');
    const method=buf.readUInt16LE(p+10),size=buf.readUInt32LE(p+20),raw=buf.readUInt32LE(p+24);
    const n=buf.readUInt16LE(p+28),extra=buf.readUInt16LE(p+30),comment=buf.readUInt16LE(p+32),off=buf.readUInt32LE(p+42);
    const entry=buf.subarray(p+46,p+46+n).toString('utf8');p+=46+n+extra+comment;
    if(entry!==name)continue;
    if(raw>MAX||size>MAX||off+30>buf.length||buf.readUInt32LE(off)!==0x04034b50)throw Error('Invalid or oversized ZIP entry');
    const start=off+30+buf.readUInt16LE(off+26)+buf.readUInt16LE(off+28);
    const compressed=buf.subarray(start,start+size);
    const result=method===0?compressed:method===8?zlib.inflateRawSync(compressed,{maxOutputLength:MAX}):null;
    if(!result||result.length!==raw)throw Error('Unsupported or invalid ZIP compression');
    return result.toString('utf8');
  }
  return null;
}
function xmlText(s='') {
  return s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi,(_,e)=>{
    if(e[0]==='#'){const n=e[1].toLowerCase()==='x'?parseInt(e.slice(2),16):Number(e.slice(1));return n<=0x10ffff?String.fromCodePoint(n):''}
    return {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"}[e.toLowerCase()]||'';
  });
}
function texts(xml) {return [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map(m=>xmlText(m[1])).join('')}
function xlsx(buf) {
  const workbook=zipEntry(buf,'xl/workbook.xml')||'',rels=zipEntry(buf,'xl/_rels/workbook.xml.rels')||'';
  if(/<!DOCTYPE/i.test(workbook+rels))throw Error('Unsupported XML document type');
  const first=workbook.match(/<sheet\b[^>]*\br:id="([^"]+)"/);
  if(!first)throw Error('No worksheets found');
  const rel=[...rels.matchAll(/<Relationship\b[^>]*>/g)].map(m=>m[0]).find(s=>s.includes('Id="'+first[1]+'"'));
  const target=rel?.match(/\bTarget="([^"]+)"/)?.[1];
  if(!target||/^(?:https?:|\/\/)/i.test(target))throw Error('Unsupported worksheet relationship');
  const entry=target.startsWith('/')?target.slice(1):path.posix.normalize('xl/'+target);
  if(!entry.startsWith('xl/worksheets/'))throw Error('Invalid worksheet path');
  const sheet=zipEntry(buf,entry);if(!sheet||/<!DOCTYPE/i.test(sheet))throw Error('Invalid worksheet XML');
  const shared=zipEntry(buf,'xl/sharedStrings.xml')||'';
  if(/<!DOCTYPE/i.test(shared))throw Error('Unsupported shared strings');
  const strings=[...shared.matchAll(/<si(?:\s[^>]*)?>([\s\S]*?)<\/si>/g)].map(m=>texts(m[1]));
  const rows=[];
  for(const r of sheet.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)){
    const row=[];
    for(const c of r[1].matchAll(/<c\b([^>]*?)(?:\s*\/>|>([\s\S]*?)<\/c>)/g)){
      const ref=c[1].match(/\br="([A-Z]+)\d+"/)?.[1];if(!ref)continue;
      const col=[...ref].reduce((n,ch)=>n*26+ch.charCodeAt(0)-64,0)-1;
      if(col>16383)throw Error('Invalid column');
      const type=c[1].match(/\bt="([^"]+)"/)?.[1],body=c[2]||'',v=body.match(/<v>([\s\S]*?)<\/v>/)?.[1]||'';
      row[col]=type==='s'?(strings[Number(v)]??''):type==='inlineStr'?texts(body):xmlText(v);
    }rows.push(row);
  }return rows;
}
function objects(rows) {
  if(!rows.length)return [];
  const keys=rows[0].map(k=>String(k||'').trim().toLowerCase().replace(/[\s-]+/g,'_'));
  return rows.slice(1).filter(r=>r.some(v=>String(v??'').trim())).map(r=>Object.fromEntries(keys.map((k,i)=>[k,r[i]??''])));
}
const normalize=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
function stage(input) {
  const records=[],errors=[],exact=[],near=[],seen=new Map(),tokens=[],inverted=new Map();
  for(let i=0;i<input.length;i++){
    const r=input[i];let options=r.options;
    if(typeof options==='string'){try{options=JSON.parse(options)}catch{options=null}}
    if(!Array.isArray(options)&&r.option_a!==undefined)options=['a','b','c','d','e'].map(k=>r['option_'+k]).filter(v=>v!==undefined&&String(v).trim());
    const raw=r.answer_index,answer=raw===undefined||raw===null||String(raw).trim()===''?NaN:Number(raw);
    const stem=String(r.stem??r.question??'').trim();
    if(!stem||!Array.isArray(options)||options.length<2||options.some(v=>typeof v!=='string'||!v.trim())||!Number.isInteger(answer)||answer<0||answer>=options.length){
      errors.push({row:i+2,reason:'Missing stem, valid options or zero-based answer_index'});continue;
    }
    const key=normalize(stem),index=records.length;
    if(seen.has(key))exact.push({rows:[records[seen.get(key)].source_row,i+2]});else seen.set(key,index);
    const words=new Set(key.match(/[\p{L}\p{N}]{3,}/gu)||[]),candidates=new Set();
    for(const word of words){const list=inverted.get(word);if(list&&list.length<=150)for(const j of list)candidates.add(j)}
    for(const j of candidates){
      const other=tokens[j], intersection=[...words].filter(w=>other.has(w)).length;
      const similarity=intersection/(words.size+other.size-intersection);
      if(similarity>=0.82&&normalize(records[j].stem)!==key)near.push({rows:[records[j].source_row,i+2],similarity:Number(similarity.toFixed(3))});
    }
    tokens.push(words);
    for(const w of words){if(!inverted.has(w))inverted.set(w,[]);inverted.get(w).push(index)}
    records.push({source_row:i+2,source_id:r.id||null,stem,options,answer_index:answer,
      explanation:r.explanation??null,source_url:r.source_url??null,source_module:r.source_module??null,
      chapter_id:r.chapter_id||null,source_approved:r.approved??null,approved:false});
  }
  return {records,report:{input:input.length,staged:records.length,invalid:errors,exact_duplicates:exact,similar_for_review:near}};
}
function main(){
  const [input,out]=process.argv.slice(2);
  if(!input||!out)throw Error('Usage: node tools/import-bank.cjs <input.csv|xlsx|json> <new-output-prefix>');
  const stat=fs.statSync(input);if(stat.size>MAX)throw Error('Input exceeds 64 MB');
  const buf=fs.readFileSync(input),ext=path.extname(input).toLowerCase();
  const data=ext==='.json'?JSON.parse(buf.toString('utf8').replace(/^\uFEFF/,'')):
    ext==='.csv'?objects(csv(buf.toString('utf8'))):ext==='.xlsx'?objects(xlsx(buf)):null;
  if(!Array.isArray(data))throw Error('Expected a JSON array or supported table');
  const result=stage(data);
  const files=[out+'.staging.json',out+'.report.json'];
  if(files.some(f=>fs.existsSync(f)))throw Error('Output already exists; choose a new prefix');
  fs.writeFileSync(files[0],JSON.stringify(result.records,null,2),{flag:'wx'});
  fs.writeFileSync(files[1],JSON.stringify(result.report,null,2),{flag:'wx'});
  console.log(JSON.stringify({staged:result.report.staged,invalid:result.report.invalid.length,exact:result.report.exact_duplicates.length,similar:result.report.similar_for_review.length}));
}
if(require.main===module){try{main()}catch(e){console.error(e.message);process.exitCode=1}}
module.exports={csv,zipEntry,xlsx,objects,stage,normalize};
