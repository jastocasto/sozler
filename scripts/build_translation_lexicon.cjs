// Build the deterministic interpreter's indexes from the shipped dictionary and lessons.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const dist = path.join(root,'dist');
const read = name => fs.readFileSync(path.join(dist,name),'utf8');
const fetchJSON = name => JSON.parse(read(name.split('?')[0]));
const model = require('../dist/model.js').restoreModel(fetchJSON('soz-core.json'),{fetchJSON});
model.ensureText();
const window = {};
for (const name of ['conjugation-data','conjugation-english-data','study-content','usage-evidence','name-spellings','phrase-book','study-path-data']) {
 vm.runInNewContext(read(name+'.js'),{window});
}
const shapes = require('./content/nouns/stems.json');
const kinds = {noun:'n',adjective:'j',adverb:'a',verb:'v'};
function glosses(text,kind) {
 if (!text) return [];
 // A fixed phrase with “or” in it is one meaning: “sooner or later”, “more or less”.
 const parts=text.replace(/\([^()]*\)/g,'').replace(/[.]$/,'').replace(/\b(sooner|more|one|two|three|now|give|take|all) or (later|less|two|three|four|never|take|so|nothing)\b/gi,'$1\u00a0or\u00a0$2').split(/[,;]|[ \t]+or[ \t]+/i);
 return parts.map(part=>part.trim().replace(/\u00a0/g,' ').replace(kind==='v'?/^to /i:/^(a|an|the) /i,'').toLowerCase())
  .filter(part=>/^[a-z]+(?:[-' ][a-z]+){0,2}$/.test(part) &&
   !/^(?:act|state|form|quality|process|one|person|unit|kind|type|variety|action) of |^(?:something|someone|somebody|used to|relating|pertaining|having|same as|see |to |which |that )|\b(?:of the|something|someone|etc)\b/.test(part));
}
// Hand-written translator glosses for entries whose English definition is a
// sentence (“A warm-up before exercise or physical work.”).
const reviewedGlosses=new Map(),spokenSpellings=[];
const loanwordFile=path.join(__dirname,'content/verification/spoken-loanwords.json');
if(fs.existsSync(loanwordFile)){
 const layer=JSON.parse(fs.readFileSync(loanwordFile,'utf8'));
 for(const entry of [...layer.entries,...layer.revisions])if(entry.gloss?.length){
  reviewedGlosses.set(entry.word,entry.gloss);
  // Spoken spellings (klyoka for klyonka) translate like their headword.
  for(const alias of entry.aliases||[])spokenSpellings.push([alias,entry.word]);
 }
}
// Include secondary examples and their local sense IDs without loading all the
// dictionary shards on a phone. A form reading cannot be declined as a noun.
const examples=[],primaryPos=new Map(),ids=new Set();
for(const line of fs.readFileSync(path.join(__dirname,'content/verification/context-readings.tsv'),'utf8').split(/\r?\n/)){
 if(!line.trim()||line.startsWith('#'))continue;
 const [word,key,,gloss,az,en]=line.split('|'),[sense,pos]=key.split('@');
 if(!primaryPos.has(word))primaryPos.set(word,pos);
 ids.add(word+'|'+sense);
 examples.push([word,sense,az,en,gloss]);
}
// Attach a short phrase to its reviewed reading, even when the dictionary
// example is a longer sentence. A one-way pair must never be inverted.
const verificationFile=name=>fs.readFileSync(path.join(__dirname,'content/verification',name+'.tsv'),'utf8')
 .split(/\r?\n/u).filter(line=>line.trim()&&!line.startsWith('#')).map(line=>line.split('|'));
for(const [word,key,,gloss,az,en] of verificationFile('ranked-usage')){
 const [sense,pos]=key.split('@');
 if(!model.byWord.has(word))throw Error('Missing usage headword '+word);
 if(!ids.has(word)&&model.byWord.get(word).en!==gloss)throw Error('Outdated review '+word);
 ids.add(word);ids.add(word+'|'+sense);
 if(!primaryPos.has(word))primaryPos.set(word,pos);
 if(az&&en)examples.push([word,sense,az,en,'']);
}
const phrases=[];
for(const [word,sense,az,en,from] of verificationFile('ranked-phrases')){
 if(!model.byWord.has(word)||sense!=='-'&&!ids.has(word+'|'+sense)||!['az','en','both'].includes(from)||!az||!en)
  throw Error('Invalid ranked phrase '+word+' '+sense);
 phrases.push([word,sense==='-'?null:sense,az,en,from]);
}
// A Turkish loan, a historical Turkic gloss and a personal name must
// not become the regular reverse translation of angle, distress or Osman.
for(const [word,terms] of Object.entries({
 // The case examples distinguish a flight from a collapse, and failing
 // an exam from an interruption. Keep the common standalone reading first.
 // The beginner card leads with tea. Preserve both common readings for
 // the existing river patterns in the two translation directions.
 'çay':['tea','river'],
 'qovurma':['qovurma','roasting','fried meat'],'zirinc':['barberry'],
 'çalışqan':['hardworking','industrious','assiduous','diligent'],
 'çaşdırmaq':['confuse','bewilder','muddle','mislead'],
 'uçmaq':['fly','collapse'],'çökmək':['come down','descend','collapse','sink'],
 'çatmaq':['reach','arrive','be enough','catch up'],
 'qurtarmaq':['finish','end','run out','save'],
 'kəsilmək':['be cut','be cut off','stop','fail'],
 'sönmək':['go out','be extinguished','fade away'],
 // Translate register-sensitive words through one-way phrases. Keep
 // usage notes, insults and ambiguous forms out of reverse lookup.
 'psix':[],'ibnə':[],'sürtük':[],'qaraçı':['romani person'],
 'sovetlik':['local Soviet council'],'treydinq':['trading'],'kil':['keel'],
 'franko':[],'benqal':['Bengali'],'qrosmeyster':['chess grandmaster'],
 'göyün':[],'çaylı':['Chayli'],'bonapart':['Bonaparte'],'şeyxi':[],'başcı':[],
 'əhli-beyt':["the Prophet's household"],'ayar':['setting','preference'],
 'sov':[],'lük':['manhole','hatch','sunroof'],'lyuk':['manhole','hatch','sunroof'],
 'gilbert':['gilbert'],'lambert':['lambert'],'morqan':['morgan'],'dipol':['electric dipole'],
 'karen':['Karen'],'liv':['Livonian'],'ant':['member of the Antes'],'lori':['loris'],
 'forte':['forte'],'andante':['andante'],'killer':['hitman','contract killer'],
 // Avoid choosing a rare technical sense as an English default.
 // The complete context (e.g. "Report agentliyi") remains searchable.
 'report':[],'pad':[],'term':[],'gibbs':[],'petroleum':[],'kaya':[],
 'tramp':[],'spin':['spin'],'atlant':[],'qrin':[],
 'porto':[],'metropol':['metropolis'],'triba':[],'tetra':[],'trial':[],
 'transport':[],'premyer':[],'bolonya':[],'göstərişli':[],
 'açı':[],'bun':[],'osman':[],'cek':[],'sir':['sated'],'fiber':['optical fiber'],
 'bürünc':['copper alloy'],'tunc':['bronze'],'acı':['bitter'],'sirr':['secret'],
 'konsentrasiya':['concentration','focus'],'gərginlikli':['with a specified voltage'],
 'trenajor':['exercise machine','simulator'],'fanat':['fan','enthusiast','fanatic'],
 'diskvalifikasiya':['disqualification'],'yayımlanma':['publication','broadcast']
}))reviewedGlosses.set(word,terms);
// Reuse reviewed bilingual examples instead of maintaining a second set of
// translations. Do not infer English lookup terms from explanatory sentences.
const supplement=require('./content/verification/usage-supplement.json');
const lessonWords=new Set();
// For two equivalent English examples, prefer the established word to
// the newly introduced interface variant (şifrələr vs keçid sözləri).
for(const entry of [...supplement.revisions,...supplement.entries]){
 lessonWords.add(entry.word);
 for(const item of [entry,...entry.senses]){
  if(!item.example)continue;
  const [az,en]=item.example;
  examples.push([entry.word,item.id||null,az,en,'']);
 }
}
// The same reviewed sense and spelling as the case panel. A shared English
// gloss (e.g. 'to hire') is not enough to choose a unique reverse lookup.
const combinations=[];
for(const [word,key,,,,gloss,marked,en] of verificationFile('verb-uses')){
 const sense=key.startsWith('@')?key.slice(1):null;
 if(!model.byWord.has(word))throw new Error('Unknown expression '+word);
 examples.push([word,sense,marked.replace(/[\[\]]/gu,''),en,'']);
 if(sense)continue;
 phrases.push([word,null,word,gloss.split(', ')[0],'az']);
 const base=key==='-'?word.split(' ')[0]:key;
 combinations.push([base,word,gloss.split(', ')[0]]);
}
for(const card of window.SozPhraseBook.entries()){
 if(!lessonWords.has(card.anchor)&&!card.teachReading)continue;
 const existing=examples.find(row=>row[2]===card.example && row[3]===card.translation);
 if(existing)existing[5]=card.phrase;
 else examples.push([card.anchor,card.sense||null,card.example,card.translation,'',card.phrase]);
}
// Keep the dictionary sense when an example already has a reviewed reading.
// A whole example can lead back to its verb, but it is not an English synonym.
const verbSentences=new Set(examples.map(row=>row[2]));
for(const line of fs.readFileSync(path.join(__dirname,'content/verb-cases/frequent-examples.tsv'),'utf8').split(/\r?\n/)){
 if(!line.trim()||line.startsWith('#'))continue;
 const [word,,marked,en]=line.split('|'),az=marked.replace(/[\[\]]/gu,'');
 if(verbSentences.has(az))continue;
 if(!model.byWord.has(word)||!az||!en)throw new Error('Invalid verb example: '+line);
 examples.push([word,null,az,en,'']);
 verbSentences.add(az);
}
// A completed Formanı seç sentence should be searchable and translatable in
// either language. Keep the hand-written dictionary reading on a collision.
const drills={};
vm.runInNewContext(read('form-practice.js'),drills);
for(const {az,en,verb} of drills.SozFormPractice.items){
 if(!verbSentences.has(az))examples.push([verb,null,az,en,'']);
}
// The path uses the same bilingual example index as Kainat and Tərcümə.
// A lesson is evidence for the whole sentence, never a new word sense.
const seenExamples=new Set(examples.map(row=>row[2]));
const cardsByPhrase=new Map(window.SozPhraseBook.entries().map(card=>[card.phrase,card]));
for(const [id,,,,anchor,lines] of window.SozPathData.units){
 for(const [i,[marked,en]] of lines.entries()){
  const az=marked.replace(/[\[\]]/gu,'');
  const target=window.SozPathData.targets[id]?.[i]||anchor;
  const card=cardsByPhrase.get(target);
  const word=model.byWord.has(target)?target:card?.anchor;
  if(!model.byWord.has(word))throw new Error('Missing path word: '+target);
  if(seenExamples.has(az))continue;
  examples.push([word,null,az,en,'',card?.phrase]);
  seenExamples.add(az);
 }
}
fs.writeFileSync(path.join(dist,'reading-examples.js'),
 '// Generated from reviewed readings, dictionary examples and phrase cards by scripts/build_translation_lexicon.cjs.\nglobalThis.SozReadingExamples=[\n'+
 examples.map(row=>JSON.stringify(row)).join(',\n')+'\n];\n'+
 'globalThis.SozVerbExpressions='+JSON.stringify(combinations)+';\n'+
 'globalThis.SozReadingPhrases='+JSON.stringify(phrases)+';\n');
const rows=[];
const ranked=model.nodes.slice().sort((a,b)=>(model.frequency(a)?.rank||1e8)-(model.frequency(b)?.rank||1e8));
for (const n of ranked) {
 const kind=kinds[primaryPos.get(n.w)||n.pos];
 if (!kind || !n.en || !/^[a-zəğıöüşç]+(?:[- ][a-zəğıöüşç]+){0,2}$/u.test(n.w)) continue;
 const profile=window.WORD_CONJUGATIONS.verbs[n.w];
 if (kind==='v' && (!/m[əa][kq]$/u.test(n.w)||profile?.blocked)) continue;
 const base=kind==='v' && window.CONJUGATION_ENGLISH_DATA[n.w]?.base;
 const reviewed=reviewedGlosses.get(n.w);
 const meanings=[...new Set([...glosses(base||'',kind),...(reviewed||glosses(n.en,kind))])].slice(0,4);
 if (!meanings.length) continue;
 const stem=kind==='v'?n.w.slice(0,-3):n.w;
 const shape=kind==='v'?(profile?.vowelStem && profile.vowelStem!==stem ? profile.vowelStem : ''):(shapes[n.w]?.[0]||'');
 const row=[n.w,kind,meanings.join('|')];
 if (shape && shape!=='regular' && shape!=='plain') row.push(shape);
 rows.push(row);
}
const rowWords=new Map(rows.map(row=>[row[0],row]));
// An alias that is also an English word (like, stories) would turn English
// text into Azerbaijani; prikolnu is an adverb, not a spelling of the noun prikol.
const english=new Set(rows.flatMap(row=>row[2].split('|')));
const notSpellings=new Set(['prikolnu']);
for(const [alias,word] of spokenSpellings){
 const row=rowWords.get(word);
 if(!row||rowWords.has(alias)||!/^[a-zəğıöüşç]+(?:[- ][a-zəğıöüşç]+){0,2}$/u.test(alias))continue;
 if(notSpellings.has(alias)||english.has(alias)||english.has(alias.replace(/ies$/,'y'))||english.has(alias.replace(/s$/,'')))continue;
 if(row[1]==='v'&&!/m[əa][kq]$/u.test(alias))continue;
 const copy=[alias,row[1],row[2]];
 rows.push(copy);rowWords.set(alias,copy);
}
const pairs=new Map();
function pair(az,en){
 if(typeof az==='string'&&typeof en==='string'&&az.trim()&&en.trim())pairs.set(az+'\t'+en,[az,en]);
}
for(const line of fs.readFileSync(path.join(__dirname,'content/translation/tatoeba-dev.tsv'),'utf8').trim().split(/\r?\n/)){
 const [from,to,az,en]=line.split('\t'); if(from==='aze_Latn'&&to==='eng')pair(az,en);
}
// Greetings and set phrases, with or without final punctuation; questions keep theirs.
for(const line of fs.readFileSync(path.join(__dirname,'content/translation/everyday-phrases.tsv'),'utf8').split(/\r?\n/)){
 if(!line.trim()||line.startsWith('#'))continue;
 const [az,en]=line.split('\t');
 if(az.endsWith('?')){pair(az,en);continue;}
 for(const end of ['','.','!'])pair(az+end,en+end);
}
for (const n of ranked) if(Array.isArray(n.definitionExample)) pair(...n.definitionExample);
for (const x of window.SozStudyContent) pair(x.az,x.en);
for (const x of window.SozUsageEvidence.phrases){pair(x.phrase,x.english);pair(x.example,x.translation);}
const trafficFile = path.join(__dirname,'content/verification/traffic-law.json');
if (fs.existsSync(trafficFile)) {
 const traffic = JSON.parse(fs.readFileSync(trafficFile,'utf8'));
 for (const {az,en} of traffic.translationPairs) pair(az,en);
 // A reviewed noun phrase can itself be the complete translation input.
 for (const {word,pos,en} of traffic.entries) {
  if (pos !== 'noun') continue;
  for (const term of glosses(en,'n')) if (term.includes(' ')) pair(word,term);
 }
}
// Retain the fixed wording of an attested sentence around a replaceable noun.
// Ambiguous alignments or repeated words are unsuitable for productive templates.
const nominal=require('../dist/morphology.js');
const common=new Map();
const nounParadigms=new Map();
for(const row of rows.slice(0,6500)){
 if(row[1]!=='n'||row[0].includes(' '))continue;
 for(const term of row[2].split('|'))for(const plural of [false,true]){
  const form=plural?nominal.pluralize(term):term;
  if(!/^[a-z]{3,}$/u.test(form))continue;
  if(!common.has(form))common.set(form,[]);
  common.get(form).push({row,plural});
 }
}
const names={Tom:'Tom',Mary:'Meri',John:'Con',Alice:'Alisa'};
const patternRows=new Set();
const span=(text,token)=>text.slice(0,token.index)+'~'+text.slice(token.index+token[0].length);
for(const [az,en] of pairs.values()){
 const enTokens=[...en.matchAll(/[\p{L}\p{N}]+/gu)],azTokens=[...az.matchAll(/[\p{L}\p{N}]+/gu)];
 if(enTokens.length<3||azTokens.length<2||az.includes('~')||en.includes('~'))continue;
 for(const t of enTokens){
  if(enTokens.filter(u=>u[0].toLowerCase()===t[0].toLowerCase()).length!==1)continue;
  if(/^\d+$/u.test(t[0])){
   const hits=azTokens.filter(a=>a[0]===t[0]);
   if(hits.length===1&&!/[-’']/u.test(az[hits[0].index+hits[0][0].length]||''))patternRows.add(JSON.stringify([span(az,hits[0]),span(en,t),'number']));
   continue;
  }
  const name=names[t[0]];
  const candidates=name?[{row:[name,'n',''],plural:false}]:(common.get(t[0].toLowerCase())||[]);
  const aligned=[];
  for(const {row,plural} of candidates){
   if(!nounParadigms.has(row[0])){
    const forms=new Map();
    for(const [owner,p] of nominal.declension(row[0],row[3]).entries())for(const r of p.rows)for(const number of ['singular','plural']){
     const w=r[number];if(!forms.has(w))forms.set(w,[]);forms.get(w).push([owner,number,r.id]);
    }
    nounParadigms.set(row[0],forms);
   }
   const forms=nounParadigms.get(row[0]);
   for(const a of azTokens){
    const options=forms.get(a[0].toLocaleLowerCase('az'));
    if(!options)continue;
    const compatible=options.filter(([owner])=>!name||!owner);
    if(compatible.length===1)aligned.push([a,compatible[0],plural]);
   }
  }
  if(aligned.length!==1)continue;
  const [[a,[owner,number,kase],plural]]=aligned;
  patternRows.add(JSON.stringify([span(az,a),span(en,t),name?'name':'noun',owner,number,kase,plural]));
 }
}
const nameForms=[...new Set([window.SozNameSpellings.female,window.SozNameSpellings.male].filter(v=>typeof v==='string').flatMap(v=>v.split(/\s+/u)).filter(n=>/^\p{Lu}[\p{L}-]{1,29}$/u.test(n)))].join(' ');
// A definition can attest an English spelling even when it is too long to
// serve as a gloss. Protect those words from the one-edit typo corrector.
const englishSpellings=new Set();
function recordSpellings(text){
 for(const word of (text||'').toLowerCase().match(/\b[a-z]{5,18}\b/gu)||[])englishSpellings.add(word);
}
for(const entry of ranked)recordSpellings(entry.en);
for(const [,english] of pairs.values())recordSpellings(english);
const table=items=>items.map(row=>JSON.stringify(row)).join(',\n');
fs.writeFileSync(path.join(dist,'translator/lexicon-data.js'),
 '// Generated by scripts/build_translation_lexicon.cjs. See NOTICE.txt for sources.\n'+
 'export const lexicon=[\n'+table(rows)+'\n];\nexport const memory=[\n'+table([...pairs.values()])+'\n];\nexport const memoryPatterns=[\n'+[...patternRows].join(',\n')+'\n];\nexport const names='+JSON.stringify(nameForms)+';\n'+
 'export const englishSpellings='+JSON.stringify([...englishSpellings].sort().join(' '))+';\n');
console.log(rows.length+' dictionary entries, '+pairs.size+' bilingual expressions and sentences, '+patternRows.size+' aligned patterns');
