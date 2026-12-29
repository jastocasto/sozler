'use strict';
const assert=require('node:assert/strict');
const {boot}=require('./galaxy-harness.cjs');
const {window,model,$,input}=boot({hash:'#kainat',width:360,height:780,reduced:true});
model.ensureText();
const lookup=query=>{
 input('search',query);
 assert.equal($('search').value,query);
 return [...$('searchResults').children];
};
let queries=0;
for(const [text,[word]] of Object.entries(window.SozFoundations.forms)){
 for(const query of new Set([text,window.WordWeb.normalize(text)])){
  const options=lookup(query).slice(0,3);
  assert(options.some(b=>b.dataset.word===word||b.dataset.place===word),query+' → '+word);
  queries++;
 }
}
for(const [query,word] of [['haradasan','harada'],['nedir','nə'],['evdeyem','ev'],['adım','Adım'],['atam','Atam'],['çay','çay']]){
 assert.equal(lookup(query)[0].dataset.word,word,query);
}
for(const place of window.SozAzMapData.places){
 const hits=window.SozAzMap.find(place.n);
 assert(hits.some(x=>x.name===place.n),place.n);
 assert.equal(new Set(hits.map(x=>x.key)).size,hits.length);
}
function back(){window.location.hash='#kainat';window.dispatchEvent(new window.Event('hashchange'));}
for(const [text,name,kinds] of [
 ['bakiya','Bakı',['Paytaxt']],['goygol','Göygöl',['Rayon mərkəzi','Göl']],
 ['tərtər','Tərtər',['Rayon mərkəzi','Çay']],['Qobustan','Qobustan',['Rayon mərkəzi','Bölgə']]
]){
 const placeOptions=()=>lookup(text).filter(b=>b.dataset.place===name);
 assert.equal(placeOptions().length,kinds.length,name);
 for(const [i,kind] of kinds.entries()){
  const option=placeOptions()[i];assert(option.textContent.includes(kind),option.textContent);
  option.click();
  const card=$('studyMap').querySelector('.az-map-card');
  assert.equal(card.querySelector('h2').textContent,name);
  assert.equal(card.querySelector('.az-card-kind').textContent,kind);
  assert.equal($('studyPathBack').hidden,true);
  back();
 }
}
const level=$('atlasLevel');
// linkedom lacks the HTML option value fallback to its text.
for(const option of level.querySelectorAll('option:not([value])'))option.value=option.textContent;
level.value='C2';
level.dispatchEvent(new window.Event('change'));
assert.equal(level.value,'C2');
assert(!lookup('bakiya').some(row=>row.dataset.place));
assert(!lookup('haradasan').some(row=>row.dataset.word==='harada'));
console.log('PASS '+queries+' course spellings, exact names, ambiguous place cards and level filters.');
