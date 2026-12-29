'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const engine=await import('../dist/translator/engine.js');
 const rules=await import('../dist/translator/rule-engine.js');
 const {caseQuestion}=await import('../dist/translator/case-questions.js');
 const {caseMeaning}=await import('../dist/translator/case-meanings.js');
 const {everyday,readMessage}=await import('../dist/translator/everyday.js');
 const {indirect}=await import('../dist/translator/indirect.js');
 // Vary order, case and agreement independently. Directional expectations
 // allow dropped subjects, siz, and several ways to ask the same question.
 const pairs=[
  ['Kimə zəng etdin?','Who did you call?'],
  ['Kim sənə zəng etdi?','Who called you?'],
  ['Mənə kim zəng etdi?','Who called me?','Kim mənə zəng etdi?'],
  ['Ayselə kim zəng etdi?','Who called Aysel?','Kim Ayselə zəng etdi?'],
  ['Kimə sən zəng etdin?','Who did you call?','Kimə zəng etdin?'],
  ['Aysel kimə kömək etdi?','Who did Aysel help?'],
  ['Kimdən üzr istədin?','Who did you apologize to?'],
  ['Kimi dəvət etməliyik?','Who should we invite?'],
  ['Nədən istifadə etdin?','What did you use?'],
  ['Kimin üçün darıxırsan?','Who do you miss?'],
  ['Kim səninlə fəxr edir?','Who is proud of you?'],
  ['Kimdən kömək istəyə bilərəm?','Who can I ask for help?'],
  ['Siz kiminlə görüşdünüz?','Who did you meet?','Kiminlə görüşdün?'],
  ['Kiminlə razılaşmadın?',"Who didn't you agree with?"],
  ['Mən kimə zəng etməməliyəm?',"Who shouldn't I call?",'Kimə zəng etməməliyəm?'],
  ['Kimin mənə zəng etdiyini bilmirəm.',"I don't know who called me."],
  ['Kimə zəng etməli olduğumu bilmirəm.',"I don't know who I should call."],
  ['Kimi dəvət edəcəyimizi bilmirik.',"We don't know who we will invite."],
  ['Kimin bizə kömək edəcəyini bilmirik.',"We don't know who will help us."],
  ['Mənimlə razısan?','Do you agree with me?'],
  ['Səninlə razıyam.','I agree with you.','Mən səninlə razılaşıram.'],
  ['Səndən razıyam.','I am satisfied with you.'],
  ['Səndən narazıyam.','I am unhappy with you.'],
  ['Mənim telefonumdan istifadə edə bilərsən.','You can use my phone.','Telefonumdan istifadə edə bilərsən.'],
  ['Bu lüğətdən istifadə etdim.','I used this dictionary.'],
  ['Telefonumdan istifadə edə bilərəmmi?','Can I use my phone?','Telefonumdan istifadə edə bilərəm?']
 ];
 for(const [az,en,reverse=az] of pairs){
  for(const [lang,src,dst] of [['az',az,en],['en',en,reverse]]){
   for(const api of [rules,engine]){
    const actual=await api.translateDetailed(src,lang);
    assert.equal(actual.text,dst,src+' → '+actual.text);
    assert.ok(actual.complete,src);
   }
  }
 }
 for(const [typed,standard,en] of [
  ['Kime zeng etmeliyem?','Kimə zəng etməliyəm?','Who should I call?'],
  ['Kimden uzr istedin?','Kimdən üzr istədin?','Who did you apologize to?'],
  ['Menimle razisanmi?','Mənimlə razısanmı?','Do you agree with me?'],
  ['Seninle raziyam.','Səninlə razıyam.','I agree with you.'],
  ['Senden raziyam.','Səndən razıyam.','I am satisfied with you.']
 ]){
  const item=everyday(typed,'az');
  assert.equal(item?.az,standard,typed);
  assert.equal(item.en,en);
  assert.equal(await engine.spelling(typed,'az'),standard);
 }
 assert.equal(readMessage('Kimə zəng etdin?\nKim sənə zəng etdi?','az').en,'Who did you call?\nWho called you?');
 assert.equal(readMessage('Who helped me? Who should I invite?','en').az,'Kim mənə kömək etdi? Kimi dəvət etməliyəm?');
 // An unsupported fragment must leave the entire source for the language pack.
 for(const s of ['Kimi zəng etdin','Kimə üzr istədin','Sən kimə zəng etdim',
  'Kim səni zəng etdi','Kimə zəng etdikdən sonra','Nə üçün gözləyirsən'])
  assert.ok(!caseQuestion(s,'az','?'),s);
 for(const s of ['Who did they call at noon','Who helped me yesterday','What called you',
  'Who do she trust','Who did you speak to about the letter'])
  assert.ok(!caseQuestion(s,'en','?'),s);
 assert.ok(!caseQuestion('Kimə zəng etdin','az','.'));
 assert.ok(!indirect('Kimə zəng etdiyini bilmirəm.','az'));
 assert.ok(!readMessage('Who helped me? Xqzxy?','en'));
 for(const s of ['I used to use the app','The phone was used','I used my phone yesterday','I will use the app twice'])
  assert.ok(!caseMeaning(s,'en','.'),s);
 for(const s of ['Mən səninlə razısan','Sən telefonumdan istifadə edirəm','Kitabı istifadə edirəm'])
  assert.ok(!caseMeaning(s,'az','.'),s);
 console.log('Participant roles, questions, reported speech, case meanings and spellings passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
