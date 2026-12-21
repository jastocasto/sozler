const assert=require('node:assert/strict');
const {boot}=require('./galaxy-harness.cjs');
const {window,model}=boot({width:390,height:844,hash:'#study/read/poetry'});
const d=window.document,poems=window.SozPoems;
assert.equal(d.querySelectorAll('.poetry-card').length,10);
const chooser=d.querySelector('.poetry-filter select');
assert.equal(chooser.children.length,11);
chooser.value=poems[1].id;chooser.dispatchEvent(new window.Event('change'));
assert.equal([...d.querySelectorAll('.poetry-card')].filter(card=>!card.hidden).length,1);
chooser.value='';chooser.dispatchEvent(new window.Event('change'));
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

const poemFilter=d.getElementById('atlasPoem'),search=d.getElementById('search');
poemFilter.value='poem-sigmazam';poemFilter.dispatchEvent(new window.Event('change'));
search.value='kövnü';search.dispatchEvent(new window.Event('input'));
assert.equal(d.getElementById('search-option-0').dataset.word,'kövn');
search.value='kövnz';search.dispatchEvent(new window.Event('input'));
assert.equal(d.getElementById('search-option-0').dataset.word,'kövn');
assert.match(d.getElementById('search-option-0').textContent,/Oxşar yazılış/);
search.value='jitab';search.dispatchEvent(new window.Event('input'));
assert(!d.querySelector('#searchResults [data-word="kitab"]'),'corrections respect the selected poem');
search.value='kompüter';search.dispatchEvent(new window.Event('input'));
assert.equal(d.querySelectorAll('#searchResults [data-word]').length,0);
d.getElementById('dismissWord').click();assert(d.getElementById('meaningCard').hidden);
search.value='kövn';search.dispatchEvent(new window.Event('input'));d.getElementById('search-option-0').click();
assert(!d.getElementById('meaningCard').hidden);
