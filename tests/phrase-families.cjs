const assert = require('node:assert/strict');
const {createModel} = require('../dist/model.js');
const {boot} = require('./galaxy-harness.cjs');

// A newly imported phrase must acquire connections on the next build without
// editing the family list. Use a second component to check for transitive leaks.
const labels = [
 ['vüsət','noun'], ['vüsətli','adjective'], ['vüsətlilik','noun'],
 ['yeni','adjective'], ['yeni vüsət','noun'], ['vüsət almaq','verb'],
 ['kitab','noun'], ['kitab almaq','verb'], ['almaq','verb'], ['yenilik','noun'],
 ['yeni kitab','noun'], ['qərar','noun'], ['qərardan dönmək','verb'],
 ['ar','noun'], ['yüz','noun'], ['üz','noun'], ['alma','noun'], ['alma bağı','noun'],
 ['gül','noun'], ['gülmək','verb'], ['gül dəstəsi','noun'], ['genişlənmək','verb']
];
const raw = {nodes:labels.map(([w,pos])=>[w,w,w,pos]), edges:[['vüsət almaq','genişlənmək','syn','meaning']]};
const layers = Array(15);
layers[0] = raw;
layers[7] = {records:[{w:'qərardan',lemma:'qərar',base:'qərar',az:'',en:'',analyses:[]}]};
layers[12] = {blocked:[['vüsət almaq','vüsətlilik','root']]};
layers[14] = {families:[['vüsət',['vüsət','vüsətli','vüsətlilik'],[]],['yeni',['yeni','yenilik'],[]]],componentHomonyms:['alma']};
const model = createModel(...layers);
const roots = (m,w) => m.related(m.byWord.get(w),new Set(['root'])).map(r=>r.node.w);
const family = roots(model,'vüsət almaq');
for(const w of ['vüsət','vüsətli','yeni vüsət'])assert(family.includes(w),w);
for(const w of ['vüsətlilik','kitab almaq','yenilik','yeni kitab'])assert(!family.includes(w),w);
assert(roots(model,'qərardan dönmək').includes('qərar'));
for(const [w,other] of [['alma bağı','alma'],['gül dəstəsi','gül'],['yüz','üz'],['qərardan dönmək','ar']])assert(!roots(model,w).includes(other));

const h = boot({width:390,height:844,reduced:true});
for (const word of ['vüsət','vüsətli','vüsətlilik','vüsət almaq']) {
 h.window.SozApp.selectWord(word);
 const visible = new Set(h.window.SozApp.inspect().particles.map(p=>p.word));
 for(const other of ['vüsət','vüsətli','vüsətlilik','vüsət almaq']){
  if(other===word) continue;
  assert(visible.has(other),word+' shows '+other);
  assert(roots(h.model,word).includes(other));
 }
}
assert(h.model.related(h.model.byWord.get('vüsət almaq')).some(r=>r.node.w==='genişlənmək'&&r.edge.type==='syn'));
console.log('PASS future imports, archived forms, reviewed exclusions, homographs and reciprocal mobile family bubbles.');
