const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {webcrypto}=require('node:crypto');
const dist=path.resolve(__dirname,'../dist');
const read=name=>fs.readFileSync(path.join(dist,name),'utf8');
const {restoreModel,isPreferredSearchResult}=require('../dist/model');
const model=restoreModel(JSON.parse(read('soz-core.json')),{fetchJSON:url=>JSON.parse(read(url.split('?')[0]))});
model.ensureText();

const edition=fs.readFileSync(path.resolve(__dirname,'../scripts/content/reader-phrases/entries.tsv'),'utf8')
 .split('\n').filter(line=>line&&!line.startsWith('#')).map(line=>line.split('|'));
for(const [action,word,az,en] of edition) {
 const entry=model.byWord.get(word);
 assert.equal(entry?.az,az,word);assert.equal(entry.en,en,word);
 assert.equal(entry.pos,'verb',word);
 assert(entry.definitionSources?.length,word);
 if(action==='add')assert(model.related(entry).length,word);
}
const corePhrases=['sözündən götürülmək','yola çıxmaq','fikrə getmək','riskə girmək','nəzərindən qaçmaq','məhəl qoymaq','səbəb olmaq'];
for(const headword of corePhrases) assert.equal(model.search(headword,1)[0]?.w,headword);
assert.equal(model.search('yolla salmaq',1)[0].w,'yola salmaq');
assert(isPreferredSearchResult('yolla salmaq',model.byWord.get('yola salmaq')));
assert(!model.resolveWord('yolla salmaq'),'Search spelling does not rewrite printed text');
assert.equal(model.search('sözündən götürülmüşdür',1)[0].w,'sözündən götürülmək');

const world={TextEncoder,TextDecoder,atob,crypto:webcrypto};world.window=world;
const app=vm.createContext(world);
for(const file of ['reader-book.js','reader-references.js','reader-study.js'])vm.runInContext(read(file),app);
const translations=[
 ['159','sözündən götürülmüşdür','comes from the word','sözündən götürülmək'],
 ['159','riskə girmək','to take a risk','riskə girmək'],
 ['160','zərər görmədi','wasn’t hurt','zərər görmək'],
 ['162','nəzarətdə saxlayırdı','was keeping tabs on them','nəzarətdə saxlamaq'],
 ['163','səs salma','don’t make a sound','səs salmaq']
];

(async()=>{
 for(const [folio,text,english,headword] of translations){
  const page=world.SozReaderBookPages.find(page=>page.page===folio),start=page.text.toLocaleLowerCase('az').indexOf(text);
  assert(start>=0,text);
  const gloss=await world.SozReaderStudy.translate(page,start,start+text.length);
  assert.equal(gloss.english,english,text);
  assert.equal(gloss.headword,headword,text);
  assert(gloss.sentence?.english,text+' still has optional context');
 }
 console.log('PASS contextual book phrases, new Kainat entries and edges, normalized search, and optional sentence context');
})().catch(err=>{console.error(err);process.exitCode=1;});
