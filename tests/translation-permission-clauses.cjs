'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {translateDetailed,translateSelection,translateParts}=await import('../dist/translator/engine.js');
 const {permissionReading:parse}=await import('../dist/translator/permissions.js');
 const examples=[
  ['I asked the coach to send us the schedule tomorrow.','Mən məşqçidən sabah bizə cədvəli göndərməsini xahiş etdim.'],
  ['The teacher did not allow the children to open the windows.','Müəllim uşaqların pəncərələri açmasına icazə vermədi.'],
  ['They did not prevent me from showing you the letters.','Onlar mənim sənə məktubları göstərməyimə mane olmadılar.'],
  ['Did you send me the report yesterday?','Sən dünən mənə hesabatı göndərdin?'],
  ['I have already checked the schedule.','Mən artıq cədvəli yoxlamışam.'],
  ['We will have to sign the contract.','Biz müqaviləni imzalamalı olacağıq.'],
  ['We had to sign the contract.','Biz müqaviləni imzalamalı olduq.'],
  ['I want you to read the documents.','Sənin sənədləri oxumağını istəyirəm.'],
  ['The coach did not allow us to play outside.','Məşqçi bizim çöldə oynamağımıza icazə vermədi.'],
  ['My mother allowed me to stay home.','Anam mənim evdə qalmağıma icazə verdi.'],
  ['Will the teacher allow you to call me tomorrow?','Müəllim sənin sabah mənə zəng etməyinə icazə verəcək?'],
  ['I did not prevent you from calling me.','Mən sənin mənə zəng etməyinə mane olmadım.'],
  ['They prevented us from going home.','Onlar bizim evə getməyimizə mane oldular.'],
  ['Murad allowed Aysel to talk.','Murad Ayselin danışmasına icazə verdi.'],
  ['Did your mother allow you to play?','Anan sənin oynamağına icazə verdi?'],
  ['The teacher allows us to go home.','Müəllim bizim evə getməyimizə icazə verir.'],
  ['Do not let them go.','Onların getməsinə imkan vermə.','Do not allow them to go.'],
  ['Let the children play.','Uşaqların oynamasına imkan verin.'],
  ['Allow her to speak to you.','Onun səninlə danışmasına icazə ver.','Allow them to speak to you.']
 ];
 for(const [en,az,english=en] of examples){
  for(const [text,lang,expected] of [[en,'en',az],[az,'az',english]]){
   const out=await translateDetailed(text,lang);
   assert.equal(out.text,expected,text+' → '+out.text);
   assert.ok(out.complete);
  }
 }
 for(const [az,en] of [
  ['Mene getmeye icaze ver.','Let me go.'],
  ['Mənə zəng etməsinə icazə verdim.','I allowed them to call me.'],
  ['Sənin sual vermənə mane olmadıq.','We did not prevent you from asking a question.'],
  ['Müəllim bizim getməyimizə icazə verəcək.','The teacher will allow us to go.'],
  ['Uşaqların oynamalarına imkan verin.','Allow the children to play.']
 ])assert.equal((await translateDetailed(az,'az')).text,en,az);
 for(const [source,items] of Object.entries({
  az:['Getməyinə icazə verdim','Mən sənin getməyimizə icazə verdim','Biz onun getməsinə icazə verdim',
   'Mənə getməsinə mane ol','Mənə getməyə mane ol','Mən onun getməsinə icazə verməsini istədim','O, icazə verdi'],
  en:['They allowed us not to call','I let them go','They allows us to talk','Do the teacher allow you to go',
   'We did not allow us to wait','I prevented you to go','She will allowed me to play','Do not let them go until tomorrow']
 }))for(const s of items)assert.equal(parse(s,source,''),undefined,s);
 const [en,az]=examples[0];
 const text=az+' '+examples[1][1];
 assert.equal((await translateDetailed(text,'az')).text,en+' '+examples[1][0]);
 assert.deepEqual(await translateParts([az,examples[1][1]],'az'),[en,examples[1][0]]);
 assert.equal(await translateSelection(az,{before:'Hava soyuqdur. ',after:' Külək əsir.'}),en);
 // Generate combinations not taken from the examples above. Inflect for
 // the speaker independently of the inner verb and its recipient.
 let count=0;
 for(const [subject,present]of [['I','allow'],['we','allow'],['the driver','allows'],['my sister','allows']]){
  for(const [person,gen]of [['you','sənin'],['the doctor','həkimin'],['the workers','işçilərin']]){
   for(const [action,obj]of [['send the report','hesabatı'],['delete the photos','şəkilləri'],
    ['show me the schedule','mənə cədvəli'],['bring me the keys','mənə açarları'],
    ['read the articles','məqalələri'],['return the books','kitabları'],['check the contracts','müqavilələri']]){
    for(const verb of [present,'did not allow','will allow','will not allow']){
     const input=subject+' '+verb+' '+person+' to '+action;
     const az=parse(input,'en','.')?.az;
     assert.ok(az?.includes(' '+gen+' '+obj+' '),input+' → '+az);
     const back=parse(az.slice(0,-1),'az','.')?.en;
     assert.equal(back?.toLowerCase(),input.toLowerCase()+'.',az);
     count++;
    }
   }
  }
 }
 console.log(count,'round trips');
 console.log('Passed permission, prevention, nested dative roles, agreement, typing, ambiguity and multiple sentences');
})().catch(error=>{console.error(error);process.exitCode=1});
