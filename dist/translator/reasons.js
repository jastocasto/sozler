// A possessed participle names the actor of the reason. It need not
// be the actor of the main verb. A bare infinitive before üçün
// gets a separate purpose reading.
import '../reading-matches.js?v=5e16978f33ef6149';
import {verbs,initial,lower} from './transfer-lexicon.js?v=eecd3bd398d7ff0c';
import {conditions,forms,tasks} from './concessions.js?v=aa2ab4d012c940b6';
import {journeyDestinations} from './journeys.js?v=1492aba03007c9d8';
const {azKey}=globalThis.SozReadingMatches;
const az=['mən','sən','o','biz','siz','onlar'];
const en=['I','you','they','we','you','they'];
const join=(...words)=>words.filter(Boolean).join(' ');
const subject=s=>s==='he'||s==='she'?2:['i','you','','we','','they'].indexOf(s);
const past=(p,plural=false)=>p===0||p===2&&!plural?'was':'were';
const actors=['mənim','sənin','onun','bizim','sizin','onların'];
const recipients=[
 ['me','məni','mənə',0],['you','səni','sənə',1],['you','sizi','sizə',4],
 ['us','bizi','bizə',3],['them','onları','onlara',5],['him','onu','ona',2]
];
const attention=[
 // stem, object type, Azerbaijani complement, English forms
 ['gör',1,'','see','saw','seeing'],
 ['gözlə',1,'','wait for','waited for','waiting for'],
 ['gözlət',1,'','keep','kept','keeping','waiting'],
 ['et',1,'dəvət','invite','invited','inviting'],
 ['et',1,'narahat','bother','bothered','bothering'],
 ['dinlə',1,'','listen to','listened to','listening to'],
 ['başa düş',1,'','understand','understood','understanding'],
 ['et',2,'kömək','help','helped','helping'],
 ['et',2,'zəng','call','called','calling'],
 ['ver',2,'xəbər','let','let','letting','know'],
 ['ver',2,'cavab','reply to','replied to','replying to'],
 ['yaz',2,'','write to','wrote to','writing to']
];
function* personal(p){
 for(const [noun,acc,dat,index] of recipients){
  if(index===p&&index!==2&&index!==5)continue;
  for(const [stem,k,object,base,done,gerund,tail] of attention){
   const phrase=s=>join(s,noun,tail);
   yield [stem,join(k===1?acc:dat,object),phrase(base),phrase(done),phrase(gerund)];
  }
 }
}
const activities=[
 ['et','məşq','practice','practiced','practicing'],
 ['al','bilet','buy a ticket','bought a ticket','buying a ticket'],
 ['min','taksiyə','take a taxi','took a taxi','taking a taxi'],
 ['al','çörək','buy bread','bought bread','buying bread'],
 ['oxu','kitab','read a book','read a book','reading a book'],
 ['al','kitab','buy a book','bought a book','buying a book'],
 ['öyrən','Azərbaycan dilini','learn Azerbaijani','learned Azerbaijani','learning Azerbaijani'],
 ['gəl','','come','came','coming'],['get','','go','went','going'],
 ['gözlə','','wait','waited','waiting'],['et','kömək','help','helped','helping'],
 ['ver','cavab','reply','replied','replying'],['ver','gec cavab','reply late','replied late','replying late'],
 ['et','zəng','call','called','calling'],['yaz','','write','wrote','writing'],
 ['yaz','gec','write late','wrote late','writing late'],
 ['unut','','forget','forgot','forgetting'],
 ['gör','mesajını','see your message','saw your message','seeing your message'],
 ['gör','mesajınızı','see your message','saw your message','seeing your message'],
 ['oxu','mesajını','read your message','read your message','reading your message'],
 ['al','mesajını','get your message','got your message','getting your message'],
 ['qaldır','telefonu','pick up the phone','picked up the phone','picking up the phone'],
 ['işlə','','work','worked','working'],['et','iştirak','participate','participated','participating'],
 ['qaçır','avtobusu','miss the bus','missed the bus','missing the bus'],
 ['qaçır','qatarı','miss the train','missed the train','missing the train'],
 ['qal','tıxacda','get stuck in traffic','got stuck in traffic','getting stuck in traffic'],
 ['qal','evdə','stay home','stayed home','staying home']
];
const weather=[
 ['yağış','yağ','it was raining','yağış yağırdı'],['qar','yağ','it was snowing','qar yağırdı'],
 ['hava soyuq','ol','it was cold','hava soyuq idi'],['hava pis','ol','the weather was bad','hava pis idi'],
 ['yol bağlı','ol','the road was closed','yol bağlı idi'],['tıxac','ol','there was a traffic jam','tıxac var idi']
];
const nouns=[['yağışa','the rain'],['qara','the snow'],['tıxaca','traffic'],['pis havaya','the bad weather']];
const thanks=[
 ['sağ ol',1],['çox sağ ol',1],['sağ olun',4],['çox sağ olun',4],
 ['təşəkkür edirəm'],['təşəkkür edirik'],['çox təşəkkür edirəm'],['çox təşəkkür edirik'],['təşəkkürlər']
];
const apologies=[['üzr istəyirəm',0],['üzr istəyirik',3],['bağışla'],['bağışlayın'],['məni bağışla',0],['məni bağışlayın',0]];
function setFirst(map,key,value){
 if(!map.has(key))map.set(key,value);
 // Ona / onu can refer to either person. Index both input pronouns and
 // leave the English output gender-neutral when Azerbaijani is the source.
 if(/\bhim\b/u.test(key))map.set(key.replace(/\bhim\b/u,'her'),value);
}
function put(map,key,value){
 const forms=map.get(key)||[];
 forms.push(value);map.set(key,forms);
}
function dative(part,p){
 return part+([2,5].includes(p)?'n':'')+verbs.harmony(part).A;
}
let tables;
function build(){
 const causes=new Map(),reasons=new Map(),gerunds=new Map();
 function index(p,prefix,stem,negative,done,gerund,neutral=done,owned=false){
  const person=owned||p<0?2:p;
  const phrase=join(prefix,forms(stem,'possessive_past',person,negative));
  const item={p,phrase,gerund,done:neutral,owner:owned?actors[p]:az[p],attribute:prefix&&stem==='ol'};
  put(causes,azKey(phrase+' üçün'),{...item,az:phrase+' üçün'});
  const due=dative(phrase,person)+' görə';
  put(causes,azKey(due),{...item,az:due});
  if(p!==4)setFirst(reasons,p+' '+done,item);
  if(gerund)setFirst(gerunds,p+' '+gerund,item);
 }
 const outcomes=new Map(),effects=new Map(),destinations=new Map(journeyDestinations());
 const travelAz=new Map(),travelEn=new Map(),purposes=new Map(),goals=new Map();
 function effect(p,body,done,neutral=done){
  setFirst(outcomes,p+' '+done,body);
  setFirst(effects,azKey(body),{p,body,done:neutral});
 }
 for(let p=0;p<6;p++){
  const statesForPerson=conditions(p),plural=conditions(p,false);
  for(const [i,[prefix,stem,negative,done]] of statesForPerson.entries()){
   const owned=prefix.startsWith('vaxt'),gerund=stem==='gecik'?'being late':'';
   index(p,prefix,stem,negative,done,gerund,plural[i][3],owned);
   if(owned){
    const body=join(prefix,negative?'yox idi':'idi');
    effects.set(azKey(body),{p,body,done,owner:actors[p]});
   }else if(stem==='ol'){
    const body=join(prefix,negative?'deyil':'',['idim','idin','idi','idik','idiniz','idilər'][p]);
    effects.set(azKey(body),{p,body,done:plural[i][3]});
   }else effect(p,join(prefix,forms(stem,'past',p,negative)),done,plural[i][3]);
  }
  for(const [stem,object,base,done,gerund] of [...activities,...personal(p)]){
   // A shared-subject purpose uses an infinitive without an owner.
   if(object&&base!=='get stuck in traffic'){
    for(const negative of [false,true]){
     const infinitive=join(object,forms(stem,'infinitive',p,negative),'üçün');
     const phrase=join(negative?'in order not to':'to',base);
     setFirst(goals,p+' '+phrase,infinitive);
     setFirst(purposes,p+' '+azKey(infinitive),{infinitive,phrase});
    }
   }
   for(const mode of ['past','negative','unable']){
    const unable=mode==='unable',neg=mode!=='past';
    const predicate=unable?forms(stem,'converb_a',p)+' bil':stem;
    const verb=neg?(unable?"couldn't ":"didn't ")+base:done;
    const nominal=neg?(unable?'not being able to '+base:'not '+gerund):gerund;
    index(p,object,predicate,neg,verb,nominal);
    effect(p,join(object,forms(predicate,'past',p,neg)),verb);
   }
  }
  for(const [obj,en]of [['işə','work'],['dərsə','class'],['görüşə','the meeting'],['məşqə','practice'],['məktəbə','school']]){
   effect(p,join(obj,forms('gecik','past',p)),past(p)+' late for '+en,past(p,true)+' late for '+en);
  }
  for(const [stem,base,done,travel,object] of [...tasks,['qayıt','turn back','turned back',false,'geri']]){
   for(const [tense,neg,event] of [
    ['past',false,done],['past',true,"didn't "+base],['ability_past',true,"couldn't "+base],
    ['necessity',false,'had to '+base]
   ]){
    const verb=tense==='necessity'?forms(stem,tense,2).replace(/d[ıiuü]r$/u,'')+' '+forms('ol','past',p):forms(stem,tense,p,neg);
    if(!travel){effect(p,join(object,verb),event);continue;}
    // Keep destinations separate from the verb paradigm. Only expand
    // the one route that occurs in this sentence.
    travelAz.set(azKey(verb),{p,verb,event});
    setFirst(travelEn,p+' '+event,verb);
    effect(p,verb,event);
   }
  }
  effects.set(azKey(forms('get','past',p)),{p,body:forms('get','past',p),done:'left'});
  setFirst(outcomes,p+' left',forms('get','past',p));
  setFirst(outcomes,p+' stayed at home',join('evdə',forms('qal','past',p)));
  if(p!==4)setFirst(reasons,p+' '+past(p)+' stuck in traffic',reasons.get(p+' got stuck in traffic'));
 }
 for(const [prefix,stem,done,body]of weather){
  index(-1,prefix,stem,false,done);
  setFirst(outcomes,'-1 '+done,body);
  effects.set(azKey(body),{p:-1,body,done});
 }
 for(const [a,b]of nouns){
  const item={p:-1,az:a+' görə',done:'of '+b};
  put(causes,azKey(item.az),item);reasons.set('-1 '+item.done,item);
 }
 const routes=[...destinations].map(([az,en])=>({az,en,key:azKey(az)+' '}));
 function effectAz(key){
  if(effects.has(key))return effects.get(key);
  for(const route of routes){
   if(!key.startsWith(route.key))continue;
   const trip=travelAz.get(key.slice(route.key.length));
   if(trip)return {p:trip.p,body:join(route.az,trip.verb),done:join(trip.event,route.en)};
  }
 }
 function effectEn(key){
  if(outcomes.has(key))return outcomes.get(key);
  for(const route of routes){
   if(!key.endsWith(' '+route.en))continue;
   const verb=travelEn.get(key.slice(0,-route.en.length-1));
   if(verb)return join(route.az,verb);
  }
 }
 return {causes,reasons,gerunds,effectEn,effectAz,purposes,goals};
}

function eventReading(s,effectAz){
 const implicit=effectAz(s);
 if(implicit)return implicit;
 const first=s.indexOf(' ');
 if(first<0)return;
 const verb=effectAz(s.slice(first+1));
 if(!verb||verb.p<0)return;
 const who=verb.owner||az[verb.p],comma=who==='o'&&s[first-1]===','?',':'';
 if(azKey(who)+comma!==s.slice(0,first))return;
 return {...verb,body:join(who+comma,verb.body)};
}

function azReading(key,{causes,effectAz,purposes}){
 // Without a comma or də, ona görə may also mean "for that person".
 const so=/^(.+?)(?:, ona gore(?: de)?| ona gore de) (.+)$/u.exec(key);
 const because=!so&&/^(.+?),? cunki (.+)$/u.exec(key);
 if(so||because){
  const [,a,b]=so||because;
  const first=eventReading(a,effectAz),second=eventReading(b,effectAz);
  if(!first||!second||first.p!==second.p&&en[first.p]===en[second.p])return;
  const link=so?'ona görə'+(key.includes('ona gore de ')?' də':''):'çünki';
  return [join(first.body+',',link,second.body),
   join(en[first.p],first.done+(so?',':''),so?'so':'because',en[second.p],second.done)];
 }
 const m=/^(.+? (?:ucun|gore))(,?) (.+)$/u.exec(key);
 if(!m)return;
 const [,left,comma,right]=m;
 let reason=causes.get(left),prefix='';
 if(!reason){
  const first=left.indexOf(' ');
  prefix=left.slice(0,first);
  reason=causes.get(left.slice(first+1))?.filter(item=>(item.owner&&azKey(item.owner)===prefix)||item.owner==='o'&&prefix==='o,');
 }
 if(!reason?.length){
  if(!/m[ae][kq] ucun$/u.test(left))return;
  const trip=effectAz(right);
  if(!trip||!/^(?:came|went|returned|stayed|left|stopped|called|wrote)\b/u.test(trip.done))return;
  const person=az[trip.p],explicit=left.startsWith(azKey(person)+' ');
  const purpose=purposes.get(trip.p+' '+(explicit?left.slice(person.length+1):left));
  if(!purpose)return;
  return [join(explicit&&person,purpose.infinitive+comma,trip.body),join(en[trip.p],trip.done,purpose.phrase)];
 }
 const thank=thanks.find(([s])=>azKey(s)===right.replace(/sagol(u?n)?$/u,'sag ol$1'));
 const apology=apologies.find(([s])=>azKey(s)===right);
 let effect;
 if(thank)reason=reason.filter(x=>x.gerund&&[1,4].includes(x.p)&&(!thank[1]||thank[1]===x.p));
 else if(apology)reason=reason.filter(x=>x.gerund&&[0,3].includes(x.p)&&(apology[1]==null||apology[1]===x.p));
 else{
  effect=eventReading(right,effectAz);
  if(!effect||effect.p<0)return;
 }
 // In gəldiyinə görə both "you" and "he/she" are possible. An
 // explicit subject or the conventional thanks can resolve this.
 if(reason.length!==1)return;
 const {p,owner,az:phrase,done,gerund}=reason[0];
 const head=join(prefix&&(prefix==='o,'?'o,':owner),phrase)+comma;
 if(thank)return [join(head,thank[0]),join(thank[0].startsWith('çox')?'Thank you so much':'Thank you','for',gerund)];
 if(apology)return [join(head,apology[0]),join(p===0?"I'm sorry":"We're sorry",en[p],done)];
 if(p!==effect.p&&en[p]===en[effect.p])return;
 return [join(head,effect.body),join(en[effect.p],effect.done,'because',en[p],done)];
}

function enReading(s,{reasons,effectEn,gerunds,goals}){
 const purpose=/^(i|you|he|she|we|they) ((?:came|went|returned|stayed|left|called|wrote)\b.*?) ((?:in order (?:not )?)?to .+)$/u.exec(s);
 if(purpose&&!s.includes(' because ')){
  const p=subject(purpose[1]);
  // Try splits at each "to", preserving e.g. "went to the shop to buy bread".
  const words=(purpose[2]+' '+purpose[3]).split(' ');
  for(let i=1;i<words.length;i++){
   const task=goals.get(p+' '+words.slice(i).join(' ').replace(/^in order to /u,'to '));
   const event=task&&effectEn(p+' '+words.slice(0,i).join(' '));
   if(event)return join(task,event);
  }
  return;
 }
 const thanks=/^(thank you|thanks)( so much| a lot)? for (.+)$/u.exec(s);
 if(thanks){
  const formal=thanks[1]==='thank you',p=formal?4:1;
  const task=gerunds.get(p+' '+thanks[3]);
  if(!task)return;
  return join(task.phrase,'üçün',thanks[2]?'çox':'',formal?'təşəkkür edirəm':'sağ ol');
 }
 const apology=/^(?:(i am|we are) )?sorry (.+)$|^(i|we) apologi[sz]e (for .+)$/u.exec(s);
 if(apology){
  const p=(apology[1]||apology[3]||'').startsWith('we')?3:0;
  const rest=apology[2]||apology[4];
  let task;
  if(rest.startsWith('for '))task=gerunds.get(p+' '+rest.slice(4));
  else{
   const subject=en[p].toLowerCase()+' ';
   if(!rest.startsWith(subject))return;
   const phrase=rest.slice(subject.length);
   task=reasons.get(p+' '+(/^(?:am|are) late$/u.test(phrase)?past(p)+' late':phrase));
   if(!task?.gerund)return;
  }
  if(task)return join(task.phrase,'üçün',apologies[p===0?0:1][0]);
  return;
 }
 const so=/^([^,]+?),? so ((?:i|you|he|she|we|they) .+)$/u.exec(s);
 const separate=so&&s.includes(', so ');
 if(so)s='because '+so[1]+', '+so[2];
 const leading=/^because ([^,]+), (.+)$/u.exec(s);
 const trailing=!leading&&/^([^,]+?),? because (.+)$/u.exec(s);
 if(!leading&&!trailing)return;
 const [,left,right]=leading||[null,trailing[2],trailing[1]];
 const person=/^(i|you|we|she|he|they) (.+)$/u;
 const actor=person.exec(left),main=person.exec(right);
 if(!main)return;
 const p=actor?subject(actor[1]):-1,other=subject(main[1]);
 if(p===other&&actor[1]!==main[1])return;
 const reason=reasons.get(p+' '+(actor?actor[2]:left)),body=effectEn(other+' '+main[2]);
 if(!reason||!body)return;
 // Keep a separately stated weather or road condition as a sentence
 // with its own tense, as in the course's result clauses.
 if(separate&&p===-1){
  const first=effectEn('-1 '+left);
  if(first)return join(first+', ona görə də',body);
 }
 const different=p!==other&&p!==-1;
 const owner=reason.owner==='o'&&reason.attribute?'o,':reason.owner;
 return join(different&&owner,reason.az||reason.phrase+' üçün',different&&az[other],body);
}

export function reasonReading(text,lang){
 if(text.length>180||/[\n\r;:?"“”]/u.test(text))return;
 const end=text.match(/[.!]$/u)?.[0]||'';
 const body=lower(text.slice(0,text.length-end.length),lang).replace(/[ \t]+/gu,' ').trim();
 let pair;
 if(lang==='az'){
  const key=azKey(body);
  if(!/ (?:gore|ucun|cunki),? /u.test(key))return;
  pair=azReading(key,tables??=build());
 }else{
  if(!/^(?:sorry |thank|because |(?:i|we) apologi[sz]e |(?:i|you|he|she|we|they) (?:came|went|stayed|returned|left|called|wrote) .*?\bto )| sorry | because | so /u.test(body))return;
  const key=body.replace(/\bi'm\b/gu,'i am').replace(/\bwe're\b/gu,'we are')
   .replace(/\b(did|could) not\b/gu,"$1n't");
  const answer=enReading(key,tables??=build());
  if(answer)pair=[answer,body];
 }
 if(!pair)return;
 const az=initial(pair[0],'az')+end,en=lang==='en'?text:initial(pair[1].replace(/\bhim\b/gu,'them'),'en')+end;
 return {az,en,completeClause:true};
}
export {activities,personal,recipients};
