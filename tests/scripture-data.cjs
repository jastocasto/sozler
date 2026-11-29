const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const dist=path.resolve(__dirname,'../dist');
const json=file=>JSON.parse(fs.readFileSync(path.join(dist,file),'utf8'));
const {restoreModel}=require('../dist/model');
const model=restoreModel(json('soz-core.json'),{fetchJSON:url=>json(url.split('?')[0])});
model.ensureText();

const results=query=>model.search(query,2).map(x=>x.w);
assert.deepEqual(results('eləmık'),['eləmək','etmək']);
assert.deepEqual(results('etmək'),['etmək','eləmək']);
assert.equal(results('ələmək')[0],'ələmək');
assert.equal(results('həmd eləmək')[0],'həmd etmək');
assert.equal(model.resolveWord('olduqlarını').w,'olmaq');

const praise=model.byWord.get('həmd etmək');
assert.match(praise.en,/To praise God/u);
assert(model.related(praise).some(({node,edge})=>node.w==='həmd-səna'&&edge.type==='root'));
assert.equal(results('haqq-talaa')[0],'Haqq-Taala');
assert.equal(results('xudavend rebb')[0],'Xudavənd Rəbb');
for(const title of ['Allah','rəbb','xudavənd','Xudavənd Rəbb','Haqq-Taala','Külli-İxtiyar Allah','Ordular Rəbbi','Allah Quzusu','Müqəddəs Ruh']){
 const entry=model.byWord.get(title);
 assert(entry?.az&&entry?.en&&entry.definitionSources?.[0].url.startsWith('https://ebible.org/azb/'),title);
}

const {make}=require('../dist/conjugation-engine');
assert.equal(make({stem:'ol'},'necessity',2,false),'olmalıdır');
assert.equal(make({stem:'gör'},'possessive_past',5,false),'gördükləri');
assert.equal(make({stem:'ol'},'optative',4,false),'olasınız');

const report=json('scripture-coverage.json');
const env={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(dist,'scripture-lookup.js'),'utf8'),env);
const unresolved=env.window.SozScriptureAttested;
assert.equal(report.books,66);
assert.equal(report.verse_lookup_only,Object.keys(unresolved).length);
assert(Object.values(unresolved).every(ref=>/^[1-3A-Z][A-Z0-9]{2} \d+:\d+$/u.test(ref)));
assert(!Object.hasOwn(unresolved,'yerusəlim'));
assert(!Object.hasOwn(unresolved,'bat-şeva'));
assert(!Object.hasOwn(unresolved,'in'),'A suffix attached after a quotation is not a lexical word');
assert(report.counts.new_form_link>3000);
console.log('PASS Biblical meanings, source-linked titles, praise link, helper verb ranking, inflections and full-edition audit');
