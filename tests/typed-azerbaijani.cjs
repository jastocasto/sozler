'use strict';
// Azerbaijani typed in Cyrillic, with keyboard habits or as it is spoken
// (docs/typed-azerbaijani.md). Rules propose; known words decide.
const assert=require('node:assert/strict');
const typed=require('../dist/typed-azerbaijani.js');
(async()=>{
 // The Azerbaijani Cyrillic alphabet maps letter for letter.
 assert.equal(typed.cyrillicToLatin('Азәрбајҹан Республикасы'),'Azərbaycan Respublikası');
 assert.equal(typed.cyrillicToLatin('ҝүнәш, гәләбә, дағ, һава, ҹаваб'),'günəş, qələbə, dağ, hava, cavab');
 assert.equal(typed.properCyrillic('мән'),true);
 assert.equal(typed.properCyrillic('мен'),false);
 // On a Russian keyboard г, к and х have two readings and я follows vowel harmony.
 assert.deepEqual(typed.cyrillicForms('гел'),['qel','gel']);
 assert.deepEqual(typed.cyrillicForms('евдеям'),['evdeyem','evdeyam']);
 assert.deepEqual(typed.cyrillicForms('сабахлар'),['sabaxlar','sabahlar']);
 assert.equal(typed.cyrillicForms('ҹаваб')[0],'cavab');
 // Texting habits carry a cost; only one costly swap is made per word.
 const forms=word=>Object.fromEntries(typed.latinForms(word).map(p=>[p.form,p.cost]));
 assert.equal(forms('yaxshi')['yaxşi'],0.5);
 assert.equal(forms('khosh')['xoş'],0.5);
 assert.equal(forms('4ox')['çox'],0.5);
 assert.equal(forms('javab')['cavab'],1);
 assert.equal(forms('gardash')['qardaş'],1.5);
 assert.equal(forms('bäzən')['bəzən'],0);
 assert.equal(forms("Bakı'da")['bakıda'],0);
 assert.ok('cox' in forms('coooox'));
 assert.deepEqual(typed.joinedParticles('atmisiga')[0],{base:'atmisiq',particle:'a',cost:0.5});
 assert.deepEqual(typed.joinedParticles('bilirsenki')[0],{base:'bilirsen',particle:'ki',cost:0.5});
 assert.ok(typed.searchForms('чох').includes('cox'));

 const {readChatText,standardChatText}=await import('../dist/translator/chat-readings.js');
 const {translate,spelling}=await import('../dist/translator/engine.js');
 const read=async text=>spelling(text,'az');
 for(const [raw,expected] of [
  // Cyrillic, the Azerbaijani alphabet and a Russian keyboard.
  ['Мән бу ҝүн евдәјәм','Mən bu gün evdəyəm'],
  ['мен бу гун евдеям','mən bu gün evdəyəm'],
  ['чох сагол','çox sağ ol'],
  ['мен сени севирем','mən səni sevirəm'],
  ['Сабаһ ҝәләҹәјәм','Sabah gələcəyəm'],
  // Digraphs, stretched letters and letter swaps.
  ['coooox sagol','çox sağ ol'],
  ['javab ver','cavab ver'],
  ['yaxshi','yaxşı'],
  // Joined particles and personal endings.
  ['bilirsenki gelmirem','bilirsən ki gəlmirəm'],
  ['emelli ferq atmisiga','əməlli fərq atmışıq a'],
  ['men evdeyem','mən evdəyəm'],
  ['biz burdayiq','biz buradayıq'],
  ['o xestedir','o xəstədir']
 ])assert.equal(await read(raw),expected,raw);
 // A real word is never split or changed by these rules.
 for(const standard of ['Uşağa kitab verdim.','Bu gün əməlli-başlı işlədik.','Bu axşam gələ bilmirəm.',
  'Mən də gəlirəm.','Rəqiblərimizə əməlli fərq atmışıq.'])
  assert.equal(await readChatText(standard),standard,standard);
 assert.equal(standardChatText('Bu axsham gele bilmirem.'),'Bu axşam gələ bilmirəm.');
 // The examples in docs/typed-azerbaijani.md.
 for(const [typedText,standard] of [['4ox','çox'],['yaxwi','yaxşı'],['bagh','bağ'],['gardash','qardaş'],['zhurnal','jurnal'],
  ['hahis edirem','xahiş edirəm'],['isdeyik','işdəyik'],['seher tezden durdum','səhər tezdən durdum'],
  ['seherde yasayiram','şəhərdə yaşayıram'],['bu seher','bu seher'],['qalib','qalib'],["Baki'da","Bakıda"]])
  assert.equal(await spelling(typedText,'az'),standard,typedText);
 // Clause-final particles add emphasis, not content.
 assert.equal(await translate('gəlirəm a','az','en'),await translate('gəlirəm','az','en'));
 assert.match(await translate('bilirəm axı','az','en'),/after all/u);
 // The owner's examples: every spelling reads the same.
 for(const text of ['əməlli fərq atmışıq','emelli ferq atmisiq','emelli ferq atmisiga','Əməlli fərq atmışıq.'])
  assert.match(await translate(text,'az','en'),/ahead/u,text);
 assert.doesNotMatch(await translate('Bu gün əməlli-başlı işlədik.','az','en'),/⟦/u);
 assert.match(await translate('Rəqiblərimizə əməlli fərq atmışıq.','az','en'),/well ahead of our rivals/u);
 assert.match(await translate('klyoka aldım','az','en'),/plastic bag/u);
 assert.equal(await translate('Мән бу ҝүн евдәјәм','az','en'),await translate('Mən bu gün evdəyəm','az','en'));
 console.log('PASS: Cyrillic, keyboard habits, spoken particles and endings read as standard Azerbaijani');
})().catch(error=>{console.error(error);process.exit(1);});
