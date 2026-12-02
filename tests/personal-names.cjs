const assert=require('node:assert/strict');
const {boot}=require('./galaxy-harness.cjs');
const {window,$,input,model}=boot({width:390,height:844,reduced:true});
const book=window.SozPersonalNames;
assert(model.nameMembers.size>14000);
assert.equal(model.nameMembers.get(book.exact('NƏSİB')),model.byWord.get('nəsib'));
assert.notEqual(book.exact('Nasib'),book.exact('Nəsib'));
assert.equal(book.exact('Lamiə'),book.exact('Lamiyə'));
assert.equal(new Set(model.nodes.map(n=>n.id)).size,model.nodes.length);
const atlas=window.WordGalaxy.createAtlas(window.WORD_GALAXY_DATA,model);
assert.equal(atlas.points.length,model.nodes.length);
const shared=atlas.byWord.get('nəsib'),home=shared.x,region=shared.region;
assert.equal(atlas.names.region.count,model.nameMembers.size);
atlas.names.activate(true);assert.notEqual(shared.x,home);assert.equal(shared.region,region);
atlas.names.activate(false);assert.equal(shared.x,home);
const links=model.related(shared.node);assert(links.length);
$('menuButton').click();$('namesButton').click();
assert.equal($('namesList').children.length,40);
$('namesDialog').querySelector('.names-more').click();assert.equal($('namesList').children.length,80);
$('nameFilter').value='nəsib';$('nameFilter').oninput();
const card=[...$('namesList').children].find(c=>c.querySelector('summary').textContent==='Nəsib');
assert.match(card.textContent,/noble descent/);card.querySelector('.name-words button').click();
assert.equal($('meaningWord').textContent,'nəsib');
assert.match($('wordNameSense').textContent,/portion/);
for(const q of ['Arzu','nəsib','Nəsib','lamiyə','LAMİƏ','lamiye']){
 input('search',q);const word=$('search-option-0').dataset.word;
 assert.equal(word,q==='Arzu'?'arzu':q.toLowerCase()==='nəsib'?'nəsib':'Lamiyə');
 assert.equal($('searchResults').querySelectorAll('[data-word="'+word+'"]').length,1);
 const enter=new window.Event('keydown',{bubbles:true,cancelable:true});enter.key='Enter';$('search').dispatchEvent(enter);
 assert.equal($('meaningWord').textContent,word);
}
input('search','Nasib');assert.equal($('search-option-0').dataset.word,'Nasib');assert.equal($('search-option-1').dataset.word,'nəsib');
assert.equal(model.prepareSearch(),true);
console.log('PASS full names index, shared word identities, round-trip names world, aliases, senses and bounded directory');

const nesibe=book.exact('Nəsibə');assert.match(nesibe.az,/qisməti/);assert.match(nesibe.en,/noble descent/);
for(const [name,[az,en]] of Object.entries(window.SozNameMeanings)){
 assert(az.trim()&&en.trim(),name);assert(book.exact(name),name);
}
console.log('Name coverage', [...model.nameMembers.keys()].filter(n=>n.az&&n.en).length,'/',model.nameMembers.size);
