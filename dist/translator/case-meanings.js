// A different case can change the entire reading of a predicate. Keep
// the object and case together and accept only complete, agreeing clauses.
import * as caseModule from '../case-sentences.js?v=a28b745cd18895dc';
import '../reading-matches.js?v=5e16978f33ef6149';
import {initial,nounForm,verbs} from './transfer-lexicon.js?v=3198bdf977e6defc';
const cases=globalThis.SozCaseSentences||caseModule.default;
const {azKey}=globalThis.SozReadingMatches;
const join=(...a)=>a.filter(Boolean).join(' ');
const interrogative=phrase=>phrase+'m'+verbs.harmony(phrase).I;
const table={az:new Map(),en:new Map()},questions={az:new Map(),en:new Map()};
const subjects=['I','you','they','we','you','they'];
const englishObject=['me','you','them','us','you','them'];
const key=s=>s.toLowerCase().replaceAll('’',"'").replace(/^i'm /u,'i am ')
 .replace(/^(you|we|they)'re /u,'$1 are ').replace(/^(i|you|we|they)'ve /u,'$1 have ')
 .replace(/^(i|you|we|they) don't /u,'$1 do not ');
function register(word,p,az,en){
 const row={word,az,en};
 for(const [lang,k] of [['az',azKey(az)],['en',key(en)]]){
  if(!table[lang].has(k))table[lang].set(k,row);
 }
 if(p!==undefined)table.az.set(azKey(cases.subjects[p]+' '+az),{...row,az:cases.subjects[p]+' '+az});
 if(word==='razı olmaq'||word==='narazı'){
  const subject=subjects[p],be=p===0?'am':'are';
  const pred=en.slice(subject.length+1);
  const ask=pred.startsWith(be+' ')?join(be,subject,pred.slice(be.length+1)):
   join('do',subject,pred.replace(/^do not /u,'not '));
  const pair={word,az,en:ask};
  if(!questions.en.has(key(ask)))questions.en.set(key(ask),pair);
  for(const form of [az,join(cases.subjects[p],az)]){
   questions.az.set(azKey(form),{...pair,az:form});
   const explicit=interrogative(form);
   questions.az.set(azKey(explicit),{...pair,az:explicit,explicit:true});
  }
 }
}
function attitudes(){
 for(const p of [0,1,3,5,4,2]){
  const sub=subjects[p],be=sub+(p===0?' am':' are');
  const doForm=verbs.make({stem:'et',vowelStem:'ed'},'present',p,false);
  for(const i of [1,0,3,5,2,4]){
   const to=cases.subjects[i];
   if(!cases.allowed(cases.subjects[p],to))continue;
   const obj=englishObject[i],abl=cases.objectForm(to,'abl'),withPerson=cases.objectForm(to,'with');
   const yes=['yam','san','dır','yıq','sınız','dırlar'][p],no=['əm','sən','','ik','siniz','lər'][p];
   register('razı olmaq',p,withPerson+' razı'+yes,sub+' agree with '+obj);
   register('razı olmaq',p,withPerson+' razı deyil'+no,sub+' do not agree with '+obj);
   register('razı olmaq',p,abl+' razı'+yes,be+' satisfied with '+obj);
   register('razı olmaq',p,abl+' razı deyil'+no,be+' not satisfied with '+obj);
   register('narazı',p,abl+' narazı'+yes,be+' unhappy with '+obj);
   register('incimək',p,abl+' '+verbs.make({stem:'inci'},'perfect',p,false),be+' upset with '+obj);
   register('təşəkkür etmək',p,join(cases.objectForm(to,'dat'),'təşəkkür',doForm),
    (p===0&&obj==='you'?'Thank':sub+' thank')+' '+obj);
   register('paxıllıq etmək',p,join(cases.objectForm(to,'dat'),'paxıllıq',doForm),sub+' envy '+obj);
   for(const emphasis of [true,false]){
    const phrase=join(cases.objectForm(to,'for'),emphasis&&'çox');
    register('darıxmaq',p,phrase+' '+verbs.make({stem:'darıx'},'perfect',p,false),
     join(sub,'have missed',obj,emphasis&&'so much'));
    if(emphasis)register('darıxmaq',p,phrase+' '+verbs.make({stem:'darıx'},'present',p,false),sub+' miss '+obj+' so much');
   }
  }
 }
 for(const [who,wh] of [['kimdən','who'],['nədən','what']]){
  for(const [pred,en] of [['asılıdır','does it depend on'],['asılı idi','did it depend on']]){
   register('asılı',undefined,who+' '+pred,wh+' '+en);
   register('asılı',undefined,'bu '+who+' '+pred,wh+' '+en.replace(' it ',' this '));
  }
 }
}

// Use the noun declension shared by Kainat and study. For "use my phone",
// the ablative follows the possessive (telefon-um-dan). Never parse the
// past habit "used to" or apply this to the passive "was used".
const things=[
 ['telefon','phone'],['kitab','book'],['maşın','car'],['kompüter','computer'],
 ['qələm','pen'],['açar','key'],['söz','word'],['lüğət','dictionary'],
 ['proqram','program'],['üsul','method'],['alət','tool'],['kart','card'],
 ['xəritə','map'],['şəkil','photo','drop'],['fayl','file'],['sənəd','document'],
 ['sistem','system'],['sayt','website'],['tətbiq','app'],['cihaz','device']
];
const nouns={az:new Map(),en:new Map()},forms={az:new Map(),en:new Map()};
function tools(){
 for(const [az,en,stem] of things){
  for(const [owner,det] of [[0,'the'],[0,'this'],[0,'that'],[1,'my'],[2,'your'],[4,'our'],[5,'your']]){
   const prefix=det==='this'?'bu':det==='that'?'o':'';
   const form=join(prefix,nounForm([az,'n',en,stem],owner,'singular','abl'));
   const item={form,text:det+' '+en};
   nouns.az.set(azKey(form),item);
   if(owner){
    const full=join(['','mənim','sənin','','bizim','sizin'][owner],form);
    nouns.az.set(azKey(full),{...item,form:full});
   }
   if(!nouns.en.has(item.text))nouns.en.set(item.text,item);
  }
 }
 for(const p of [0,1,3,5,4,2]){
  const subject=subjects[p],be=p===0?'am':'are',v={stem:'et',vowelStem:'ed'};
  const finite=(tense,n)=>verbs.make(v,tense,p,n);
  for(const n of [false,true]){
   const add=(verb,aux,base,plain)=>{
    const form='istifadə '+verb;
    const item={form,p,plain:plain||join(subject,aux,n&&'not',base),ask:join(aux,subject,n&&'not',base)};
    if(!forms.az.has(azKey(form))){
     forms.az.set(azKey(form),item);
     const marked=interrogative(form);
     forms.az.set(azKey(marked),{...item,form:marked,explicit:true});
    }
    for(const ask of [true,false]){
     const text=key(ask?item.ask:item.plain);
     if(!forms.en.has(text))forms.en.set(text,{form,ask});
    }
   };
   add(finite('present',n),'do','use',!n&&subject+' use');
   add(finite('present',n),be,'using');
   add(finite('past',n),'did','use',!n&&subject+' used');
   add(finite('future',n),'will','use');
   add(n?'edə '+verbs.make({stem:'bil'},'present',p,true):'edə '+verbs.make({stem:'bil'},'aorist',p,false),'can','use');
  }
 }
}
function use(body,lang,end){
 if(!nouns.az.size)tools();
 if(lang==='az'){
  const parts=azKey(body).split(' istifade ');
  if(parts.length!==2)return;
  const verb=forms.az.get('istifade '+parts[1]);
  if(!verb||verb.explicit&&end&&!end.includes('?'))return;
  const first=azKey(cases.subjects[verb.p])+' ',hasSubject=parts[0].startsWith(first);
  const item=nouns.az.get(hasSubject?parts[0].slice(first.length):parts[0]);
  if(!item)return;
  const ask=verb.explicit||end.includes('?');
  return {az:join(hasSubject&&cases.subjects[verb.p],item.form,verb.form),
   en:join(ask?verb.ask:verb.plain,item.text),ask};
 }
 const s=key(body).replace(/\b(didn't|can't|cannot|won't) /gu,(_,w)=>
  ({"didn't":'did',"can't":'can',cannot:'can',"won't":'will'})[w]+' not ');
 const i=s.lastIndexOf(' ',s.lastIndexOf(' ')-1);
 const item=nouns.en.get(s.slice(i+1)),verb=forms.en.get(s.slice(0,i));
 if(!item||!verb||end&&verb.ask!==end.includes('?'))return;
 return {az:join(item.form,verb.form),en:body,ask:verb.ask};
}
export function caseMeaning(body,lang,end){
 const folded=lang==='az'?azKey(body):key(body);
 if(lang==='az'?folded.includes(' istifade '):/\b(?:use|used|using) /u.test(folded)){
  const pair=use(body,lang,end);
  if(!pair)return;
  const mark=end||(pair.ask?'?':'');
  return {word:'istifadə etmək',az:initial(pair.az,'az')+mark,en:initial(pair.en,'en')+mark,completeClause:true};
 }
 if(lang==='az'?!/ (?:(?:na)?razi|incimi|tesekkur|paxilliq|darix|asili)/u.test(folded):
    !/\b(?:agree|satisfied|unhappy|upset|thank|envy|miss(?:ed)?|depend)\b/u.test(folded))return;
 if(!table.az.size)attitudes();
 const match=questions[lang].get(folded);
 const question=(lang==='en'||match?.explicit||end.includes('?'))&&match;
 const result=question||table[lang].get(folded);
 if(!result)return;
 const ask=!!question||result.word==='asılı';
 if(end&&ask!==end.includes('?'))return;
 const mark=end||(ask?'?':'');
 return {word:result.word,az:initial(result.az,'az')+mark,en:initial(result.en,'en')+mark,completeClause:true};
}
