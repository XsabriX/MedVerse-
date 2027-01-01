const test=require('node:test'),assert=require('node:assert/strict'),x=require('../tools/import-bank.cjs');
test('CSV handles escaped quotes, newlines and BOM',()=>{
  assert.deepEqual(x.csv('\uFEFFstem,options\r\n"line 1\nline 2","a ""quote"""\r\n'),[['stem','options'],['line 1\nline 2','a "quote"']]);
  assert.throws(()=>x.csv('"unfinished'));
});
test('staging preserves keys and flags duplicates without deleting records',()=>{
  const row={stem:'  Example  text ',options:'["A","B"]',answer_index:'0',explanation:'Source',source_url:'https://example.org',approved:true};
  const out=x.stage([row,{...row,stem:'example text'},{...row,answer_index:'9'}]);
  assert.equal(out.records.length,2);assert.equal(out.report.invalid.length,1);
  assert.equal(out.report.exact_duplicates.length,1);
  assert.equal(out.records[0].approved,false);assert.equal(out.records[0].source_approved,true);
  assert.equal(out.records[0].explanation,'Source');
});
test('similar stems are flagged for human review',()=>{
  const row={stem:'alpha beta gamma delta epsilon zeta eta theta iota kappa lambda',options:['A','B'],answer_index:0};
  const out=x.stage([row,{...row,stem:row.stem+' mu'}]);
  assert.equal(out.report.similar_for_review.length,1);
  assert.equal(out.records.length,2);
});
// Minimal stored ZIP fixture containing a worksheet with inline and shared strings.
function zip(entries){
  const locals=[],central=[];let offset=0;
  for(const [name,body] of Object.entries(entries)){
    const n=Buffer.from(name),b=Buffer.from(body),l=Buffer.alloc(30),c=Buffer.alloc(46);
    l.writeUInt32LE(0x04034b50);l.writeUInt32LE(b.length,18);l.writeUInt32LE(b.length,22);l.writeUInt16LE(n.length,26);
    c.writeUInt32LE(0x02014b50);c.writeUInt32LE(b.length,20);c.writeUInt32LE(b.length,24);c.writeUInt16LE(n.length,28);c.writeUInt32LE(offset,42);
    locals.push(l,n,b);central.push(c,n);offset+=l.length+n.length+b.length;
  }
  const dir=Buffer.concat(central),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(Object.keys(entries).length,8);end.writeUInt16LE(Object.keys(entries).length,10);end.writeUInt32LE(dir.length,12);end.writeUInt32LE(offset,16);
  return Buffer.concat([...locals,dir,end]);
}
test('XLSX reads first worksheet, shared strings and inline strings',()=>{
  const file=zip({'xl/workbook.xml':'<workbook><sheets><sheet name="One" r:id="rId1"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels':'<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>',
    'xl/sharedStrings.xml':'<sst><si><t>Stem &amp; text</t></si></sst>',
    'xl/worksheets/sheet1.xml':'<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="inlineStr"><is><t>answer_index</t></is></c></row><row r="2"><c r="A2" t="inlineStr"><is><t>Fixture</t></is></c><c r="B2"><v>0</v></c></row></sheetData></worksheet>'});
  assert.deepEqual(x.xlsx(file),[['Stem & text','answer_index'],['Fixture','0']]);
});
