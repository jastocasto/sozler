'use strict';
const assert=require('node:assert/strict');
const {boot}=require('./galaxy-harness.cjs');
const {model,window,$,input,errors}=boot({hash:'#kainat',reduced:true});
model.ensureText();
const node=w=>model.byWord.get(w);
function find(q,w,meaning){
 input('search',q);
 const items=Array.from($('searchResults').children);
 const hit=items.findIndex(el=>el.dataset.word===w);
 console.log(q,hit,items.slice(0,3).map(e=>e.dataset.word||e.textContent.slice(0,18)));
 assert(hit>=0 && hit<=1,q);
 items[hit].click();
 assert.match($('meaningEnglish').textContent,meaning,q);
}
find('Turkoman','türkman',/Turkoman/);
find('turkmen','türkmən',/Turkmen/);
find('qus qoymaq','quş qoymaq',/tick/);
find('Menimle elaqe saxla','əlaqə saxlamaq',/contact/);
find('upload','yükləmək',/upload/);
find('download','endirmək',/download/);
find('Fayli sayta yukledim','yükləmək',/upload/);
find('faylı internetdən yüklədim','yükləmək',/download/);
find('Bu vaxt sənə uyğun gəlir?','uyğun gəlmək',/suit/);
find('dəyişiklikləri yadda saxla','yadda saxlamaq',/save/);
assert.match(node('yadda saxlamaq').en,/remember/);
const related=w=>model.related(node(w)).map(e=>e.node.w);
for(const [w,a] of [['türkman','oğuz'],['quş qoymaq','işarələmək'],['yox saymaq','bildiriş'],['iş masası','masa'],['güncəllənmə','yeniləmə'],['uyğulama','tətbiq'],['fayl sistemi','qovluq']]){
 assert(related(w).includes(a),w+' to '+a);
 assert(related(a).includes(w),a+' to '+w);
}
assert(!related('quş qoymaq').includes('robot-quş'));
assert(!related('fayl sistemi').includes('redoks-sistem'));
for(const [w,f] of [['quş qoymaq','dat'],['əlaqə saxlamaq','with'],['az qalmaq','dat'],['yox saymaq','acc'],['quraşdırmaq','acc+dat'],['yükləmək','acc+dat'],['davam etmək','dat']]){
 const record=window.SozVerbCases.forWord(node(w));
 assert(record.examples.some(([frame,az,en])=>frame===f && az && en),w);
}
for(const phrase of ['quş qoymaq','yox saymaq','bir az əvvəl','az qalıb','uyğun gəlmək','əlaqə saxlamaq','yadda saxlamaq','ləğv etmək']){
 const p=window.SozPhraseBook.find(phrase);
 assert(p.reply?.length===2 && node(p.anchor),phrase);
 assert(p.example.toLocaleLowerCase('az').includes(phrase));
}
assert.deepEqual(errors,[]);
console.log('Kainat, compound word links, verb case examples, phrase cards and context-specific meanings passed.');
