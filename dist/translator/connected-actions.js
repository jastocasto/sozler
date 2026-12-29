// Finite past clauses within a longer sentence. Keep a document attached
// to its delivery. "Onu aldım" can mean buying it in other contexts.
import {casePredicates} from './case-questions.js?v=2f4744c2403a1eca';
import {azPerson,englishPerson,people} from './participants.js?v=dd800adc464fede5';
import {times,pastTime} from './completed.js?v=c5d54a1de2de5ac7';
import {forms} from './concessions.js?v=6c4227c7f976bea2';
import {actions} from './requests.js?v=e3209c20cefb047f';
import {english,initial,nounForm} from './transfer-lexicon.js?v=3198bdf977e6defc';
import {objects} from './relative-readings.js?v=0cf8cc1bdfe44e4d';
const {azKey}=globalThis.SozReadingMatches;
const join=(...xs)=>xs.filter(Boolean).join(' ');
const key=s=>s.replaceAll('İ','i').toLowerCase().replaceAll('’',"'");
const periods=[...times.filter(pastTime),['bu gün','today'],['bu səhər','this morning'],
 ['srağagün','the day before yesterday'],['vaxtında','on time'],['vaxtında','in time']];
const itemActions=[
 ['al','receive'],['oxu','read'],['imzala','sign'],['sil','delete'],['aç','open'],['yoxla','check'],['itir','lose']
];
const groups=new Map();
function inventory(p){
 if(groups.has(p))return groups.get(p);
 const az=new Map(),en=new Map(),participles=new Map();
 function add(stem,object,verb,past,extra={}){
  const row={stem,object,verb,past:past||english.principal(verb).past,...extra};
  const label=azKey(join(object,stem));
  if(!az.has(label)||row.sent)az.set(label,row);
  // Enrich an existing reading with the item, keeping the first
  // recipient for ambiguous English "you" (sən, then siz).
  const index=(table,word)=>{
   if(!table.has(word)||row.sent&&!table.get(word).sent)table.set(word,row);
  };
  index(en,row.past);
  index(en,verb);
  const part=english.principal(verb).participle;
  index(participles,part);
 }
 for(const person of people.slice(0,6)){
  if(person.p===p&&![2,5].includes(p))continue;
  add('ver',person.dat+' cavab','answer '+person.object);
  add('ver',person.dat+' xəbər','notify '+person.object);
  add('yaz',person.dat+' mesaj','text '+person.object);
 }
 add('ver','cavab','answer');
 for(const table of actions(p).az.values())for(const row of table.values()){
  if(!row.past||row.verb.startsWith('be ')||row.verb==='forget')continue;
  add(row.stem,row.object,row.verb,row.past);
 }
 for(const [noun,name,shape] of objects){
  if(!['message','letter','document','file','photo','report','ticket','gift'].includes(name))continue;
  const obj=nounForm([noun,null,null,shape],0,'singular','acc');
  for(const [what,label] of [[obj,'the '+name],[noun,'a '+name]]){
   for(const person of [null,...people.slice(0,6)]){
    if(person?.p===p&&![2,5].includes(p))continue;
    add('göndər',join(person?.dat,what),join('send',person?.object,label),null,{sent:name});
   }
   if(['letter','message','document','report'].includes(name))add('oxu',what,'read '+label);
  }
 }
 for(const [stem,verb] of itemActions)add(stem,'onu',verb+' it',null,{needs:verb});
 add('yaz','cavab','reply');
 add('düş','başa','understand');
 add('de','heç nə','say anything','said anything',{negativeOnly:true});
 add('çat','','arrive');
 add('gəl','','arrive');
 add('çıx','evdən','leave home');
 add('tut','xəbər','find out');
 add('unut','','forget');
 // Index the ending once per verb, independently of the number of
 // recipients. Never cache names from a translated message.
 const endings=new Map();
 for(const stem of new Set([...az.values()].map(x=>x.stem))){
  for(const tense of ['past','ability_past','past_perfect','perfect']){
   for(const neg of [false,true]){
    if(tense==='ability_past'&&!neg||tense==='perfect'&&!neg)continue;
    const form=forms(stem,tense,p,neg);
    endings.set(azKey(form),{stem,neg,tense,form});
   }
  }
 }
 const result={az,endings,en,participles};
 groups.set(p,result);
 return result;
}
function coherent(row,prior){
 if(!row.needs)return true;
 if(!prior?.sent||prior.denied)return false;
 if(row.needs==='sign')return prior.sent==='document';
 if(row.needs==='read')return !['photo','gift'].includes(prior.sent);
 return row.needs!=='delete'||prior.sent!=='gift';
}
function hasPerson(row){
 return ['dat','acc','abl'].includes(row.slot)&&row.verb.head!=='be'&&row.word!=='istifadə etmək';
}
function namedObject(subject,words,stem){
 for(const row of casePredicates()){
  if(!hasPerson(row))continue;
  const base=row.profile.stem.split(' '),tail=base.pop();
  if(tail!==stem||base.length!==words.length-1||azKey(words.slice(1).join(' '))!==azKey(base.join(' ')))continue;
  const obj=azPerson(words[0],row.slot);
  if(!obj||obj.az===subject.az||people.slice(0,6).includes(obj))continue;
  const phrase=v=>v.includes('@')?v.replace('@',obj.object):join(v,obj.object);
  return {object:join(obj[row.slot],...base),stem,verb:phrase(row.verb.base),past:phrase(row.verb.past)};
 }
}
// Use the case from the same frame in both directions. Only a known
// participant or an inflectable name can fill the whole object slot.
function enNamedObject(subject,body,text,form){
 for(const row of casePredicates()){
  if(!hasPerson(row))continue;
  const predicate=row.word==='xəbər vermək'?english.principal('notify')[form]:row.verb[form];
  if(!predicate||predicate.includes('@')||!text.startsWith(predicate+' '))continue;
  const obj=englishPerson(text.slice(predicate.length+1),body);
  if(!obj||obj.az===subject.az||people.slice(0,6).includes(obj))continue;
  const base=row.profile.stem.split(' '),stem=base.pop();
  return {object:join(obj[row.slot],...base),stem};
 }
}
function during(time,row){
 return time?.[0]==='vaxtında'&&row.object.endsWith(' xəbər')?'in time':time?.[1];
}
function fromAz(body,prior){
 const words=body.replace(/^([Oo]), /u,'$1 ').split(' ');
 const actor=azPerson(words[0]);
 if(actor)words.shift();
 let time;
 for(let i=0;i<=2&&i<words.length;i++){
  time=periods.find(([az])=>azKey(az)===azKey(words.slice(i,i+az.split(' ').length).join(' ')));
  if(time){words.splice(i,time[0].split(' ').length);break;}
 }
 const who=actor||azPerson(words[0]);
 if(who&&!actor)words.shift();
 const at=words.findIndex(w=>['artiq','hele'].includes(azKey(w)));
 const modifier=at>=0&&azKey(words.splice(at,1)[0]);
 if(modifier==='hele'&&words[at]&&azKey(words[at])==='de')words.splice(at,1);
 const last=words.pop();
 if(!last)return;
 const suffix=words.at(-1)&&/^bilme/iu.test(azKey(last))?words.pop()+' '+last:last;
 const k=azKey(suffix);
 for(const subject of who?[who]:people.slice(0,6)){
  const table=inventory(subject.p),event=table.endings.get(k);
  if(!event)continue;
  const {stem,neg,tense,form}=event;
  const row=table.az.get(azKey(join(...words,stem)))||namedObject(subject,words,stem);
  if(!row||row.negativeOnly&&!neg||!coherent(row,prior)||tense==='perfect'&&!row.needs)continue;
  const azText=join(row.object,form);
  if(tense==='perfect'&&(modifier!=='hele'||time)||modifier==='hele'&&tense!=='perfect')continue;
  if(modifier==='artiq'&&(tense!=='past_perfect'||neg))continue;
  let action;
  if(tense==='past')action=neg?"didn't "+row.verb:row.past;
  if(tense==='ability_past')action="couldn't "+row.verb;
  if(tense==='past_perfect')action=join(neg?"hadn't":'had',modifier&&'already',english.principal(row.verb).participle);
  if(tense==='perfect')action=join(subject.p===2&&subject.subject!=='they'?"hasn't":"haven't",english.principal(row.verb).participle,'yet');
  const az=join(who?.az==='o'?'o,':who?.az,time?.[0],modifier==='artiq'?'artıq':modifier&&'hələ',azText);
  if(tense==='past'&&row.verb==='come'&&time?.[0]==='vaxtında')action=neg?"didn't arrive":'arrived';
  const en=join(subject.subject,action,during(time,row));
  return {en,az,actor:subject,implicit:!who,sent:row.sent,denied:neg};
 }
}
function fromEn(body,prior){
 const words=key(body).replace(/\b(did|could|had|have|has) not /u,"$1n't ").split(' ');
 const size=['my','the'].includes(words[0])?2:1;
 const actor=englishPerson(words.slice(0,size).join(' '),body,true);
 if(!actor)return;
 words.splice(0,size);
 const time=periods.find(([,en])=>words.join(' ').endsWith(' '+en));
 if(time)words.splice(-time[1].split(' ').length);
 const still=words[0]==='still'&&words.shift();
 const aux=["didn't","couldn't","hadn't",'had',"haven't","hasn't"].includes(words[0])&&words.shift();
 const already=aux==='had'&&words[0]==='already'&&words.shift();
 const yet=words.at(-1)==='yet'&&words.pop();
 const perfect=aux==="haven't"||aux==="hasn't";
 if(perfect!==!!(yet||still)||perfect&&(time||(aux==="hasn't")!==(actor.p===2)))return;
 const tense=perfect?'perfect':aux==='had'||aux==="hadn't"?'past_perfect':aux==="couldn't"?'ability_past':'past';
 const neg=!!aux&&aux!=='had',p=actor.p;
 const verb=words.join(' ').replace(/\b(him|her)\b/u,'them');
 const singular=/\b(him|her)\b/u.test(words.join(' '));
 const {participles,en}=inventory(p);
 const part=perfect||tense==='past_perfect';
 let row=part?participles.get(verb):en.get(verb);
 if(perfect&&!row?.needs)return;
 if(row&&!part&&(neg?row.verb:row.past)!==verb)return;
 if(!row)row=enNamedObject(actor,body,verb,part?'participle':neg?'base':'past');
 if(!row||row.negativeOnly&&!neg||!coherent(row,prior))return;
 let object=row.object;
 if(singular)object=object.replace(/^onlara(?= |$)/u,'ona').replace(/^onları(?= |$)/u,'onu');
 else if(/\bthem\b/u.test(verb))object=object.replace(/^ona(?= |$)/u,'onlara').replace(/^onu(?= |$)/u,'onları');
 const text=join(actor.az==='o'?'o,':actor.az,time?.[0],already&&'artıq',object,perfect&&'hələ',still&&'də',forms(row.stem,tense,p,neg));
 return {az:text,en:body,actor,sent:row.sent,denied:neg};
}
// Possessive endings encode the person even without a pronoun.
// Link only complete availability statements, never a fragment.
function availability(body,lang){
 const k=lang==='az'?azKey(body):key(body);
 const match=(a,b)=>lang==='az'?azKey(a)===k:key(b)===k;
 for(const [p,actor] of people.slice(0,6).entries()){
  const time=['vaxtım','vaxtın','vaxtı','vaxtımız','vaxtınız','vaxtları'][p];
  const money=['pulum','pulun','pulu','pulumuz','pulunuz','pulları'][p];
  const sub=actor.subject;
  for(const [az,en] of [[time+' olmadı',"didn't have time"],[time+' yoxdur',"don't have time"],
    [money+' yoxdur',"don't have any money"],[money+' yox idi',"didn't have any money"]]){
   if(match(az,sub+' '+en))return {az,en:sub+' '+en};
   if(az.endsWith('yoxdur')&&match('indi '+az,sub+' '+en+' now'))return {az:'indi '+az,en:sub+' '+en+' now'};
  }
 }
}
export function connectedAction(body,lang,prior){
 if(body.length>120||/[^\p{L} ’',-]/u.test(body))return;
 const row=(lang==='az'?fromAz(body,prior):fromEn(body,prior))||
  (/vaxt|pul|have time|have any money/iu.test(body)&&availability(body,lang));
 if(row)return {...row,az:initial(row.az,'az'),en:initial(row.en,'en'),completeClause:true};
}
