'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const crypto=require('node:crypto');
const dir=__dirname+'/../dist/';
(async()=>{
 const {rankingSegments}=await import('../dist/translator/device.js');
 const paragraph='I paid 12.50 for the book.  Did you read it? I liked it!';
 assert.deepEqual(rankingSegments(paragraph),['I paid 12.50 for the book.  ','Did you read it? ','I liked it!']);
 for(const text of ['Dr. Ali will come tomorrow. We will wait.','I spoke with A. Karimov. We agreed.',
  'She said, “It is late. Let us go.”','Look at https://example.com. They have a sale.',
  'I left... It rained.','I arrived. he left.','I paid.\nHe left.','The rain stopped. '.repeat(5),
  'He came. '.repeat(60),'I sent <em>one</em> report.'])assert.equal(rankingSegments(text),null,text);
 const {create}=await import('../dist/translator/candidate-decoder.js');
 const {englishConsensus,makeRanker,preferDetails}=await import('../dist/translator/candidate-ranking.js');
 const prefer=(text,options)=>preferDetails(text,options,{best:0,scores:options.map((_,i)=>10-i)});
 assert.equal(prefer('The mayor spoke yesterday.',['Baş nazir dünən danışdı.','Mer danışdı.','Mer dünən danışdı.']),2);
 assert.equal(prefer('We sold 15 tickets.',['50 bilet satdıq.','15 bilet satdıq.']),1);
 assert.equal(prefer('We leave on March 5 and return on May 3.',['3 martda gedib 5 mayda qayıdırıq.','5 martda gedib 3 mayda qayıdırıq.']),1);
 assert.equal(prefer('May I leave in March?',['Martda gedə bilərəm?','Mayda gedə bilərəm?']),0);
 assert.equal(prefer('We met on July 9.',['İyunun 9-da görüşdük.','İyulun 9-da görüşdük.']),1);
 assert.equal(englishConsensus('Mayın 4-də görüşək.', ['Let’s meet on March 4.', 'Let’s meet on May 4.']),1);
 assert.equal(englishConsensus('4 mayda görüşək.', ['Let’s meet on May 5.', 'Let’s meet on April 4.', 'Let’s meet on 4 May.']),2);
 const {dateCheck}=await import('../dist/translator/calendar-readings.js');
 assert.equal(dateCheck('May I ask a question?','en'),undefined);
 assert.equal(dateCheck('See https://example.com/March 5','en'),undefined);
 assert.equal(dateCheck('April 31','en'),undefined);
 assert.ok(dateCheck('July 21st','en')('İyulun 21-də görüşək.'));
 assert.ok(dateCheck('Martın 14-də və aprelin 22-də','az')('22 April and 14 March'));
 assert.equal(dateCheck('June 8 and July 8','en')('8 iyun'),false);
 assert.equal(prefer('Yesterday 200 people came.',['Bu gün 200 nəfər gəldi.','Dünən 100 nəfər gəldi.']),0);
 assert.equal(prefer('The drivers arrived.',['Sürücülər gəldilər.','Sürücülər gəliblər.']),0);
 assert.equal(englishConsensus('100 manat ödədim.', ['I paid 120 manats.', 'I paid 100 manats.']),1);
 assert.equal(englishConsensus('Gəldin?', ['You came.', 'Did you come?']),1);
 assert.equal(englishConsensus('Gəldim.', ['I came', 'I came.']),1);
 assert.equal(englishConsensus('Gəldim.', ['I came']),0);
 const {weights}=await import('../dist/translator/rank-weights.js');
 const pack=JSON.parse(fs.readFileSync(dir+'translator/models.json')).find(p=>p.from==='en');
 const read=key=>{
  const file=pack.files[key],bytes=fs.readFileSync(dir+file.name);
  assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),file.expectedSha256Hash);
  return new Uint8Array(bytes);
 };
 const wasm=fs.readFileSync(dir+'translator/ranked.wasm');
 const imports=WebAssembly.Module.imports(new WebAssembly.Module(wasm));
 assert.deepEqual(imports.map(i=>i.name),['exp']);
 const model=await create(wasm,read('model'),read('vocab'));
 const rank=makeRanker(model.sp,read('lex'),weights);
 assert.equal(weights.length,75);
 assert.ok(model.bytes<40*1024*1024);
 for(const text of ['Şəhər və kənd','Bakı, İmişli, Ağdaş, Ucar, Zəngilan.', 'The train leaves at 07:35.', 'İ ı I i', 'Café, çay, tea.']){
  assert.equal(model.sp.decode(model.sp.encode(text)),text);
 }
 assert.throws(()=>model.translate('Test',9),/width/);
 assert.throws(()=>model.translate('long sentence '.repeat(140)),/Chunk/);
 const choices=text=>{
  const results=model.translate(text).results;
  assert.ok(results.length>1&&results.length<=8);
  const options=[...new Set(results.map(r=>r.text).filter(Boolean))];
  const {scores,best}=rank(text,options);
  assert.ok(scores.every(Number.isFinite));
  assert.equal(scores[best],Math.max(...scores));
  return options[preferDetails(text,options,{best,scores})];
 };
 assert.match(choices('The mayor said the road would open next week.'),/mer |bələdiyyə sədri|şəhər başçısı/iu);
 const first=choices('I love you very much.');
 assert.match(first,/sevirəm/iu);
 assert.match(choices('I will go to Baku tomorrow.'),/Bakı/iu);
 assert.equal(choices('I love you very much.'),first,'State must not leak into a later sentence.');
 console.log('Local decoder, vocabulary, memory bound, candidate scoring and reuse passed.');
})().catch(error=>{console.error(error);process.exitCode=1});
