// Only complete readings can replace the translator's normal clause analysis.
// Keep the exercise parameters beside the reading so the learner can edit it.
import '../time-language.js?v=5a9d77413a113ee0';
import '../conjugation-engine.js?v=0b9fd4e7f72d0b6b';
import '../reading-matches.js?v=5e16978f33ef6149';
import * as caseModule from '../case-sentences.js?v=a28b745cd18895dc';
import {examples} from './usage-data.js?v=68b7c9ae23f4f0ef';
const cases=globalThis.SozCaseSentences||caseModule.default;
const initial=(s,lang)=>s[0].toLocaleUpperCase(lang)+s.slice(1);
const enKey=s=>s.toLowerCase().replaceAll('’',"'").replace(/^i'm /u,'i am ').replace(/^(we|they|you)'re /u,'$1 are ');
const strip=s=>s.replace(/[.!?…]+$/u,'');
const cleanAz=s=>s.replace(/^o, /u,'o ').replace(/^burda /u,'burada ').replace(/^orda /u,'orada ');
// Offer help only for a full, agreeing present-tense construction and a
// pronoun in a known competing case. Some other endings mark valid adjuncts.
const competingCases={
 'fəxr etmək':['acc','dat','abl'],
 'sual vermək':['acc','abl'],'xəbər vermək':['acc'],'xəbərdar etmək':['dat'],
 'işə götürmək':['dat'],'məsləhət vermək':['acc'],'şəkil çəkdirmək':['acc'],
 'dərs vermək':['acc'],'dərs almaq':['acc'],'vaxt ayırmaq':['acc'],'çay süzmək':['acc'],
 'bənzəmək':['acc','abl'],
 'fərqlənmək':['acc','dat'],
 'güvənmək':['acc','abl'],
 'kömək etmək':['acc'],
 'qulaq asmaq':['acc'],
 'qarşılaşmaq':['acc','dat'],
 'qorxmaq':['acc','dat']
};
const repairs=new Map();
let index;
function prepare(azKey){
 const azIndex=new Map(),enIndex=new Map();
 function add(az,en,word,sense,exercise,phrase){
  const q=az.endsWith('?')?'?':'';
  const item={az:strip(az),en:strip(en),word,sense,exercise,phrase};
  const a=cleanAz(azKey(item.az))+q,e=enKey(item.en)+q;
  // In English, you can be singular or plural. Resolve in a stable order.
  // A reviewed example can supply the exact sense for an existing drill.
  // Keep its grammar controls and participant choices intact.
  for(const [map,key] of [[azIndex,a],[enIndex,e]]){
   const previous=map.get(key);
   if(!previous)map.set(key,item);
   else if(previous.exercise&&sense&&previous.word===word&&previous.az===item.az)previous.sense??=sense;
  }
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
   if(Object.hasOwn(competingCases,verb)&&subjects.includes(object)){
    for(const [slot,guess] of Object.entries(item.alternatives)){
     if(!competingCases[verb].includes(slot))continue;
     // Derive both the error and the repair from the same person and verb.
     for(const [source,correct] of [[item.name+' '+guess+' '+item.predicate,item.az],[guess+' '+item.predicate,implicit]]){
      repairs.set(cleanAz(azKey(source)),correct);
     }
    }
   }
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
export function correctedCase(text,azKey){
 if(text.length>80||/[\r\n]/u.test(text))return;
 const raw=text.trim().normalize('NFC');
 const end=raw.match(/[.!…]+$/u)?.[0]||'';
 const key=cleanAz(azKey(raw.slice(0,raw.length-end.length).replace(/[ \t]+/gu,' ')));
 index??=prepare(azKey);
 const corrected=repairs.get(key);
 if(corrected&&!index.az.has(key))return corrected+end;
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
 if(item){
  // A quoted sentence may already include its full stop inside the closing
  // quotation mark. Keep it there and restore it on the reverse translation.
  const ending=end||body.match(/([.!?…]+)[”»"]$/u)?.[1]||'';
  const finish=s=>/[.!?…][”»"]$/u.test(s)?s:s+ending;
  return {...item,az:finish(item.az),en:finish(item.en)};
 }
 return globalThis.SozReadingMatches.translate(body,lang,end)||
  globalThis.SozReadingMatches.phraseMatch(body,lang,end,true);
}
