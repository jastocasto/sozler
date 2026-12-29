'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {everyday}=await import('../dist/translator/everyday.js');
 const {indirect}=await import('../dist/translator/indirect.js');
 const {connectedAction}=await import('../dist/translator/connected-actions.js');
 const engine=await import('../dist/translator/engine.js');
 const rules=await import('../dist/translator/rule-engine.js');
 // English and Azerbaijani need not restore omitted subjects or gender
 // identically. Check the reading in each direction independently.
 const pairs=[
  ['Mən sənə mesaj göndərdim, amma sən onu oxumadın.',"I sent you a message, but you didn't read it."],
  ['Mən dünən sənə sənədi göndərdim, amma sən onu hələ imzalamamısan.',"I sent you the document yesterday, but you haven't signed it yet."],
  ['Murad mənə məktub göndərdi, amma mən onu almadım.',"Murad sent me a letter, but I didn't receive it."],
  ['Mən sənə fayl göndərdim, amma sən onu aça bilmədin.',"I sent you a file, but you couldn't open it."],
  ['Müəllim mənə mesaj göndərdi, amma mən onu sildim.','The teacher sent me a message, but I deleted it.'],
  ['Sən onlara məktub göndərdin və onlar onu oxudular.','You sent them a letter and they read it.'],
  ['Mən sənə zəng edəcəyimi dedim, amma vaxtım olmadı.',"I said I would call you, but I didn't have time."],
  ['Mən sənə kömək edəcəyimi dedim, amma kömək edə bilmədim.',"I said I would help you, but I couldn't."],
  ['Mən getməyəcəyimi dedim, amma getdim.',"I said I wouldn't go, but I did."],
  ['Onlar gözləyəcəklərini dedilər, amma gözləmədilər.',"They said they would wait, but they didn't."],
  ['Mən dünən sənə zəng etdim, amma sən mənə cavab vermədin.',"I called you yesterday, but you didn't answer me."],
  ['Aysel dünən mənə zəng etdi, amma mən artıq evdən çıxmışdım.','Aysel called me yesterday, but I had already left home.'],
  ['Mən sənə yox, sən mənə borclusan, ona görə də pulu mənə qaytar.','You owe me, not the other way around, so give me the money back.']
 ];
 const checks=[
  ...pairs.flatMap(([az,en])=>[[az,'az',en],[en,'en',az]]),
  ["She sent us the report, but we still haven't received it.",'en','O, bizə hesabatı göndərdi, amma biz onu hələ də almamışıq.'],
  ["I called Murad yesterday, but he couldn't answer.",'en','Mən dünən Murada zəng etdim, amma o, cavab verə bilmədi.'],
  ['Mən Leylaya zəng etdim, amma o, cavab vermədi.','az',"I called Leyla, but they didn't answer."],
  ['Onlar süfrəni yığışdırdılar və qabları yudular.','az','They cleared the table and washed the dishes.'],
  ['Sən mənə məktub göndərdin və mən onu oxudum.','az','You sent me a letter and I read it.'],
  ['Mən məktubu göndərdim, amma sən onu hələ də almamısan.','az',"I sent the letter, but you haven't received it yet."],
  ['Mən məktubu göndərdim, amma sən onu aldın.','az','I sent the letter, but you received it.'],
  ['Sənə zəng edəcəyimi dedim, amma zəng edə bilmədim.','az',"I said I would call you, but I couldn't."],
  ["Murad said he wouldn't come, but he did.",'en','Murad gəlməyəcəyini dedi, amma gəldi.'],
  ["Aysel said she’d call me, but she didn’t.",'en','Aysel mənə zəng edəcəyini dedi, amma zəng etmədi.'],
  ["They didn't notify the workers in time, so the workers were late.",'en','Onlar vaxtında işçilərə xəbər vermədilər, ona görə də işçilər gecikdilər.']
 ];
 for(const [input,lang,output] of checks){
  for(const api of [engine,rules]){
   const result=await api.translateDetailed(input,lang);
   assert.equal(result.text,output,input);
   assert.ok(result.complete,input);
  }
 }
 const messages=pairs.slice(0,3);
 assert.deepEqual(await engine.translateParts(messages.map(x=>x[0]),'az'),messages.map(x=>x[1]));
 assert.equal(await engine.translateSelection(pairs[2][0],{before:'',after:''}),pairs[2][1]);
 assert.equal(await engine.translate(messages.map(x=>x[1]).join('\n'),'en'),messages.map(x=>x[0]).join('\n'));
 // A delivery permits "receive". A purchase, negated delivery,
 // unrecognized object or isolated pronoun must not supply that context.
 for(const prior of [undefined,connectedAction('Mən kitab aldım','az'),
    connectedAction('Mən sənə məktub göndərmədim','az')]){
  assert.ok(!connectedAction('Sən onu aldın','az',prior));
 }
 for(const input of ["She sent me a photo, but I didn't sign it.",
   "I bought a book yesterday, but I haven't received it yet.",
   "You owe me, not the other way around, so pay us back."]){
  assert.ok(!everyday(input,'en'),input);
 }
 for(const input of ["He said she would wait, but she didn't.","I said I'd come, but you didn't.",
   "I said I would call you, but I didn't know why.","I said I'd help, but I didn't?"]){
  assert.ok(!indirect(input,'en'),input);
 }
 for(const input of ['Mən gələcəyimi dedim, amma gəlmədin.','Mən sənə zəng edəcəyimi dedim, amma sən gözləmədin.']){
  assert.ok(!indirect(input,'az'),input);
 }
 assert.ok(!connectedAction('Mən Muradı zəng etdim','az'));
 assert.ok(!connectedAction('Sən onu almadım','az',{sent:'letter'}));
 // Independent inflections for combinations outside the written examples.
 // Omit AZ subjects to force the verb endings to identify both participants.
 const people=[
  ['I','me','mənə','göndərdim','aldım','almadım'],
  ['you','you','sənə','göndərdin','aldın','almadın'],
  ['we','us','bizə','göndərdik','aldıq','almadıq'],
  ['they','them','onlara','göndərdilər','aldılar','almadılar'],
  ['she','her','ona','göndərdi','aldı','almadı'],
  ['he','him','ona','göndərdi','aldı','almadı']
 ];
 const items=[
  ['the message','mesajı'],['the file','faylı'],['the letter','məktubu'],['the photo','şəkli'],
  ['the report','hesabatı'],['the ticket','bileti'],['the gift','hədiyyəni'],['the document','sənədi']
 ];
 for(const sender of people)for(const recipient of people){
  const [subject,,dat,sent]=sender;
  const [who,object,to,,received,missed]=recipient;
  if(dat===to)continue;
  for(const [en,az] of items){
   const delivery=connectedAction(subject+' sent '+object+' '+en,'en');
   const azEvent=[to,az,sent].join(' ');
   assert.ok(delivery.az.endsWith(azEvent),azEvent);
   const reverse=connectedAction(azEvent,'az');
   assert.ok(reverse.en.endsWith('sent '+(to==='ona'?'them':object)+' '+en),azEvent);
   for(const [action,form] of [['received it',received],["didn't receive it",missed]]){
    const follow='onu '+form;
    assert.ok(connectedAction(who+' '+action,'en',delivery).az.endsWith(follow),follow);
    assert.ok(connectedAction(follow,'az',reverse).en.endsWith(action),follow);
   }
  }
 }
 console.log(checks.length+' connected readings through both APIs, paragraph, batch, selection and ambiguity checks passed');
})().catch(e=>{console.error(e);process.exitCode=1});
