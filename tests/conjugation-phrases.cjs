'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const Engine=require('../dist/conjugation-engine.js'),WordWeb=require('../dist/model.js');
const sandbox={window:{}};
vm.runInNewContext(fs.readFileSync('dist/conjugation-data.js','utf8'),sandbox);
const model=WordWeb.restoreModel(require('../dist/soz-core.json'));
const dictionary=Engine.withDictionary(sandbox.window.WORD_CONJUGATIONS,model);
const engine=Engine.create(dictionary);
const form=(word,id,person,negative=false,question=false)=>engine.form(word,Engine.rows.findIndex(row=>row.id===id),person,negative,question).full;
for(const word of ['xoşu gəlmək','xoşuna gəlmək']){
 assert.deepEqual(Array.from({length:6},(_,person)=>form(word,'present',person)),[
  'xoşuma gəlir','xoşuna gəlir','xoşuna gəlir','xoşumuza gəlir','xoşunuza gəlir','xoşlarına gəlir'
 ]);
 assert.equal(form(word,'past',3),'xoşumuza gəldi');
 assert.equal(form(word,'perfect',2),'xoşuna gəlib');
 assert.equal(form(word,'perfect',0,true),'xoşuma gəlməyib');
 assert.equal(form(word,'present',0,false,true),'xoşuma gəlirmi?');
}
for(const [word,tense,person,expected] of [
 ['başına gəlmək','past',0,'başıma gəldi'],
 ['yadına gəlmək','perfect',3,'yadımıza gəlib'],
 ['yadından çıxmaq','past',0,'yadımdan çıxdı'],
 ['yadından çıxmaq','past',3,'yadımızdan çıxdı'],
 ['ağlına gəlmək','past',3,'ağlımıza gəldi'],
 ['özünə gəlmək','past',0,'özümə gəldim'],
 ['özünə gəlmək','past',4,'özünüzə gəldiniz'],
 ['yadında düşmək','past',0,'yadıma düşdü'],
 ['yadında olmaq','present',0,'yadımda olur'],
 ['yazığı gəlmək','present',0,'yazığım gəlir'],
 ['bəxti gətirmək','past',3,'bəxtimiz gətirdi'],
 ['qarnı burmaq','past',0,'qarnım burdu'],
 ['ürəyi getmək','present',0,'ürəyim gedir'],
 ['qulağına çatmaq','past',0,'qulağıma çatdı'],
 ['xətrinə dəymək','past',3,'xətrimizə dəydi'],
 ['gözü su içməmək','present',0,'gözüm su içmir'],
 ['ruhu canından çıxmaq','past',0,'ruhum canımdan çıxdı'],
 ['huşunu itirmək','past',0,'huşumu itirdim'],
 ['başını tərpətmək','present',0,'başımı tərpədirəm'],
 ['əyninə çəkmək','present',0,'əynimə çəkirəm'],
 ['özündən çıxmaq','past',3,'özümüzdən çıxdıq'],
 ['fikrindən daşınmaq','perfect',0,'fikrimdən daşınmışam'],
 ['yadında saxlamaq','future',3,'yadımızda saxlayacağıq'],
 ['öhdəsindən gəlmək','present',0,'öhdəsindən gəlirəm']
])assert.equal(form(word,tense,person),expected,word);
const reviewed=dictionary.order.filter(word=>dictionary.verbs[word].phrase);
assert(reviewed.length>=90);
for(const word of reviewed){
 const phrase=dictionary.verbs[word].phrase;
 for(const {id,negativeOnly} of Engine.rows)for(const negative of [false,true])for(let person=0;person<6;person++){
  const finite=Engine.make(phrase.verb,id==='perfect'&&phrase.possessor?'converb_ip':id,
   phrase.possessor?2:person,negative||negativeOnly||phrase.negativeOnly);
  assert.equal(form(word,id,person,negative),phrase.prefixes[person]+' '+finite,word+' '+id);
 }
}
console.log('PASS both liking aliases, possessive subjects and objects, dependent cases, lexical negation, irregular stems and all rows for '+reviewed.length+' reviewed phrases.');
