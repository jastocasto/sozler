import {chatPlan} from './chat-plans.js?v=7c3003a9f473ea36';
import {connectedAction} from './connected-actions.js?v=e242c41d64a85692';
import {saidContent} from './said-content.js?v=bb36de35ac993430';
import {personContrast} from './contrast-readings.js?v=e6ae7b8c6f7b4e29';
import {rescheduled} from './clock-readings.js?v=8e222b5bd698832b';
import {sequenceReading} from './sequence.js?v=cab3122f2e4a2123';
import {caseMeaning} from './case-meanings.js?v=fc5160dfabdd336f';
import {caseQuestion} from './case-questions.js?v=2f4744c2403a1eca';
import {objectClause} from './object-clauses.js?v=d8ea0aa3b31d72a2';
import {modality} from './modality.js?v=d11257caad1d54e4';
import {completedEvent} from './completed.js?v=c5d54a1de2de5ac7';
import {indirect} from './indirect.js?v=eb97794b82b58840';
import {loanReading,moneyReading,quantityContrast} from './money-readings.js?v=4cd1bcb163975e50';
import {azPerson} from './participants.js?v=dd800adc464fede5';
import {permissionReading} from './permissions.js?v=cc2f0545891bd84e';
import {desireReading,requestReading} from './requests.js?v=e3209c20cefb047f';
import {matchResult} from './match-results.js?v=8b74100ec53374ec';
import {hypothetical} from './hypotheticals.js?v=45d7452c751bda98';
import {reasonReading} from './reasons.js?v=1a0b89429f18e9b3';
import {ongoing} from './ongoing.js?v=9e640c5ab63426be';
import {groupReading,groupForms} from './group-readings.js?v=e81111d8aa6bc7a0';
import {worthReading,worthForms} from './worth-readings.js?v=bde3b4ba96649f8b';
import {concession,concessionForms} from './concessions.js?v=6c4227c7f976bea2';
// Match complete constructions only. Folding is for recognition of a whole
// pattern, never an instruction to respell isolated words, names or URLs.
import {usage,correctedCase} from './usage.js?v=f7897b23d56092d4';
import {predicateReading} from './predicates.js?v=bf36214761f4b6d9';
import {locationReading} from './location-readings.js?v=587a3d9c6c058ab9';
const {azKey}=globalThis.SozReadingMatches;
const cap = (s,lang) => s[0].toLocaleUpperCase(lang)+s.slice(1);
const people = [
 ['mən','I','am','was','edirəm','etdim','etmirəm','etmədim','gəlirəm','gedirəm'],
 ['sən','you','are','were','edirsən','etdin','etmirsən','etmədin','gəlirsən','gedirsən'],
 ['o','they','are','were','edir','etdi','etmir','etmədi','gəlir','gedir'],
 ['biz','we','are','were','edirik','etdik','etmirik','etmədik','gəlirik','gedirik'],
 ['siz','you','are','were','edirsiniz','etdiniz','etmirsiniz','etmədiniz','gəlirsiniz','gedirsiniz'],
 ['onlar','they','are','were','edirlər','etdilər','etmirlər','etmədilər','gəlirlər','gedirlər']
];
const objects = [
 ['mənimlə','me'],['səninlə','you'],['onunla','them'],['bizimlə','us'],['sizinlə','you'],['onlarla','them'],
 ['komandamla','my team'],['komandamızla','our team'],['qızımla','my daughter'],['oğlumla','my son'],
 ['dostumla','my friend'],['ailəmlə','my family'],['işimlə','my work']
];
const directions = [
 ['məşqə','to practice'],['evə','home'],['işə','to work'],['məktəbə','to school'],['bazara','to the market'],
 ['oyuna','to the game'],['parka','to the park'],['dərsə','to class'],['görüşə','to the meeting']
];
const days = [
 ['bazar günü','on Sunday'],['bazar ertəsi','on Monday'],['çərşənbə axşamı','on Tuesday'],['çərşənbə günü','on Wednesday'],
 ['cümə axşamı','on Thursday'],['cümə günü','on Friday'],['şənbə günü','on Saturday'],['sabah','tomorrow'],['bu gün','today'],['bu axşam','tonight']
];
const findAz=(table,s)=>table.find(([az])=>azKey(az)===s);
const findEn=(table,s)=>table.find(([,en])=>en.toLowerCase()===s);
const azPredicates=new Map();
for(const person of people)for(let slot=4;slot<=9;slot++)azPredicates.set(azKey(person[slot]),{person,slot});
const presentBe={i:'am',you:'are',he:'is',she:'is',we:'are',they:'are'};
const pastBe={i:'was',you:'were',he:'was',she:'was',we:'were',they:'were'};
function azClause(s,question){
 const words=s.split(' '),predicate=azPredicates.get(words.pop());
 if(!predicate)return;
 const {person,slot}=predicate;
 const [az,en,present,past]=person;
 // Agreement lets us recover dropped subjects, without dropping a conflicting
 // explicit pronoun or a proper name that the rule cannot account for.
 const explicit=words[0]===azKey(az);
 if(explicit)words.shift();
 const subject=explicit?az+' ':'';
 const be=slot===5||slot===7?past:present;
 const lead=question?be+' '+en:en+' '+be;
 if(slot<8){
  if(words.pop()!=='fexr')return;
  const emphatic=words.at(-1)==='cox';
  if(emphatic)words.pop();
  const object=findAz(objects,words.join(' '));
  if(!object)return;
  return [subject+object[0]+(emphatic?' çox':'')+' fəxr '+person[slot],
   lead+(slot>=6?' not':'')+(emphatic?' very':'')+' proud of '+object[1]];
 }
 const goal=findAz(directions,words.pop());
 if(!goal)return;
 const when=words.length?findAz(days,words.join(' ')):null;
 if(words.length&&!when)return;
 return [subject+(when?when[0]+' ':'')+goal[0]+' '+person[slot],
  lead+(slot===8?' coming ':' going ')+goal[1]+(when?' '+when[1]:'')];
}
function enClause(s,question){
 s=s.replace(/^(i|you|we|they|he|she)['’](m|re|s) /u, (whole,p,suffix)=>
   ({m:'am',re:'are',s:'is'})[suffix]===presentBe[p]?p+' '+presentBe[p]+' ':whole);
 const words=s.split(' '),first=words.shift(),second=words.shift();
 const [sub,be]=question?[second,first]:[first,second];
 if(!Object.hasOwn(presentBe,sub))return;
 const past=pastBe[sub]===be;
 if(!past&&presentBe[sub]!==be)return;
 const person=people[({i:0,you:1,he:2,she:2,we:3,they:5})[sub]];
 const negative=words[0]==='not';if(negative)words.shift();
 const emphatic=words[0]==='very';if(emphatic)words.shift();
 let body;
 if(words[0]==='proud'&&words[1]==='of'){
  const object=findEn(objects,words.slice(2).join(' '));
  if(!object)return;
  body=object[0]+(emphatic?' çox':'')+' fəxr '+person[4+Number(past)+2*Number(negative)];
 }else{
  if(negative||past||emphatic||!['coming','going'].includes(words[0]))return;
  const slot=words.shift()==='coming'?8:9;
  let rest=words.join(' ');
  const day=days.find(([,en])=>rest.endsWith(' '+en.toLowerCase()));
  if(day)rest=rest.slice(0,-day[1].length-1);
  const goal=findEn(directions,rest);
  if(!goal)return;
  body=(day?day[0]+' ':'')+goal[0]+' '+person[slot];
 }
 return [person[0]+' '+body,s];
}
function presence(s,lang){
 const places=[['orada','there'],['burada','here'],['evdə','at home'],['işdə','at work'],['məşqdə','at practice'],['məktəbdə','at school']];
 const kinds=[['kim var','who is'],['nə var','what is'],['heç kim yoxdur','nobody is'],['heç nə yoxdur','there is nothing']];
 for(const [az,en] of places){
  const place=azKey(az);
  for(const [state,verb] of kinds){
   if(lang==='az'&&s!==place+' '+azKey(state))continue;
   if(lang==='en'&&s!==verb+' '+en)continue;
   return [az+' '+state,verb+' '+en];
  }
 }
}
// Income takes possessive suffixes. The same letters at the end of a
// destination clause have a verb reading instead.
function income(s,lang){
 const amounts=[['gəlirim','my income'],['gəlirin','your income'],['gəlirimiz','our income'],['gəlir','income']];
 const changes=[['artıb','has gone up'],['azalıb','has gone down'],['dəyişməyib','hasn’t changed']];
 for(const [noun,en] of amounts)for(const [change,translation] of changes){
  const az='aylıq '+noun+' '+change;
  const english=en.replace('income','monthly income')+' '+translation;
  if(lang==='az'?s===azKey(az):s.replaceAll("'",'’')===english)return [az,english];
 }
}
function thinking(s,lang){
 const start=lang==='az'?/^mene ele gelir ki,? /u:/^(?:i think|it seems to me)(?: that)? /u;
 if(!start.test(s))return;
 const rest=s.replace(start,'');
 // Only support statements we can translate in full, including both clauses.
 const pair=income(rest,lang)||(lang==='az'?azClause(rest,false):enClause(rest,false));
 if(!pair)return;
 const [az,en]=pair;
 return ['mənə elə gəlir ki, '+az,'I think '+en.replace(/^i /u,'I ')];
}
function emphasis(s,lang){
 for(const [i,person] of people.entries()){
  const [az,en,be]=person;
  for(const [slot,verb] of [[8,'coming'],[9,'leaving']]){
   const stem=slot===8?person[slot]:['çıxıram','çıxırsan','çıxır','çıxırıq','çıxırsınız','çıxırlar'][i];
   const phrase='elə indi '+stem;
   const english=en+' '+be+' '+verb+' right now';
   if(lang==='en'&&s===english.toLowerCase())return [az+' '+phrase,english];
   if(lang==='az'&&s===azKey(phrase))return [phrase,english];
   if(lang==='az'&&s===azKey(az+' '+phrase))return [az+' '+phrase,english];
  }
 }
}
// Accept keyboard substitutions only inside a recognized whole construction.
// Leave ambiguous spellings to the ordinary spelling model. Never export
// this vocabulary to the dictionary as unconditional word substitutions.
const clauseSpellings=new Map();
function spellingTable(forms){
 if(clauseSpellings.has(forms))return clauseSpellings.get(forms);
 const words=new Map();
 for(const phrase of forms())for(const word of phrase.split(' ')){
  const key=azKey(word);
  if(!words.has(key))words.set(key,word);
  else if(words.get(key)!==word)words.set(key,null);
 }
 clauseSpellings.set(forms,words);
 return words;
}
function pairedClause(text,lang){
 if(text.length>190||/[\n\r]/u.test(text))return;
 if(lang==='en'){
  const az=groupReading(text,lang)||concession(text,lang)||worthReading(text,lang);
  if(az)return {az,en:text,completeClause:true};
  return;
 }
 const key=azKey(text);
 const worth=/ (?:deyer|deymez)(?:mi)?[.!?]?$/u.test(key);
 const readers=[];
 if(worth)readers.push([worthReading,worthForms]);
 if(/ (?:da|de|bele),? /u.test(key))readers.push([concession,concessionForms]);
 if(/^(?:yalniz )?(?:bizden|sizden|onlardan) /u.test(key)||
    /^(?:(?:biz(?:im)?|siz(?:in)?|onlar(?:in)?) )?(?:hec bir|hami|her |(?:iki|uc|dord|bes|alti|yeddi|sekkiz|doqquz|on)\p{L}+ )/u.test(key))
  readers.push([groupReading,groupForms]);
 for(const [read,forms] of readers){
  const direct=read(text,lang);
  if(direct)return {az:text,en:direct,completeClause:true};
  const words=spellingTable(forms);
  const corrected=text.replace(/\p{L}+/gu,w=>words.get(azKey(w))||w);
  const en=read(corrected,lang);
  if(en)return {az:cap(corrected,'az'),en,completeClause:true};
 }
}
// A grandparent can echo their own title when answering a child. Do not
// translate a bare “can” as a reply or guess a relative from “yes, dear”.
function familyTurn(body,lang,end){
 const az=lang==='az',key=az?azKey(body):body.toLowerCase();
 // As a complete reply, "Thanks!" is a spoken formula. The noun
 // çoxsağol is still available in the dictionary.
 if(!az&&key==='thanks'&&!end.includes('?'))return {az:'Çox sağ ol'+end,en:'Thanks'+end};
 const turn=az?/^(ay|can),? (nene|baba)(?:,? (.+))?$/u.exec(key):/^(?:hey,? )?(grandma|grandpa)$/u.exec(key);
 if(turn){
  const reply=az&&turn[1]==='can',grandma=az?turn[2]==='nene':turn[1]==='grandma';
  const relative=grandma?'nənə':'baba',kin=grandma?'Grandma':'Grandpa';
  if(!az&&!/[!?]/u.test(end)&&!key.startsWith('hey'))return {az:cap(relative,'az')+end,en:kin+end,word:relative};
  const word=(reply?'can ':'ay ')+relative;
  // Only consume a continuation we understand in full.
  const tails=reply?[
   ['ne olub','nə olub','what’s wrong','?'],['seni esidirem','səni eşidirəm','I hear you','.']
  ]:[
   ['hardasan','hardasan','where are you','?'],['haradasan','haradasan','where are you','?'],
   ['gel bura','gəl bura','come here','!']
  ];
  const tail=tails.find(([key])=>key===turn[3]);
  if(turn[3]&&!tail)return;
  const punctuation=end||tail?.[3]||(reply?'?':'!');
  return {az:(reply?'Can, ':'Ay ')+relative+(tail?', '+tail[1]:'')+punctuation,
   en:(reply?'Yes, sweetheart':kin)+(tail?', '+tail[2]:'')+punctuation,
   word,phrase:word,...(reply||tail?{}:{reply:['Can, '+relative+'?','Yes, sweetheart?']})};
 }
 if(!az&&/^yes,? (?:sweetheart|dear)$/u.test(key))return {az:'Bəli, əzizim'+end,en:cap(body,'en')+end,word:'əziz'};
 if(az?/^bismil{1,2}[ae]h?$/u.test(key):/^(?:in the name of (?:god|allah)|bismillah)$/u.test(key)){
  return {az:'Bismillah'+end,en:'In the name of God'+end,word:'bismillah',phrase:'bismillah'};
 }
 if(az&&/^bismil/u.test(key)){
  const corrected=body.replace(/^bismil{1,2}[aəe]h?(?=[, ])/iu,'Bismillah');
  if(corrected!==body)return usage(corrected,lang,end,azKey);
 }
}
// Only a matched call supplies the family title missing from an English reply.
export function familyDialogue(text,lang){
 const dialog=text.trim().match(/^((?:ay,? +(?:n[əe]n[əe]|baba)|(?:hey,? +)?grand(?:ma|pa)))([!?]?)([ \t]*[—–-][ \t]*|[ \t]*\r?\n[ \t]*|(?<=[!?])[ \t]+|(?:, *| +)(?=(?:can|yes),? ))([^.!?\r\n—]+)([!?]?)$/iu);
 if(!dialog)return;
 const call=familyTurn(dialog[1],lang,dialog[2]||'!');
 if(!call?.word.startsWith('ay '))return;
 const relative=call.word.slice(3),response=dialog[4].trim();
 if(lang==='en'&&!/^yes,? (?:dear|sweetheart)$/iu.test(response))return;
 const reply=familyTurn(lang==='en'?'Can, '+relative:response,'az',dialog[5]||'?');
 if(reply?.word!=='can '+relative)return;
 const separator=/\n/u.test(dialog[3])?dialog[3]:' — ';
 return {az:call.az+separator+reply.az,en:call.en+separator+reply.en,sentences:[call,reply]};
}
function singleReading(text,lang,inline=false){
 const raw=text.trim().normalize('NFC');
 const lesson=globalThis.SozLessonLinks.match(raw,lang);
 const pairReading=!lesson&&(ongoing(raw,lang)||hypothetical(raw,lang)||reasonReading(raw,lang)||pairedClause(raw,lang));
 if(pairReading)return pairReading;
 if(raw.length>110)return lesson||globalThis.SozEventReadings.read(raw,lang)||locationReading(raw,lang,inline)||predicateReading(raw,lang);
 if(!raw||/[\r\n]/u.test(raw))return;
 const end=raw.match(/[.!?…]+$/u)?.[0]||'';
 const body=raw.slice(0,raw.length-end.length).replace(/[ \t]+/gu,' ').trim();
 if(!body)return;
 const q=end.includes('?') || (lang==='en'&&/^(?:am|are|is|was|were) /iu.test(body));
 let s=lang==='az'?azKey(body):body.toLowerCase();
 const family=familyTurn(body,lang,end);
 if(family)return family;
 const named=lang==='az'?s==='qizil orda':/^(?:the )?golden horde$/u.test(s);
 if(named)return {az:'Qızıl Orda'+end,en:'The Golden Horde'+end,word:'orda',sense:'historical'};
 if(lang==='az')s=s.replace(/^o, /u,'o ').replace(/^orda /u,'orada ').replace(/^burda /u,'burada ');
 else s=s.replace(/^(who|what)['’]s /u,'$1 is ');
 const statement=q?null:income(s,lang)||thinking(s,lang)||emphasis(s,lang);
 const pair=statement||presence(s,lang)||(lang==='az'?azClause(s,q):enClause(s,q));
 const taught=usage(body,lang,end,azKey);
 if(lesson)return taught?.exercise?{...lesson,...taught}:lesson;
 // Make complete status announcements available to batch translation,
 // selections and linked clauses, even before the device pack is loaded.
 if(!pair&&!taught&&!q){
  const change=rescheduled(raw,lang);
  if(change)return {[lang]:raw,[lang==='az'?'en':'az']:end?change:change.replace(/\.$/u,''),completeClause:true};
 }
 if(!pair)return taught||desireReading(body,lang,end)||caseMeaning(body,lang,end)||caseQuestion(body,lang,end)||loanReading(body,lang,end)||requestReading(body,lang,end)||matchResult(body,lang,end)||globalThis.SozEventReadings.read(raw,lang)||locationReading(raw,lang,inline)||predicateReading(raw,lang)||permissionReading(body,lang,end)||completedEvent(body,lang,end)||modality(body,lang,end)||objectClause(body,lang,end)||chatPlan(body,lang,end);
 const [az,en]=pair;
 const punctuation=end||(q||/^(?:who|what) is /u.test(en)?'?':'');
 const result={az:cap(az.replace(/^o /u,'o, '),'az')+punctuation,en:cap(en,'en')+punctuation};
 if(taught?.exercise)result.exercise=taught.exercise;
 if(az.startsWith('aylıq ')){
  const reply=az.endsWith('artıb')?['Nə qədər artıb?','By how much?']:
   az.endsWith('azalıb')?['Nə qədər azalıb?','How much has it gone down?']:['Nə vaxtdan?','Since when?'];
  return {...result,word:'gəlir',sense:'income',reply};
 }
 if(az.startsWith('mənə elə gəlir ki,'))return {...result,word:'gəlir',sense:'impression',phrase:'mənə elə gəlir',reply:['Mən də elə düşünürəm.','I think so too.']};
 if(az.includes('elə indi '))return {...result,word:'elə',sense:'emphasis',reply:['Yaxşı, gözləyirəm.','Okay, I’ll wait.']};
 if(az==='orada kim var')return {...result,word:'orda',sense:'place',reply:['Heç kim.','Nobody.']};
 if(az.includes('səninlə')&&az.endsWith('fəxr edirəm'))return {...result,word:'fəxr etmək',sense:'pride',reply:['Çox sağ ol, bunu eşitmək mənə xoşdur.','Thanks, that’s good to hear.']};
 if(az.includes('fəxr '))return {...result,word:'fəxr etmək',sense:'pride'};
 if(az.startsWith('orada '))return {...result,word:'orda',sense:'place'};
 if(az.includes('bazar günü'))return {...result,word:'bazar',sense:'sunday',
  also:az.includes('bazara ')?'market':null,reply:['Saat neçədə?', 'What time?']};
 if(az.includes('bazara '))return {...result,word:'bazar',sense:'market'};
 if(az.endsWith('gəlir')&&q)return {...result,word:'gəlir',sense:'motion',reply:['Hə, bir az gec gələcək.','Yes, they’ll be a bit late.']};
 if(az.endsWith('gəlir'))return {...result,word:'gəlir',sense:'motion'};
 return result;
}

// Join two independently understood clauses. Never translate the easy half
// and leave the other half out. Prefer the whole construction, including
// amounts like "5 manats and 30 qapiks", before looking for a conjunction.
const connectors={
 en:/,? (and|but|because|so) /giu,
 az:/,? (v[əe]|amma|lakin|(?:ç|c|ch)[uü]nki|ona g[oö]r[əe] d[əe]) /giu
};
const links=new Map([
 ['and',['və','and']],['ve',['və','and']],['but',['amma','but']],['amma',['amma','but']],
 ['lakin',['lakin','but']],['because',['çünki','because']],['cunki',['çünki','because']],
 ['so',['ona görə də','so']],['ona gore de',['ona görə də','so']]
]);
function statement(body,lang,inline=false){
 const row=singleReading(body,lang,inline);
 if(row){
  if((row.completeClause||row.location||row.recall||row.obligation||row.event)&&
     !/[?!…]$/u.test(row.en)&&!/[?!…]$/u.test(row.az))return row;
  return;
 }
 const paid=moneyReading(body,lang);
 if(paid?.endsWith('.'))return {[lang]:body,[lang==='az'?'en':'az']:paid.slice(0,-1)};
}
function continuation(text,lang){
 const head=text.match(/^\p{L}+/u)?.[0];
 if(!head||head==='I'||azPerson(head)?.subject===head||azPerson(head,'dat')?.dat===head||
    azPerson(head,'abl')?.abl===head)return text;
 return text[0].toLocaleLowerCase(lang)+text.slice(1);
}
function linkedReading(raw,lang){
 if(raw.length>320||/[\r\n"“”«»?;…@#]|\.(?!\d|$)|!(?!$)/u.test(raw))return;
 const end=raw.match(/[.!]$/u)?.[0]||'';
 const body=raw.slice(0,raw.length-end.length).replace(/[ \t]+/gu,' ');
 // "Manats and qapiks" can also occur inside a larger statement.
 const cuts=[...body.matchAll(connectors[lang])].filter(m=>
  !(/ manats?$/iu.test(body.slice(0,m.index))&&/^\d{1,2} (?:qəpik|[gq]apiks?)(?!\p{L})/iu.test(body.slice(m.index+m[0].length))));
 if(cuts.length!==1)return;
 const [cut]=cuts;
 const left=body.slice(0,cut.index),right=body.slice(cut.index+cut[0].length);
 const link=links.get(lang==='az'?azKey(cut[1]):cut[1].toLowerCase());
 if(!link||!left||!right)return;
 const extend=(text,prior)=>personContrast(text,lang)||saidContent(text,lang)||
  connectedAction(text,lang,prior);
 const a=statement(left,lang)||extend(left);
 if(!a)return;
 // After a reversal of a debt, resolve an explicit request to return
 // the money. Avoid treating an unrelated bare verb as a command.
 if(link[0]==='ona görə də'&&/^You owe (me|us), not the other way around$/iu.test(a.en)){
  const pay=lang==='az'?/^(?:pulu )?(mənə|bizə) (?:pulu )?qaytar$/iu.exec(right):
   /^(?:give (me|us) (?:back the money|the money back)|pay (me|us) back)$/iu.exec(right);
  if(pay&&!/^pulu .+ pulu /iu.test(right)){
   const us=/^(?:bizə|us)$/iu.test(pay[1]||pay[2]);
   if(us!==/^You owe us\b/iu.test(a.en))return;
   return {az:a.az+', ona görə də pulu '+(us?'bizə':'mənə')+' qaytar'+end,
    en:a.en+', so give '+(us?'us':'me')+' the money back'+end,completeClause:true};
  }
 }
 let rest=right,shared=false;
 const contact=lang==='az'&&/ zəng /iu.test(' '+left)&&/(?:^| )cavab ver/iu.test(right);
 if(lang==='en'){
  // A finite past verb after "and/but" can share an explicit subject.
  // A bare infinitive may still belong to a request ("to go and wait").
  if(/^(?:lent|borrowed|paid|won|lost|drew|tied|equali[sz]ed|asked|told|sent|called|helped|wrote|replied|answered|signed|did not |didn['’]t )\b/iu.test(right)){
   let actor=left.match(/^(I|you|we|they|he|she) /iu)?.[1];
   if(!actor){
    const name=left.split(' ')[0];
    if(azPerson(name)?.subject===name&&connectedAction(left,lang))actor=name;
   }
   if(!actor||!['və','amma'].includes(link[0]))return;
   rest=actor+' '+right;
   shared=actor;
  }else if(/^(?:ask|tell|lend|borrow|pay|leave|go|wait|come|do|don['’]t) /iu.test(right))return;
 }
 // Keep a sent item available even if the first clause was
 // already recognized as a standalone event. Never guess a noun
 // for a pronoun when the first clause did not mention it.
 let b=statement(rest,lang,true);
 if(!b){
  const prior=a.sent||!/(?:^| )(?:it|onu)(?: |$)/iu.test(rest)?a:connectedAction(left,lang);
  b=extend(rest,prior);
 }
 if(!b)return;
 if(shared&&b.actor&&b.actor.p===2&&b.actor.az!=='o'&&b.actor.az!==shared)return;
 const azJoin=link[0]==='və'?' və ':', '+link[0]+' ';
 const enJoin=(link[1]==='but'||link[1]==='so'?', ':' ')+link[1]+' ';
 let second=b.az;
 if(shared)second=b.actor&&b.actor.az===shared?b.az.slice(shared.length+1):b.az.replace(/^(?:Mən|Sən|Biz|Onlar|O,?) /u,'');
 let after=b.en;
 if(contact)after=after.replace(/\breply(?: to)?\b/u,'answer').replace(/\breplied(?: to)?\b/u,'answered');
 if(lang==='az'&&link[0]==='və'&&!azPerson(right.split(' ')[0])){
  const actor=azPerson(left.split(' ')[0]);
  const finite=connectedAction(right,'az',a);
  if(finite?.implicit&&actor?.p===finite.actor.p){
   const pronoun=finite.actor.subject+' ';
   if(after.toLowerCase().startsWith(pronoun.toLowerCase()))after=after.slice(pronoun.length);
  }
 }
 const az=a.az.replace(/\.$/u,'')+azJoin+(b.location?second:continuation(second,'az'))+end;
 const en=lang==='en'?raw:a.en.replace(/\.$/u,'')+enJoin+continuation(after,'en')+end;
 return {az,en,completeClause:true};
}
export function everyday(text,lang){
 const raw=text.trim().normalize('NFC');
 // A single actor can govern several verbs. Prefer the existing -ıb/-ib
 // chain before attempting to translate two independent clauses.
 return singleReading(raw,lang)||indirect(raw,lang)||saidContent(raw,lang)||personContrast(raw,lang)||quantityContrast(raw,lang)||sequenceReading(raw,lang)||linkedReading(raw,lang);
}

// A sequence of supported sentences should use the same readings as when
// they are entered separately. Keep punctuation with the sentence it closes.
// On any gap, return control to the normal translator with the whole input.
export function readMessage(text,lang){
 const dialog=familyDialogue(text,lang);
 if(dialog)return dialog;
 const whole=everyday(text,lang);
 if(whole)return whole;
 if(!/[.!?…]\s+\S|\S[\r\n]+\S/u.test(text)){
  const corrected=lang==='az'&&correctedCase(text,azKey);
  if(!corrected)return;
  const row=everyday(corrected,lang);
  if(row)return {...row,caseSuggestion:true};
  return;
 }
 const parts=text.trim().split(/([.!?…]+\s+|[\r\n]+)/u);
 const result={az:'',en:'',sentences:[]};
 for(let i=0;i<parts.length;i+=2){
  const separator=parts[i+1]||'',spacing=separator.match(/\s*$/u)[0];
  const row=everyday(parts[i]+separator.trimEnd(),lang);
  if(!row)return;
  result.sentences.push(row);
  result.az+=row.az+spacing;
  result.en+=row.en+spacing;
 }
 return result.sentences.length>1?result:undefined;
}
