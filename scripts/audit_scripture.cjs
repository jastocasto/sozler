#!/usr/bin/env node
// Audit the BibleNLP azb-azb verse text against the published dictionary.
// Usage: node scripts/audit_scripture.cjs azb-azb.txt vref.txt report.json
// The report contains spelling statistics and verse references, never verse text.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const dist=path.resolve(__dirname,'../dist');
const {restoreModel,normalize}=require('../dist/model.js');
const Morphology=require('../dist/morphology.js');
const Conjugation=require('../dist/conjugation-engine.js');
const read=name=>JSON.parse(fs.readFileSync(path.join(dist,name),'utf8'));
const model=restoreModel(read('soz-core.json'),{fetchJSON:url=>read(url.split('?')[0])});
model.ensureText();model.prepareSearch();
const sandbox={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(dist,'verification.js'),'utf8'),sandbox);
for(const entry of sandbox.window.WORD_WEB_VERIFICATION.scripture.entries){
 if(model.byWord.has(entry.word))continue;
 const node={...entry,w:entry.word,lower:entry.word.toLocaleLowerCase('az'),key:normalize(entry.word)};
 model.nodes.push(node);model.byWord.set(node.w,node);
}
vm.runInNewContext(fs.readFileSync(path.join(dist,'conjugation-data.js'),'utf8'),sandbox);
const dictionary=Conjugation.withDictionary(sandbox.window.WORD_CONJUGATIONS,model);
const engine=Conjugation.create(dictionary);
const morphology=Morphology.create({model,normalize,engine,verbs:dictionary.verbs});
const lower=value=>value.normalize('NFC').toLocaleLowerCase('az');
const [sourceFile,referencesFile,out]=process.argv.slice(2);
if (!out) throw Error('Provide the verse text, reference list, and output path.');
const split=file=>fs.readFileSync(file,'utf8').split(/\r?\n/u);
const source=split(sourceFile),references=split(referencesFile);
if(source.length!==references.length)throw Error('Verse and reference lists do not align.');
const observations=new Map(),books=new Set();
let verseRows=0,mergedRows=0,quotationSuffixes=0;
for (const [i,line] of source.entries()) {
 if(!line.trim())continue;
 const reference=references[i],book=reference.split(' ')[0];
 books.add(book);if(line.trim()==='<range>'){mergedRows++;continue;}verseRows++;
 let end=0;
 for (const {0:printed,index} of line.normalize('NFC').matchAll(/[a-zA-ZƏəIİıĞğÖöÜüŞşÇç]+(?:[-‐‑’'][a-zA-ZƏəIİıĞğÖöÜüŞşÇç]+)*/gu)) {
  const word=lower(printed).replace(/[‐‑]/gu,'-').replace(/[’']/gu,'');
  const between=line.slice(end,index),capital=/^\p{Lu}/u.test(printed);
  if (/[»”]$/u.test(between)&&/^(?:n?[ıiuü]n?|n?[aə]|[nd]d?[aə]n?|l[aə])$/u.test(word)) {
   quotationSuffixes++;end=index+printed.length;continue;
  }
  if(/^gün-(üç|qırx)$/u.test(word)){end=index+printed.length;continue;}
  let row=observations.get(word);
  if(!row){row={word,count:0,lowercase:0,capitalInside:0,printed,reference};observations.set(word,row);}
  row.count++;
  if(!capital)row.lowercase++;
  else if(index>0&&!/[.!?«“»”]\s*$/u.test(between.trim()))row.capitalInside++;
  end=index+printed.length;
 }
}
const defined=node=>node?.az&&node?.en;
const exactWords=new Map(model.nodes.map(node=>[lower(node.w),node]));
const divine=new Set(['Allah','rəbb','xudavənd','külli-ixtiyar','Haqq-Taala','İsa','İmmanuel','Yahve','məsih','yaradan','Abba','xilaskar','qurtarıcı','kəlam']);
const explicitlyNamed=new Set();
for(const name of divine){
 const node=model.byWord.get(name);
 if(!node)continue;
 explicitlyNamed.add(lower(name));
 for(const form of Morphology.nominalForms(lower(name)))explicitlyNamed.add(form.text);
}
const aliases={},missing=new Map();
const reviewed=new Map(fs.readFileSync(path.join(__dirname,'content/scripture/reviewed-forms.tsv'),'utf8')
 .split('\n').filter(line=>line&&!line.startsWith('#')).map(line=>line.split('\t')));
for(const row of observations.values()){
 const exact=exactWords.get(row.word);
 const archive=model.formsByWord.has(row.word)?model.resolveWord(row.word):null;
 if((!row.lowercase&&row.capitalInside||exact?.pos==='proper noun')&&!explicitlyNamed.has(row.word)){
  row.status='proper_name_candidate';continue;
 }
 if(defined(exact)){row.status='headword';continue;}
 if(defined(archive)){row.status='archived_form';continue;}
 if(defined(model.byWord.get(reviewed.get(row.word)))){
  row.status='new_form_link';aliases[row.word]=reviewed.get(row.word);continue;
 }
 const inferred=morphology.analyze(row.word,18).filter(analysis=>!analysis.loose&&defined(analysis.node)&&
  (analysis.node.pos!=='proper noun'||divine.has(analysis.node.w)));
 if(inferred.length){row.status='existing_inflection';continue;}
 if(exact){row.status='spelling_without_definition';continue;}
 missing.set(row.word,row);
}

const prefixes=new Set();
for(const word of missing.keys())for(let n=1;n<=word.length;n++)prefixes.add(word.slice(0,n));
const options=new Map();
function offer(form,word){
 if(!missing.has(form))return;
 const choices=options.get(form)||new Set();
 choices.add(word);options.set(form,choices);
}
const vowels=/[aıouəeiöü]$/u;
function derivedClitics(form,word){
 if(!prefixes.has(form))return;
 const {A,I}=Conjugation.harmony(form);
 offer(form+'m'+I,word); // attached question particle
 offer(form+'s'+A,word); // conditional/contrast after a finite or nominal base
 offer(form+'dək',word); // postposition “until”, commonly attached to a time expression
}
function possessedCases(form,word,third){
 if(!prefixes.has(form))return;
 const {A,I}=Conjugation.harmony(form),vowel=vowels.test(form);
 const link=third?'n':'';
 for(const ending of [vowel?'n'+I+'n':I+'n',vowel?(third?'n':'y')+A:A,vowel?'n'+I:I,
  link+'d'+A,link+'d'+A+'n',vowel?'yl'+A:'l'+A]){
  const surface=form+ending;offer(surface,word);derivedClitics(surface,word);
 }
}
const nonNominal=new Set(['verb','preposition','conjunction','interjection','particle','form']);
for(const node of exactWords.values()){
 const word=lower(node.w);
 if(!defined(node)||!prefixes.has(word)||word.includes(' ')||node.pos==='proper noun'&&!divine.has(node.w))continue;
 derivedClitics(word,node.w);
 if(!nonNominal.has(node.pos)){
  for(const variant of Morphology.nominalForms(word)){
   offer(variant.text,node.w);
   if(variant.kase||variant.extra==='be')derivedClitics(variant.text,node.w);
  }
 }
}
const declinable=new Set(['infinitive','participle_present','participle_past','participle_future','verbal_noun']);
const possessed=new Set(['possessive_past','possessive_future']);
const condensed=new Map();
for(const [word,original] of Object.entries(dictionary.verbs)){
 const profile=word==='örtmək'?{...original,vowelStem:'ört'}:original;
 if(word.includes(' ')||profile.blocked||!defined(model.byWord.get(word)))continue;
 const stem=lower(profile.stem),alternate=lower(profile.vowelStem||profile.stem);
 if(!prefixes.has(stem)&&!prefixes.has(alternate))continue;
 for(const base of [stem,stem+'m'+Conjugation.harmony(stem).A]){
  const {A,I,Q}=Conjugation.harmony(base);
  const event=base+'d'+I+Q+'d'+A;
  offer(event,word);offer(event+'n',word);
  offer(base+(vowels.test(base)?'y':'')+I+'nc'+A,word);
  offer(base+'m'+A+'l'+Conjugation.harmony(A).I,word);
 }
 for(const grammar of engine.rows){
  for(const negative of grammar.negativeOnly?[true]:[false,true]){
   for(let person=0;person<(grammar.personal?6:1);person++){
    const form=Conjugation.make(profile,grammar.id,person,negative);
    if(!prefixes.has(form))continue;
    offer(form,word);
    if(grammar.personal||grammar.id==='converb_ip')derivedClitics(form,word);
    if(grammar.id==='converb_ip')offer(form+'l'+Conjugation.harmony(form).A+'r',word);
    if(grammar.id==='optative'&&person===2){
     const {I,Q}=Conjugation.harmony(form);
     const past=form+'yd'+I;
     for(const suffix of ['m','n','',Q,'n'+I+'z','l'+Conjugation.harmony(form).A+'r'])offer(past+suffix,word);
    }
    if(grammar.id==='infinitive'){
     const {A}=Conjugation.harmony(form);
     offer(form+'l'+A,word);
    }
    if(possessed.has(grammar.id))possessedCases(form,word,person===2||person===5);
    if(declinable.has(grammar.id)){
     if(!condensed.has(form))condensed.set(form,Morphology.nominalForms(form).filter(v=>missing.has(v.text)).map(v=>v.text));
     for(const variant of condensed.get(form))offer(variant,word);
    }
   }
  }
 }
}
for(const row of missing.values()){
 const choices=options.get(row.word);
 if(!row.lowercase&&!explicitlyNamed.has(row.word)){
  row.status='proper_name_candidate';
 }else if(choices?.size===1){
  row.status='new_form_link';aliases[row.word]=[...choices][0];
 }else{
  row.status=choices?.size?'ambiguous':'unresolved';
  if(choices?.size)row.candidates=[...choices];
 }
}
const counts={};
for(const row of observations.values())counts[row.status]=(counts[row.status]||0)+1;
const report={books:[...books],verseRows,mergedRows,quotationSuffixes,counts,aliases,rows:[...observations.values()]};
fs.writeFileSync(out,JSON.stringify(report));
console.log(JSON.stringify({books:books.size,verseRows,mergedRows,quotationSuffixes,types:observations.size,counts}));
