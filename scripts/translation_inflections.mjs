// Offline development diagnostic. Only isolated word types reach this
// lookup. No model, translation selector, prompt or parallel text is used.
import fs from 'node:fs';
import {lexicon} from '../dist/translator/lexicon-data.js';
import {english,nominal,readNouns,readVerbs,readEmbedded} from '../dist/translator/transfer-lexicon.js';

const lang=process.argv[2],types=JSON.parse(fs.readFileSync(0,'utf8'));
if(!['az','en'].includes(lang)||!Array.isArray(types)||types.some(w=>!/^\p{L}+$/u.test(w)))
 throw Error('Expected a list of target word types');
const forms=new Map(types.map(word=>[word,new Set()]));
const verbsOnly=process.argv[3]==='--verbs';
const verbHeads=new Set(),otherHeads=new Set();
for(const [az,pos,gloss] of lexicon){
 if(lang==='az'){
  if(verbsOnly)(pos==='v'?verbHeads:otherHeads).add(az);
  forms.get(az)?.add(az);
  continue;
 }
 for(const head of gloss.split('|')){
  if(!/^[a-z]+$/u.test(head))continue;
  if(verbsOnly)(pos==='v'?verbHeads:otherHeads).add(head);
  forms.get(head)?.add(head);
  if(pos==='n')forms.get(nominal.pluralize(head))?.add(head);
  if(pos==='v'){
   const verb=english.principal(head);
   if(verb)for(const key of ['third','ing','past','participle'])forms.get(verb[key])?.add(head);
  }
 }
}
if(lang==='az')for(const [word,heads] of forms){
 for(const {row} of readNouns(word))heads.add(row[0]);
 for(const {row} of readVerbs(word))heads.add(row[0]);
 if(/(?:d[ıiuü][ğyqk]|[aə]c[aə][ğyqk])/u.test(word))
  for(const {row} of readEmbedded(word))heads.add(row[0]);
}
// Return only opaque, per-run group numbers. Multiple possible headwords
// stay ambiguous even if one happens to match the other translation.
const labels=new Map();
console.log(JSON.stringify(types.map(word=>{
 const heads=forms.get(word);
 if(heads.size!==1)return heads.size===0?0:-1;
 const head=heads.values().next().value;
 if(verbsOnly&&(!verbHeads.has(head)||otherHeads.has(head)))return 0;
 if(!labels.has(head))labels.set(head,labels.size+1);
 return labels.get(head);
})));
