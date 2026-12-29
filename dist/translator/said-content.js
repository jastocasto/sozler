// In "dünən dediklərimi bu gün təkrar et", the possessed, plural
// participle names the content. Its speaker, listener and time belong
// together even when English moves that whole group after the main verb.
import {azPerson,englishPerson,people} from './participants.js?v=02e4d7a71b418437';
import {verbs,initial} from './transfer-lexicon.js?v=3198bdf977e6defc';
import {times,pastTime} from './completed.js?v=690798efc00f707d';
const {azKey}=globalThis.SozReadingMatches;
const key=s=>s.replaceAll('İ','i').toLowerCase().replaceAll('’',"'");
const join=(...chunks)=>chunks.filter(Boolean).join(' ');
const earlier=times.filter(pastTime);
const when=[...earlier,['bu gün','today'],['indi','now'],['sabah','tomorrow'],['bu axşam','tonight']];
const messages=[
 ['dediklər','said','told'],['yazdıqlar','wrote','wrote to'],['göndərdiklər','sent','sent'],
 ['göstərdiklər','showed','showed'],['etdiklər','did'],['eşitdiklər','heard'],
 ['oxuduqlar','read'],['gördüklər','saw']
];
const main=[
 ['təkrar et','repeat','repeated'],['təkrarla','repeat','repeated'],
 ['xatırla','remember','remembered'],['unut','forget','forgot'],
 ['başa düş','understand','understood'],['oxu','read','read'],
 ['eşit','hear','heard'],['bəyən','like','liked']
];
const inner=new Map(),outer=new Map();
function content(stem,p){
 const {I}=verbs.harmony(stem);
 return stem+I+(['m','n','n','m'+I+'z','n'+I+'z','n'][p])+I;
}
function build(){
 for(const row of messages)for(let p=0;p<6;p++){
  const k=azKey(content(row[0],p));
  if(!inner.has(k))inner.set(k,[]);
  inner.get(k).push({row,p});
 }
 for(const [stem,base,done] of main){
  const profile={stem,vowelStem:stem==='unut'?'unud':stem==='təkrar et'?'təkrar ed':undefined};
  for(let p=0;p<6;p++)for(const neg of [false,true]){
   for(const kind of ['past','present','future','imperative','want','can']){
    if((kind==='imperative'||kind==='can')&&p!==1&&p!==4||kind==='can'&&neg)continue;
    if(kind==='want'&&base!=='repeat')continue;
    const make=(t,n=neg)=>verbs.make(profile,t,p,n);
    const form=kind==='want'?make('infinitive',false)+' '+verbs.make({stem:'istə'},'present',p,neg):
     kind==='can'?make('converb_a',false)+' '+verbs.make({stem:'bil'},'aorist',p,false):make(kind);
    outer.set(azKey(form),{form,base,done,neg,p,kind});
   }
  }
 }
}
function predicate(data,who,ask,never){
 const {base,done,kind,neg}=data,sub=who.subject,sg=who.p===2&&sub!=='they';
 if(never&&(base!=='forget'||!neg||ask))return;
 if(kind==='imperative')return !ask&&join(never?'never':neg&&"don't",base);
 if(kind==='can')return ask&&join('can',sub,base);
 if(kind==='future'){
  const future=who===people[who.p]?sub+"'ll":sub+' will';
  if(!ask&&never)return join(future,'never',base);
  return ask?join(neg?"won't":'will',sub,base):neg?join(sub,"won't",base):join(future,base);
 }
 if(never)return;
 if(kind==='present'&&base==='repeat'){
  const be=sg?'is':sub==='I'?'am':'are';
  return join(ask&&be,sub,!ask&&be,neg&&'not','repeating');
 }
 const past=kind==='past',v=kind==='want'?'want to '+base:base;
 const aux=(past?'did':sg?'does':'do')+(neg?"n't":'');
 if(ask)return join(aux,sub,v);
 if(neg)return join(sub,aux,v);
 return join(sub,past?done:sg?v.replace(/^\w+/u,w=>w+'s'):v);
}
function takeTime(words,options){
 const row=options.find(([az])=>azKey(words.slice(0,az.split(' ').length).join(' '))===azKey(az));
 if(row)words.splice(0,row[0].split(' ').length);
 return row;
}
function toEnglish(body,end){
 const parts=body.replace(/^([Oo]), /u,'$1 ').split(' ');
 const i=parts.findIndex(w=>inner.has(azKey(w)));
 if(i<0||i===parts.length-1)return;
 const left=parts.slice(0,i),right=parts.slice(i+1);
 const why=azKey(left[0]||'')==='niye'&&left.shift();
 const subject=azPerson(left[0]);
 if(subject)left.shift();
 const owner=azPerson(left[0],'gen');
 if(owner)left.shift();
 const first=takeTime(left,earlier);
 const by=owner||azPerson(left[0],'gen');
 if(by&&!owner)left.shift();
 const to=azPerson(left[0],'dat');
 if(to)left.shift();
 const before=first||takeTime(left,earlier);
 if(left.length)return;
 const today=takeTime(right,when);
 const publicSpeech=azKey(right.slice(0,2).join(' '))==='haminin yaninda'&&right.splice(0,2);
 const never=azKey(right.slice(0,2).join(' '))==='hec vaxt'&&right.splice(0,2);
 const reason=why||azKey(right[0]||'')==='niye'&&right.shift();
 const data=outer.get(azKey(right.join(' ')));
 if(!data||subject&&subject.p!==data.p||data.kind==='imperative'&&subject)return;
 const ask=end==='?'||!!reason;
 if(reason&&end&&end!=='?'||data.kind==='past'&&today?.[1]==='tomorrow')return;
 const op=predicate(data,subject||people[data.p],ask,never);
 if(!op)return;
 const possible=inner.get(azKey(parts[i]));
 // -lərini alone can refer to sən, o or onlar. In a direct appeal
 // to repeat one's own words to me, use the addressee. Otherwise
 // keep an unknown speaker implicit when the recipient is clear.
 const identified=by?.p??(data.p===1&&data.base==='repeat'&&to===people[0]?1:undefined);
 const event=possible.length===1?possible[0]:possible.find(r=>r.p===identified);
 let clause;
 if(!event){
  // Several possible owners, but a known recipient. "What was
  // written to me" preserves the message without inventing a writer.
  const action=possible[0].row[1];
  if(by||!to)return;
  const passive={wrote:'was written to',sent:'was sent to',showed:'was shown to',said:'was said to'}[action];
  if(!passive)return;
  clause=join('what',passive,to.object,before?.[1]);
 }else{
  if(by&&by.p!==event.p)return;
  const speaker=by||people[event.p],verb=event.row[to?2:1];
  if(!verb||to&&speaker.az===to.az)return;
  clause=join('what',speaker.subject,verb,to?.object,before?.[1]);
 }
 let mainText=join(reason&&'why',op,publicSpeech&&'in front of everyone');
 if(today&&data.kind==='past'&&!ask)mainText=today[1]+' '+mainText;
 else mainText=join(mainText,today?.[1]);
 return {en:join(mainText,clause),ask};
}
function toAz(body,end){
 const match=/^(.+) what ((?:(?:my|the) )?\p{L}+) (.+)$/iu.exec(body);
 if(!match)return;
 const owner=englishPerson(key(match[2]),body,true);
 if(!owner)return;
 let innerText=key(match[3]);
 const earlierTime=earlier.find(([,t])=>innerText.endsWith(' '+t));
 if(earlierTime)innerText=innerText.slice(0,-earlierTime[1].length-1);
 const row=messages.find(([,a,b])=>innerText===a||b&&innerText.startsWith(b+' '));
 if(!row)return;
 const to=innerText!==row[1]&&englishPerson(innerText.slice(row[2].length+1),body);
 if(innerText!==row[1]&&(!to||to.az===owner.az))return;
 let text=key(match[1]).replace(/^i will /u,"i'll ").replace(/\bdid not\b/u,"didn't").replace(/\bdo not\b/u,"don't");
 const reason=text.startsWith('why ');
 if(reason)text=text.slice(4);
 const lead=when.find(([,t])=>text.startsWith(t+' '));
 const current=lead||when.find(([,t])=>text.endsWith(' '+t));
 if(lead)text=text.slice(lead[1].length+1);
 else if(current)text=text.slice(0,-current[1].length-1);
 const group=text.endsWith(' in front of everyone');
 if(group)text=text.slice(0,-' in front of everyone'.length);
 const ask=end==='?'||reason;
 if(reason&&end&&end!=='?')return;
 const never=text.includes('never ');
 for(const data of outer.values()){
  if(data.p===2||data.p===4||data.kind==='past'&&current?.[1]==='tomorrow')continue;
  const phrase=predicate(data,people[data.p],ask,never);
  if(!phrase||key(phrase)!==text)continue;
  const explicit=owner.p===1||owner.p===2||owner.p===5||owner!==people[owner.p];
  const az=join(reason&&'niyə',explicit&&owner.gen,earlierTime?.[0],to?.dat,content(row[0],owner.p),
   current?.[0],group&&'hamının yanında',never&&'heç vaxt',data.form);
  return {az,ask};
 }
}
// Xəbər tutmaq has a subject who discovers something. Xəbər vermək
// can have a dative recipient and an entirely unspoken subject.
const newsTimes=[...earlier,['bu gün','today'],['vaxtında','in time'],['vaxtında','on time']];
const newsForms=new Map();
function newsEnglish(body,ask){
 const tokens=body.replace(/^([Oo]), /u,'$1 ').split(' ');
 if(!newsForms.size){
  for(const stem of ['tut','ver'])for(const neg of [false,true])for(let p=0;p<6;p++){
   newsForms.set(azKey(verbs.make({stem},'past',p,neg)),{sending:stem==='ver',p,neg});
  }
 }
 const form=newsForms.get(azKey(tokens.pop()||''));
 if(!form||azKey(tokens.pop()||'')!=='xeber')return;
 const {sending,p,neg}=form;
 let time=takeTime(tokens,newsTimes);
 const from=azPerson(tokens[0]);
 if(from&&from.p!==p)return;
 if(from)tokens.shift();
 const actor=from||people[p];
 const to=sending&&azPerson(tokens[0],'dat');
 if(sending&&(!to||actor.object===to.object))return;
 if(to)tokens.shift();
 time||=takeTime(tokens,newsTimes);
 if(azKey(tokens[0]||'')==='bundan')tokens.shift();
 else if(!['bu barede','bu haqda'].includes(azKey(tokens.splice(0,2).join(' '))))return;
 time||=takeTime(tokens,newsTimes);
 if(tokens.length)return;
 const aux=neg?"didn't":'did';
 const v=sending?'notify':'find out',past=sending?'notified':'found out';
 const action=ask?join(aux,actor.subject,v):join(actor.subject,neg?aux+' '+v:past);
 return join(action,to?.object,'about it',time?.[1]);
}
function newsAz(body,ask){
 const text=key(body).replace(/\bdid not\b/gu,"didn't");
 const time=newsTimes.find(([,en])=>text.endsWith(' '+en));
 const rest=time?text.slice(0,-time[1].length-1):text;
 const match=/^(?:(did|didn't) )?((?:(?:my|the) )?\p{L}+) (?:(didn't) )?(found out|find out|notified|notify)(?: ((?:(?:my|the) )?\p{L}+))? about (?:it|this)$/u.exec(rest);
 if(!match||!!match[1]!==ask||match[1]&&match[3])return;
 const [,aux,sub,neg,v,obj]=match;
 const sending=v.startsWith('notif'),past=v==='found out'||v==='notified';
 if(past===!!(aux||neg)||sending!==!!obj)return;
 const actor=englishPerson(sub,body,true),to=obj&&englishPerson(obj,body);
 if(!actor||sending&&(!to||actor.az===to.az))return;
 const verb=verbs.make({stem:sending?'ver':'tut'},'past',actor.p,!!neg||aux==="didn't");
 return join(actor.az==='o'?'o,':actor.az,to?.dat,'bu barədə',time?.[0],'xəbər',verb);
}
export function saidContent(raw,lang){
 if(raw.length>155||/[^\p{L} ,’'.!?]/u.test(raw))return;
 const end=raw.match(/[.!?]$/u)?.[0]||'',body=raw.slice(0,raw.length-end.length);
 const target=lang==='az'?'en':'az';
 if(lang==='az'?/ x[əe]b[əe]r /iu.test(body):/ about (it|this)\b/iu.test(body)){
  const news=lang==='az'?newsEnglish(body,end==='?'):newsAz(body,end==='?');
  if(news)return {[lang]:raw,[target]:initial(news,target)+end,completeClause:true};
 }
 if(lang==='az'?!/d[ıiuü][qk]l[əea]r/iu.test(raw):!/ what /iu.test(raw))return;
 if(!inner.size)build();
 const reading=lang==='az'?toEnglish(body,end):toAz(body,end);
 if(reading)return {[lang]:raw,[target]:initial(reading[target],target)+(end||(reading.ask?'?':'')),completeClause:true};
}
