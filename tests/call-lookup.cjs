'use strict';
const assert=require('node:assert/strict');
const {boot}=require('./galaxy-harness.cjs');
const {model,window,$,input,errors}=boot({hash:'#kainat',reduced:true});
model.ensureText();
const node=w=>model.byWord.get(w);
for(const [q,w,gloss] of [
 ['sesim gelir','səsi gəlmək',/audible|heard/i],
 ['sesin kesilir','səsi kəsilmək',/break up|cut out/i],
 ['sesi kes','səsi kəsmək',/mute/i],
 ['sesini kes','səsini kəsmək',/silent|talking/i],
 ['hesabdan chix','hesabdan çıxmaq',/log out/i],
 ['Hesabıma daxil ola bilmədim.','hesaba daxil olmaq',/log in/i],
 ['Siz də bizə qoşula bilərsiniz?','qoşulmaq',/join/i],
 ['Hesab neçədir?', 'hesab',/score/i],
 ['Hesabı gətirə bilərsiniz?', 'hesab',/bill/i],
 ['qurmaca bilgisi','sistem məlumatı',/system information/i],
 ['oturumdan cix','oturumdan çıxmaq',/log out/i]
]){
 input('search',q);
 const items=Array.from($('searchResults').children);
 const hit=items.findIndex(el=>el.dataset.word===w);
 assert(hit>=0&&hit<=1,q+' → '+items.slice(0,3).map(el=>el.dataset.word));
 items[hit].click();
 assert.match($('meaningEnglish').textContent,gloss,q);
}
const related=w=>model.related(node(w)).map(e=>e.node.w);
for(const [a,b] of [['səsi gəlmək','eşidilmək'],['səsi kəsmək','səsini kəsmək'],['səsi azaltmaq','səsi artırmaq'],
 ['hesaba daxil olmaq','hesabdan çıxmaq'],['hesabdan çıxmaq','oturumdan çıxmaq'],['yenidən cəhd etmək','cəhd etmək'],
 ['simsiz','ötürücüsüz'],['səsi gəlmək','səs'],['gözdən keçirmək','nəzərdən keçirmək']]){
 assert(related(a).includes(b)&&related(b).includes(a),a+' ↔ '+b);
}
for(const [w,f] of [['hesaba daxil olmaq','dat'],['hesabdan çıxmaq','abl'],['şəbəkəyə qoşulmaq','dat'],
 ['bağlantı qurmaq','with'],['səsi gəlmək','owner'],['səsini qaldırmaq','dat+acc'],['səsi azaltmaq','acc']]){
 const record=window.SozVerbCases.forWord(node(w));
 assert(record?.frames.includes(f)&&record.examples.some(([pattern,az,en])=>pattern===f&&az&&en),w);
}
const book=window.SozPhraseBook;
for(const key of ['call','retry']){
 const phrases=book.intentions.find(([id])=>key===id)[3];
 for(const name of phrases){
  const card=book.find(name);
  assert.equal(card.phrase,name);
  assert(card.reply?.length===2&&card.translation&&node(card.anchor),name);
 }
}
assert.equal(book.find('sesin gelmir').anchor,'səsi gəlmək');
assert.equal(book.find('hesabdan chix').anchor,'hesabdan çıxmaq');
assert.equal(errors.length,0);
console.log('Call and account lookups, senses, links, verb frames and both learning filters passed.');
