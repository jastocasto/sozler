// The person on -sa/-sə belongs to the first clause. A past main event
// and a future possibility need different readings of -sa da/-sə də.
import {verbs,lower,initial} from './transfer-lexicon.js?v=3198bdf977e6defc';
import {journeyDestinations} from './journeys.js?v=1492aba03007c9d8';

const az=['mən','sən','o','biz','siz','onlar'];
const en=['I','you','they','we','you','they'];
const persons=['i','you','he','we','you','they'];
const time=['vaxtım','vaxtın','vaxtı','vaxtımız','vaxtınız','vaxtları'];
const join=(...words)=>words.filter(Boolean).join(' ');
const forms=(stem,tense,p,negative=false)=>verbs.make({stem,vowelStem:({get:'ged',qayıt:'qayıd',et:'ed'})[stem]},tense,p,negative);

// A state, "yorğun olsam", and a change of state, "yorulsam",
// can describe different obstacles to the same event.
function conditions(p,singular=p===2){
 const was=p===0||singular?'was':'were',is=p===0?'am':singular?'is':'are';
 const finite=(base,s=base+'s')=>singular?s:base;
 return [
  ['','yorul',false,was+' tired',finite('get')+' tired'],
  ['yorğun','ol',false,was+' tired',is+' tired'],
  ['xəstə','ol',false,was+' sick',is+' sick'],
  ['məşğul','ol',false,was+' busy',is+' busy'],
  ['hazır','ol',true,was+' not ready',is+' not ready'],
  ['','gecik',false,was+' late',finite('run')+' late'],
  ['','tələs',false,'hurried',finite('hurry','hurries')],
  ['çox','çalış',false,'tried hard',finite('try','tries')+' hard'],
  ['','istə',true,"didn't want to",(singular?"doesn't":"don't")+' want to'],
  [time[p],'ol',true,"didn't have time",(singular?"doesn't":"don't")+' have time'],
  [time[p]+' az','ol',false,'had little time',finite('have','has')+' little time']
 ];
}

const weather=[
 ['yağış yağsa','it was raining','it rains'],
 ['qar yağsa','it was snowing','it snows'],
 ['hava soyuq olsa','it was cold','it is cold'],
 ['hava pis olsa','the weather was bad','the weather is bad']
];
// The destination is looked up separately, including multi-word locations.
const tasks=[
 ['get','go','went',true],['gəl','come','came',true],
 ['qayıt','return','returned',true],['dön','return','returned',true],
 ['işlə','work','worked'],['oyna','play','played'],['gözlə','wait','waited'],
 ['qal','stay','stayed'],['dincəl','rest','rested'],
 ['et','keep playing','kept playing',false,'oynamağa davam'],
 ['et','keep working','kept working',false,'işləməyə davam'],
 ['et','keep going','kept going',false,'davam'],
 ['et','participate','participated',false,'iştirak'],
];
let tables;
function eventVerb(event,p){
 if(event.obligation){
  // -malı oldum expresses a need that arose, unlike -malı idim
  // (was supposed to). The auxiliary carries the person.
  const form=forms(event.stem,'necessity',2).replace(/d[ıiuü]r$/u,'');
  return form+' '+forms('ol','past',p);
 }
 return forms(event.stem,event.future?'future':'past',p,event.negative);
}
function build(){
 const reasons=new Map(),past=new Map(),possible=new Map();
 function index(body,p,owner,done,maybe,pronouns,neutral){
  const reading={body,p,done,maybe};
  const azReading=neutral?{...reading,done:neutral[3],maybe:neutral[4]}:reading;
  reasons.set(body,azReading);
  if(owner)reasons.set(owner+' '+body,azReading);
  // English singular they takes plural agreement. For input, he and she
  // have their own agreement, while Azerbaijani o has no gender.
  for(const subject of pronouns){
   const entry={...reading,subject};
   past.set(join(subject,done),entry);
   possible.set(join(subject,maybe),entry);
  }
 }
 for(let p=0;p<6;p++){
  const choices=conditions(p),neutral=p===2?conditions(p,false):choices;
  for(const [i,[prefix,stem,neg,done,maybe]] of choices.entries()){
   // In vaxtımız olmasa, the possessor is on vaxt, not on olmaq.
   const owned=prefix.startsWith(time[p]);
   const body=join(prefix,forms(stem,'conditional',owned?2:p,neg));
   const owner=owned?['mənim','sənin','onun','bizim','sizin','onların'][p]:az[p];
   index(body,p,owner,done,maybe,p===4?[]:p===2?['he','she']:[persons[p]],neutral[i]);
  }
 }
 for(const [body,done,maybe] of weather)index(body,-1,'',done,maybe,['']);
 const events=new Map(),predicates=new Map();
 for(const [stem,base,done,travel,object=''] of tasks){
  const variants=[
   {text:done},{text:"didn't "+base,negative:true},
   {text:'will '+base,future:true},{text:"won't "+base,future:true,negative:true},
   {text:'had to '+base,obligation:true}
  ];
  for(const variant of variants){
   const item={stem,travel,object,future:false,negative:false,...variant};
   const {text}=item;
   if(!predicates.has(text))predicates.set(text,item);
   for(let p=0;p<6;p++){
    const word=eventVerb(item,p);
    const entries=events.get(word)||[];
    entries.push({...item,p});events.set(word,entries);
   }
  }
 }
 const toEnglish=new Map(journeyDestinations());
 const toAz=new Map([...toEnglish].map(([key,value])=>[value,key]));
 toAz.set('to training','məşqə');
 return {reasons,past,possible,events,predicates,toEnglish,toAz};
}
function translateAz(left,right,dict){
 const m=/^(.+) (da|də|belə)$/u.exec(left);
 if(!m)return;
 const item=dict.reasons.get(m[1]);
 if(!item||(m[2]!=='belə'&&m[2]!=='d'+verbs.harmony(m[1]).A))return;
 const words=right.split(' ');
 let key=words.pop();
 if(words.length&&/m[əa]l[ıi]$/u.test(words.at(-1)))key=words.pop()+' '+key;
 const entries=dict.events.get(key);
 if(!entries)return;
 const person=az.indexOf(words[0]);
 if(person!==-1)words.shift();
 const still=words[0]==='yenə'&&words[1]==='də';
 if(still)words.splice(0,2);
 const prefix=words.join(' ');
 for(const {stem,travel,object,text,future,p} of entries){
  if(person!==-1&&person!==p)continue;
  // Dönmək without a destination can also mean turning around.
  if(travel){
   if(prefix?!dict.toEnglish.has(prefix):stem==='dön')continue;
  }else if(prefix!==object)continue;
  if(!future&&m[2]==='belə')return;
  if(p!==item.p&&en[item.p]===en[p])return;
  const clause=join(future?'Even if':'Although',en[item.p],future?item.maybe:item.done);
  return clause+', '+join(en[p],still&&'still',text,travel&&dict.toEnglish.get(prefix));
 }
}
function translateEn(left,right,dict){
 const m=/^(even if|even though|although|though) (.+)$/u.exec(left);
 if(!m)return;
 const future=m[1]==='even if',item=(future?dict.possible:dict.past).get(m[2]);
 if(!item)return;
 const match=/^(i|you|he|she|we|they) (still )?(.+)$/u.exec(right);
 if(!match)return;
 const [,speaker,still,rest]=match;
 const p=speaker==='she'?2:persons.indexOf(speaker);
 if(item.p===p&&item.subject!==speaker)return;
 const particle=future?'belə':'d'+verbs.harmony(item.body).A;
 for(const [phrase,event] of dict.predicates){
  if(event.future!==future)continue;
  let target;
  if(event.travel&&rest!==phrase){
   if(!rest.startsWith(phrase+' '))continue;
   target=dict.toAz.get(rest.slice(phrase.length+1));
   if(!target)continue;
  }else if(phrase!==rest)continue;
  const verb=eventVerb(event,p);
  const subject=item.p===p?'':p===2&&(target||event.object||still)?'o,':az[p];
  const after=join(subject,still&&'yenə də',target||event.object,verb);
  return initial(item.body,'az')+' '+particle+', '+after;
 }
}
export function concessionForms(){
 tables??=build();
 return [...tables.reasons.keys(),...tables.events.keys(),...tables.toEnglish.keys(),
  ...tasks.map(t=>t[4]||''),...az,'da də belə yenə'];
}
export function concession(text,lang){
 if(text.length>190||/[?:;"“”\n]/u.test(text))return;
 if(lang==='en'?!/\b(?:although|though|even if) /iu.test(text):!/(?: da| də| belə),? /iu.test(text))return;
 const end=text.match(/[.!]$/u)?.[0]||'';
 let body=lower(text.slice(0,text.length-end.length),lang).replace(/ +/gu,' ');
 if(lang==='en')body=body.replace(/\b(i|you|we|he|she|they)'ll\b/gu,'$1 will')
  .replace(/\bwill not\b/gu,"won't").replace(/\bdid not\b/gu,"didn't")
  .replace(/\b(are|is|was|were)n't\b/gu,'$1 not').replace(/\bi'm\b/gu,'i am')
  .replace(/\b(you|we|they)'re\b/gu,'$1 are')
  .replace(/\b(had to|will|won't|didn't) leave(?=,| even | although |$)/gu,'$1 go');
 // O may be followed by an orthographic comma before a noun.
 if(lang==='az')body=body.replace(/(^|, )o, (?=\p{L})/gu,'$1o ');
 // A speaker can put the concession last in English. In chat the
 // Azerbaijani comma is sometimes missing. Require both complete clauses.
 if(lang==='en'){
  const trailing=/^([^,]+?),? ((?:even if|even though|although|though) [^,]+)$/u.exec(body);
  if(trailing&&!/^(?:even if|even though|although|though) /u.test(body))body=trailing[2]+', '+trailing[1];
 }else if(!body.includes(',')){
  body=body.replace(/ (da|də|belə) /u,' $1, ');
 }
 const halves=body.split(/, */u);
 if(halves.length!==2)return;
 tables??=build();
 const result=(lang==='az'?translateAz:translateEn)(...halves,tables);
 return result?result+end:undefined;
}

// Share the same events, personal forms and states with causal clauses.
export {conditions,forms,tasks};
