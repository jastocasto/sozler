import {embeddedCaseAz,embeddedCaseEn} from './case-questions.js?v=22e2e56942e93bca';
// Indirect reports have two independent subjects. The reporting verb
// identifies the speaker, a dative can identify the listener, and a finite
// ending or a possessed clause identifies the person doing the action.
import {azPerson,englishPerson,people} from './participants.js?v=02e4d7a71b418437';
import {actions} from './requests.js?v=0b2579589d294af1';
import {forms} from './concessions.js?v=6c4227c7f976bea2';
import {times,pastTime,perfect} from './completed.js?v=690798efc00f707d';
import {initial,verbs} from './transfer-lexicon.js?v=3198bdf977e6defc';

const {azKey}=globalThis.SozReadingMatches;
const join=(...words)=>words.filter(Boolean).join(' ');
const states=[
 ['hazır','ready'],['evdə','at home'],['işdə','at work'],['məktəbdə','at school'],
 ['burada','here'],['orada','there'],['Bakıda','in Baku'],['məşqdə','at practice'],
 ['xəstə','sick'],['yorğun','tired'],['məşğul','busy'],['haqlı','right'],
 ['xoşbəxt','happy'],['yaxşı','fine']
];
const reports=[
 ['de','say','said','past'],['bil','know','knew','past_continuous'],
 ['düşün','think','thought','past_continuous'],['başa düş','understand','understood','past'],
 ['anla','understand','understood','past'],['xatırla','remember','remembered','past']
];
const understands=stem=>stem==='başa düş'||stem==='anla';
const takesQuestion=stem=>stem==='bil'||stem==='xatırla'||understands(stem);
const verbsByEnding=new Map();
for(const [stem,,,past] of reports){
 for(let p=0;p<6;p++)for(const tense of ['present',past])for(const neg of [false,true]){
  const az=forms(stem,tense,p,neg);
  const item={stem,p,neg,past:tense===past,az};
  verbsByEnding.set(azKey(az),item);
  const question=az+'m'+verbs.harmony(az).I;
  verbsByEnding.set(azKey(question),{...item,az:question,question:true});
 }
}
function reportingVerb(who,listener,v,question){
 const {stem,neg,past}=v;
 if(listener&&stem!=='de')return;
 const [,base,done]=reports.find(([s])=>s===stem);
 const verb=listener?'tell':base,actor=who.subject;
 // Azerbaijani o has no grammatical gender. Singular English they still
 // takes plural agreement.
 const singular=who.p===2&&actor!=='they';
 const aux=past?'did':singular?'does':'do';
 const en=question?join(aux,actor,neg&&'not',verb):
  neg?join(actor,aux==='did'?"didn't":aux==='does'?"doesn't":"don't",verb):
  join(actor,past?(listener?'told':done):verb+(singular?'s':''));
 return join(en,listener?.object);
}
function stateEnding(word,p,negative){
 const base=negative?word+' deyil':word;
 const {A,I}=verbs.harmony(base),y=/[aeəıioöuü]$/u.test(base)?'y':'';
 return base+[y+A+'m','s'+A+'n',negative?'':'d'+I+'r',y+I+(A==='a'?'q':'k'),'s'+I+'n'+I+'z',negative?'l'+A+'r':'d'+I+'rl'+A+'r'][p];
}
function possessive(stem,p,future,neg,whether){
 const base=forms(stem,future?'possessive_future':'possessive_past',p,neg||whether);
 return (whether?forms(stem,'converb_ip',p)+'-':'')+base+(/[aeəıioöuü]$/u.test(base)?'n':'')+verbs.harmony(base).I;
}
function englishKey(s){
 return s.replaceAll('İ','i').toLowerCase().replaceAll('’',"'")
  .replace(/\bwon't\b/gu,'will not').replace(/\b(did|do|does|would|is|are|was|were)n't\b/gu,'$1 not')
  .replace(/\b(i|you|he|she|we|they)'ll\b/gu,'$1 will').replace(/\b(i|you|he|she|we|they)'d\b/gu,'$1 would')
  .replace(/\b(we|they|you)'re\b/gu,'$1 are').replace(/\b(he|she)'s\b/gu,'$1 is').replace(/\bi'm\b/gu,'i am');
}
function enPerson(words,original,subject){
 const key=words.splice(0,['the','my'].includes(words[0])?2:1).join(' ');
 return englishPerson(key,original,subject);
}
const timeEn=text=>times.find(([,t])=>text.endsWith(' '+t));
const questionWords=[['nə vaxt','when'],['niyə','why'],['harada','where'],['hara','where'],
 ['nə zaman','when'],['nə üçün','why'],['haçan','when']];
const placeActions=[
 ['go','went','get','hara'],['come','came','gəl','hara'],
 ['stay','stayed','qal','harada'],['work','worked','işlə','harada']
];
// The question word is itself the object. Keep its case with the
// verb, e.g. kimə zəng etmək, but kimi dəvət etmək.
const questions=[
 ['kimə zəng','et','who','call','called'],['kimə kömək','et','who','help','helped'],
 ['kimi dəvət','et','who','invite','invited'],['kimi','gör','who','see','saw'],
 ['nə','de','what','say','said'],['nə','yaz','what','write','wrote'],
 ['nə','oxu','what','read','read'],['nə','al','what','buy','bought'],
 ['nə','et','what','do','did'],['nə','gör','what','see','saw']
];
function objectQuestion(link,clause,original,future,report){
 const content=future?future[4]:clause;
 if(future&&(future[2]||future[3]||future[1]==='would'&&!report.past))return;
 if(link==='what'&&content.startsWith(future?'tell ':'told ')){
  const listener=englishPerson(content.slice(5),original);
  if(listener)return [listener.dat+' nə','de'];
  return;
 }
 return questions.find(row=>row[2]===link&&row[future?3:4]===content);
}
function enBody(words,original,report,link){
 const actor=enPerson(words,original,true);
 if(!actor)return;
 const {p}=actor,inner=words.join(' ');
 const time=timeEn(inner);
 const clause=time?inner.slice(0,-time[1].length-1):inner;
 const modal=/^(will|would)( not)? (be able to |have to )?(.+)$/u.exec(clause);
 const copula=/^(am|is|are|was|were)( still)?( not)? (.+)$/u.exec(clause);
 const whether=link==='whether',wh=questionWords.find(([,en])=>en===link)?.[0];
 const singular=p===0||p===2;
 if(link==='what'||link==='who'){
  const event=objectQuestion(link,clause,original,modal,report);
  if(!event||!modal&&clause==='read'&&!pastTime(time))return;
  return join(actor.gen,time?.[0],event[0],possessive(event[1],p,!!modal,false,false));
 }
 if(link==='where'){
  const present=p===0?'am':p===2?'is':'are';
  if(clause===present||clause===(singular?'was':'were')||/^(?:will|would) be$/u.test(clause)){
   if(clause.startsWith('would')&&!report.past)return;
   return join(actor.gen,time?.[0],wh,possessive('ol',p,clause.endsWith(' be'),false,false));
  }
  for(const [base,past,stem,place] of placeActions){
   if(modal&&!modal[2]&&!modal[3]&&modal[4]===base&&(modal[1]==='will'||report.past))
    return join(actor.gen,time?.[0],place,possessive(stem,p,true,false,false));
   if(clause===past)
    return join(actor.gen,time?.[0],place,possessive(stem,p,false,false,false));
  }
  return;
 }
 const completed=/^(had|have|has) already (.+)$/u.exec(clause);
 if(completed){
  if(link!=='that'||time||completed[1]!== (report.past?'had':p===2?'has':'have'))return;
  const event=[...actions(p).en.values()].find(r=>perfect(r)===completed[2]);
  if(!event)return;
  return join(actor.gen,'artıq',event.object,possessive(event.stem,p,false,false,false));
 }
 let object,stem,form,negative=false;
 if(modal){
  if(modal[1]==='would'&&!report.past)return;
  negative=!!modal[2];
  if(whether&&(negative||modal[3]))return;
  const state=states.find(([,en])=>'be '+en.toLowerCase()===modal[4]);
  if(state&&!modal[3]){stem='ol';object=state[0];}
  else{
   const action=actions(p).en.get(modal[4]);
   if(!action)return;
   ({stem,object}=action);
  }
  if(modal[3]==='have to '){
   if(negative||wh)return;
   form=forms(stem,'necessity',2).replace(/d[ıiuü]r$/u,'')+' '+forms('ol','future',p);
  }else form=forms(stem,modal[3]?'ability_future':'future',p,negative);
 }else if(copula){
  const past=['was','were'].includes(copula[1]);
  if(copula[1]!== (past?(p===0||p===2?'was':'were'):(p===0?'am':p===2?'is':'are')))return;
  const state=states.find(([,en])=>en.toLowerCase()===copula[4]);
  if(!state&&past&&!copula[2]&&copula[4].startsWith('late')){
   const event=actions(p).en.get('be '+copula[4]);
   if(event?.stem!=='gecik'||whether&&copula[3])return;
   if(wh||whether)return join(actor.gen,time?.[0],wh,event.object,possessive(event.stem,p,false,!!copula[3],whether));
   return join(actor.az,time?.[0],event.object,forms(event.stem,'past',p,!!copula[3]));
  }
  if(!state||copula[2]&&(whether||wh)||whether&&copula[3])return;
  negative=!!copula[3];
  stem='ol';
  object=state[0];
  if(!whether&&!wh){
   form=join(copula[2]&&'hələ',past&&(!report.past||pastTime(time))?
    join(object,negative&&'deyil',['idim','idin','idi','idik','idiniz','idilər'][p]):
    stateEnding(object,p,negative));
   object='';
  }
 }else{
  negative=clause.startsWith('did not ');
  const table=actions(p).en;
  const action=negative?table.get(clause.slice(8)):clause==='left'?table.get('leave'):
   [...table.values()].find(r=>r.past?.toLowerCase()===clause);
  if(!action||whether&&negative||negative&&action.verb.startsWith('be '))return;
  if(!negative&&action.verb===action.past&&!pastTime(time))return;
  ({stem,object}=action);
  form=forms(stem,'past',p,negative);
 }
 if(whether||wh){
  if(modal?.[3])return;
  return join(actor.gen,time?.[0],wh,object,possessive(stem,p,!!modal,negative,whether));
 }
 const repeated=actor===report.who&&[0,1,3].includes(p);
 return join(!repeated&&(actor.az==='o'&&(time||object||copula)?'o,':actor.az),time?.[0],object,form);
}
function fromEnglish(body,question){
 const words=englishKey(body).split(' ');
 const now=words[0]==='now'&&words.shift();
 const aux=['do','does','did'].includes(words[0])&&words.shift();
 const who=enPerson(words,body,true);
 if(!who||question&&!aux)return;
 const helper=!aux&&['do','does','did'].includes(words[0])&&words.shift();
 const neg=words[0]==='not';
 if(neg)words.shift();
 if(!aux&&neg!==!!helper)return;
 const auxiliary=aux||helper;
 if(auxiliary&&auxiliary!=='did'&&auxiliary!==(who.p===2?'does':'do'))return;
 const verb=words.shift(),tell=/^(tell|tells|told)$/u.test(verb);
 const entry=reports.find(([stem,base,past])=>stem==='de'&&tell||[base,base+'s',past].includes(verb));
 if(!entry)return;
 const [stem,base,done]=entry;
 const past=auxiliary?auxiliary==='did':verb===(tell?'told':done);
 if((auxiliary||!past)&&verb!==(tell?'tell':base)+(!auxiliary&&who.p===2?'s':''))return;
 const saidTo=!tell&&stem==='de'&&words[0]==='to'&&words.shift();
 const to=tell||saidTo,listener=to?enPerson(words,body,false):null;
 if(to&&!listener)return;
 const v={stem,past,who};
 const main=forms(stem,past?entry[3]:'present',who.p,neg);
 const link=['that','whether','if','why','when','where','what','who'].includes(words[0])?words.shift():'that';
 if(link!=='that'&&!takesQuestion(stem))return;
 if(understands(stem)&&!['what','who','why','where','when'].includes(link))return;
 const owned=link!=='that'||/\b(?:had|has|have) already /u.test(words.join(' '));
 const related=(link==='who'||link==='what')&&embeddedCaseEn(words,link,body,v);
 if(stem==='xatırla'&&!related)return;
 const clause=related||enBody(words,body,v,link==='if'?'whether':link);
 if(!clause)return;
 const speaker=who.az==='o'&&(listener||owned)?'o,':who.az;
 const said=main+(aux?'m'+verbs.harmony(main).I:'');
 const az=owned?join([0,1,3].includes(who.p)?'':speaker,listener?.dat,clause,said):
  join(speaker,listener?.dat,said,'ki,',clause);
 return {text:join(now&&'indi',az),question:!!aux};
}

// Build the small set of personal endings for a matched stem only.
// For instance, -əcəyini can be second or third person. Without a
// genitive or another disambiguator we must not pick one by position.
const endings=new Map();
function inflections(stem,p,owned){
 const key=[stem,p,owned].join(':');
 if(!endings.has(key)){
  const rows=new Map();
  function put(form,kind,neg=false){
   const row={form,kind,neg};
   rows.set(azKey(form),row);
   // In speech gələcəyəm commonly contracts to gələcəm. Only read
   // the short ending after generating the full verb for this action.
   if(p===0&&kind.endsWith('future')){
    const short=s=>s.replace(/acağam$/u,'acam').replace(/əcəyəm$/u,'əcəm');
    const variants=[form];
    if(stem==='et'&&kind==='future')variants.push(forms('elə',kind,p,neg));
    for(const s of variants){
     rows.set(azKey(short(s)),row);
     rows.set(azKey(short(s).replace(/([ml])əyə/u,'$1iyə')),row);
    }
   }
  }
  for(const neg of [false,true]){
   if(owned){
    put(possessive(stem,p,true,neg,false),'future',neg);
    put(possessive(stem,p,false,neg,false),stem==='ol'?'state':'past',neg);
   }else{
    for(const kind of ['past','future','ability_future'])put(forms(stem,kind,p,neg),kind,neg);
   }
  }
  if(owned){
   put(possessive(stem,p,true,false,true),'whether');
   put(possessive(stem,p,false,false,true),stem==='ol'?'whetherState':'whetherPast');
  }
  endings.set(key,rows);
 }
 return endings.get(key);
}
function azBody(words,owner,v,owned){
 function takeQuestion(){
  if(!takesQuestion(v.stem))return;
  const match=questionWords.find(([az])=>(owned||az==='niyə')&&azKey(words.join(' ')).startsWith(azKey(az)+' '));
  if(match)words.splice(0,match[0].split(' ').length);
  return match;
 }
 const before=takeQuestion();
 const when=times.find(([a])=>azKey(words.join(' ')).startsWith(azKey(a)+' '));
 if(when)words.splice(0,when[0].split(' ').length);
 const after=!before&&when&&takeQuestion();
 // In "dünən dərsə niyə gəlmədiyimi" the question word follows
 // the destination. Require the full object + verb to match below.
 const delayed=owned&&takesQuestion(v.stem)&&!before&&!after&&words.length>=3&&azKey(words.at(-2))==='niye';
 if(delayed)words.splice(-2,1);
 const wh=before||after||(delayed&&['niyə','why']);
 const already=owned&&!when&&!wh&&azKey(words[0]||'')==='artiq'&&words.shift();
 const still=azKey(words[0]||'')==='hele'&&words.shift();
 const key=azKey(words.join(' '));
 if(!key)return;
 const parts=key.split(' ');
 const objectKey=parts.slice(0,-1).join(' ');
 const objectWh=owned&&takesQuestion(v.stem)&&!wh&&!already&&!still;
 const recipient=objectWh&&words.length===3&&azKey(words[1])==='ne'&&azPerson(words[0],'dat');
 // "Dediyini başa düşmədim" also works without an explicit nə.
 const implied=objectWh&&understands(v.stem)&&!objectKey&&owner;
 const question=recipient?[recipient.dat+' nə','de','what','tell '+recipient.object,'told '+recipient.object]:
  implied?['','de','what','say','said']:objectWh&&questions.find(([az])=>objectKey===azKey(az));
 if(understands(v.stem)&&(!owned||!wh&&!question))return;
 const readings=[];
 function add(actor,form,predicate,link='that'){
  if(wh&&link==='whether')return;
  if(delayed)form=form.replace(/ (\S+)$/u,' niyə $1');
  readings.push({en:join(wh?.[1]||link,actor.subject,predicate,when?.[1]),
   az:join(owner&&(owned?owner.gen:owner.az),before?.[0],when?.[0],after?.[0],already&&'artıq',still&&'hələ',form)});
 }
 // An explicit plural noun can license either ending (uşaqların
 // gəldiyini / gəldiklərini). Never infer a plural person from -diyini.
 const persons=owner?[owner.p]:[0,1,2,3,4,5];
 if(owner?.p===5&&owner!==people[5])persons.push(2);
 for(const p of persons){
  const actor=owner||people[p];
  const third=actor.p===2&&actor.subject!=='they';
  const was=actor.p===0||third?'was':'were';
  const be=pastTime(when)||v.past&&when?.[1]!=='now'?was:actor.p===0?'am':third?'is':'are';
  const future=v.past?'would':'will';
  if(question){
   const [object,stem,link,base,done]=question;
   const action=inflections(stem,p,true).get(parts.at(-1));
   if(!action||action.neg)continue;
   const finished=pastTime(when)||!when&&understands(v.stem)&&v.past;
   const phrase=action.kind==='future'?join(future,base):action.kind==='past'&&finished&&done;
   if(phrase)add(actor,join(object,action.form),phrase,link);
   continue;
  }
  if(wh?.[1]==='where'){
   if(still)continue;
   const place=inflections('ol',p,true).get(key);
   if(wh[0]==='harada'&&(place?.kind==='state'||place?.kind==='future'))
    add(actor,place.form,place.kind==='state'?join(be,place.neg&&'not'):join(future,place.neg&&'not','be'));
   for(const [base,done,stem,location] of placeActions){
    if(location!==wh[0])continue;
    const move=inflections(stem,p,true).get(key);
    if(!move||move.neg)continue;
    if(move.kind==='future')add(actor,move.form,join(future,base));
    if(move.kind==='past'&&pastTime(when))add(actor,move.form,done);
   }
   continue;
  }
  if(!already)for(const [az,en] of states){
   if(!owned)for(const neg of [false,true]){
    const form=stateEnding(az,p,neg);
    if(key===azKey(form))add(actor,form,join(be,still&&'still',neg&&'not',en));
   }
   if(still||!key.startsWith(azKey(az)+' '))continue;
   const match=inflections('ol',p,owned).get(key.slice(az.length+1));
   if(!match||['ability_future','past'].includes(match.kind))continue;
   const whether=match.kind.startsWith('whether');
   if(whether&&v.stem!=='bil')continue;
   const copula=match.kind.toLowerCase().includes('state')?join(be,match.neg&&'not'):join(future,match.neg&&'not','be');
   add(actor,join(az,match.form),join(copula,en),whether?'whether':'that');
  }
  if(still)continue;
  // Preserve a complete complement (e.g. bizə zəng) before trying
  // simple or compound verb endings. Never drop an unmatched modifier.
  for(const n of [1,2]){
   if(parts.length<n)continue;
   const entries=actions(p).az.get(parts.slice(0,-n).join(' '));
   if(!entries)continue;
   for(const action of entries.values()){
    const {stem,object,verb,past}=action;
    const match=inflections(stem,p,owned).get(parts.slice(-n).join(' '));
    if(!match)continue;
    const {form,kind,neg}=match;
    const whether=kind==='whether'||kind==='whetherPast';
    if(whether&&v.stem!=='bil')continue;
    const pastAction=kind==='past'||kind==='whetherPast';
    let phrase;
    if(already){
     const participle=perfect(action);
     if(kind!=='past'||neg||!participle)continue;
     phrase=join(v.past?'had':third?'has':'have','already',participle);
    }else if(pastAction){
     // -dığını can also describe an ongoing or habitual action.
     // Require a completed time, or a delay reported in the past.
     if(owned&&!pastTime(when)&&!(stem==='gecik'&&v.past)&&
        !(understands(v.stem)&&v.past&&!when&&wh?.[1]==='why'))continue;
     if(stem==='gecik')phrase=join(was,neg&&'not',verb.slice(3));
     else if(!verb.startsWith('be '))phrase=neg?"didn't "+verb:verb==='go'&&wh?.[1]==='why'?'left':past;
    }else if(kind==='future'||kind==='ability_future'||kind==='whether'){
     phrase=join(future,neg&&'not',kind==='ability_future'&&'be able to',verb);
    }
    if(phrase)add(actor,join(object,form),phrase,whether?'whether':'that');
   }
  }
 }
 if(readings.length===1)return readings[0];
}
function fromAz(body,question){
 const [head,tail,...extra]=body.replace(/^([Oo]), /u,'$1 ').split(/ ki,? /iu);
 const owned=tail===undefined;
 if(extra.length||!head||!owned&&!tail)return;
 const words=head.split(' ');
 const last=words.pop();
 const prefix=azKey(words.at(-1)||'')==='basa'&&words.pop();
 const v=verbsByEnding.get(azKey(join(prefix,last)));
 if(!v)return;
 const now=azKey(words[0]||'')==='indi'&&!owned&&words.shift();
 const subject=azPerson(words[0]);
 const who=subject?.p===v.p&&(!owned||!azPerson(words[0],'gen')&&!times.some(([a])=>azKey(a)===azKey(words[0])))?subject:null;
 if(who)words.shift();
 // In "mənə kömək edəcəyinizi dediniz", mənə belongs to kömək etmək.
 // Inside a possessed clause accept a separate listener only when the
 // next word explicitly identifies the embedded subject.
 const canListen=owned?!!azPerson(words[1],'gen'):words.length===1;
 const listener=v.stem==='de'&&canListen?azPerson(words[0],'dat'):null;
 if(listener)words.shift();
 if(!owned&&words.length)return;
 const main=reportingVerb(who||people[v.p],listener,v,question||v.question);
 if(!main)return;
 const content=owned?words:tail.replace(/^([Oo]), /u,'$1 ').split(' ');
 const timeFirst=content[0]&&times.some(([a])=>azKey(a)===azKey(content[0]));
 const owner=!timeFirst&&azPerson(content[0],owned?'gen':'az');
 if(owner)content.shift();
 const related=owned&&takesQuestion(v.stem)&&embeddedCaseAz(content,owner,v.past);
 if(v.stem==='xatırla'&&!related)return;
 const nested=related||azBody(content,owner,v,owned);
 if(!nested)return;
 const speaker=join(now&&'indi',who?.az,listener?.dat);
 return {text:join(now&&'now',main,nested.en),question:v.question,
  az:owned?join(speaker,nested.az,v.az):join(speaker,v.az,'ki,',nested.az)};
}
// The caller controls both zəng edib and dedi / soruşdu. The person
// inside the report has separate agreement and can be the listener.
function phoneEn(body){
 const words=englishKey(body).split(' ');
 const who=enPerson(words,body,true);
 if(!who||words.shift()!=='called')return;
 const listener=enPerson(words,body,false);
 if(!listener)return;
 const time=times.find(t=>pastTime(t)&&words.slice(0,t[1].split(' ').length).join(' ')===t[1]);
 if(time)words.splice(0,time[1].split(' ').length);
 if(words.shift()!=='and')return;
 const verb=words.shift(),asked=verb==='asked';
 if(!asked&&verb!=='said'&&verb!=='told')return;
 const links=['why','where','when','if','whether','who','what'];
 // Both "called me and asked..." and "called me and asked me..."
 // are possible. Do not move a different addressee onto the call.
 if(verb==='told'||asked&&!links.includes(words[0])){
  const to=enPerson(words,body,false);
  if(!to||to.az!==listener.az||to.az==='o')return;
 }
 let link='that';
 if(asked){
  link=words.shift();
  if(!links.includes(link))return;
  if(link==='if')link='whether';
 }else if(words[0]==='that')words.shift();
 const v={stem:asked?'bil':'de',past:true,who};
 const related=(link==='who'||link==='what')&&embeddedCaseEn(words,link,body,v);
 const clause=related||enBody(words,body,v,link);
 if(!clause||!asked&&/\b(?:had|have|has) already /u.test(englishKey(body)))return;
 const main=forms(asked?'soruş':'de','past',who.p);
 const actor=[0,1,3].includes(who.p)?'':who.az==='o'?'o,':who.az;
 const prefix=join(actor,time?.[0],listener.dat,'zəng edib');
 return {text:join(prefix,asked?join(clause,main):join(main,'ki,',clause))};
}
function phoneAz(body){
 const tokens=body.replace(/^([Oo]), /u,'$1 ').split(' ');
 const at=tokens.findIndex(w=>azKey(w)==='zeng');
 if(at<1||at>4)return;
 const converb=azKey(tokens[at+1]||'');
 if(converb!=='edib'&&converb!=='vurub')return;
 const to=azPerson(tokens[at-1],'dat');
 if(!to)return;
 const lead=tokens.slice(0,at-1);
 const time=times.find(t=>pastTime(t)&&azKey(lead.slice(-t[0].split(' ').length).join(' '))===azKey(t[0]));
 if(time)lead.splice(-time[0].split(' ').length);
 const speaker=azPerson(lead[0]);
 if(lead.length&&!speaker||lead.length>1)return;
 const content=tokens.slice(at+2);
 const owned=!/^ki,?$/iu.test(content[1]);
 const verb=owned?content.pop():content.shift();
 if(!verb)return;
 if(!owned)content.shift();
 const asked=azKey(verb).startsWith('sorus');
 const stem=asked?'soruş':'de';
 const p=people.slice(0,6).findIndex(a=>azKey(forms(stem,'past',a.p))===azKey(verb));
 if(p<0||speaker&&speaker.p!==p||!content.length)return;
 const who=speaker||people[p];
 const v={stem:asked?'bil':'de',past:true,who};
 const owner=azPerson(content[0],owned?'gen':'az');
 if(owner)content.shift();
 const nested=asked&&owned&&embeddedCaseAz(content,owner,true)||azBody(content,owner,v,owned);
 if(!nested||!asked&&!nested.en.startsWith('that '))return;
 // A future nominalization after soruşdu can ask whether an event
 // will happen even without the repeated gəlib-gəlməyəcəyimi form.
 const clause=asked?nested.en.replace(/^that /u,'whether '):nested.en;
 const tag=owned?join(nested.az,forms(stem,'past',p)):join(forms(stem,'past',p),'ki,',nested.az);
 const az=join(speaker?.az==='o'?'o,':speaker?.az,time?.[0],to.dat,'zəng',converb,tag);
 const text=join(who.subject,'called',to.object,time?.[1],asked?'and asked':'and said',clause);
 return {az,text};
}
// "She said she'd call, but she didn't." The last auxiliary stands
// for the reported action. Require agreement on all three verbs, and
// supply only the part of the predicate needed after amma.
function outcomes(event,p,negative){
 const {stem,object,verb,past}=event;
 const head=stem==='et'?object.replace(/^(?:mənə|məni|sənə|səni|ona|onu|bizə|bizi|sizə|sizi|onlara|onları) /u,''):
  stem==='ver'?object.split(' ').at(-1):'';
 const repeated=join(head,forms(stem,'past',p,!negative));
 const rows=[[repeated,negative?'did':"didn't"]];
 if(head)rows.push([forms(stem,'past',p,!negative),negative?'did':"didn't"]);
 if(object)rows.push([join(object,forms(stem,'past',p,!negative)),negative?past:"didn't "+verb]);
 if(!negative){
  rows.push([join(head,forms(stem,'ability_past',p,true)),"couldn't"],
   [forms('unut','past',p),'forgot'],
   [['vaxtım','vaxtın','vaxtı','vaxtımız','vaxtınız','vaxtları'][p]+' olmadı',"didn't have time"]);
  if(stem==='et'&&head)rows.push([forms(stem,'ability_past',p,true),"couldn't"]);
 }
 return rows;
}
function promised(p){
 const choices=[...actions(p).az.values()].flatMap(group=>[...group.values()]);
 choices.push({object:'kömək',stem:'et',verb:'help',past:'helped'});
 return choices.filter(x=>!x.verb.startsWith('be ')&&x.past&&x.verb!=='forget');
}
function outcomeEn(body){
 const pair=englishKey(body).split(/,? but /u);
 if(pair.length!==2)return;
 const words=pair[0].split(' '),speaker=enPerson(words,body,true);
 if(!speaker)return;
 const had=words[0]==='had'&&words.shift();
 if(words.shift()!=='said')return;
 if(words[0]==='that')words.shift();
 const sub=words.shift(),p=speaker.p;
 if(!['i','you','we','they','he','she'].includes(sub)||words.shift()!=='would')return;
 // Never collapse "he said she would" into one person.
 if(speaker===people[2]&&englishKey(body).split(' ')[0]!==sub)return;
 if(p===2?!['he','she'].includes(sub):sub!==people[p].subject.toLowerCase())return;
 const neg=words[0]==='not';
 if(neg)words.shift();
 if(!pair[1].startsWith(sub+' '))return;
 const result=pair[1].slice(sub.length+1).replace(/^did not\b/u,"didn't").replace(/^could not\b/u,"couldn't");
 const action=words.join(' ');
 const event=actions(p).en.get(action)||promised(p).find(row=>row.verb===action);
 if(!event||!event.past||event.verb.startsWith('be ')||event.verb==='forget')return;
 const follow=outcomes(event,p,neg).find(([,en])=>en===result);
 if(!follow)return;
 return join(speaker.az==='o'?'o,':speaker.az,event.object,possessive(event.stem,p,true,neg,false),
  forms('de',had?'past_perfect':'past',p))+', amma '+follow[0];
}
function outcomeAz(body){
 const pair=body.replace(/^([Oo]), /u,'$1 ').split(/,? (?:amma|lakin) /u);
 if(pair.length!==2)return;
 const words=pair[0].split(' '),report=azKey(words.pop()||'');
 const who=azPerson(words[0]);
 if(who)words.shift();
 const content=azKey(words.join(' ')),follow=azKey(pair[1]);
 for(const speaker of who?[who]:people.slice(0,6)){
  const p=speaker.p;
  const had=azKey(forms('de','past_perfect',p))===report;
  if(!had&&azKey(forms('de','past',p))!==report)continue;
  const pronoun=people[p].subject;
  for(const event of promised(p))for(const negative of [false,true]){
   if(azKey(join(event.object,possessive(event.stem,p,true,negative,false)))!==content)continue;
   for(const [az,en] of outcomes(event,p,negative)){
    if(!en)continue;
    if(follow!==azKey(az))continue;
    return join(speaker.subject,had&&'had','said',pronoun,negative?"wouldn't":'would',event.verb)+', but '+join(pronoun,en);
   }
  }
 }
}
export function indirect(raw,lang){
 if(raw.length>200||/[^ \t\p{L}'’,-]/u.test(raw.replace(/[.!?]$/u,'')))return;
 const end=raw.match(/[.!?]$/u)?.[0]||'';
 const body=raw.slice(0,raw.length-end.length).replace(/[ \t]+/gu,' ').trim();
 if(!body||!body.includes(' '))return;
 if(end!=='?'&&(lang==='en'?/\bsaid .+ but /iu:/ de(?:di|miş)\p{L}*,? (?:amma|lakin) /iu).test(body)){
  const pair=lang==='en'?outcomeEn(body):outcomeAz(body);
  if(pair)return {[lang]:raw,[lang==='en'?'az':'en']:initial(pair,lang==='en'?'az':'en')+end,completeClause:true};
 }
 if(end!=='?'&&(lang==='az'?/ z[əe]ng (?:edib|vurub) /iu.test(body):/ called .+ and (?:said|asked|told) /iu.test(body))){
  const call=lang==='az'?phoneAz(body):phoneEn(body);
  if(call)return {az:initial(call.az||call.text,'az')+end,en:lang==='az'?initial(call.text,'en')+end:raw,completeClause:true};
 }
 if(lang==='en'&&!/\b(?:say|says|said|tell|tells|told|know|knows|knew|remember(?:ed|s)?|think|thinks|thought|understands?|understood) /iu.test(body))return;
 const reading=lang==='en'?fromEnglish(body,end==='?'):fromAz(body,end==='?');
 if(!reading)return;
 const target=lang==='en'?'az':'en';
 return {[lang]:reading.az?initial(reading.az,'az')+end:raw,
  [target]:initial(reading.text,target)+(end||(reading.question?'?':'')),completeClause:true};
}
