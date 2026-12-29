// The person inflected on xahiş etmək or demək is the speaker.
// The person on the requested action is the listener. Neither the
// person nor the negation on one verb can be copied onto the other.
import {people,azPerson,englishPerson} from './participants.js?v=136c3fa9784d064c';
import '../reading-matches.js?v=5e16978f33ef6149';
import {initial,verbs} from './transfer-lexicon.js?v=3198bdf977e6defc';
import {forms,tasks} from './concessions.js?v=6c4227c7f976bea2';
import {activities,personal} from './reasons.js?v=1a0b89429f18e9b3';
import {journeyDestinations} from './journeys.js?v=1492aba03007c9d8';

const {azKey}=globalThis.SozReadingMatches;
const join=(...xs)=>xs.filter(Boolean).join(' ');
const times=[
 ['bu gün','today'],['bu axşam','tonight'],['sabah','tomorrow'],['sabah səhər','tomorrow morning'],
 ['indi','now'],['sonra','later'],['yenidən','again'],['vaxtında','on time']
];
const specific=[
 ['ver','imtahan','take the exam','took the exam'],['ver','imtahanı','take the exam','took the exam'],
 ['gecik','','be late'],['gecik','dərsə','be late for class'],['gecik','işə','be late for work'],
 ['gecik','məşqə','be late for practice'],['gecik','məktəbə','be late for school'],['gecik','görüşə','be late for the meeting'],
 ['gəl','tez','come early','came early'],['qayıt','','come back','came back'],
 ['gözlə','bir az','wait a bit','waited a bit'],['et','bunu','do this','did this'],['et','onu','do that','did that'],
 ['de','bunu','say this','said this'],['bitir','işi','finish the work','finished the work'],
 ['gör','işi','do the work','did the work'],['gör','bu işi','do this work','did this work'],
 ['bitir','bu işi','finish this work','finished this work'],
 ['aç','qapını','open the door','opened the door'],['aç','pəncərəni','open the window','opened the window'],
 ['bağla','qapını','close the door','closed the door'],['bağla','pəncərəni','close the window','closed the window'],
 ['saxla','maşını','stop the car','stopped the car'],['danış','','talk','talked'],['danış','yavaş','speak slowly','spoke slowly'],
 ['oxu','kitabı','read the book','read the book'],['göndər','faylı','send the file','sent the file'],
 ['göndər','sənədi','send the document','sent the document'],['göndər','mesajı','send the message','sent the message'],
 ['gətir','kitabı','bring the book','brought the book'],['al','biletləri','buy the tickets','bought the tickets'],
 ['et','davam','continue','continued'],['ol','sakit','be quiet'],['dayan','','stop','stopped']
];
const byPerson=[];
export function actions(p){
 if(byPerson[p])return byPerson[p];
 const en=new Map(),az=new Map();
 function add(stem,object,verb,past){
  const row={stem,object,verb:verb.replace(/\bhim\b/u,'them'),past:past?.replace(/\bhim\b/u,'them')};
  const key=verb.toLowerCase();
  if(!en.has(key))en.set(key,row);
  if(key.includes(' him'))en.set(key.replace(/\bhim\b/u,'her'),row);
  const k=azKey(object);
  if(!az.has(k))az.set(k,new Map());
  if(!az.get(k).has(stem))az.get(k).set(stem,row);
 }
 for(const row of [...specific,...activities,...personal(p)])add(...row);
 for(const [stem,verb,past,,object] of tasks)add(stem,object||'',verb,past);
 for(const [loc,place] of [['burada','here'],['burda','here'],['orada','there'],['orda','there'],
  ['çöldə','outside'],['bayırda','outside'],['içəridə','inside'],['evdə','at home']]){
  for(const [stem,verb] of [['gözlə','wait'],['qal','stay'],['otur','sit'],['işlə','work']])
   add(stem,loc,verb+' '+place);
 }
 for(const [to,place] of journeyDestinations()){
  add('get',to,'go '+place,'went '+place);
  add('gəl',to,'come '+place,'came '+place);
 }
 en.set('leave',en.get('go'));
 en.set('wait a little',en.get('wait a bit'));
 return byPerson[p]={en,az};
}
// Both gəlməyimi and gəlməmi can name the requested action. A separate
// listener also licenses a bare infinitive such as məndən gəlməyi.
function shortForm(stem,p,negative){
 const base=forms(stem,'verbal_noun',p,negative);
 const {A,I}=verbs.harmony(base);
 return base+['m','n','s'+I+'n','m'+I+'z','n'+I+'z','l'+A+'r'+I+'n'][p]+I;
}
function actionForm(stem,p,negative,finite){
 if(finite)return forms(stem,'imperative',p,negative);
 return p===2||p===5?shortForm(stem,p,negative):forms(stem,'owned_inf_acc',p,negative);
}
function azAction(key,p,finite){
 const pieces=key.split(' '),ending=pieces.pop();
 const table=actions(p).az;
 const body=pieces.join(' ');
 for(const [when,time] of [['',''],...times]){
  const prefix=azKey(when)+' ';
  if(when&&body!==azKey(when)&&!body.startsWith(prefix))continue;
  const options=table.get(when?body.slice(prefix.length):body);
  if(!options)continue;
  for(const {stem,object,verb} of options.values())for(const negative of [false,true]){
   const possible=[actionForm(stem,p,negative,finite)];
   if(!finite)possible.push(shortForm(stem,p,negative),forms(stem,'owned_inf_acc',p,negative),forms(stem,'inf_accusative',p,negative));
   const form=possible.find(s=>azKey(s)===ending);
   if(form)return {az:join(when,object,form),en:join(negative?'not':'','to',verb,time)};
  }
 }
}
const predicates=new Map();
const can=(stem,p)=>forms(stem,'converb_a',p)+' '+forms('bil','aorist',p);
for(const [kind,stem] of [['ask','et'],['ask','elə'],['tell','de']])for(const tense of ['past','present','future','imperative','can']){
 for(const p of ['imperative','can'].includes(tense)?[1,4]:[0,1,2,3,4,5])for(const negative of [false,true]){
  if(tense==='can'&&negative)continue;
  const az=join(kind==='ask'?'xahiş':'',tense==='can'?can(stem,p):forms(stem,tense,p,negative));
  const entry={az,p,tense,negative,kind};
  predicates.set(azKey(az),entry);
  if(tense!=='imperative'){
   const q=az+'m'+verbs.harmony(az).I;
   predicates.set(azKey(q),{...entry,az:q,question:true});
  }
 }
}
function fromAz(key,question,body){
 // Only an explicit listener and the right case establish a request.
 // Leave statements after ki and quotations to the ordinary translator.
 const parts=key.split(/ ki,? /u);
 if(parts.length>2)return;
 const words=parts[0].split(' ');
 const ask=key.includes(' xahis '),role=ask?'abl':'dat';
 const [first,second]=body.split(' ');
 // A case form (e.g. Nigara) may also be a nominative name. Resolve
 // the next person first, then try the version without a spoken subject.
 const target=azPerson(second,role);
 const actor=target&&azPerson(first);
 if(actor)words.shift();
 const listener=actor?target:azPerson(first,role);
 if(!listener)return;
 words.shift();
 const finite=parts.length===2;
 const modal=words.at(-1)?.startsWith('biler');
 const verb=words.splice(-((ask?2:1)+Number(!!modal))).join(' ');
 const predicate=predicates.get(verb);
 if(!predicate||predicate.kind!==(ask?'ask':'tell')||(finite&&words.length))return;
 const {p,kind,tense,negative}=predicate;
 question=question||predicate.question||tense==='can';
 const command=tense==='imperative';
 if((command&&(actor||question))||(actor&&actor.p!==p))return;
 const ever=question&&!finite&&words[0]==='ne'&&words[1]==='vaxtsa';
 if(ever)words.splice(0,2);
 const action=azAction(finite?parts[1]:words.join(' '),listener.p,finite);
 if(!action)return;
 const head=join(actor?.az,listener[kind==='ask'?'abl':'dat']);
 const az=finite?join(head,predicate.az,'ki,',action.az):join(head,ever?'nə vaxtsa':'',action.az,predicate.az);
 const subject=(actor||people[p]).subject;
 const aux=tense==='can'?'can':tense==='future'?'will':tense==='past'?'did':p===2&&subject!=='they'?'does':'do';
 const past=ask?'asked':'told';
 const lead=command?join(negative?'do not':'',kind):
  question?join(aux,subject,negative?'not':'',ever?'ever':'',kind):
  negative||tense==='future'?join(subject,aux,negative?'not':'',kind):
  join(subject,tense==='past'?past:kind+(aux==='does'?'s':''));
 return {az,en:join(lead,listener.object,action.en),question};
}
function fromEn(key,question,original){
 const match=/^(?:(did|will|can|could) )?(?:((?:(?:my|the) )?\p{L}+) )?(?:(do not|did not|will not|will|am|is|are) )?(ask|asked|asking|tell|told|telling) ((?:(?:my|the) )?\p{L}+) (not )?to (.+)$/u.exec(key);
 if(!match)return;
 const [,inversion,speaker,aux,verb,who,not,body]=match;
 const actor=englishPerson(speaker,original,true),listener=englishPerson(who,original);
 if(!listener||(speaker&&!actor))return;
 const ongoing=verb.endsWith('ing'),past=verb==='told'||verb==='asked';
 const command=!actor,kind=verb.startsWith('ask')?'ask':'tell';
 const modal=inversion==='can'||inversion==='could';
 if(modal&&speaker!=='you')return;
 const base=!past&&!ongoing;
 if(question&&!inversion)return;
 if(command){
  if(!base||inversion||(aux&&aux!=='do not'))return;
 }else if(inversion){
  if(!base||aux)return;
 }else if(ongoing){
  if(aux!==(speaker==='i'?'am':actor.p===2?'is':'are'))return;
 }else if(past?aux:!['did not','will','will not'].includes(aux))return;
 const negative=!!aux?.endsWith('not');
 const tense=command?'imperative':ongoing?'present':(inversion||aux||'').startsWith('will')?'future':'past';
 const time=times.find(([,en])=>body.endsWith(' '+en));
 const action=actions(listener.p).en.get(time?body.slice(0,-time[1].length-1):body);
 if(!action)return;
 const finite=kind==='tell';
 const inflected=actionForm(action.stem,listener.p,!!not,finite);
 const clause=join(time?.[0],action.object,inflected);
 const stem=finite?'de':'et';
 const main=modal?can(stem,inversion==='could'?4:1):forms(stem,tense,actor?.p??1,negative);
 const lead=join(modal?'':actor?.az,listener[kind==='ask'?'abl':'dat']);
 return {az:finite?join(lead,main,'ki,',clause):join(lead,clause,'xahiş',main),question:!!inversion};
}
export function requestReading(body,lang,end){
 if(body.length>110||!/^[\p{L} ,‘’']+$/u.test(body))return;
 const key=lang==='az'?azKey(body):body.replaceAll('İ','i').toLowerCase().replace(/[‘’]/gu,"'")
  .replace(/\bdidn't\b/u,'did not').replace(/\bdon't\b/u,'do not').replace(/\bwon't\b/u,'will not')
  .replace(/\b(i|you|she|he|we|they)'ll\b/u,'$1 will');
 if(lang==='az'?!/(?: xahis | de\w*(?: biler\w*)?(?: ki,? |$))/u.test(key):!/\b(?:ask|asked|asking|tell|told|telling) /u.test(key))return;
 const q=end.includes('?');
 const row=lang==='az'?fromAz(key,q,body):fromEn(key,q,body);
 if(!row)return;
 const punctuation=end||(row.question?'?':'');
 return {az:initial(row.az,'az')+punctuation,en:lang==='en'?body+end:initial(row.en,'en')+punctuation,completeClause:true,
  word:key.includes(' xahis ')||/\bask(?:ed|ing)? /u.test(key)?'xahiş etmək':'demək'};
}
