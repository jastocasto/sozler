'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const mod=await import('../dist/translator/engine.js');
 const rules=await import('../dist/translator/rule-engine.js');
 const {translate,expand,terms}=globalThis.SozAcronyms;
 for(const t of terms){
  assert.ok(translate(t.word,'az').includes(t.en),t.word);
  assert.ok(translate(t.en,'en').startsWith(t.word+' '),t.word);
  if(t.short)assert.ok(translate(t.short,'en').startsWith(t.word+' '),t.word);
 }
 const files=require('../vercel.json').functions['api/translate.mjs'].includeFiles;
 assert(files.length<=256,'Vercel limits each function include pattern to 256 characters');
 assert(files.includes('acronyms.js'));
 const {POST}=await import('../api/translate.mjs');
 const response=await POST(new Request('http://localhost/api/translate',{
  method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({source:'az',text:'Vöen'})
 }));
 assert.equal(response.status,200);
 assert.equal((await response.json()).text,'taxpayer identification number (TIN)');
 const cases=[
  ['FİN kodunuz nədir?','What is your personal identification number?'],
  ['voen nomreniz var?', 'Do you have a tax ID?'],
  ['VÖEN nömrənizi yoxlayın.','Check your tax ID.'],
  ['VÖEN-im var.','I have a tax ID.'],
  ['FİN kodunuz: 0001234','your personal identification number: 0001234'],
  ['VÖEN lazımdır?','Is a tax ID required?'],
  ['What does VAT stand for?','ƏDV nə deməkdir?','en'],
  ['Do you have a tax ID?','VÖEN-iniz varmı?','en'],
  ['ASAN xidmət','Azerbaijan Service and Assessment Network'],
  ['İİV','human immunodeficiency virus (HIV)'],
  ['IBAN kodu','international bank account number'],
  ['VÖEN nə deməkdir?','What does VÖEN mean?'],
  ['Please check your TIN.','Zəhmət olmasa, VÖEN-inizi yoxlayın.','en'],
  ['voen','taxpayer identification number (TIN)'],
  ['VÖEN: 0012345678','tax ID: 0012345678'],
  ['voenim yoxdu',"I don't have a tax ID"],
  ['voenimi hardan tapa bilerem?', 'Where can I find my tax ID?'],
  ['VÖEN-li','with a tax ID'],
  ['VÖEN-iniz nədir?','What is your tax ID?'],
  ['VÖEN-imi haradan tapa bilərəm?','Where can I find my tax ID?'],
  ['VÖEN və FİN kodunuzu daxil edin.','Enter your tax ID and personal identification number.'],
  ['FİN kodunuzu yazın.','Enter your personal identification number.'],
  ['Mən ƏDV ödəməliyəm?','Do I have to pay VAT?'],
  ['Bu qiymətə ƏDV daxildir?','Is VAT included in this price?'],
  ['ƏDV daxil deyil.','VAT is not included.'],
  ['ƏDV-siz','excluding VAT'],['18% ƏDV','18% VAT'],
  ['ABŞ-da','in the US'],['BMT-nin','of the UN'],['Xəzər MMC','Xəzər LLC'],
  ['Where can I find my tax ID?','VÖEN-imi haradan tapa bilərəm?','en'],
  ['Please enter your tax identification number.','Zəhmət olmasa, VÖEN-inizi daxil edin.','en'],
  ['Xəzər LLC','Xəzər MMC','en'],['VAT','ƏDV (əlavə dəyər vergisi)','en'],
  ['18% VAT','18% ƏDV','en'],['What is your tax ID?','VÖEN-iniz nədir?','en'],
  ['Does this price include VAT?','Bu qiymətə ƏDV daxildirmi?','en']
 ];
 for(const [q,answer,lang='az'] of cases){
  for(const engine of [mod,rules]){
   const res=await engine.translateDetailed(q,lang);
   assert.equal(res.text,answer,q);
   assert(res.complete,q);
  }
 }
 assert.equal(await mod.translate('VÖEN-i yoxlayın.\nƏDV daxildir.','az'),'Check the tax ID.\nVAT is included.');
 assert.deepEqual(await mod.translateParts(['ƏDV','BMT-nin'],'az'),['value-added tax (VAT)','of the UN']);
 assert.equal(await mod.translateSelection('VÖEN-i',{before:'Fərdi ',after:' yoxla.'}),'the tax ID');
 assert.equal(expand('Mən BDU-da oxuyuram.','az'),'Mən Bakı Dövlət Universitetində oxuyuram.');
 assert.equal(expand('Şəxsi VÖEN-imi göstərə bilərəm','az'),'Şəxsi vergi ödəyicisinin eyniləşdirmə nömrəmi göstərə bilərəm');
 assert.equal(expand('ƏDV-ni hesablayın.','az'),'Əlavə dəyər vergisini hesablayın.');
 assert.equal(expand('Dost və təbib','az'),'Dost və təbib');
 for(const q of ['asan','dost','üst','din','fin','təbib','VÖENxyz','VÖEN-i yaz və mənə zəng et','ƏDV daxil deyil, amma istəyirəm'])assert(!translate(q,'az'),q);
 for(const q of ['aids','who','tin','us','A tin','Where is my tin?','Please enter your name'])assert(!translate(q,'en'),q);
 console.log('PASS offline acronym translation, preserved suffixes, numbers, ambiguity and reader selections');
})().catch(e=>{console.error(e);process.exitCode=1});
