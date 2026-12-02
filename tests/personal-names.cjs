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

const nameNode=spelling=>model.nameMembers.get(book.exact(spelling));
for(const [name,meaning] of [['Nəsibə','qismət'],['Nəsibə','pay'],['Aysel','ay'],['Elnur','nur'],['Afayət','sağlamlıq']]){
 const from=nameNode(name),to=model.byWord.get(meaning);
 const links=model.related(from).filter(link=>link.node===to);
 assert.equal(links.length,1,name+' → '+meaning);
 const edge=links[0].edge;assert.equal(edge.type,'topic');
 assert(model.related(to).some(link=>link.edge===edge&&link.node===from));
 assert.equal(model.degree(from),model.related(from).length);
 assert.equal(model.connectionInfo(edge,from.w).refs[0].url,book.exact(name).source);
 assert(atlas.edges.some(e=>e.id===edge.id&&e.from.node===from&&e.to.node===to));
}
const aftab=nameNode('Aftab'),sun=model.byWord.get('günəş');
assert.equal(model.related(aftab).filter(x=>x.node===sun).map(x=>x.edge.type).join(','),'syn');
const group=atlas.names.region,centres=group.clusters.map(i=>atlas.clusters[i]);
atlas.names.activate(true);
const namePoints=[...model.nameMembers.values()].map(n=>atlas.byWord.get(n.w));
assert(namePoints.every(p=>Math.hypot(p.x-group.x,p.y-group.y)<=group.radius));
for(const p of namePoints){
 const c=atlas.clusters[p.nameCluster??p.cluster];
 assert(Math.hypot(p.x-c.x,p.y-c.y)<=c.radius);
}
assert(Math.max(...centres.map(c=>c.z))-Math.min(...centres.map(c=>c.z))>500);
atlas.names.activate(false);
console.log('Name meaning links:',model.edges.filter(e=>e.note==='Şəxs adının lüğətdə verilən mənası').length);
const aydan=book.exact('Aydan');
assert.match(aydan.en,/halo around the moon/i);
const moon=model.byWord.get('ay');
const aydanNode=model.nameMembers.get(aydan);
const lunarLink=model.related(aydanNode).find(x=>x.node===moon&&x.edge.type==='topic')?.edge;
assert(lunarLink?.evidence.some(p=>p.refs.some(r=>r.url.includes('opendata.az'))));
assert(model.related(moon).some(x=>x.node===aydanNode&&x.edge===lunarLink));
