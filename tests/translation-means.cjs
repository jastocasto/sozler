'use strict';
const assert=require('node:assert/strict');

(async()=>{
 const {translateDetailed,translateParts,translateSelection,spelling}=await import('../dist/translator/engine.js');
 const {meansReading,search}=globalThis.SozReadingMatches;
 const {transfer}=await import('../dist/translator/transfer.js');
 const {POST}=await import('../api/translate.mjs');
 const pairs=[
  ['az','Düyməni basmaqla qapını açmadım.',"I didn't open the door by pressing the button.",'basmaq'],
  ['az','Hər gün oxumaqla sözləri yadda saxlaya bilərik.','We can remember the words by reading every day.','oxumaq'],
  ['az','Mən kodu daxil etməklə faylı açacağam.','I will open the file by entering the code.','daxil etmək'],
  ['az','Bunu etməməklə vaxta qənaət etdim.','I saved time by not doing this.','etmək'],
  ['az','Ekrana toxunmaqla menyunu aça bilərsiniz?','Can you open the menu by touching the screen?','toxunmaq'],
  ['az','Sözləri təkrarlamaqla tələffüzünüzü yaxşılaşdırdınız?','Did you improve your pronunciation by repeating the words?','təkrarlamaq'],
  ['az','basmaqla','By pressing','basmaq'],
  ['en','I can save money by buying the tickets in advance.','Biletləri əvvəlcədən almaqla pula qənaət edə bilirəm.','almaq'],
  ['en','By writing every day, we can learn new words.','Hər gün yazmaqla yeni sözlər öyrənə bilirik.','yazmaq'],
  ['en','Did they open the file by entering the password?','Şifrəni daxil etməklə faylı açdılar?','daxil etmək'],
  ['en',"I won't close the door by pressing the button.",'Düyməni basmaqla qapını bağlamayacağam.','basmaq'],
  ['en','By not sending a message, we saved time.','Mesaj göndərməməklə vaxta qənaət etdik.','göndərmək'],
  ['en','I saved the file by typing the password.','Şifrəni yazmaqla faylı saxladım.','yazmaq']
 ];
 for(const [source,text,expected,lemma] of pairs){
  const r=await translateDetailed(text,source);
  assert.equal(r.text,expected,text);
  assert.ok(r.complete,text);
  assert.equal(search(text)?.word,lemma,text);
  const response=await POST(new Request('https://example.test/api/translate',{method:'POST',
   headers:{'content-type':'application/json'},body:JSON.stringify({source,text})}));
  const data=await response.json();
  assert.equal(data.text,expected,text);
  assert.ok(data.complete,text);
 }
 for(const source of ['az','en']){
  const [a,b]=pairs.filter(([lang])=>lang===source);
  assert.deepEqual(await translateParts([a[1],b[1]],source),[a[2],b[2]]);
  assert.equal((await translateDetailed(a[1]+' '+b[1],source)).text,a[2]+' '+b[2]);
 }
 assert.equal(await translateSelection(pairs[0][1],{before:'Gəldim. ',after:' Sonra getdim.'}),pairs[0][2]);
 assert.equal(await spelling('Duymeni basmaqla qapini acmadim.','az'),pairs[0][1]);
 assert.equal(await spelling('Men her gun mesq etmekle teleffuzumu yaxsilasdira bilerem.','az'),
  'Mən hər gün məşq etməklə tələffüzümü yaxşılaşdıra bilərəm.');
 for(const text of ['başmaqla','Başmaqla qapını açdım.','Düyməni basmaqla yanaşı qapını açdım.',
  'Sən düyməni basmaqla qapını açdım.','Faylı açmaqla bağlı sualım var.','Mən oxumaqla',
  'Düyməni basmaqla qapını açdım və evə girdim.'])
  assert.equal(meansReading(text,'az'),undefined,text);
 for(const text of ['By Friday, I will save the file.','We opened the door by mistake.',
  'By pressing the button, they opened the door and left.','I saved time by taking the bus home.',
  'I opened the door by pressing the button.\nI left.'])
  assert.equal(meansReading(text,'en'),undefined,text);
 // These dictionary forms are easy to confuse with unrelated high-frequency
 // words. Check continuous prose as well as genuine keyboard corrections.
 for(const text of ['İndi gerb üzərində belə yazılıb.','Bu gün zil əvvəlkindən tez çalındı.',
  'Bu gün təzə nektarin aldıq.','Bu gün sifon dəyişdirildi.','Mətnə bu yerdə tire əlavə et.',
  'Köhnə hin təzə tikilmişdi.','Bir səbət dolusu meyvə gətirdi.','Onlar buna əvvəllər də qadirdilər.',
  'Deni adlı tələbə burada yaşayır.','Emi xanım bu gün gələcək.','Emi adlı qız qapını açdı.'])
  assert.equal(await spelling(text,'az'),text,text);
 for(const [text,expected] of [['Bu gün də sen gələcəksən?','Bu gün də sən gələcəksən?'],
  ['Bu gün harda görüşəcəyik?','Bu gün harada görüşəcəyik?'],['Mən də burda yaşayıram.','Mən də burada yaşayıram.'],
  ['Men ise gedirem.','Mən işə gedirəm.'],['Mən səni cox istəyirəm.','Mən səni çox istəyirəm.']])
  assert.equal(await spelling(text,'az'),expected,text);
 // Unlisted combinations must also work in the productive clause parser.
 for(const [lang,text,answer] of [
  ['az','Məktəbə getməklə oxumağı öyrəndim.','I learned to read by going to school.'],
  ['az','Mən üzməyi öyrəndim.','I learned to swim.'],
  ['az','Bunu etməməyi öyrəndim.','I learned not to do this.'],
  ['az','Siz yazmağı öyrəndiniz?','Did you learn to write?'],
  ['az','Mən qaçmaqla arıqladım.','I lost weight by running.'],
  ['az','Biz məktub yazmaqla ona kömək etdik.','We helped them by writing a letter.'],
  ['az','Televizora baxmaqla dili öyrəndin?','Did you learn the language by watching TV?'],
  ['az','Kitabı oxumamaqla səhv etdim.','I made a mistake by not reading the book.'],
  ['en','I learned how to swim.','Mən üzməyi öyrəndim.'],
  ['en','They did not learn to write.','Onlar yazmağı öyrənmədilər.'],
  ['en','I learned not to do this.','Mən bunu etməməyi öyrəndim.'],
  ['en','By selling my car, I bought a house.','Mən maşınımı satmaqla bir ev aldım.'],
  ['en','We learned to cook by watching TV.','Biz televizora baxmaqla bişirməyi öyrəndik.'],
  ['en','I helped my sister by cleaning the house.','Mən evi təmizləməklə bacıma kömək etdim.'],
  ['en','She learned English by watching movies.','O filmlər izləməklə ingilis dilini öyrəndi.']
 ]){
  const r=await translateDetailed(text,lang);
  assert.equal(r.text,answer,text);
  assert.ok(r.complete,text);
 }
 assert.equal(transfer('Başmaqla qapını açdım','az'),'I opened the door with the slipper');
 for(const text of ['Mən oxumaqla qapını açdın',
   'Gəlməklə yanaşı məktub yazdım','Düyməni basmaqla bağlı sualım var'])
  assert.equal(transfer(text,'az'),null,text);
 // A real browser offers Worker. It must not bypass a supported structure
 // for the general model, even when the language pack is available.
 let downloads=0;
 globalThis.Worker=class {constructor(){throw Error('Unexpected model worker');}};
 globalThis.fetch=async()=>{downloads++;throw Error('Unexpected pack request');};
 for(const [lang,text,answer] of [
  ['az','Siz yazmağı öyrəndiniz?','Did you learn to write?'],
  ['en','By selling my car, I bought a house.','Mən maşınımı satmaqla bir ev aldım.']
 ]){
  const r=await translateDetailed(text,lang);
  assert.equal(r.text,answer);
  assert.equal(r.method,'rules');
  assert.equal(r.fallbackReason,undefined);
  assert.deepEqual(await translateParts([text],lang),[answer]);
  if(lang==='az')assert.equal(await translateSelection(text,{before:'Dünən. ',after:' Çox yaxşı.'}),answer);
 }
 assert.equal(downloads,0);
 console.log('Means, independent negation, spelling, selections, search and API passed.');
})().catch(e=>{console.error(e);process.exitCode=1;});
