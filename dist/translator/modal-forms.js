// Index the same stems and inflections used by the conjugation wheel. A surface
// shared by different readings is usable only if both yield the same rewrite.
let loading;
export function modalForms(){
 if(loading)return loading;
 loading=build().catch(()=>{loading=null;return null;});
 return loading;
}
async function build(){
 if(!globalThis.ConjugationEngine)await import('../conjugation-engine.js?v=8ced3bbdbca4ecaa');
 if(!globalThis.WORD_CONJUGATIONS)await import('../conjugation-data.js?v=6ea09b4e31ce37e8');
 const {make,harmony}=globalThis.ConjugationEngine,data=globalThis.WORD_CONJUGATIONS;
 const profiles=new Map();
 for(const [word,vowelStem] of Object.entries(data.stemReview.vowelStems)){
  if(!word.includes(' '))profiles.set(word,{stem:word.slice(0,-3),vowelStem});
 }
 for(const [word,verb] of Object.entries(data.verbs)){
  if(!word.includes(' ')&&verb.stem&&!verb.blocked)profiles.set(word,verb);
 }
 const optatives=new Map(),imminent=new Map();
 const index=(table,from,to)=>{if(!table.has(from))table.set(from,to);else if(table.get(from)!==to)table.set(from,null);};
 for(const verb of profiles.values()){
  for(const negative of [false,true]){
   const optative=make(verb,'optative',2,negative);
   const stem=verb.stem+(negative?'m'+harmony(verb.stem).A:'');
   const perfect=stem+'m'+harmony(stem).I+'ş';
   if(!optatives.has(optative))optatives.set(optative,{verb,negative,perfect});
   else if(optatives.get(optative)?.perfect!==perfect)optatives.set(optative,null);
  }
  for(const person of [0,2,3,5]){
   index(imminent,make(verb,'imperative',person,false),make(verb,'past',person,false));
  }
 }
 function necessity(word){
  const match=/^(.+[aə])(m|s[əa]n|[kq]|s[ıi]n[ıi]z|l[əa]r)?$/u.exec(word);
  const entry=match&&optatives.get(match[1]);
  if(!entry)return null;
  const person=[0,1,2,3,4,5].find(p=>make(entry.verb,'optative',p,entry.negative)===word);
  if(person===undefined)return null;
  return make(entry.verb,'necessity',person,entry.negative);
 }
 return {optatives,imminent,necessity};
}
