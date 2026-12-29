// Ask about the actor ("Kim sənə zəng etdi?") or about the other
// participant ("Kimə zəng etdin?"). Only a complete predicate with the
// matching case and agreement is eligible, including after keyboard folding.
import * as caseModule from '../case-sentences.js?v=a28b745cd18895dc';
import {azPerson,englishPerson,people} from './participants.js?v=02e4d7a71b418437';
import {english,initial,verbs} from './transfer-lexicon.js?v=3198bdf977e6defc';
const cases=globalThis.SozCaseSentences||caseModule.default;
const {azKey}=globalThis.SozReadingMatches;
const join=(...xs)=>xs.filter(Boolean).join(' ');
const role={acc:'kimi',dat:'kimə',abl:'kimdən',with:'kiminlə',for:'kimin üçün'};
const thing={acc:'nəyi',dat:'nəyə',abl:'nədən',with:'nə ilə'};
// * marks an activity naturally expressed using the progressive. An @
// inside an English expression is where a person goes in a subject question.
// An explicit slot is for an additional sense outside the exercise.
const frames=[
 ['fəxr etmək','be proud of'],['qorxmaq','be afraid of'],
 ['güvənmək','trust'],['inanmaq','believe'],['razılaşmaq','agree with'],
 ['görmək','see'],['başa düşmək','understand'],['sevmək','love'],
 ['bənzəmək','resemble'],['fərqlənmək','differ from'],['xatırlamaq','remember'],
 ['kömək etmək','*help'],['zəng etmək','*call'],['gözləmək','*wait for'],
 ['qulaq asmaq','*listen to'],['dinləmək','*listen to'],['baxmaq','*look at'],
 ['axtarmaq','*look for'],['danışmaq','*talk to'],['dəstəkləmək','support'],
 ['görüşmək','*meet'],['qarşılaşmaq','*run into'],['qoşulmaq','*join'],
 ['yaxınlaşmaq','*approach'],['ayrılmaq','*part ways with'],['gizlənmək','*hide from'],
 ['sual vermək','*ask @ a question'],['xəbər vermək','*let @ know'],
 ['xəbərdar etmək','*inform'],['məsləhət vermək','*give advice to'],
 ['dərs almaq','*take lessons from'],['dərs vermək','*teach'],
 ['vaxt ayırmaq','*make time for'],['işə götürmək','*hire'],
 ['çay süzmək','*pour tea for'],['şəkil çəkdirmək','*have a photo taken with'],
 ['üzr istəmək','*apologize to','abl'],['kömək istəmək','*ask @ for help','abl'],
 ['dəvət etmək','*invite','acc'],['darıxmaq','miss','for'],
 ['istifadə etmək','*use','abl'],['oxşamaq','look like','dat'],
 ['hörmət etmək','respect','dat'],['paxıllıq etmək','envy','dat'],
 ['təşəkkür etmək','*thank','dat'],['cavab vermək','*answer','dat']
];
const things=new Set(['fəxr etmək','qorxmaq','güvənmək','inanmaq','qulaq asmaq','baxmaq',
 'istifadə etmək','cavab vermək','axtarmaq','başa düşmək','görmək','dəstəkləmək','xatırlamaq']);
const tenses=['present','past','future','perfect','ability','necessity','want','past_continuous'];
const azIndex=new Map(),enIndex=new Map(),readings=[];
function azForm(row,tense,p,neg){
 const make=(id,n=neg)=>verbs.make(row.profile,id,p,n);
 if(tense==='want')return row.word+' '+verbs.make({stem:'istə'},'present',p,neg);
 if(tense==='ability')return make('converb_a',false)+' '+verbs.make({stem:'bil'},'aorist',p,neg);
 if(tense==='suggest')return make('imperative');
 return make(tense);
}
// Both languages share the predicate. In English the auxiliary precedes
// a known subject, but stays after "who" when the subject itself is unknown.
function question(row,tense,p,negative,subject,target,progressive=row.progressive){
 const v=row.verb,third=p===2,be=third?'is':p===0?'am':'are';
 const was=third||p===0?'was':'were',does=third?'does':'do';
 const present=tense==='present';
 let aux,rest;
 if(tense==='past'||present){
  if(v.head==='be'||present&&progressive){
   aux=present?be:was;
   rest=v.head==='be'?v.tail.trim():v.ing;
  }else if(!subject&&!negative){
   rest=present?v.third:v.past;
  }else{
   aux=present?does:'did';rest=v.base;
  }
 }else if(tense==='past_continuous'){
  aux=was;rest=v.head==='be'?v.tail.trim():v.ing;
 }else if(tense==='perfect'){
  aux=third?'has':'have';rest=v.participle;
 }else if(tense==='want'){
  aux=subject||negative?does:'';rest=(aux?'want':'wants')+' to '+v.base;
 }else{
  aux=tense==='ability'?'can':tense==='future'?'will':'should';rest=v.base;
 }
 if(negative)aux=({will:"won't",can:"can't",am:'am'})[aux]||aux+"n't";
 if(rest.includes('@'))rest=rest.replace(' @',target?' '+target:'');
 else rest=join(rest,target);
 return join(aux,subject,negative&&aux==='am'&&'not',rest);
}
function indexAz(){
 for(const row of casePredicates()){
  for(const tense of [...tenses,'suggest'])for(let p=0;p<6;p++){
   if(tense==='past_continuous'&&!row.progressive&&row.verb.head!=='be'||tense==='suggest'&&p!==0&&p!==3)continue;
   for(const negative of [false,true]){
    const form=azForm(row,tense,p,negative);
    azIndex.set(azKey(form),{row,tense,p,negative,form});
   }
  }
 }
}
// Questions and statements with a contrast share the same governed case.
export function casePredicates(){
 if(!readings.length)for(const [word,base,slot=cases.slotFor(word)] of frames){
  const stem=word.slice(0,-3);
  const profile={stem,vowelStem:stem.endsWith(' et')?stem.slice(0,-1)+'d':undefined};
  readings.push({word,slot,profile,progressive:base.startsWith('*'),verb:english.principal(base.replace(/^\*/,''))});
 }
 return readings;
}
const keyEn=s=>s.toLowerCase().replaceAll('’',"'").replace(/\b(do|does|did|is|are|was|were|have|has|should|will|can) (#|\w+) not /u,
 (_,aux,sub)=>((aux==='will'?'wo':aux==='can'?'ca':aux)+"n't "+sub+' '));
function englishForms(p,actor){
 const key=actor?'actor':p;
 if(enIndex.has(key))return enIndex.get(key);
 const map=new Map();
 for(const data of azIndex.values()){
  const {row,tense,negative}=data;
  if(data.p!==p||tense==='suggest'||actor&&row.word==='istifadə etmək')continue;
  for(const prog of tense==='present'&&row.progressive?[true,false]:[row.progressive]){
   const phrase=keyEn(question(row,tense,p,negative,actor?'':'#',actor?'#':'',prog));
   if(!map.has(phrase))map.set(phrase,data);
  }
 }
 enIndex.set(key,map);
 return map;
}
function answer(data,az,en,end){
 const mark=end||'?';
 const word=data.row.word==='kömək istəmək'?'kömək':data.row.word;
 return {az:initial(az,'az')+mark,en:initial(en,'en')+mark,word};
}
// Only fill a named object if we have its complete, verified case form.
function recipient(person,slot){
 return cases.objectForm(person.az,slot)||(['dat','abl'].includes(slot)?person[slot]:undefined);
}
function fromEnglish(body,end){
 const q=body.replaceAll('İ','i').toLowerCase().replaceAll('’',"'")
  .replace(/^who's /u,'who is ').replace(/^what's /u,'what is ');
 const match=/^(who|whom|what) (.+)$/u.exec(q);
 if(!match||q.includes('#'))return;
 const [,wh,rest]=match;
 const m=/^(\S+) ((?:my |the )?\p{L}+) (.+)$/u.exec(rest);
 if(m){
  const actor=englishPerson(m[2],body,true);
  const data=actor&&englishForms(actor.p,false).get(keyEn(m[1]+' # '+m[3]));
  if(data){
   const {word,slot}=data.row;
   if(wh==='what'?!things.has(word):word==='istifadə etmək')return;
   const subject=actor===people[actor.p]?'':actor.az;
   const obj=wh==='what'?thing[slot]:role[slot];
   return answer(data,join(subject,obj,data.form),body,end);
  }
 }
 if(wh!=='who')return;
 const words=rest.split(' ');
 if(words.length>10)return;
 for(let i=1;i<words.length;i++){
  const endOfObject=i+(['the','my'].includes(words[i])?2:1);
  const person=englishPerson(words.slice(i,endOfObject).join(' '),body);
  if(!person)continue;
  const pattern=[...words.slice(0,i),'#',...words.slice(endOfObject)].join(' ');
  const data=englishForms(2,true).get(keyEn(pattern));
  const object=data&&recipient(person,data.row.slot);
  if(object)return answer(data,join('kim',object,data.form),body,end);
 }
}
function readAz(body,end){
 const words=body.replace(/^([Oo]), /u,'$1 ').split(' ');
 // Keep the original order in the spelling suggestion. A named subject
 // may appear on either side of the question word.
 const start=words.findIndex(w=>/^(?:kim|kime|kimi|kimden|kimle|kimin|kiminle|ne|neyi|neden|neye|neyle)$/u.test(azKey(w)));
 if(start<0||start>2||start===2&&azKey(words[start])!=='kim')return;
 const key=azKey(words[start]),two=key==='kimin'||key==='ne'&&azKey(words[start+1]||'')==='ile';
 const count=two?2:1,token=azKey(words.slice(start,start+count).join(' '));
 const tail=words.slice(start+count);
 if(key==='kim'){
  const args=words.slice(0,start).concat(tail);
  for(const size of [1,2]){
   if(start&&size!==start||args.length<=size)continue;
   const data=azIndex.get(azKey(args.slice(size).join(' ')));
   if(!data||data.p!==2||data.row.word==='istifadə etmək')continue;
   const raw=args.slice(0,size).join(' '),slot=data.row.slot;
   const object=['dat','abl'].includes(slot)?azPerson(raw,slot):
    people.slice(0,6).find(a=>azKey(recipient(a,slot))===azKey(raw));
   if(!object)continue;
   const az=join(!start&&'kim',recipient(object,slot),start&&'kim',data.form);
   return answer(data,az,'Who '+question(data.row,data.tense,2,data.negative,'',object.object),end);
  }
  return;
 }
 let data=azIndex.get(azKey(tail.join(' '))),actor=start?azPerson(words[0]):undefined;
 if(!data&&!start&&tail.length>1){
  actor=azPerson(tail.shift());
  if(!actor)return;
  data=azIndex.get(azKey(tail.join(' ')));
 }
 if(!data||start&&!actor||actor&&actor.p!==data.p)return;
 const {row,tense,p,negative}=data;
 const what=key.startsWith('ne');
 if(what?!things.has(row.word):row.word==='istifadə etmək')return;
 let object=what?thing[row.slot]:role[row.slot];
 if(row.slot==='acc'&&token==='ne')object='nə';
 if(row.slot==='with'&&key==='kimle')object='kimlə';
 if(row.slot==='with'&&key==='neyle')object='nəylə';
 if(!object||azKey(object)!==token)return;
 const who=actor||people[p],subject=who.subject;
 const az=join(start&&actor.az,object,!start&&actor?.az,data.form);
 const en=question(row,tense,subject==='they'?5:p,negative,subject);
 return answer(data,az,(what?'What ':'Who ')+en,end);
}
export function caseQuestion(body,lang,end){
 if(end&&!end.includes('?'))return;
 if(lang==='en'?!/^(?:who(?:m)?|what)\b/iu.test(body):!/(?:^| )(?:kim|n[əe])/iu.test(body))return;
 if(!azIndex.size)indexAz();
 return lang==='az'?readAz(body,end):fromEnglish(body,end);
}

// In reported questions "kimin" marks the unknown actor. "Kimə" and
// "kimi" are governed by the inner verb. Its possessive ending followed
// by the accusative is governed by the outer verb (e.g. bilmək).
const state=new Set(['güvənmək','inanmaq','sevmək','hörmət etmək','paxıllıq etmək',
 'bənzəmək','fərqlənmək','oxşamaq','darıxmaq','xatırlamaq']);
const ongoing=new Set(['gözləmək','axtarmaq','baxmaq','danışmaq','qulaq asmaq','dinləmək']);
function dependent(row,p,time,neg){
 const need=time==='necessity';
 const stem=need?{stem:'ol'}:row.profile;
 const part=verbs.make(stem,time==='future'?'possessive_future':'possessive_past',p,neg&&!need);
 const marked=part+(/[aeəıioöuü]$/u.test(part)?'n':'')+verbs.harmony(part).I;
 // Remove the third-person copula before olmaq (etməlidir → etməli).
 return join(need&&azForm(row,'necessity',2,neg).slice(0,-3),marked);
}
function englishDependent(row,time,negative,actor,object,past){
 const v=row.verb,singular=actor?.p===2&&actor.subject!=='they'||!actor;
 let verb;
 if(time==='future'||time==='necessity'){
  verb=join(time==='necessity'?'should':past?'would':'will',negative&&'not',v.base);
 }else if(v.head==='be'||ongoing.has(row.word)){
  const first=actor?.p===0;
  const be=past?(first||singular?'was':'were'):first?'am':singular?'is':'are';
  verb=join(be,negative&&'not',v.head==='be'?v.tail.trim():v.ing);
 }else if(state.has(row.word)&&!past){
  verb=negative?join(singular?'does':'do','not',v.base):singular?v.third:v.base;
 }else verb=negative?'did not '+v.base:v.past;
 if(verb.includes('@'))verb=verb.replace(' @',object?' '+object:'');
 else verb=join(verb,object);
 return join(actor?.subject,verb);
}
function* clauses(row,actor,object,wh,past,azActor){
 const p=actor?.p??2;
 const target=object?cases.objectForm(object.az,row.slot):wh==='what'?thing[row.slot]:role[row.slot];
 if(!target||(wh==='what'?!things.has(row.word):row.word==='istifadə etmək'))return;
 for(const time of ['past','future','necessity'])for(const neg of [false,true]){
  const form=dependent(row,p,time,neg);
  const verb=englishDependent(row,time,neg,actor,object?.object,past);
  yield {az:join(azActor,target,form),en:join(wh,verb)};
 }
}
export function embeddedCaseAz(words,owner,past){
 const text=azKey(words.join(' '));
 if(!/^(?:kim|ne)/u.test(text))return;
 if(!azIndex.size)indexAz();
 const match=[];
 const agent=text.startsWith('kimin ')&&!text.startsWith('kimin ucun ');
 if(agent&&owner)return;
 for(const row of readings){
  const wh=text.startsWith('ne')?'what':'who';
  const target=wh==='what'?thing[row.slot]:role[row.slot];
  if(!agent&&(!target||!text.startsWith(azKey(target)+' ')))continue;
  const obj=agent&&people.slice(0,6).find(x=>text.startsWith('kimin '+azKey(cases.objectForm(x.az,row.slot))+' '));
  if(agent&&!obj)continue;
  for(const actor of agent?[null]:owner?[owner]:people.slice(0,6)){
   for(const item of clauses(row,actor,obj,wh,past,agent&&'kimin')){
    if(azKey(item.az)===text)match.push({...item,az:join(owner?.gen,item.az)});
   }
  }
 }
 // -diyini may mean "you" or "they". Require a genitive if ambiguous.
 if(match.length===1)return match[0];
}
export function embeddedCaseEn(words,link,original,report){
 if(!azIndex.size)indexAz();
 const text=join(link,words.join(' '));
 const actor=englishPerson(words.slice(0,['my','the'].includes(words[0])?2:1).join(' '),original,true);
 const target=!actor&&link==='who'&&words.find(w=>/^(me|you|her|him|them|us)$/u.test(w));
 const obj=target&&englishPerson(target,original);
 if(!actor&&!obj)return;
 const azActor=obj?'kimin':actor.az===report.who.az&&[0,1,3].includes(actor.p)?'':actor.gen;
 for(const row of readings){
  for(const item of clauses(row,actor,obj,link,report.past,azActor)){
   if(item.en.toLowerCase()===text)return item.az;
  }
 }
}
