const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {boot} = require('./galaxy-harness.cjs');

const dist = path.join(__dirname,'../dist');
const read = file => fs.readFileSync(path.join(dist,file),'utf8');
const context = vm.createContext({window:{}});
const {MODEL_GLOBALS:globals,loadLayers} = require('./layers.cjs');
loadLayers(context);
for (const file of ['conjugation-data.js','galaxy-data.js','race-data.js','learning-data.js']) vm.runInContext(read(file),context,{filename:file});
const w = context.window;
const {createModel} = require('../dist/model.js');
const args = globals.map(name => w[name]);
const original = createModel(...args.slice(0,-1));
const model = createModel(...args);
const galaxy = require('../dist/galaxy.js');
const atlas = galaxy.createAtlas(w.WORD_GALAXY_DATA,model);
// The page draws the same atlas in its world shapes; camera checks use that arrangement.
const shaped = galaxy.createAtlas(w.WORD_GALAXY_DATA,model,galaxy.worldLayout);

assert.equal(model.nodes.length,original.nodes.length);
assert.equal(model.byWord.size,atlas.points.length);
assert.deepEqual(model.grammarRecords,original.grammarRecords);
assert.deepEqual(model.nominalRecords,original.nominalRecords);
// Spelling-dictionary words join topic and word-formation clusters; no separate spelling region remains.
const data = w.WORD_GALAXY_DATA;
assert(!atlas.regions.some(region=>region.id==='orthography'));
assert.equal(atlas.regions.length,data.regions.length);
assert.equal(atlas.clusters.length,data.clusters.length);
const spellingWords = new Set(model.orthographyNodes.map(n=>n.w));
const spellingPoints = atlas.points.filter(point=>spellingWords.has(point.word));
assert.equal(spellingPoints.length,model.orthographyNodes.length);
assert.equal(data.spelling.count,model.orthographyNodes.length);
for (const [word,x,y,z] of data.points) {
  const point = atlas.byWord.get(word);
  assert(point.x===x && point.y===y && point.z===z,word+' keeps its position');
}
// Named groups, none dwarfing the rest, and every word inside its own circle with no circles overlapping.
const reach = new Map();
for (const point of atlas.points) {
  const cluster = atlas.clusters[point.cluster];
  assert.equal(point.region,cluster.region);
  reach.set(point.cluster,Math.max(reach.get(point.cluster)||0,Math.hypot(point.x-cluster.x,point.y-cluster.y)));
}
for (const cluster of atlas.clusters) {
  assert(cluster.label&&cluster.en,cluster.id+' is named');
  assert((reach.get(cluster.index)||0)<=cluster.radius,cluster.id+' holds its words');
  assert(cluster.count<=atlas.points.length*.09,cluster.id+' is one group among many');
}
for (const [i,a] of atlas.clusters.entries()) for (const b of atlas.clusters.slice(i+1)) {
  assert(Math.hypot(a.x-b.x,a.y-b.y)>(reach.get(a.index)||0)+(reach.get(b.index)||0),a.id+' and '+b.id+' do not overlap');
}
assert.equal(atlas.clusters.reduce((n,c)=>n+c.count,0),atlas.points.length);
assert.equal(atlas.regions.reduce((n,r)=>n+r.count,0),atlas.points.length);
const cluster = word => atlas.clusters[atlas.byWord.get(word).cluster];
for (const word of ['abdəstli','abdəstsiz','abdəstlik']) assert.equal(cluster(word),cluster('abdəst'),word+' sits with its base word');
const spellingGroups = new Set(spellingPoints.map(point=>point.cluster));
assert(spellingGroups.size>40,'Spelling words are spread over many groups');
assert(atlas.clusters.some(c=>c.label.startsWith('Feli isimlər')&&spellingGroups.has(c.index)));
const pass = w.WORD_WEB_ORTHOGRAPHY_LEXICAL;
const type = (a,b,kind) => model.related(model.byWord.get(a)).find(item => item.node.w===b&&item.edge.type===kind);
const relationKey = (a,b,kind) => [a,b].sort().join('|')+'|'+kind;
const rejected = new Set(w.WORD_WEB_PRINT_DEFINITIONS.blocked.map(e=>relationKey(...e)));
for (const [a,b,kind] of pass.edges) {
  const forward = type(a,b,kind);
  if (rejected.has(relationKey(a,b,kind))) {
    assert(!forward && !type(b,a,kind),a+' '+kind+' '+b+' uses the wrong homonym');
    continue;
  }
  if (!forward && kind==='topic') continue; // A more specific relation can supersede a topic link.
  assert(forward, a+' '+kind+' '+b);
  assert.equal(type(b,a,kind)?.edge,forward.edge);
  assert(model.connectionInfo(forward.edge,a)?.refs.every(ref=>ref.url.startsWith('https://')));
}
const abadFamily=pass.families.find(([word])=>word==='abad')[1];
assert(abadFamily.includes('abadlaşma'));
assert(abadFamily.includes('abadlaşdırılma'));
for(const [i,a] of abadFamily.entries())for(const b of abadFamily.slice(i+1)){
  assert(type(a,b,'root'),'Shared abad family: '+a+' / '+b);
  assert(type(b,a,'root'));
}
assert(!pass.families.some(([,members])=>members.includes('bu')&&members.includes('gün')));
assert(model.byWord.get('abadlaşdırılma').en.startsWith('being improved'));
assert(model.byWord.get('abadlaşdırılma').definitionSources.length);
assert(type('abadan','abad','syn'));
assert(type('abadlaşdırılmaq','abadlaşdırmaq','root'));
assert(model.related(model.byWord.get('abandon')).some(item=>item.edge.type==='topic'));

const engine = require('../dist/conjugation-engine.js');
const profiles = engine.withDictionary(w.WORD_CONJUGATIONS,model);
const conjugate = engine.create(profiles);
assert(profiles.order.length>w.WORD_CONJUGATIONS.order.length);
for (const node of model.nodes) {
  if ((node.pos==='verb'||model.verbEvidence[node.w])&&/(maq|mək)$/.test(node.w)) {
    const profile = profiles.verbs[node.w];
    assert(profile,node.w+' enters fel təsrifləri');
    if (!profile.blocked&&!profile.phrase) assert.equal(engine.make(profile,'infinitive',0,false),node.w);
  }
}
for (const noun of ['alacadamaq','aqrar-əmək','bal-qaymaq','burun-damaq','barmaq']) assert.equal(conjugate.get(noun),null);
assert(conjugate.get('imək').blocked);
const present = conjugate.rows.findIndex(row=>row.id==='present');
for (const [verb,form] of [['boyatmaq','boyadır'],['bitişdirmək','bitişdirir'],['cildlədilmək','cildlədilir'],['qaranlıqlaşmaq','qaranlıqlaşır']]) {
  assert.equal(conjugate.form(verb,present,2,false)?.full,form);
}

const race = require('../dist/race.js');
const bank = race.mapRoutes(w.WORD_RACE_DATA,atlas);
assert(bank.dailyMap.length>50000,'Playable families support a wide variety of atlas challenges');
assert.equal(new Set(bank.dailyMap.map(c=>c.start)).size,bank.dailyMap.length);
assert(bank.dailyMap.some(c=>model.byWord.get(c.start).orthographyPage));
for (const {start,target,proof} of bank.dailyMap) {
 assert.equal(proof[0],start);
 assert.equal(proof.at(-1),target);
 assert.equal(new Set(proof).size,proof.length);
 for(let i=1;i<proof.length;i++)assert(bank.neighbors(proof[i-1]).has(proof[i]),proof.join(' → '));
}
for (const {start,target} of bank.challenges) {
 const path=race.findPath(start,target,bank.neighbors);
 assert(path,start+' → '+target);
}
const learning = require('../dist/learning.js').createLearning(model,w.WORD_WEB_LEARNING);
assert(learning.dailyWords.includes('ehkam'));
assert(Array.from({length:60},(_,i)=>learning.daily(new Date(Date.UTC(2026,10,19+i))).word).some(n=>n.orthographyPage));

const h = boot({width:390,height:844,reduced:true,hash:'#w=abadan'});
const inspect = () => h.window.SozApp.inspect();
const total = h.model.nodes.length.toLocaleString('az')+' söz';
assert.equal(h.$('universeTotal').textContent,total);
assert.equal(h.window.document.querySelector('.atlas-title').nextElementSibling,h.$('universeTotal'));
assert.equal(h.$('graph').getAttribute('aria-describedby'),'universeTotal');
assert(!h.$('mapCounts'));
assert(!h.$('universeWelcome'));
assert.equal(inspect().detailScale,1);
h.zoom(1);assert(inspect().detailScale>1);
h.$('universeButton').click();
assert.equal(h.$('universeTotal').textContent,total);
assert(!h.$('atlasLabels').querySelector('[data-region="orthography"]'));
// Mobile labels depend on region size and available space as the dictionary grows.
const regionLabel = h.$('atlasLabels').querySelector('[data-region]');
assert(regionLabel);
// A tall phone packs the worlds, so compare with the arrangement the page uses.
const arranged = galaxy.createAtlas(w.WORD_GALAXY_DATA,model,galaxy.worldLayout,galaxy.atlasOptions(h.window.innerWidth,h.window.innerHeight));
const visibleRegion = arranged.regions.find(region=>region.id===regionLabel.dataset.region);
assert.equal(h.counts.arcs,h.model.nodes.length,'The overview draws the spelling entries as individual dots');
const visiblePairs=new Set(inspect().atlasLanes.map(l=>l.route.from+','+l.route.to));
assert(atlas.edges.some(e=>spellingWords.has(e.from.word)!==spellingWords.has(e.to.word)&&
  visiblePairs.has(Math.min(e.from.region,e.to.region)+','+Math.max(e.from.region,e.to.region))),
  'A real overview lane includes a connection between spelling-dictionary and other words');
regionLabel.click();
assert.equal(inspect().view,'region');

assert.equal(inspect().camera.x,visibleRegion.x);
assert.equal(inspect().camera.y,visibleRegion.y);
h.$('universeButton').click();
assert.equal(inspect().view,'universe');
h.zoom(1);
h.zoom(1);
assert(inspect().visible<atlas.points.length);
assert.equal(h.$('universeTotal').textContent,total);
h.$('universeButton').click();
assert.equal(inspect().view,'universe');
h.window.SozApp.selectWord('abadan');
assert(inspect().particles.some(p=>p.word==='abad'),'Synonym appears as a real bubble');
h.window.SozApp.selectWord('abadlaşma');
assert(inspect().particles.some(p=>p.word==='abad'),'The shared root is a real bubble from the action noun');
assert([...h.$('connections').querySelectorAll('[data-type=root] .word-chip')].some(n=>n.textContent==='abadlıq'));
h.window.SozApp.selectWord('abadlaşdırılma');
assert.match(h.$('meaningEnglish').textContent,/being improved/i);
assert(h.$('meaningSource').querySelectorAll('a').length>=2);
h.input('search','abadlaşdırılma');
assert.match(h.$('searchResults').querySelector('.preview-en').textContent,/being improved/i);
h.$('dictionaryTab').click();
h.input('librarySearch','abadlaşdırılma');
assert.match(h.$('libraryList').querySelector('.preview-en').textContent,/being improved/i);
h.$('libraryDialog').close();
h.window.SozApp.selectWord('abadlaşdırılmaq');
assert(inspect().particles.some(p=>p.word==='abadlaşdırmaq'),'Root family appears as a real bubble');
h.$('grammarTab').click();
h.input('conjugationVerb','boyatmaq');
assert.equal(h.$('conjugationResults').querySelector('strong').textContent,'boyatmaq');
h.$('conjugationResults').querySelector('button').click();
h.$('tenseNext').click();
h.$('conjugationPersons').children[2].click();
assert.equal(inspect().conjugation.form,'boyadır');
h.$('conjugationBack').click();

const isolated = model.orthographyNodes.find(n=>!model.related(n).length);
assert(!bank.dailyMap.some(c=>c.start===isolated.w));
const challenge = bank.dailyMap.find(c=>model.byWord.get(c.start).orthographyPage&&c.proof.length===4&&c.proof.every(word=>bank.neighbors(word).size<=8));
assert(challenge);
h.window.WordRace.practice = () => ({...challenge,mode:'practice',id:'test-route',day:'2026-11-19'});
h.$('raceButton').click();
h.$('racePracticeTab').click();
h.$('raceStart').click();
h.runFrames(4);
h.intervals.forEach(tick=>tick());
assert(inspect().race.active);
assert.equal(inspect().selected,challenge.start);
for (const [i,next] of challenge.proof.slice(1).entries()) {
  const particle = inspect().particles.find(p=>p.word===next);
  assert(particle,'Race next stop appears as a bubble');
  const bubble = [...h.window.document.querySelectorAll('[data-word]')].find(node=>node.getAttribute('data-word')===next);
  h.pointer('pointerdown',i+1,particle.x,particle.y,bubble);
  h.pointer('pointerup',i+1,particle.x,particle.y);
  h.runFrames(5);
  h.intervals.forEach(tick=>tick());
  assert.equal(inspect().selected,next);
}
assert(inspect().race.complete);
assert.equal(inspect().race.taps,3);
assert.equal(h.errors.length,0);
console.log('PASS spelling words in named topic and word-formation clusters without overlap, full overview dots, AZ home button, reciprocal lexical bubbles, verb picker, curated daily rotation, and a playable three-tap race from a connected spelling entry.');
