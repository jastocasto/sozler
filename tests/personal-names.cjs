const assert=require('node:assert/strict');
const {boot}=require('./galaxy-harness.cjs');
const {window,$,input,model}=boot({width:390,height:844,reduced:true});
const search=$('search'), names=$('namesDialog');
$('menuButton').click();$('namesButton').click();
assert(names.open||names.hasAttribute('open'));
const cards=[...names.querySelectorAll('details')];
assert(cards.length>=10);
for(const card of cards){
 assert(card.querySelector('p[lang=az]')&&card.querySelector('p[lang=en]')&&card.querySelector('a[href]'));
 assert(card.querySelector('.name-words button'),'Every name leads to a real atlas word');
}
names.close();
for(const spelling of ['lamiyə','LAMİƏ','lamiye']){
 input('search',spelling);
 assert.match($('search-option-0').textContent,/Lamiyə.*Şəxs adı/);
 const enter=new window.Event('keydown',{bubbles:true,cancelable:true});enter.key='Enter';search.dispatchEvent(enter);
 const card=cards.find(c=>c.open);
 assert.match(card.textContent,/dark lips/);assert.match(card.textContent,/parıldayan/);names.close();
}
input('search','arzu');
assert.equal($('search-option-0').dataset.word,'arzu');
$('search-option-0').click();
const link=[...$('meaningGrammar').querySelectorAll('button')].find(b=>b.textContent==='Şəxs adı · Arzu');
link.click();const arzu=cards.find(c=>c.open);
assert.match(arzu.textContent,/A wish or desire/);
arzu.querySelector('.name-words button').click();
assert.equal($('meaningWord').textContent,model.byWord.get('arzu').w);
input('search','Arzu');assert.match($('search-option-0').textContent,/Şəxs adı/);
console.log('PASS names directory, senses and sources, alias and keyboard search, and links to common words');
