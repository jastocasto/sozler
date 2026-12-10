const assert = require('node:assert/strict');
const {boot} = require('./galaxy-harness.cjs');
const review = require('../scripts/content/verification/traffic-law.json');

(async () => {
 const {model, $, input, window} = boot({reduced:true});
 model.ensureText();
 const atlas = window.WORD_GALAXY_DATA;
 const placement = new Map(atlas.points.map(point => [point[0], atlas.clusters[point[4]].id]));
 for (const entry of [...review.entries, ...review.revisions]) {
  const node = model.byWord.get(entry.word);
  assert(node?.az && node.en, entry.word);
  assert.equal(node.definitionMethod, 'traffic-law', entry.word);
  assert(node.definitionSources.some(ref => ref.url.startsWith(review.source.snapshot)), entry.word);
  assert(model.related(node).length, entry.word);
 }
 for (const {word} of review.entries) assert.equal(placement.get(word), 'travel', word);
 const light = model.byWord.get('svetofor');
 assert(model.related(light).some(({node,edge}) => node.w==='işıqfor' && edge.type==='syn'));
 assert(model.byWord.get('qoşqu').bilingualSenses.some(sense => sense.en==='Harness'));
 assert(model.byWord.get('piyada').bilingualSenses.some(sense => sense.en==='Pedestrian'));
 assert.match(model.byWord.get('dayanma').en, /temporary stop/);
 assert.match(model.byWord.get('durma').en, /parking/);
 assert(window.SozVerbCases.forWord(model.byWord.get('manevr etmək')).frames.includes('intr'));
 assert(window.SozVerbCases.forWord(model.byWord.get('yedəyə almaq')).frames.includes('acc'));

 for (const [query,word] of [
  ['svetofor','svetofor'], ['светофор','svetofor'], ['yol ciyini','yol çiyini'],
  ['stop xətti','stop-xətt'], ['crosswalk','piyada keçidi'], ['right of way','hərəkət üstünlüyü']
 ]) {
  input('search',query);
  $('searchResults').firstElementChild.click();
  assert.equal($('meaningWord').textContent,word,query);
  assert.match($('meaningSource').textContent,/Yol hərəkəti haqqında · maddə/);
 }

 const {translateDetailed} = await import('../dist/translator/rule-engine.js');
 const {lexicon,memory} = await import('../dist/translator/lexicon-data.js');
 for (const term of ['svetofor','piyada keçidi','hərəkət zolağı','yol çiyini','stop-xətt','dövlət qeydiyyat nişanı']) {
  assert(lexicon.some(([word]) => word===term), term);
 }
 for (const {az,en} of review.translationPairs) {
  assert(memory.some(([text,meaning]) => text===az && meaning===en), az);
 }
 assert.equal((await translateDetailed('traffic light','en')).text,'svetofor');
 assert.equal((await translateDetailed('svetofor','az')).text,'traffic light');
 for (const {az,en} of review.translationPairs.filter(pair => /signals\b|roundabout\b|traffic light signals/u.test(pair.en))) {
  const forward = await translateDetailed(az,'az');
  const reverse = await translateDetailed(en,'en');
  assert.equal(forward.text,en,az);
  assert.equal(reverse.text,az,en);
  assert(forward.complete && reverse.complete,az);
 }
 console.log('PASS sourced road terms, distinct meanings, Kainat lookup and placement, and bidirectional offline legal text.');
})().catch(error => { console.error(error); process.exitCode = 1; });
