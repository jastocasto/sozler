// Shared affirmative, negative and question forms for a complete event.
import {azPerson,englishPerson,people} from './participants.js?v=752ff8b84175ea27';
import {actions} from './requests.js?v=4cc4d8bce871bb77';
import {forms} from './concessions.js?v=bac4bf1f0cfecc17';
import {initial,verbs} from './transfer-lexicon.js?v=822326fba0f30bad';

const {azKey}=globalThis.SozReadingMatches;
const join=(...words)=>words.filter(Boolean).join(' ');
const times=[
 ['sabah səhər','tomorrow morning'],['sabah axşam','tomorrow evening'],
 ['dünən səhər','yesterday morning'],['keçən həftə','last week'],
 ['ötən həftə','last week'],['keçən ay','last month'],['keçən il','last year'],
 ['dünən axşam','last night'],['bu axşam','tonight'],['bu gün','today'],
 ['dünən','yesterday'],['sabah','tomorrow'],['sonra','later'],['vaxtında','on time'],
 ['indi','now'],['yenə','again'],['yenidən','again']
];
const pastTime=t=>/^(?:yesterday|last )/u.test(t?.[1]||'');
// Artıq + a completed event can mean "already". Artıq + a negative
// can instead mean "no longer". Only generate the first for a verified
// past participle. Keep the destination in "evə getdiyini".
function perfect(action){
 const {verb,past}=action;
 if(verb==='go')return 'left';
 if(!past)return;
 return past.replace(/^went\b/u,'gone').replace(/^came\b/u,'come')
  .replace(/^did\b/u,'done').replace(/^saw\b/u,'seen').replace(/^wrote\b/u,'written')
  .replace(/^spoke\b/u,'spoken').replace(/^forgot\b/u,'forgotten').replace(/^took\b/u,'taken');
}
export {times,pastTime,perfect};
const pastTimes=times.filter(pastTime);
const was=actor=>actor.p===0||actor.p===2&&actor.subject!=='they'?'was':'were';
const have=actor=>actor.p===2&&actor.subject!=='they'?'has':'have';
const plural=word=>word+'l'+verbs.harmony(word).A+'r';
function reported(stem,p){
 // A separate subject can be omitted. Keep the person on the ending.
 const short=forms(stem,'converb_ip',p);
 return p===2?short:p===5?plural(short):forms(stem,'perfect',p);
}
function fromEnglish(body,end){
 const words=body.replaceAll('İ','i').toLowerCase().replaceAll('’',"'")
  .replace(/\b(was|were|did)n't\b/gu,'$1 not').split(' ');
 const time=pastTimes.find(([,en])=>words.join(' ').endsWith(' '+en));
 if(time)words.splice(-time[1].split(' ').length);
 const question=['did','was','were','has','have'].includes(words[0]);
 const front=question&&words.shift();
 const actor=englishPerson(words.splice(0,['my','the'].includes(words[0])?2:1).join(' '),body,true);
 if(!actor)return;
 const aux=front||(['did','was','were','have','has'].includes(words[0])&&words.shift());
 const negative=words[0]==='not'&&words.shift();
 const already=words[0]==='already'&&words.shift();
 const verb=words.join(' '),p=actor.p;
 if(!verb||negative&&!aux||already&&(negative||time))return;
 const table=actions(p).en;
 let event;
 if(already){
  if(aux!==(p===2?'has':'have'))return;
  event=[...table.values()].find(row=>perfect(row)===verb);
 }else if(aux==='was'||aux==='were'){
  if(aux!==(p===0||p===2?'was':'were'))return;
  event=table.get('be '+verb);
  if(event?.stem!=='gecik')return;
 }else{
  if(aux&&aux!=='did'||!time&&!/^t(?:ake|ook) the exam$/u.test(verb))return;
  event=aux?table.get(verb):[...table.values()].find(row=>row.past?.toLowerCase()===verb);
  if(event?.verb.startsWith('be '))return;
 }
 if(!event)return;
 const {stem,object}=event;
 const ending=already?reported(stem,p):forms(stem,'past',p,!!negative);
 const speaker=actor.az==='o'&&(time||object||already)?'o,':actor.az;
 return initial(join(speaker,time?.[0],already&&'artıq',object,ending),'az')+(end||(question?'?':''));
}
function fromAz(body,end){
 const words=body.replace(/^([Oo]), /u,'$1 ').split(' ');
 const takeTime=()=>{
  const key=azKey(words.join(' '));
  const time=pastTimes.find(([az])=>key.startsWith(azKey(az)+' '));
  if(time)words.splice(0,time[0].split(' ').length);
  return time;
 };
 const first=takeTime();
 const subject=azPerson(words[0]);
 if(subject)words.shift();
 const time=first||takeTime();
 const already=!time&&azKey(words[0]||'')==='artiq'&&words.shift();
 const ending=azKey(words.pop()||'');
 if(!ending)return;
 const key=azKey(words.join(' ')),results=[];
 const persons=subject?[subject.p]:[0,1,2,3,4,5];
 if(subject?.p===5&&subject!==people[5])persons.push(2);
 for(const p of persons){
  const actor=subject||people[p],who=actor.subject;
  const events=actions(p).az.get(key);
  if(!events)continue;
  for(const event of events.values()){
   const {stem,verb,object,past}=event;
   const delay=stem==='gecik';
   if(!time&&!already&&!delay&&!object.startsWith('imtahan'))continue;
   function accept(form,neg){
    const suffix='m'+verbs.harmony(form).I;
    const particle=ending===azKey(form+suffix);
    if(!particle&&ending!==azKey(form))return;
    const ask=particle||end.includes('?');
    let aux,predicate;
    if(already){
     aux=have(actor);
     const part=perfect(event);
     if(!part)return;
     predicate='already '+part;
    }else if(delay){
     aux=was(actor);predicate=verb.slice(3);
    }else{
     if(verb.startsWith('be '))return;
     aux=ask||neg?'did':'';
     predicate=aux?verb:past;
     if(!predicate)return;
    }
    const en=join(ask&&aux,who,!ask&&aux,neg&&'not',predicate,time?.[1]);
    const az=join(first?.[0],subject?.az,!first&&time?.[0],already&&'artıq',object,form+(particle?suffix:''));
    results.push({az:initial(az,'az')+end,en:initial(en,'en')+(end||(ask?'?':''))});
   }
   if(already){
    for(const form of new Set([reported(stem,p),forms(stem,'perfect',p)]))accept(form,false);
   }else for(const negative of [false,true])accept(forms(stem,'past',p,negative),negative);
  }
 }
 if(results.length===1)return results[0];
}
export function completedEvent(body,lang,end){
 if(!body||body.length>105||/[^\p{L} ,’'-]/u.test(body))return;
 if(lang==='en'){
  if(!/\b(?:yesterday|last|already|late|exam)\b/iu.test(body))return;
  const az=fromEnglish(body,end);
  if(az)return {az,en:body+end,completeClause:true};
 }else{
  if(!/(?:^| )(?:dunen |kecen |oten |artiq |gecik|imtahan)/u.test(azKey(body)))return;
  const read=fromAz(body,end);
  if(read)return {...read,completeClause:true};
 }
}
