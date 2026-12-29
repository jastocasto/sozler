'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {sentenceBoundaries}=await import('../dist/translator/context.js');
 for(const [source,...expected] of [
  ['en','The train to St. Louis in Missouri was late. ','We waited.'],
  ['en','The view from Mt. Everest is impressive. ','Next we went home.'],
  ['en','Dr. Taylor spoke to Ms. Jones. ','Mr. Brown left early.'],
  ['en','I saw Prof. A. B. Patel at the U.S. Embassy. ','We talked.'],
  ['en','I live at 41 Lake St. ','Mary lives at 22 Main St. ','We walk to work.'],
  ['en','They flew to the U.S. ','Then they returned.'],
  ['en','I left Main St. ','The next street was empty.'],
  ['en','Room No. 12 is free. ','Room No. 14 is occupied.'],
  ['az','Biz uduzduq. ','9:9 hesabı ilə heç-heçə etdik. ','7:4 hesabı ilə öndəyik.'],
  ['az','Dünən gəldik. ','12 nəfər bizi gözləyirdi.'],
  ['en','The game ended.  ','10 minutes later the crowd left.'],
  ['en','See Fig. 12 on Jan. 23 for the 4.5 percent estimate. ','They left.'],
  ['en','We visited St. George.\n','St. Paul came next.'],
  ['az','M. Ə. Rəsulzadə haqqında oxudum. ','Sonra evə getdim.'],
  ['az','Dünən prof. Əliyev burada idi. ','Bu gün isə yoxdur.'],
  ['az','M.F. Axundzadənin pyesini oxudum. ','Sən necə?'],
  ['en','𐐀 See https://example.org/path?x=1 and ask Dr. West. ','I will call.']
 ]){
  const input=expected.join(''),safe=sentenceBoundaries(input);
  assert.equal(safe.length,input.length);
  const parts=Array.from(new Intl.Segmenter(source,{granularity:'sentence'}).segment(safe),
   item=>input.slice(item.index,item.index+item.segment.length));
  assert.deepEqual(parts,expected,input);
 }
 console.log('Sentence boundaries preserved for titles, addresses, initials and abbreviations');
})().catch(error=>{console.error(error);process.exitCode=1;});
