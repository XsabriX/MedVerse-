const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto');
const dir=path.join(__dirname,'../assets/anatomy');
const manifest=require('../tools/anatomy-manifest.json');
test('pinned anatomy assets match their hashes and mesh ranges',()=>{
  const catalog=fs.readFileSync(path.join(dir,'atlas.json'));
  assert.equal(crypto.createHash('sha256').update(catalog).digest('hex'),manifest.catalogSha256);
  const atlas=JSON.parse(catalog);
  const chunks=atlas.chunks.map(c=>{
    const name=c.gzip.split('/').pop(),raw=fs.readFileSync(path.join(dir,name)),entry=manifest.files.find(f=>f.name===name);
    assert.ok(entry);assert.equal(crypto.createHash('sha1').update('blob '+raw.length+'\0').update(raw).digest('hex'),entry.sha);
    const data=zlib.gunzipSync(raw);assert.equal(data.length,c.bytes);return data;
  });
  for(const p of atlas.parts){
    const b=chunks[p.chunk];
    for(const [offset,length,align] of [[p.positions,p.vertexCount*12,4],[p.normals,p.vertexCount*6,2],[p.indices,p.indexCount*4,4]]){
      assert.equal(offset%align,0);assert.ok(offset>=0&&offset+length<=b.length,p.id);
    }
    for(let i=0;i<p.indexCount;i++)assert.ok(b.readUInt32LE(p.indices+i*4)<p.vertexCount,p.id);
  }
  assert.equal(new Set(atlas.parts.map(p=>p.id)).size,atlas.parts.length);
});
