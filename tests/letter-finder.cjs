const assert=require('node:assert/strict');
const {boot}=require('./galaxy-harness.cjs');
const app=boot({hash:'#study',reduced:true});
const {window,$,model,input}=app;
const finder=$('studyLetters');
const words=section=>Array.from(finder.querySelectorAll('.finder-'+section+' .finder-word'),b=>b.textContent);
$('studyToday').querySelector('.desk-letters button').click();
assert.equal(window.location.hash,'#study/letters');
assert.equal($('studyHeading').textContent,'Hərflərdən söz');
assert.equal(finder.hidden,false);
assert.equal(finder.querySelectorAll('.finder-example').length,3);
finder.querySelector('.finder-example').click();
assert.equal($('letterQuery').value,'alma');
input('letterQuery','a, M-L A');
assert.deepEqual(words('exact').sort(),['alma','amal','lama','mala']);
assert.equal(words('extra').length,36);
assert(words('extra').includes('salam'));
assert(!words('extra').includes('alim'));
const almaq=Array.from(finder.querySelectorAll('.finder-extra .finder-word')).find(b=>b.textContent==='almaq');
assert.equal(almaq.querySelector('.finder-added').textContent,'q');
const filter=finder.querySelector('.finder-length');
filter.value='6';filter.dispatchEvent(new window.Event('change'));
assert(words('extra').every(w=>w.length===6));
finder.querySelector('.finder-extra .finder-more').click();
assert.equal(words('extra').length,72);
$('studyPage').scrollTop=150;
finder.querySelector('.finder-exact .finder-word').click();
assert.equal($('meaningWord').textContent,'alma');
assert.equal($('mapReaderReturn').getAttribute('href'),'#study/letters');
window.location.hash='#study/letters';window.dispatchEvent(new window.Event('hashchange'));
assert.equal($('studyPage').scrollTop,150);
assert.equal(words('extra').length,72);
assert.equal(filter.value,'6');
$('letterClear').click();
assert.equal($('letterQuery').value,'');
finder.querySelector('.finder-key').click();
assert.equal($('letterQuery').value,'ə');
input('letterQuery','Q1');
assert.equal($('letterQuery').getAttribute('aria-invalid'),'true');
assert.equal(words('exact').length,0);
input('letterQuery','a'.repeat(3000));
assert.match($('letterStatus').textContent,/tapılmadı/);
const search=window.SozLetterFinder.createIndex(model);
assert.deepEqual(Array.from(search('KİTAB').exact).sort(),['katib','kitab']);
assert(!search('KITAB').exact.includes('kitab'));
assert(search('ŞƏKİL'.normalize('NFD')).exact.includes('işlək'));
assert(search('SIFIRLAMAQ').exact.includes('sıfırlamaq'));
assert(search('SIFIRLAMAQ').extra.includes('sıfırlanmaq'));
for(const query of ['a','aa','əə','üö','kitab','sıfırlamaq']){
 const {exact,extra}=search(query);
 const all=[...exact,...extra];
 assert.equal(new Set(all).size,all.length);
 assert(exact.every(w=>w.length===query.length));
 let size=query.length+1;
 for(const word of extra){
  assert(word.length>=size);
  size=word.length;
 }
 for(const word of all){
  let rest=word.toLocaleLowerCase('az');
  for(const c of query){
   assert(rest.includes(c),word+' lacks '+c);
   rest=rest.replace(c,'');
  }
 }
}
assert.deepEqual(app.errors,[]);
console.log('Letter finder counts, Azerbaijani alphabet, long words, filtering, paging and Kainat return passed');
