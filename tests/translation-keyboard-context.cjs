'use strict';
const assert=require('node:assert/strict');
const {registerHooks}=require('node:module');
(async()=>{
 const loaded=[];
 let block=true;
 const hooks=registerHooks?.({resolve(specifier,context,next){
  const name=specifier.match(/(touch-typing|context-accents)\.js/u)?.[1];
  if(name){
   loaded.push(name);
   if(block)throw new Error('Simulated missing optional module');
  }
  return next(specifier,context);
 }});
 const {spelling,translateDetailed,translateParts,translateSelection}=await import('../dist/translator/engine.js');
 const {nativeCodeSwitch}=await import('../dist/translator/text-normalization.js');
 const {speechFrame}=await import('../dist/translator/mixed-speech.js');
 const {chatState}=await import('../dist/translator/chat-states.js');
 const clean='Dünən sənə mesaj göndərdim.';
 assert.equal(await spelling(clean,'az'),clean);
 assert.equal(await spelling('We are at the station.','en'),'We are at the station.');
 assert.deepEqual(loaded,[]);
 const sample='I have an appointmrnt tomorrow.';
 const short='Her kes meni gorende ses salirdi.';
 if(hooks){
  assert.equal(await spelling(sample,'en'),sample);
  assert.equal(await spelling(short,'az'),'Hər kəs məni görəndə ses salırdı.');
  assert.deepEqual(loaded,['touch-typing','context-accents']);
 }
 block=false;
 for(const [s,t] of [
  [sample,'I have an appointment tomorrow.'],
  ['The teachrr is waitimg at the statipn.','The teacher is waiting at the station.'],
  ['Did she send you the mesdage already?','Did she send you the message already?'],
  ['My brothrr is workimg at the hospital.','My brother is working at the hospital.']
 ])assert.equal(await spelling(s,'en'),t,s);
 for(const s of ['We are restaining the table.','Our guests are here.','Aysel and Murad are coming.','The plain white shirt was on sale.']){
  assert.equal(await spelling(s,'en'),s,s);
 }
 const literals='https://example.org/appointmrnt @appointmrnt `appointmrnt` mail@appointmrnt.org #appointmrnt';
 assert.equal(await spelling(sample+' '+literals,'en'),'I have an appointment tomorrow. '+literals);
 for(const [s,t] of [
  [short,'Hər kəs məni görəndə səs salırdı.'],
  ['Kezelovski dunen mene zeng etdi.','Kezelovski dünən mənə zəng etdi.'],
  ['Pencere olcusu (en ve hundurluk).','Pəncərə ölçüsü (en və hündürlük).'],
  ['Dunen yeni telefon aldim.','Dünən yeni telefon aldım.'],
  ['Mene de ki, niye gelmedin?','Mənə de ki, niyə gəlmədin?'],
  ['Mene gecikdiyini de.','Mənə gecikdiyini de.'],
  ['Men eve geldim, sen de gel.','Mən evə gəldim, sən də gəl.'],
  ['Sabah menimle ise gelsen nece olar?','Sabah mənimlə işə gəlsən necə olar?'],
  ['K sojaleniyu, mən də gəlmirəm.','K sojaleniyu, mən də gəlmirəm.'],
  ['O ise hele gelmeyib.','O isə hələ gəlməyib.']
 ])assert.equal(await spelling(s,'az'),t,s);
 hooks?.deregister();
 const {logits}=await import('../dist/translator/context-net.js');
 const scores=logits(' men eve geldim ');
 assert.equal(scores.length,16);
 assert.ok(scores.every(Number.isFinite));
 assert.ok(scores[2]>0);
 for(const [source,target] of [
  ['K sozhaleniyu, vaxtım yoxdur.','Təəssüf ki, vaxtım yoxdur.'],
  ['Kak obichno, yağış yağır.','Həmişəki kimi, yağış yağır.'],
  ['Poka chto evdəyəm.','Hələlik evdəyəm.'],
  ['Mənə vsyo ravno.','Mənə fərq etmir.'],
  ['İndi vso ravno gedəcəyəm.','İndi onsuz da gedəcəyəm.'],
  ['Siz toçno gəlirsiniz?','Siz dəqiq gəlirsiniz?'],
  ['Esli chto, zəng elə.','Birdən bir şey olsa, zəng elə.'],
  ['Na vsyakiy sluchay, açarı götür.','Ehtiyat üçün, açarı götür.']
 ])assert.equal(nativeCodeSwitch(source),target,source);
 for(const unchanged of ['Poka adlı mağaza','Bu Daje şirkətidir.', 'https://misal.az/karoce @tochno `po moemu` #daje','Never change these names.']){
  assert.equal(nativeCodeSwitch(unchanged),unchanged);
 }
 assert.equal(speechFrame('Mən onsuz da gedirəm.').render('I am going.'),'I am going anyway.');
 assert.equal(speechFrame('Ehtiyat üçün, su gətir!').render('Bring water!'),'Just in case, bring water!');
 assert.equal(speechFrame('Hətta əgər razısansa, bunu etmə.'),undefined);
 assert.equal(speechFrame('Bu dəqiq rəqəmdir.'),undefined);
 assert.equal(speechFrame('Sabah mütləq zəng edin.').answer,'Make sure you call tomorrow.');
 assert.equal(speechFrame('Sən dəqiq qayıdırsan?').answer,'Are you definitely coming back?');
 assert.equal(chatState('Biz işdəsən.','az'),undefined);
 for(const [az,en] of [
  ['Hələ də işdəyik.','We are still at work.'],['Haqlısınız.','You are right.'],
  ['Məşğuluq.','We are busy.'],['Mən bunu bilmirdim.',"I didn't know this."],
  ['Sən bunu bilirdin?','Did you know this?'],['Bilet nə qədərdir?','How much is the ticket?'],
 ])assert.equal(chatState(az,'az')?.en,en);
 for(const [en,az] of [['Is he at work?','O, işdədir?'],['We are still busy.','Biz hələ də məşğuluq.'],["You're right.",'Sən haqlısan.'],['How much is the rent?','Kirayə nə qədərdir?']]){
  assert.equal(chatState(en,'en').az,az);
 }
 for(const [az,en] of [['Mənə vsyo ravno.',"It doesn't matter to me."],['Po moyemu, sən haqlısan.','I think you are right.'],['Sən toçno gəlirsən?','Are you definitely coming?'],['Hələ də işdəyik.','We are still at work.']]){
  const result=await translateDetailed(az,'az');
  assert.equal(result.text,en,az);
  assert.equal(result.complete,true);
  assert.equal(await translateSelection(az,{before:'',after:''}),en);
  assert.deepEqual(await translateParts([az],'az'),[en]);
 }
 console.log('PASS local keyboard models, protected spans, code switching and two-way conversational grammar.');
})().catch(e=>{console.error(e);process.exitCode=1;});
