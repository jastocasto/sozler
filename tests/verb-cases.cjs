'use strict';
const assert = require('node:assert/strict');
const { boot } = require('./galaxy-harness.cjs');
const { assessMeaning, sensePairs } = require('../dist/study-answer.js');
const h = boot({ hash: '#w=' + encodeURIComponent('fəxr etmək') });
const { window, model, $ } = h, cases = window.SozVerbCases;
const entry = w => cases.forWord(model.byWord.get(w));
const has = (w, pattern) => assert(entry(w)?.frames.includes(pattern), w+' should include '+pattern);
for (const [word, frame] of [
 ['fəxr etmək','with'], ['inanmaq','dat'], ['güvənmək','dat'], ['qorxmaq','abl'], ['sevmək','acc'],
 ['vermək','acc+dat'], ['kömək etmək','dat'], ['soruşmaq','abl+acc'], ['xoşu gəlmək','owner+abl'],
 ['danışmaq','with'], ['danışmaq','about'], ['danışmaq','acc+dat'], ['oxumaq','acc'], ['oxumaq','loc'],
 ['yazdırmaq','acc+dat'], ['baxılmaq','dat'], ['göndərilmək','dat'], ['yatmaq','none']
]) has(word, frame);
assert.deepEqual(Array.from(entry('fəxr etmək').frames), ['with']);
for(const [verb,slot] of [['dəvət etmək','acc'],['dəvət etmək','acc+dat'],
 ['istifadə etmək','abl'],['incimək','abl']])has(verb,slot);
assert(entry('dəvət etmək').examples.some(([frame,az])=>
 frame==='acc+dat'&&az==='Dostumu şama dəvət etdim.'));
assert(!entry('yatmaq').frames.includes('cause'));
assert(!entry('qorxmaq').frames.includes('acc'));
assert(!entry('baxılmaq').frames.includes('passive'));
const initial = $('wordVerbCases');
assert.equal(initial.hidden,false);
assert.match(initial.querySelector('summary').textContent,/ilə/);
assert.match(initial.textContent,/səninlə fəxr edirəm/);
assert.match(initial.textContent,/sənin \+ lə/);
const unknown = cases.forWord({pos:'verb',w:'unlisted'});
assert.equal(unknown.frames.length,0);
assert.doesNotMatch(cases.cue(unknown),/lazım deyil/);
assert.match(cases.cue(unknown),/yoxlanmayıb/);
has('axmaq','dat');has('oymaq','acc');
assert.match(cases.cue(entry('axmaq')),/Fel kimi/);
const all = model.nodes.filter(n=>n.pos==='verb'||model.verbEvidence[n.w]).map(cases.forWord);
assert(all.every(e=>Array.isArray(e.frames)&&cases.cue(e).length>0));
assert(all.filter(e=>e.frames.length).length / all.length > .99);
for(const e of all) {
 assert.equal(e.frames.length, new Set(e.frames).size);
 for(const [frame,az] of e.examples) assert(e.frames.includes(frame) && az.trim());
}
// Teaching hints should survive a change in the wording of an English gloss.
for(const w of ['yaşanmaq','açıqlanmaq','aşkarlanmaq','hesablanmaq','maliyyələşdirilmək','sərgilənmək','sığortalanmaq']){
 has(w,'passive');
 assert(entry(w).examples.some(([slot,az,en])=>slot==='passive'&&az&&en),w);
}
has('ünvanlanmaq','dat');
has('rahatlamaq','none');
assert(entry('qaçırmaq').examples.some(([slot,az,en])=>slot==='acc'&&az==='Avtobusu qaçırdım.'&&en==='I missed the bus.'));
const adult = model.byWord.get('böyük');
model.ensureText();
assert.equal(cases.forWord(adult),null);
assert(sensePairs(adult).some(pair=>/yetkin adam/i.test(pair.az) && /an adult/i.test(pair.en)));
assert.equal(assessMeaning(adult,'adult',model).kind,'match');
assert(model.search('adult',100).some(n=>n.w==='böyük'));
for(const [w,pos] of [['oymaq-oymaq','adverb'],['ulus-oymaq','noun']]){
 assert.equal(model.byWord.get(w).pos,pos);
 assert.equal(cases.forWord(model.byWord.get(w)),null);
 assert(!model.verbEvidence[w]);
}
console.log('Verb case coverage, bilingual readings, protected exceptions, adult sense and English lookup passed.');
