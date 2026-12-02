const assert=require('node:assert/strict');
const {boot}=require('./galaxy-harness.cjs');
const {window,model}=boot({width:390,height:844,hash:'#study/read/poetry'});
const d=window.document,poems=window.SozPoems;
assert.equal(d.querySelectorAll('.poetry-card').length,10);
for(const poem of poems){
 assert(poem.source.startsWith('https://'));
 assert(new Set(poem.text.match(/[\p{L}\p{M}]+(?:['’‐‑-][\p{L}\p{M}]+)*/gu)).size>10);
 for(const match of poem.text.matchAll(/[\p{L}\p{M}]+(?:['’‐‑-][\p{L}\p{M}]+)*/gu)){
  assert(poem.glosses[match[0].toLocaleLowerCase('az')],poem.id+' '+match[0]);
 }
}
d.querySelector('.poetry-card').click();
assert.equal(d.querySelector('.poem-heading h2').textContent,'Sığmazam');
const word=[...d.querySelectorAll('.reader-word')].find(span=>span.textContent==='kövnü');
word.click();
assert.match(d.querySelector('.reader-english').textContent,/existence/i);
const link=d.querySelector('.reader-lookup a');
assert.equal(decodeURIComponent(link.getAttribute('href')),'#w=kövn');
link.click();
assert.equal(d.getElementById('meaningWord').textContent,'kövn');
assert.equal(d.getElementById('wordPoemSense').querySelector('a').getAttribute('href'),'#study/read/poem-sigmazam');
assert(model.related(model.byWord.get('kövn')).some(r=>r.node.w==='varlıq'));
for(const [head,entry] of Object.entries(window.SozPoetryGlosses)){
 assert(model.byWord.has(head),head);
 assert(poems.some(p=>p.id===entry.poem&&[head,...entry.forms].some(f=>Object.hasOwn(p.glosses,f)||Object.keys(p.glosses).some(surface=>surface.split('-').includes(f)))),head);
}
console.log('PASS ten poems, all displayed word forms glossed, contextual lookup, Kainat connections and return links');
