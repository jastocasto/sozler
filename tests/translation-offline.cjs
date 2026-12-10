const assert=require('node:assert/strict');
const {characterCount,maxLength,interpret}=require('../dist/sentence-lookup.js');
(async()=>{
 const unexpected=[];
 global.fetch=async()=>{unexpected.push('fetch');throw Error('Unexpected network request');};
 global.Worker=class {constructor(){unexpected.push('worker');throw Error('Unexpected worker');}};
 global.Translator={create(){unexpected.push('model');throw Error('Unexpected translation model');}};
 const {translateDetailed:read,translateParts,translateSelection,spelling}=await import('../dist/translator/rule-engine.js');
 const {translate:translateOnDevice}=await import('../dist/translator/device.js');
 const {translateDetailed:interpretText}=await import('../dist/translator/engine.js');
 const {POST,GET}=await import('../api/translate.mjs');
 const cases=[
  ['en','My sister sent a letter to the teacher.','Mənim bacım müəllimə bir məktub göndərdi.'],
  ['en','Can you send me the tickte tomorrow?','Siz sabah mənə bileti göndərə bilərsiniz?'],
  ['en','Please send me the new address.','Zəhmət olmasa, mənə yeni ünvanı göndərin.'],
  ['en',"My friend's phone is at home.",'Mənim dostumun telefonu evdədir.'],
  ['en','The letter was written by my sister.','Məktub mənim bacım tərəfindən yazıldı.'],
  ['en','I know where you live.','Mən sizin harada yaşadığınızı bilirəm.'],
  ['az','Mən sizin harada yaşadığınızı bilirəm.','I know where you live.'],
  ['az','Məktub göndərildi.','The letter was sent.'],
  ['en','We are not working today.','Biz bu gün işləmirik.'],
  ['en','I will come home.\n\nWe are at work.','Mən evə gələcəyəm.\n\nBiz işdəyik.'],
  ['az','Sabah görüşə bilərik?','Can we meet tomorrow?'],
  ['az','Biz sayğacı sıfırladıq.','We reset the counter.'],
  ['az','Telefon sıfırlandı.','The phone was reset.'],
  ['en','I will reset the counter.','Sayğacı sıfırlayacağam.'],
  ['az','Bunu oxudum.','I read this.'],
  ['az','Dostum gələndə mənə zəng et.','When my friend comes, call me.'],
  ['az','Mənim iki bacım var.','I have two sisters.'],
  ['az','Mənə kömək edə bilərsiniz?','Can you help me?'],
  ['az','Privet! Biz uje evdəyik.','Hello! We are already at home.'],
  ['az','Ya ne znayu.\r\n\r\nSpasibo! 👩🏽‍💻',"I don't know.\r\n\r\nThank you! 👩🏽‍💻"],
  ['az','Mən probkadayam.','I am stuck in traffic.'],
  ['az','Davai, sabah görüşək!','Let\'s meet tomorrow!']
 ];
 for(const [lang,source,target] of cases){
  const r=await read(source,lang);assert.equal(r.complete,true,source);assert.equal(r.text,target,source);
 }
 assert.equal(await translateOnDevice('Biz frizbini badamcanlığa atdıq.','az'),
  'We threw the frisbee way off target.');
 const conversation=[
  'Səhvlərimiz oldu məşq edəndə bir neçə dəfə (deyəsən iki dəfə diski badımcanlığa atdıq), bizi üzrlü sayın, məşq edə-edə öyrənirik.',
  'Bir də, ağlımızda cümə axşamı səhər 90 dəq. məşq fırlanır niyəsə, bilmirik hamıya uyğun olacaq ya yox, amma 15–20 dəq qızınma, qalan vaxtda oynayarıq.'
 ].join('\n\n');
 const translated=await interpretText(conversation,'az');
 assert.deepEqual(translated.unresolved,[]);
 assert.equal(translated.complete,true);
 assert.equal(translated.method,'rules');
 assert.equal(translated.fallbackReason,undefined);
 assert.match(translated.text,/We messed up a few times when we trained \(It seems we threw the disc way off target twice\)\. Please excuse us\. We learn by training\./u);
 assert.match(translated.text,/\n\nAlso, for some reason, we keep thinking about a 90-minute practice session on Thursday morning\./u);
 assert.match(translated.text,/We don't know whether it will work for everyone, but we will warm up for 15–20 minutes and play for the rest of the time\./u);
 assert.equal(await spelling('təqaüdə çıxmış məşqçiyəm','az'),'təqaüdə çıxmış məşqçiyəm');
 const reported='Dərsi gələn aya keçiriblər. Dünən görüblər, amma siz gəlməyibsiniz.';
 assert.equal(await spelling(reported,'az'),reported);
 assert.equal(await spelling('a bicylce and a tickte','en'),'a bicycle and a ticket');
 assert.equal(await spelling('The envelope contained a tickte.','en'),'The envelope contained a ticket.');
 assert.equal(await spelling('Ya ne znayu. @tommorow https://example.org/recieve','az'),'Ya ne znayu. @tommorow https://example.org/recieve');
 assert.equal(await spelling('dunen mektebe getdim','az'),'dünən məktəbə getdim');
 const literal='https://example.org/a?x=2';
 assert.equal((await read(literal,'en')).text,literal);
 const incomplete=await read('I am at home.\n\nflurblax zgnork.\nI need a ticket.','en');
 assert.equal(incomplete.complete,false);assert.deepEqual(incomplete.unresolved,['flurblax zgnork.']);
 assert.match(incomplete.text,/evdəyəm\.\n\n⟦flurblax zgnork\.⟧\n.*bilet/u);
 const emoji='👩🏾‍💻',boundary=emoji.repeat(3000),over=boundary+'a';
 assert.equal(maxLength,3000);assert.equal(characterCount('e\u0301🇦🇿'+emoji+'\r\n'),4);
 assert.equal((await read(boundary,'en')).text,boundary);
 for(const f of [()=>read(over,'az'),()=>translateParts([boundary,'a'],'en'),()=>translateSelection(over,{before:'',after:''})])await assert.rejects(f,RangeError);
 assert.equal(interpret(over,'en').overLimit,true);
 await assert.rejects(()=>read('hello','ru'),RangeError);
 const api=async body=>POST(new Request('http://localhost/api/translate',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}));
 for(const [source,text] of [cases[1],cases[10]]){
  const response=await api({source,text});assert.equal(response.status,200);
  const payload=await response.json();const local=await read(text,source);
  assert.equal(payload.text,local.text);assert.equal(payload.complete,local.complete);assert.equal(payload.maxLength,3000);
  assert.match(response.headers.get('cache-control'),/no-store/);
 }
 assert.equal((await api({source:'az',text:over})).status,413);
 assert.equal((await api({source:'ru',text:'hello'})).status,400);
 assert.equal((await POST(new Request('http://localhost',{method:'POST',body:'hello'}))).status,415);
 assert.equal((await POST(new Request('http://localhost',{method:'POST',headers:{'content-type':'application/json'},body:'{'}))).status,400);
 assert.equal(GET().status,405);
 assert.deepEqual(unexpected,[]);
 console.log('PASS offline two-way grammar, spelling, code-switching, paragraph coverage, API parity and 3,000-grapheme limits.');
})().catch(e=>{console.error(e);process.exitCode=1;});
