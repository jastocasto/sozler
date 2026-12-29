// Indirect reports have two independent subjects. The reporting verb
// identifies the speaker, a dative can identify the listener, and a finite
// ending or a possessed clause identifies the person doing the action.
import {azPerson,englishPerson,people} from './participants.js?v=8f77892a97705807';
import {actions} from './requests.js?v=4ce13265e1024e94';
import {forms} from './concessions.js?v=bac4bf1f0cfecc17';
import {initial,verbs} from './transfer-lexicon.js?v=822326fba0f30bad';

const {azKey}=globalThis.SozReadingMatches;
const join=(...words)=>words.filter(Boolean).join(' ');
const times=[
 ['sabah səhər','tomorrow morning'],['sabah axşam','tomorrow evening'],
 ['dünən axşam','last night'],['bu axşam','tonight'],['bu gün','today'],
 ['dünən','yesterday'],['sabah','tomorrow'],['sonra','later'],['vaxtında','on time'],
 ['indi','now'],['yenə','again'],['yenidən','again']
];
const states=[
 ['hazır','ready'],['evdə','at home'],['işdə','at work'],['məktəbdə','at school'],
 ['burada','here'],['orada','there'],['Bakıda','in Baku'],['məşqdə','at practice'],
 ['xəstə','sick'],['yorğun','tired'],['məşğul','busy'],['haqlı','right'],
 ['xoşbəxt','happy'],['yaxşı','fine']
];
const reports=[
 ['de','say','said','past'],['bil','know','knew','past_continuous'],
 ['düşün','think','thought','past_continuous']
];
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
function enBody(words,original,report,link){
 const actor=enPerson(words,original,true);
 if(!actor)return;
 const {p}=actor,inner=words.join(' ');
 const time=timeEn(inner);
 const clause=time?inner.slice(0,-time[1].length-1):inner;
 const modal=/^(will|would)( not)? (be able to |have to )?(.+)$/u.exec(clause);
 const copula=/^(am|is|are|was|were)( still)?( not)? (.+)$/u.exec(clause);
 const whether=link==='whether',why=link==='why';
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
   if(negative||why)return;
   form=forms(stem,'necessity',2).replace(/d[ıiuü]r$/u,'')+' '+forms('ol','future',p);
  }else form=forms(stem,modal[3]?'ability_future':'future',p,negative);
 }else if(copula){
  const past=['was','were'].includes(copula[1]);
  if(copula[1]!== (past?(p===0||p===2?'was':'were'):(p===0?'am':p===2?'is':'are')))return;
  const state=states.find(([,en])=>en.toLowerCase()===copula[4]);
  if(!state||copula[2]&&(whether||why)||whether&&copula[3])return;
  negative=!!copula[3];
  stem='ol';
  object=state[0];
  if(!whether&&!why){
   form=join(copula[2]&&'hələ',past&&(!report.past||['yesterday','last night'].includes(time?.[1]))?
    join(object,negative&&'deyil',['idim','idin','idi','idik','idiniz','idilər'][p]):
    stateEnding(object,p,negative));
   object='';
  }
 }else{
  if(whether)return;
  negative=clause.startsWith('did not ');
  const table=actions(p).en;
  const action=negative?table.get(clause.slice(8)):[...table.values()].find(r=>r.past?.toLowerCase()===clause);
  if(!action)return;
  ({stem,object}=action);
  form=forms(stem,'past',p,negative);
 }
 if(whether||why){
  if(modal?.[3])return;
  return join(actor.gen,why&&'niyə',time?.[0],object,possessive(stem,p,!!modal,negative,whether));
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
 const link=['that','whether','if','why'].includes(words[0])?words.shift():'that';
 if(link!=='that'&&stem!=='bil')return;
 const clause=enBody(words,body,v,link==='if'?'whether':link);
 if(!clause)return;
 const speaker=who.az==='o'&&(listener||link!=='that')?'o,':who.az;
 const said=main+(aux?'m'+verbs.harmony(main).I:'');
 const az=link==='that'?join(speaker,listener?.dat,said,'ki,',clause):
  join([0,1,3].includes(who.p)?'':speaker,clause,said);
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
    if(stem==='ol')put(possessive(stem,p,false,neg,false),'state',neg);
   }else{
    for(const kind of ['past','future','ability_future'])put(forms(stem,kind,p,neg),kind,neg);
   }
  }
  if(owned){
   put(possessive(stem,p,true,false,true),'whether');
   if(stem==='ol')put(possessive(stem,p,false,false,true),'whetherState');
  }
  endings.set(key,rows);
 }
 return endings.get(key);
}
function azBody(words,owner,v,owned){
 const why=v.stem==='bil'&&!owned&&azKey(words[0]||'')==='niye'&&words.shift();
 const when=times.find(([a])=>azKey(words.join(' ')).startsWith(azKey(a)+' '));
 if(when)words.splice(0,when[0].split(' ').length);
 const still=azKey(words[0]||'')==='hele'&&words.shift();
 const key=azKey(words.join(' '));
 if(!key)return;
 const readings=[];
 function add(actor,form,predicate,link='that'){
  readings.push({en:join(why?'why':link,actor.subject,predicate,when?.[1]),
   az:join(owner&&(owned?owner.gen:owner.az),why&&'niyə',when?.[0],still&&'hələ',form)});
 }
 for(const actor of owner?[owner]:people.slice(0,6)){
  const {p}=actor,third=p===2&&actor.subject!=='they';
  const be=v.past?(p===0||third?'was':'were'):p===0?'am':third?'is':'are';
  const future=v.past?'would':'will';
  for(const [az,en] of states){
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
  const parts=key.split(' ');
  for(const n of [1,2]){
   if(parts.length<n)continue;
   const entries=actions(p).az.get(parts.slice(0,-n).join(' '));
   if(!entries)continue;
   for(const {stem,object,verb,past} of entries.values()){
    const match=inflections(stem,p,owned).get(parts.slice(-n).join(' '));
    if(!match)continue;
    const {form,kind,neg}=match;
    if(kind==='whether'&&v.stem!=='bil')continue;
    const phrase=kind==='past'?(neg?"didn't "+verb:past):
     join(future,neg&&'not',kind==='ability_future'&&'be able to',verb);
    if(phrase)add(actor,join(object,form),phrase,kind==='whether'?'whether':'that');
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
 const v=verbsByEnding.get(azKey(words.pop()));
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
 const nested=azBody(content,owner,v,owned);
 if(!nested)return;
 const speaker=join(now&&'indi',who?.az,listener?.dat);
 return {text:join(now&&'now',main,nested.en),question:v.question,
  az:owned?join(speaker,nested.az,v.az):join(speaker,v.az,'ki,',nested.az)};
}
export function indirect(raw,lang){
 if(raw.length>200||/[^ \t\p{L}'’,-]/u.test(raw.replace(/[.!?]$/u,'')))return;
 const end=raw.match(/[.!?]$/u)?.[0]||'';
 const body=raw.slice(0,raw.length-end.length).replace(/[ \t]+/gu,' ').trim();
 if(!body||!body.includes(' '))return;
 if(lang==='en'&&!/\b(?:say|says|said|tell|tells|told|know|knows|knew|think|thinks|thought) /iu.test(body))return;
 const reading=lang==='en'?fromEnglish(body,end==='?'):fromAz(body,end==='?');
 if(!reading)return;
 const target=lang==='en'?'az':'en';
 return {[lang]:reading.az?initial(reading.az,'az')+end:raw,
  [target]:initial(reading.text,target)+(end||(reading.question?'?':'')),completeClause:true};
}
