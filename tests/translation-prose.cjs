'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {printedLines}=await import('../dist/translator/printed-lines.js');
 const {rankingSegments}=await import('../dist/translator/device.js');
 const {sentenceBoundaries,restoreTerms}=await import('../dist/translator/context.js');
 const {translateDetailed,translateParts,translateSelection}=await import('../dist/translator/engine.js');
 const {clarifySequence}=await import('../dist/translator/calendar-readings.js');
 const {clarifyReferences}=await import('../dist/translator/prose.js');
 for(const [lang,text,expected] of [
  ['en','I went to the station this morning\nto meet my sister, but the train\nwas two hours late.','I went to the station this morning to meet my sister, but the train was two hours late.'],
  ['az','Axşam dostlarıma zəng etməyə\r\nçalışdım, amma heç kim cavab\r\nvermədi.','Axşam dostlarıma zəng etməyə çalışdım, amma heç kim cavab vermədi.'],
  ['en','Please check the infor-\nmation.','Please check the information.'],
  ['en','An im\u00adpor\u00ad\ntant date.','An important date.'],
  ['az','Çoxdan gözlədiyimiz zəng çalın-\nmışdı.','Çoxdan gözlədiyimiz zəng çalınmışdı.'],
  ['az','Bu gün kitab-\nxanaya getdim.','Bu gün kitabxanaya getdim.'],
  ['az','Yol boyu yavaş-\nyavaş danışdıq.','Yol boyu yavaş-yavaş danışdıq.'],
  ['en','A well-\nknown song.','A well-known song.'],
  ['en','We went to the cafe because\nthe bus was late.\r\n\r\nWe arrived safely.','We went to the cafe because the bus was late.\r\n\r\nWe arrived safely.']
 ]){
  const fixed=printedLines(text,lang);
  assert.equal(fixed,expected,text);
  assert.equal(printedLines(fixed,lang),fixed);
 }
 for(const text of [
  'Ay nənə\nCan nənə','yes\nno\nmaybe','He left.\r\nShe stayed.',
  'Please re-\nsign.','I talked to the director and\n\nshe agreed.',
  '1. We need to meet before the end of the\n2. Please bring all the letters with you.',
  'Sam: I went to the library because\nno one was home.',
  'We went to the store because\n— They were closed.',
  'First we went to the station and\nhttps://example.com/report-\nfile?foo=1',
  'An email to person-\nname@example.org','We talked about the\n  weather',
  '10:20 I just left the office because\nmy ride was here.',
  'Keep the code \x60trans\u00adlation\x60 as written.'
 ])assert.equal(printedLines(text,'en'),text);
 for(const [lang,text] of [
  ['en','Dr. Blake saw Mr. Ross.'],['en','We met in room No. 25.'],
  ['en','St. Louis is in the U.S. state of Missouri.'],['en','We met on Jan. 25 in the morning.'],
  ['az','Sahəsi 90 kv. km olan ada.'],['az','Şəhər e.ə. 500-cü ildə salınıb.'],
  ['az','Bu ölkələrdə, məs. İtaliyada çoxlu turist var.'],
  ['az','M. F. Axundzadə haqqında oxudum.']
 ]){
  assert.equal(sentenceBoundaries(text).length,text.length);
  assert.deepEqual(rankingSegments(text,lang),[text],text);
 }
 for(const text of ['They left the U.S. Then she called.','Go to 46 Lake St. We are waiting.',
  'He said, “Go. I will wait.”','She read the note. It was short.']){
  const units=rankingSegments(text,'en');
  assert.ok(!units||units.length===2,text);
 }
 const restore=(source,text)=>restoreTerms(source,text,'en');
 assert.equal(clarifyReferences('See p. 26 in room No. 14.'),'See page 26 in room number 14.');
 assert.equal(clarifyReferences('We stayed in St. Louis.'),'We stayed in Saint Louis.');
 assert.equal(clarifyReferences('We left 15 Pine St. Next came the river.'),'We left 15 Pine St. Next came the river.');
 assert.equal(restore('We met in room 34 at 4 pm.','Saat 16:00-da saat 34-də otaqda görüşdük.'),'Saat 16:00-da 34 nömrəli otaqda görüşdük.');
 assert.equal(restore('We met in room 34 at 4 pm.','Saat 16-da otaqda görüşdük.'),'Saat 16-da otaqda görüşdük.');
 for(const [en,az,enDigits,azDigits] of [
  ['Tenth','Onuncu','10th','10-cu'],['twelfth','on ikinci','12th','12-ci'],
  ['twentieth','iyirminci','20th','20-ci'],['twenty-first','iyirmi birinci','21st','21-ci'],
  ['forty-second','qırx ikinci','42nd','42-ci'],['sixty-third','altmış üçüncü','63rd','63-cü'],
  ['ninety-ninth','doxsan doqquzuncu','99th','99-cu']
 ]){
  assert.equal(clarifySequence(en+' birthday','en'),enDigits+' birthday');
  assert.equal(clarifySequence(az+' ad günü','az'),azDigits+' ad günü');
 }
 for(const [lang,text] of [
  ['en','the twenty-first of April'],['en','the hundred and eleventh day'],
  ['az','yüz iyirminci səhifə'],['en','the twenty-second interval'],
  ['az','qırx beş mərtəbə'],['az','https://example.org/iyirminci yer'],
  ['en','“fortieth place”'],['az','19-cu əsr']
 ])assert.equal(clarifySequence(text,lang),text);
 assert.equal(restore('In 2024.','2024-Ci Ildə.'),'2024-cü ildə.');
 assert.equal(restore('In 1996.','1996 - CI il.'),'1996-cı il.');
 assert.equal(restore('From 2020.','2020 - ci ildən.'),'2020-ci ildən.');
 assert.equal(restore('We leave at 10:25.','Saat 10: 25-Də gedirik.'),'Saat 10:25-də gedirik.');
 assert.equal(restoreTerms('Altmışıncı gün.','The sixtyth day.','az'),'The sixtieth day.');
 assert.equal(restoreTerms('1 ABŞ senti deyil.','It is not 1 US cents.','az'),'It is not 1 US cent.');
 assert.equal(restoreTerms('1 ABŞ sent.','1 US cents.','az'),'1 US cent.');
 assert.equal(restoreTerms('11 sent.','11 cents.','az'),'11 cents.');
 const clean='Bu gün kitabxanaya getdim.',wrapped='Bu gün kitab-\nxanaya getdim.';
 assert.deepEqual(await translateDetailed(wrapped,'az'),await translateDetailed(clean,'az'));
 assert.deepEqual(await translateParts([wrapped,clean],'az'),await translateParts([clean,clean],'az'));
 assert.equal(await translateSelection(wrapped),await translateSelection(clean));
 const {POST}=await import('../api/translate.mjs');
 const request=async text=>(await POST(new Request('https://local.invalid/api/translate',{method:'POST',
  headers:{'Content-Type':'application/json'},body:JSON.stringify({text,source:'az'})}))).json();
 const response=await request(wrapped);
 assert.ok(response.text);
 assert.equal(response.text,(await request(clean)).text);
 assert.equal(response.characters,Array.from(wrapped).length);
 await assert.rejects(()=>translateDetailed('a'.repeat(2997)+'a\u00adbc','en'),RangeError);
 console.log('PASS printed lines, dialogue, abbreviations, dates, quantities, reader, batches and length limit.');
})().catch(error=>{console.error(error);process.exitCode=1;});
