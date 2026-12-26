const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),crypto=require('crypto'),s={window:{}};
for(const f of ['data','lexicon','grammar','vocabulary','review','bilingual','expansion','nominal','additions','relations','references','growth','verification','galaxy-data'])vm.runInNewContext(fs.readFileSync('dist/'+f+'.js','utf8'),s);
const w=s.window,{createModel}=require('../dist/model.js'),args=[w.WORD_WEB_DATA,w.WORD_WEB_EXTRA,w.WORD_WEB_GRAMMAR,w.WORD_WEB_VOCABULARY,w.WORD_WEB_REVIEW,w.WORD_WEB_BILINGUAL,w.WORD_WEB_EXPANSION,w.WORD_WEB_NOMINAL,w.WORD_WEB_ADDITIONS,w.WORD_WEB_RELATIONS,w.WORD_WEB_REFERENCES,w.WORD_WEB_GROWTH],before=createModel(...args),v=w.WORD_WEB_VERIFICATION,report=JSON.parse(fs.readFileSync('dist/verification-attribution.json')),excluded=new Set(v.excluded);
// Check the original 22,208 records in isolation. Later dictionary layers add
// new headwords and revise existing entries. Include all of them in the map audit.
const layers=Object.keys(v).filter(key=>Array.isArray(v[key]?.entries)&&Array.isArray(v[key]?.revisions));
const original={...v,commonWordReview:undefined};
for(const key of layers)delete original[key];
const records=require('../dist/model.js').sourceRecords(...args,original).nodes;
const sourceByWord=new Map(records.map(n=>[n.w,n]));
const m=createModel(...args,original);
assert.deepEqual(m.nodes.map(n=>n.w),records.map(n=>n.w));
assert.equal(before.nodes.length,22208);assert.equal(m.nodes.length,before.nodes.length-excluded.size);assert.equal(m.byWord.size,m.nodes.length);assert.equal(m.nodes.length,v.meta.active_entries);
if(!process.env.VERIFY_DRAFT){assert.equal(v.meta.assessed_entries,before.nodes.length);assert.deepEqual(new Set(Object.keys(v.status)),new Set(before.nodes.map(n=>n.w)));}
// The original source export has no Azerbaijani text in 70 secondary
// glosses. Pin that exact baseline, so any new missing gloss fails the audit.
const secondary=[];
for(const n of records){
 assert.equal(n.id,before.byWord.get(n.w).id,n.w+' persistent identity');
 assert(n.az&&n.en&&!/[\u0400-\u04ff]/.test(n.az+n.en));
 for(const [i,p] of n.bilingualSenses.entries()){
  assert(p.en&&!/[\u0400-\u04ff]/.test(p.az+p.en));
  if(!p.az){assert(i>0&&p.az===''&&v.overrides[n.w]);secondary.push(n.w+'\t'+p.en);}
 }
}
assert.equal(secondary.length,70);
assert.equal(crypto.createHash('sha256').update(secondary.sort().join('\n')).digest('hex'),'71b82b4fcf219f1a90c0ea12ef8e5bc0dd72ce8e601b0e122caa7f9cbfcf5c91');
for(const [word,c]of Object.entries(v.overrides)){if(excluded.has(word))continue;const n=sourceByWord.get(word);assert.equal(n.az,c.az);assert.equal(n.en,c.en);assert(n.definitionSources.length&&n.definitionSources.every(s=>s.url.startsWith('https://')));assert.equal(n.bilingualMethod,'edited');assert.deepEqual(n.bilingualSenses,c.bilingualSenses);}
for(const word of ['elədi','eləyib','otaqda','otaqdan','otaqlar','toxuc'])assert(!m.byWord.has(word),word);assert(m.allByWord.has('toxuc'),'Original rejected source entry is preserved');
const edge=(a,b,t)=>m.related(m.byWord.get(a)).find(r=>r.node.w===b&&r.edge.type===t)?.edge;
for(const [a,b,t]of [['beşinci','inci','root'],['evsiz','siz','root'],['vətəndaş','daş','root'],['dönüş','iş','root'],['xilaskar','kar','root'],['ağcaqayın','qayın','syn'],['artan','azalan','syn'],['giriş','çıxış','syn'],['yetmək','bəhs etmək','syn']])assert(!edge(a,b,t),a+' '+b+' false relation');
for(const [a,b,t]of [['ağcaqayın','qayın','root'],['alçaqcasına','alçaqlıq','root'],['şallaq','qamçı','syn'],['giriş','çıxış','ant'],['artan','azalan','ant'],['yetmək','bəs etmək','syn']])assert(edge(a,b,t),a+' '+b+' appropriate relation');
for(const [a,b,t]of v.blocked)assert(!edge(a,b,t),a+' '+b+' blocked');
const keys=new Set();for(const e of m.edges){assert(e.a!==e.b);const key=[e.a.w,e.b.w].sort().join('|')+'|'+e.type;assert(!keys.has(key));keys.add(key);assert.equal(edge(e.a.w,e.b.w,e.type),e);assert.equal(edge(e.b.w,e.a.w,e.type),e);if(e.type==='syn')assert(!edge(e.a.w,e.b.w,'ant'));}
for(const [a,b,t]of v.edges){const e=edge(a,b,t);if(!e){assert(t==='topic'&&m.related(m.byWord.get(a)).some(r=>r.node.w===b),'A stronger relation may supersede a topic only');continue;}const p=m.connectionInfo(e,a);assert(p?.sense&&p.senseEnglish&&p.auditReviewed);assert(m.connectionInfo(e,b).auditReviewed);assert(!/[\u0400-\u04ff]/.test(p.sense+p.senseEnglish));for(const ref of p.refs||[])assert(ref.url?.startsWith('https://'));}
assert(/maple/i.test(m.byWord.get('ağcaqayın').en));assert(/Polish/i.test(m.byWord.get('polyak').en));assert(/increas|grow/i.test(m.byWord.get('artan').en));assert(/hives|urticaria/i.test(m.byWord.get('övrə').en));assert(/development/i.test(m.byWord.get('serebral iflic').en));assert(/beech/i.test(m.byWord.get('fıstıq').en));
for(const [source,pair]of Object.entries(v.texts)){assert(!/^honey\b|^nerd\b/i.test(pair[1]));const[language,...text]=source.split('\t');assert.deepEqual(m.translationPair(language,text.join('\t')),{az:pair[0],en:pair[1]});}
const points=new Map(w.WORD_GALAXY_DATA.points.map(p=>[p[0],p]));const publishedHeadwords=new Set([...m.byWord.keys(),...layers.flatMap(key=>v[key].entries.map(entry=>entry.word))]);assert.deepEqual(new Set(points.keys()),publishedHeadwords);const permanent=require('./atlas-baseline.cjs')(w.WORD_GALAXY_DATA);for(const p of JSON.parse(fs.readFileSync('scripts/galaxy/layout-base.json')).points){if(excluded.has(p[0])){assert(!points.has(p[0]));continue;}assert.deepEqual(Array.from(points.get(p[0])),permanent(p),p[0]+' fixed atlas position');}
assert.equal(m.grammarRecords.length,before.grammarRecords.length);assert.equal(m.nominalRecords.length,before.nominalRecords.length);
// Historical hashes cover source layers. The current learning data has dedicated checks in learning-data.cjs.
const count=JSON.parse(fs.readFileSync('dist/word-count.json'));for(const [file,hash]of Object.entries(count.preserved_files))if(file!=='learning-data.js')assert.equal(crypto.createHash('sha256').update(fs.readFileSync('dist/'+file)).digest('hex'),hash,file+' preserved source/archive');if(!process.env.VERIFY_DRAFT)assert.equal(count.headwords-(count.orthography_entries||0),publishedHeadwords.size);
assert.equal(report.summary.corrected_entries,Object.keys(v.overrides).length);assert.equal(report.entry_exclusions.length,excluded.size);
console.log(`PASS ${v.meta.assessed_entries} reviewed entries; ${v.meta.corrected_entries} sourced corrections, reciprocal graph, false affix/synonym blocks, scoped evidence, corrected secondary translation registry, preserved archives and world positions.`);
