// In "mən sənə yox, sən mənə", the first two participants describe
// the rejected direction. The verb must agree with the second subject.
// The same case on either side of yox can instead contrast two objects.
import {casePredicates} from './case-questions.js?v=22e2e56942e93bca';
import {azPerson,englishPerson,people} from './participants.js?v=02e4d7a71b418437';
import {verbs,english,initial,nounForm} from './transfer-lexicon.js?v=3198bdf977e6defc';
import {objects} from './relative-readings.js?v=0cf8cc1bdfe44e4d';
import {times} from './completed.js?v=690798efc00f707d';
const {azKey}=globalThis.SozReadingMatches;
const join=(...s)=>s.filter(Boolean).join(' ');
const key=s=>s.replaceAll('İ','i').toLowerCase().replaceAll('’',"'");
const statements=new Map();
const additional=[
 ['pul borc ver','lend @ money'],
 ['pul ver','give @ money'],['kitab ver','give @ a book'],
 ['mesaj göndər','send @ a message'],['məktub yaz','write @ a letter'],
 ['nəzərdə tut','mean','acc'],['borclu','owe','dat'],
 ['ver','give # to'],['göndər','send # to'],['göstər','show # to'],['qaytar','return # to']
];
const things=new Map();
const debt=['borcluyam','borclusan','borcludur','borcluyuq','borclusunuz','borcludurlar'];
const permitted=['present','past','past_continuous','past_perfect','future','necessity','imperative'];
const past=t=>['past','past_continuous','past_perfect'].includes(t);
const command=t=>t==='imperative';
const same=(a,b)=>a.az===b.az;
const duplicate=(a,b)=>same(a,b)||a.object===b.object;
const third=a=>a.p===2&&a.subject!=='they';
function phrase(row,tense,who,object,cleft=false){
 const v=row.verb,sg=third(who)||cleft;
 let predicate;
 switch(tense){
  case 'imperative':predicate=v.base;break;
  case 'necessity':predicate='should '+v.base;break;
  case 'past_perfect':predicate='had '+v.participle;break;
  case 'future':predicate='will '+v.base;break;
  case 'past':predicate=v.past;break;
  case 'past_continuous':
   predicate=v.base==='mean'?'meant':(sg||who.p===0?'was ':'were ')+v.ing;break;
  case 'present':
   predicate=row.progressive?(sg?'is ':who.p===0?'am ':'are ')+v.ing:sg?v.third:v.base;
 }
 return predicate.includes('@')?predicate.replace('@',object):predicate+' '+object;
}
function prepare(){
 if(statements.size)return;
 for(const [az,en,shape] of [...objects,['pul','money']]){
  for(const number of en==='money'?['singular']:['singular','plural']){
   const form=nounForm([az,null,null,shape],0,number,'acc');
   things.set(azKey(form),{az:form,en:'the '+en+(number==='plural'?'s':'')});
  }
 }
 const extra=additional.map(([stem,base,slot='dat'])=>({slot,profile:{stem},verb:english.principal(base)}));
 const rows=[...casePredicates(),...extra];
 for(const row of rows){
  if(!['acc','dat','abl'].includes(row.slot)||row.verb.head==='be'||row.word==='istifadə etmək')continue;
  for(const tense of permitted){
   if(tense==='past_continuous'&&!row.progressive&&row.verb.base!=='mean')continue;
   if(row.profile.stem==='borclu'&&tense!=='present')continue;
   if(command(tense)&&!row.progressive&&!row.verb.base.includes('#'))continue;
   for(const p of command(tense)?[1,4]:[0,1,2,3,4,5]){
    const form=row.profile.stem==='borclu'?debt[p]:verbs.make(row.profile,tense,p,false);
    const k=azKey(form);
    if(!statements.has(k))statements.set(k,{row,tense,p,form});
   }
  }
 }
}
function toEnglish(parsed,who,object,other,kind,time){
 const {row,tense,p}=parsed;
 if(who.p!==p||duplicate(who,object)||other&&(duplicate(other,object)||duplicate(other,who)))return;
 if(command(tense)&&kind!=='object')return;
 const cleft=kind==='subject';
 const lead=cleft?join('it',past(tense)?'was':'is',who.object,'who'):!command(tense)&&who.subject;
 const action=phrase(row,tense,who,object.object,cleft);
 const en=join(lead,action,time)+', not '+(other?other.object:'the other way around');
 return en.replace(/^I am /u,"I'm ");
}
function participantPair(left,right,parsed,time){
 const {row:{slot},p,tense}=parsed;
 if(!left.length||!right.length||left.length>2||right.length>2)return;
 const subject=word=>azPerson(word);
 const object=word=>azPerson(word,slot);
 const act=(who,obj,other,kind)=>who&&obj&&(other||kind==='reverse')&&
  toEnglish(parsed,who,obj,other,kind,time);
 if(right.length===2){
  const who=subject(right[0]),obj=object(right[1]);
  if(!who||!obj||command(tense))return;
  if(left.length===2){
   const denied=subject(left[0]),to=object(left[1]);
   if(denied&&to&&same(denied,obj)&&same(to,who))return act(who,obj,null,'reverse');
   return;
  }
  return act(who,obj,subject(left[0]),'subject')||act(who,obj,object(left[0]),'object');
 }
 if(left.length===1)return act(people[p],object(right[0]),object(left[0]),'object');
 if(command(tense))return;
 // "Səni mən yox, müəllim axtarırdı" contrasts the agents. In
 // "mən səni yox, müəllimi axtarırdım" it is the objects that differ.
 return act(subject(right[0]),object(left[0]),subject(left[1]),'subject')||
  act(subject(left[0]),object(right[0]),object(left[1]),'object');
}
function fromAz(body){
 body=body.replace(/^([Oo]), /u,'$1 ');
 // An afterthought can reverse the order of the two chunks.
 const after=/^([^,]+), ([^,]+) (?:yox|deyil)$/iu.exec(body);
 const pair=after?[after[2],after[1]]:body.split(/ (?:yox|deyil),? /iu);
 if(pair.length!==2||pair.some(part=>part.includes(',')))return;
 const left=pair[0].split(' '),right=pair[1].split(' ');
 let time,thing;
 for(const side of [left,right]){
  for(const [az,en] of times){
   const n=az.split(' ').length;
   const at=[0,1].find(i=>azKey(side.slice(i,i+n).join(' '))===azKey(az));
   if(at===undefined)continue;
   if(time)return;
   time=en;side.splice(at,n);break;
  }
  const i=side.findIndex(word=>things.has(azKey(word)));
  if(i>=0){
   if(thing)return;
   thing=things.get(azKey(side.splice(i,1)[0]));
  }
 }
 for(let n=1;n<=3&&n<right.length;n++){
  const data=statements.get(azKey(right.slice(-n).join(' ')));
  if(!data||!!thing!==data.row.verb.base.includes('#'))continue;
  const en=participantPair(left,right.slice(0,-n),data,time);
  if(en)return thing?en.replace('#',thing.en):en;
 }
}
const patterns=new Map();
function patternsFor(who,cleft,imperative){
 const id=[who.p,third(who),cleft,imperative].join('-');
 if(patterns.has(id))return patterns.get(id);
 const map=new Map();
 for(const data of statements.values()){
  if(who.p!==data.p||imperative!==command(data.tense))continue;
  const k=key(phrase(data.row,data.tense,who,'@',cleft));
  if(!map.has(k))map.set(k,data);
 }
 patterns.set(id,map);
 return map;
}
function fromEn(body){
 const parts=body.split(/, (?:but )?not /iu);
 if(parts.length!==2||parts.some(part=>part.includes(',')))return;
 const [main,tail]=parts,reverse=/^the other way (?:a)?round$/iu.test(tail);
 const other=!reverse&&englishPerson(key(tail),tail);
 if(!reverse&&!other)return;
 let rest=main.replace(/^I'm /iu,'I am ').replace(/^(\w+)'re /iu,'$1 are ').replace(/^(\w+)'ll /iu,'$1 will ');
 const focus=/^it (was|is) ((?:(?:my|the) )?\p{L}+) who (.+)$/iu.exec(rest);
 if(focus&&reverse)return;
 const first=/^((?:(?:my|the) )?\p{L}+) (.+)$/iu.exec(rest);
 if(!first)return;
 const subject=focus?englishPerson(key(focus[2]),rest):englishPerson(key(first[1]),rest,true);
 if(!subject&&(focus||reverse))return;
 const who=subject||people[1];
 if(subject)rest=focus?focus[3]:first[2];
 const time=times.find(([,en])=>key(rest).endsWith(' '+en));
 if(time)rest=rest.slice(0,-time[1].length-1);
 const thing=[...things.values()].find(pair=>key(rest).includes(' '+pair.en+' to '));
 if(thing)rest=rest.replace(new RegExp(' '+thing.en+' to ','iu'),' # to ');
 const words=rest.split(' ');
 const table=patternsFor(who,!!focus,!subject);
 for(let i=1;i<words.length;i++){
  const end=i+(/^(?:the|my)$/iu.test(words[i])?2:1);
  const data=table.get(key([...words.slice(0,i),'@',...words.slice(end)].join(' ')));
  if(!data)continue;
  const obj=englishPerson(key(words.slice(i,end).join(' ')),rest);
  if(!obj||duplicate(who,obj)||other&&(duplicate(other,obj)||duplicate(other,who)))continue;
  if(focus&&past(data.tense)!==(key(focus[1])==='was'))continue;
  const slot=data.row.slot;
  const subjectAz=who.az==='o'?'o,':who.az;
  const contrast=reverse?join(obj.az,who[slot],'yox,',who.az,obj[slot]):
   focus?join(obj[slot],other.az,'yox,',who.az):join(subject&&subjectAz,other[slot],'yox,',obj[slot]);
  return join(time?.[0],thing?.az,contrast,data.form);
 }
}
export function personContrast(raw,lang){
 if(raw.length>150||/[?;:"“”«»@\n]/u.test(raw))return;
 if(raw.includes('#')||(lang==='az'?!/ (?:yox|deyil)\b/iu.test(raw):!/, (?:but )?not /iu.test(raw)))return;
 const end=raw.match(/[.!]$/u)?.[0]||'',body=raw.slice(0,raw.length-end.length);
 if(/[.!]/u.test(body))return;
 prepare();
 const target=lang==='az'?'en':'az';
 const result=lang==='az'?fromAz(body):fromEn(body.replaceAll('’',"'"));
 if(result)return {[lang]:raw,[target]:initial(result,target)+end,completeClause:true};
}
