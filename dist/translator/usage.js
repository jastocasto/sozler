// Only complete readings can replace the translator's normal clause analysis.
// Keep the exercise parameters beside the reading so the learner can edit it.
import '../time-language.js?v=4f9bc9f4ec6f0257';
import '../conjugation-engine.js?v=6c8a3da80ae90327';
import '../reading-matches.js?v=5b847036ba2bc99d';
import * as caseModule from '../case-sentences.js?v=86b41e569bbab2c7';
import {examples} from './usage-data.js?v=39de657a5796b4e1';
const cases=globalThis.SozCaseSentences||caseModule.default;
const initial=(s,lang)=>s[0].toLocaleUpperCase(lang)+s.slice(1);
const enKey=s=>s.toLowerCase().replaceAll('’',"'").replace(/^i'm /u,'i am ').replace(/^(we|they|you)'re /u,'$1 are ');
const strip=s=>s.replace(/[.!?…]+$/u,'');
const cleanAz=s=>s.replace(/^o, /u,'o ').replace(/^burda /u,'burada ').replace(/^orda /u,'orada ');
let index;
function prepare(azKey){
 const azIndex=new Map(),enIndex=new Map();
 function add(az,en,word,sense,exercise,phrase){
  const q=az.endsWith('?')?'?':'';
  const item={az:strip(az),en:strip(en),word,sense,exercise,phrase};
  const a=cleanAz(azKey(item.az))+q,e=enKey(item.en)+q;
  // In English, you can be singular or plural. Resolve in a stable order.
  if(!azIndex.has(a))azIndex.set(a,item);
  if(!enIndex.has(e))enIndex.set(e,item);
 }
 const subjects=['mən','sən','biz','onlar','siz','o'];
 for(const verb of cases.verbs)for(const subject of subjects)for(const object of cases.objects){
  if(!cases.allowed(subject,object))continue;
  const first=cases.build(verb,subject,object);
  for(const action of first.slot==='action'?cases.actions:[first.action]){
   const item=action===first.action?first:cases.build(verb,subject,object,action);
   const params=[verb,subject,object,action];
   add(item.az,item.en,verb,undefined,params);
   const implicit=initial(item.az.slice(item.name.length+1),'az');
   add(implicit,item.en,verb,undefined,params);
   if(item.command)add(...item.command,verb,undefined,params);
  }
 }
 for(const [word,sense,az,en,,phrase] of examples)add(az,en,word,sense,undefined,phrase);
 // A few productive contrasts: an inflected word may have a completely
 // different dictionary reading when the words around it change.
 for(const [noun,object] of [
  ['açarı','the key'],['açarları','the keys'],['kitabı','the book'],['telefonu','the phone'],
  ['itimi','my dog'],['çıxış yolunu','the way out'],['həll yolunu','the solution'],['cavabı','the answer'],
  ['bir yol','a way'],['yeni ev','a new home'],['yer','a place'],['vaxt','time'],['','']
 ]){
  for(const lead of ['Biz ','','Nəhayət, ','Nəhayət, biz ']){
   add(initial(lead+(noun?noun+' ':'')+'tapdıq','az'),
    'We '+(lead.startsWith('Nəhayət')?'finally ':'')+'found'+(object?' '+object:' it'),'tapdıq','found');
  }
 }
 for(const [noun,plural] of [['adam','people'],['qonaq','guests'],['oyunçu','players'],['uşaq','children'],['tələbə','students'],['şagird','pupils']]){
  for(const [verb,english] of [['gəldi','came'],['qaldı','stayed'],['getdi','left'],['iştirak etdi','took part']]){
   for(const [amount,howMany] of [['Çox','A lot of'],['Çox','Many'],['Az','Few']])
    add(amount+' sayda '+noun+' '+verb,howMany+' '+plural+' '+english,'sayda','quantity');
  }
 }
 for(const [az,en] of [['Burada','here'],['Orada','there'],['Evdə','at home'],['İçəridə','inside'],['Çöldə','outside']])
  add(az+' qalın','Stay '+en,'qalın','stay');
 for(const [az,en,sense] of [['kitab','thick book','thickness'],['palto','thick coat','thickness'],['səs','deep voice','voice'],['sait','back vowel','vowel']])
  add('Qalın '+az,'A '+en,'qalın',sense);
 for(const [az,en] of [['Dənizə','sea'],['Parka','park'],['Küçəyə','street'],['Bağa','garden']]){
  const room='A room overlooking the '+en;
  add(az+' baxan otaq',room,'baxan','facing');
  add(az+' baxan otaq istəyirəm','I’d like a room overlooking the '+en,'baxan','facing');
  add(az+' baxan otaq istəyirik','We’d like a room overlooking the '+en,'baxan','facing');
 }
 return {az:azIndex,en:enIndex};
}
export function usage(body,lang,end,azKey){
 index??=prepare(azKey);
 const key=lang==='az'?cleanAz(azKey(body)):enKey(body);
 const item=index[lang]?.get(key+(end.includes('?')?'?':''));
 // A marked Azerbaijani variant can be studied in both languages without
 // becoming the default greeting or register when translating from English.
 if(lang==='en'&&item?.word==='əsənlik'){
  const common=globalThis.SozReadingMatches.translate(body,lang,end);
  if(common)return common;
 }
 if(item)return {...item,az:item.az+end,en:item.en+end};
 return globalThis.SozReadingMatches.translate(body,lang,end);
}
