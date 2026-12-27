'use strict';
const assert=require('node:assert/strict');
const {boot}=require('./galaxy-harness.cjs');
const h=boot({hash:'#w=V%C3%96EN',reduced:true});
const {window,model,$,input}=h;
const terms=window.SozAcronyms.terms;
assert.equal($('meaningWord').textContent,'VÖEN');
assert.equal(new Set(terms.map(t=>t.word)).size,terms.length);
assert.equal(terms.length,84);
assert.match($('meaningExample').textContent,/VÖEN-inizi/);
assert.match($('meaningExample').textContent,/tax ID/);
assert.match($('meaningDeclension').textContent,/VÖEN-immy tax ID/);
assert.equal($('meaningDeclension').querySelector('.owner-filters'),null);
assert.equal(model.acronymList('').length,terms.length);
assert.equal(model.acronyms.length,77);
for(const {word,az,en} of terms){
 const n=model.byWord.get(word);
 assert.equal(model.resolveWord(word),n,word);
 assert.ok(n.az&&n.en,word);
 assert.ok(model.primaryReady(n),word);
 assert.equal(model.byId.get(n.id),n);
 assert.equal(model.allByWord.get(word),n);
 assert.equal(model.acronymList(en)[0],n,word);
 assert.equal(model.acronymList(az)[0],n,word);
 assert.ok(model.degree(n)>=1,word);
 const edges=model.adjacency.get(n.id);
 assert.ok(edges.every(e=>model.adjacency.get(e.node.id).some(x=>x.node===n)));
}
for(const [q,w] of Object.entries({'voen':'VÖEN','Vöen':'VÖEN','VÖEN-i':'VÖEN','VÖEN-imiz':'VÖEN',
 'vergi nömrəsi':'VÖEN','TIN':'VÖEN','taxpayer identification number':'VÖEN','BMT-nin':'BMT',
 'dost':'dost','DOST':'DOST','təbib':'təbib','TƏBİB':'TƏBİB','FİN':'FİN','fin':'fin',
 'üst':'üst','ÜST':'ÜST','din':'din','DİN':'DİN','ASAN':'ASAN','asan':'asan','ASAN xidmət':'ASAN','IBAN kodu':'IBAN','AI':'AI','Aİ':'Aİ','MMC':'MMC'})){
 assert.equal(model.search(q,3)[0].w,w,q);
 assert.equal(model.resolveWord(q).w,w,q);
}
assert.ok(!model.search('voen',9,n=>n.w!=='VÖEN').some(n=>n.w==='VÖEN'));
assert.deepEqual(Array.from(model.search('voen',0)),[]);
assert.equal(model.byWord.get('MMC').id,3818);
assert.equal(model.nodes.filter(n=>n.w==='MMC').length,1);
assert(model.related(model.byWord.get('VÖEN')).some(({node})=>node.w==='vergi'));
$('acronymsButton').click();
assert.equal($('libraryTitle').textContent,'Qısaltmalar');
assert.equal($('libraryList').children.length,60);
$('loadMore').click();
assert.equal($('libraryList').children.length,terms.length);
input('librarySearch','value added tax');
assert.equal($('libraryList').children.length,1);
$('libraryList').firstElementChild.click();
assert.equal($('meaningWord').textContent,'ƏDV');
assert.match($('meaningDeclension').textContent,/ƏDV-sizexcluding VAT/);
for(const [q,w] of [['TƏBİB','TƏBİB'],['vergi nömrəsi','VÖEN'],['VÖEN-i','VÖEN'],['dost','dost']]){
 input('search',q);
 assert.equal($('searchResults').querySelector('button').dataset.word,w,q);
}
assert.equal(h.errors.length,0);
console.log('PASS bilingual acronym list, atlas search, graph and existing identities');
