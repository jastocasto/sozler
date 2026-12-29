// In dediklərimi xatırlayırsan? the possessive ending identifies the
// speaker and the finite ending identifies the listener who remembers.
// Keep those two people, the recipient, and the scope of negation separate.
(function(root){
'use strict';
if(root.SozRecallReadings)return;
const {make,harmony}=root.ConjugationEngine||(typeof require==='function'&&require('./conjugation-engine.js'));
const {azKey}=root.SozReadingMatches;
const pronouns=['mən','sən','o','biz','siz','onlar'];
const owners=['mənim','sənin','onun','bizim','sizin','onların'];
const recipients=['mənə','sənə','ona','bizə','sizə','onlara'];
const people=['I','you','they','we','you','they'];
const objects=['me','you','them','us','you','them'];
const join=(...parts)=>parts.filter(Boolean).join(' ');
const cap=(s,lang)=>s[0].toLocaleUpperCase(lang)+s.slice(1);
const enKey=s=>s.toLowerCase().replaceAll('’',"'")
 .replace(/\b(i|you|we|they)'ve\b/gu,'$1 have').replace(/\b(i|you|we|they)'ll\b/gu,'$1 will')
 .replace(/\b(do|did|have) not\b/gu,"$1n't").replace(/\bcannot\b/gu,"can't");
const times=[['dünən','yesterday'],['bu gün','today'],['o gün','that day'],['dünən gecə','last night'],
 ['keçən dəfə','last time'],['keçən həftə','last week'],['bu səhər','this morning']];

const byEnding=new Map(),byOpening=new Map();
function predicate(p,stem,form,neg,statement,question,adverb){
 const v=join(adverb,make({stem},form,p,neg));
 const entry={p,v,statement,question,word:stem==='unut'?'unutmaq':'xatırlamaq'};
 if(!byEnding.has(azKey(v)))byEnding.set(azKey(v),entry);
 for(const [sentence,isQuestion] of [[statement,false],[question,true]]){
  if(!sentence)continue;
  const key=enKey(sentence);
  if(!byOpening.has(key))byOpening.set(key,{...entry,isQuestion});
 }
}
// With no formality cue, use second-person singular for English "you".
// Singular they keeps the unstated gender of an Azerbaijani third person.
function preparePredicates(){
 for(const p of [0,1,3,4,5,2]){
  const who=people[p];
  predicate(p,'xatırla','present',false,who+' remember','do '+who+' remember');
  predicate(p,'xatırla','present',false,who+' still remember','do '+who+' still remember','hələ də');
  predicate(p,'xatırla','present',true,who+" don't remember","don't "+who+' remember');
  predicate(p,'xatırla','ability_present',true,who+" can't remember","can't "+who+' remember');
  predicate(p,'unut','past',false,who+' forgot','did '+who+' forget');
  predicate(p,'unut','past',true,who+" didn't forget","didn't "+who+' forget');
  predicate(p,'unut','perfect',false,who+' have forgotten','have '+who+' forgotten');
  predicate(p,'unut','perfect',true,who+" haven't forgotten","haven't "+who+' forgotten');
  predicate(p,'unut','future',true,who+" won't forget","won't "+who+' forget');
  for(const form of ['future','aorist'])predicate(p,'unut',form,true,who+"'ll never forget",null,'heç vaxt');
 }
 for(const p of [1,4]){
  const v=p===1?'unutma':'unutmayın';
  const command={p,v,statement:"don't forget",word:'unutmaq',command:true};
  byEnding.set(azKey(v),command);
  if(p===1)byOpening.set("don't forget",command);
 }

 // Yadındadır? takes the whole event in the nominative. A finite verb
 // such as xatırlayırsan? takes it in the accusative instead.
 for(const [p,stem] of ['yadımda','yadında','yadında','yadımızda','yadınızda','yadlarında'].entries()){
  if(p===2)continue;
  for(const neg of [false,true]){
   const v=stem+(neg?' deyil':'dır'),aux=neg?"don't":'do',who=people[p];
   const entry={p,v,word:'yadında olmaq',nominal:true,statement:join(who,neg&&aux,'remember'),question:join(aux,who,'remember')};
   byEnding.set(azKey(v),entry);
   if(!neg)byEnding.set(azKey(v.slice(0,-1)),entry); // yadındadı? in conversation
  }
 }
 // With yadımdan çıxıb the event is the subject and the person who
 // forgot is encoded on yad. The verb therefore stays in third person.
 for(const [p,from] of ['yadımdan','yadından','yadından','yadımızdan','yadınızdan','yadlarından'].entries()){
  if(p===2)continue;
  const who=people[p];
  for(const [verb,aux,action] of [
   ['çıxdı','did','forget'],['çıxmadı',"didn't",'forget'],
   ['çıxıb','have','forgotten'],['çıxmayıb',"haven't",'forgotten'],
   ['çıxacaq','will','forget'],['çıxmayacaq',"won't",'forget']
  ]){
   const v=from+' '+verb,question=join(aux,who,action);
   const statement=join(who,aux==='did'?'forgot':aux+' '+action);
   byEnding.set(azKey(v),{p,v,word:'yadından çıxmaq',nominal:true,statement,question});
  }
 }
}
const azEvents=new Map(),enEvents=new Map(),nominatives=new Map();
function indexAz(index,az,en){
 const key=azKey(az);
 if(!index.has(key))index.set(key,{az,en});
 else if(index.get(key)?.en!==en)index.set(key,null);
}
function record(az,en,canonical=az){
 // dediyini can mean either "what you said" or "what they said".
 // Without a disambiguating owner, defer instead of assigning a speaker.
 indexAz(azEvents,az,en);
 const english=enKey(en);
 if(!enEvents.has(english))enEvents.set(english,{az:canonical,en});
}
function event(p,az,en){
 const explicit=owners[p]+' '+az;
 const nominal=az.slice(0,[2,5].includes(p)?-2:-1);
 indexAz(nominatives,nominal,en);
 indexAz(nominatives,owners[p]+' '+nominal,en);
 if(p===2){
  for(const gender of ['he','she']){
   const key=en.replace(/^what they /u,'what '+gender+' ');
   if(!enEvents.has(enKey(key)))enEvents.set(enKey(key),{az:explicit,en:key});
  }
 }
 record(az,en,[1,2,5].includes(p)?explicit:az);
 record(explicit,en);
}
function prepareEvents(){
 for(const p of [0,1,3,4,5,2]){
  for(const [stem,past] of [['de','said'],['et','did'],['gör','saw'],['yaz','wrote'],['oxu','read'],['eşit','heard'],['danış','talked about']]){
   const owned=make({stem},'possessive_past',p,false);
   const acc=owned+([2,5].includes(p)?'n':'')+harmony(owned).I;
   const pl=make({stem},'possessive_past',5,false);
   const things=pl+['mi','ni','ni','mizi','nizi','ni'][p].replaceAll('i',harmony(pl).I);
   const what='what '+people[p]+' '+past;
   const cue=stem==='danış'?'nə barədə':'nə';
   event(p,join(cue,acc),what);
   event(p,things,what);
   if(stem==='danış')event(p,join('nə',acc),what);
   if(stem!=='de')continue;
   for(const r of [0,1,3,4,5,2]){
    if(r===p)continue;
    // One's word given to another person is a promise, not an utterance.
    const promise=join(recipients[r],make({stem:'ver'},'possessive_past',p,false),'söz');
    const meaning='the promise '+people[p]+' made to '+objects[r];
    for(const prefix of ['',owners[p]]){
     const noun=join(prefix,promise);
     indexAz(nominatives,noun,meaning);
     indexAz(azEvents,noun+'ü',meaning);
    }
    if(!enEvents.has(enKey(meaning)))enEvents.set(enKey(meaning),{az:promise+'ü',en:meaning});
    const told='what '+people[p]+' told '+objects[r];
    event(p,join(recipients[r],'nə',acc),told);
    event(p,join(recipients[r],things),told);
   }
  }
 }
 indexAz(nominatives,'baş verənlər','what happened');
 indexAz(nominatives,'nə baş verdiyi','what happened');
 record('baş verənləri','what happened');
 record('nə baş verdiyini','what happened');
 for(const [key,row] of [...enEvents]){
  if(key.includes(' told '))enEvents.set(key.replace(' told ',' said to '),row);
 }

}
function eventIn(text,lang,nominal){
 const az=lang==='az',index=az?(nominal?nominatives:azEvents):enEvents;
 if(index.has(text))return index.get(text);
 for(const [a,b] of times){
  const key=az?azKey(a):b;
  if(az?!text.startsWith(key+' '):!text.endsWith(' '+key))continue;
  const match=index.get(az?text.slice(key.length+1):text.slice(0,-key.length-1));
  if(match)return {az:join(a,match.az),en:join(match.en,b)};
 }
}
function render(row,embedded,q,subject,end){
 if(!embedded||q&&!row.question||subject&&row.command)return;
 const punctuation=end||(q?'?':'');
 return {az:cap(join(subject,embedded.az,row.v),'az')+punctuation,
  en:cap(join(q?row.question:row.statement,embedded.en),'en')+punctuation,
  word:row.word,recall:true};
}
// In "sənin harada olduğunu bilirdik", bilirdik gives the person and
// time of knowing. The genitive and possessive identify the other person.
// Keep a bare ambiguous olduğunu for the general translator.
let knowledge;
function prepareKnowledge(){
 const finite=new Map(),openers=new Map();
 const events=[0,1].map(()=>({az:new Map(),en:new Map()}));
 for(const p of [0,1,3,4,5,2]){
  const actor=people[p];
  for(const past of [false,true]){
   const group=events[Number(past)];
   for(const negative of [false,true]){
    const v=make({stem:'bil'},past?'past_continuous':'present',p,negative);
    const aux=(past?'did':'do')+(negative?"n't":'');
    const row={p,past,negative,v,word:'bilmək',question:join(aux,actor,'know'),
     statement:join(actor,negative&&aux,past&&!negative?'knew':'know')};
    finite.set(azKey(v),row);
    for(const ask of [true,false]){
     const key=enKey(ask?row.question:row.statement);
     if(!openers.has(key))openers.set(key,{...row,ask});
    }
   }
   const be=past?(p===0?'was':'were'):(p===0?'am':'are');
   const live=past?'lived':'live',work=past?'worked':'work';
   function event(cue,stem,english,negative=false,future=false){
    const vowelStem=stem==='get'?'ged':stem==='qayıt'?'qayıd':stem;
    const owned=make({stem,vowelStem},future?'possessive_future':'possessive_past',p,negative);
    const acc=owned+([2,5].includes(p)?'n':'')+harmony(owned).I;
    const clause=join(cue,acc),explicit=join(owners[p],clause);
    for(const key of [clause,explicit])indexAz(group.az,key,english);
    // Azerbaijani does not mark gender. Retain "you" explicitly when
    // its surface form also admits a third-person reading.
    const az=[1,2,5].includes(p)?explicit:clause;
    // he and she are both expressed by onun. Singular "they" in
    // the reverse direction keeps the translation gender-neutral.
    if(p===2)for(const who of ['he','she']){
     const key=english.replace('they ',who+' ').replace(/\bwere\b/u,'was').replace(/\bare\b/u,'is')
      .replace(/\b(live|work|mean)$/u,'$1s');
     group.en.set(enKey(key),{az,en:key});
    }
    const key=enKey(english);
    if(!group.en.has(key))group.en.set(key,{az,en:english});
    if(p===4)group.en.get(key).formal=explicit;
   }
   event('harada','ol','where '+actor+' '+be);
   event('kim','ol','who '+actor+' '+be);
   event('hara','get','where '+actor+' '+be+' going');
   event('harada','yaşa','where '+actor+' '+live);
   event('harada','işlə','where '+actor+' '+work);
   event('kimi','gözlə','who '+actor+' '+be+' waiting for');
   event('nəyi','gözlə','what '+actor+' '+be+' waiting for');
   event('niyə','gözlə','why '+actor+' '+be+' waiting');
   event('nə demək','istə','what '+actor+(past?' meant':' mean'));
   event('nə vaxt','gəl','when '+actor+(past?' would':' will')+' come',false,true);
   event('nə vaxt','qayıt','when '+actor+(past?' would':' will')+' return',false,true);
   event('hara','get','where '+actor+(past?' would':' will')+' go',false,true);
   for(const [loc,phrase] of [['burada','here'],['orada','there'],['evdə','at home'],['işdə','at work'],['məktəbdə','at school'],['hazır','ready'],['xəstə','sick']]){
    for(const neg of [false,true])event(loc,'ol',join(actor,be,neg&&'not',phrase),neg);
   }
   for(const r of [0,1,3,4,5,2]){
    // The last two pronoun pairs share an English form. Reflexives need
    // a different object and cannot be resolved by this construction.
    if(actor===people[r])continue;
    const object=['məni','səni','onu','bizi','sizi','onları'][r];
    for(const neg of [false,true])event(object,'gözlə',join(actor,be,neg&&'not','waiting for',objects[r]),neg);
   }
  }
 }
 return {finite,openers,events};
}
function know(text,lang){
 const match=/^([\p{L} ’']+)([.!?…]*)$/u.exec(text.trim().normalize('NFC'));
 if(!match)return;
 const [,body,end]=match;
 const {finite,openers,events}=knowledge??=prepareKnowledge();
 if(lang==='en'){
  const key=enKey(body.replace(/ +/gu,' ')).replace(/\bi['’]m\b/gu,'i am')
   .replace(/\b(we|you|they)'re\b/gu,'$1 are').replace(/\b(are|were|was|is)n't\b/gu,'$1 not');
  const lead=/^(.+? (?:know|knew)) (?:that )?(.+)$/u.exec(key);
  if(!lead)return;
  const row=openers.get(lead[1]);
  if(!row||end.includes('?')&&!row.ask)return;
  const embedded=events[Number(row.past)].en.get(lead[2]);
  if(!embedded||key.startsWith(lead[1]+' that ')&&/^(?:where|who|what|why|when) /u.test(lead[2]))return;
  // Preserve the written reporting frame for neutral affirmative
  // statements with an embedded question ("Mən sizin ... bilirəm").
  const formal=embedded.formal&&!row.ask&&!row.negative&&/^(?:where|who|what|why|when) you /u.test(lead[2]);
  const reading=render(row,formal?{...embedded,az:embedded.formal}:embedded,row.ask,formal&&pronouns[row.p],end);
  return {...reading,en:cap(body,'en')+(end||(row.ask?'?':''))};
 }
 const words=azKey(body.trim()).split(/ +/u);
 const verb=words.pop(),row=finite.get(verb)||finite.get(verb.replace(/mi$/u,''));
 if(!row)return;
 const ask=end.includes('?')||verb!==azKey(row.v);
 const subject=pronouns.find(word=>azKey(word)===words[0]);
 if(subject&&subject!==pronouns[row.p])return;
 if(subject)words.shift();
 const event=events[Number(row.past)].az.get(words.join(' '));
 if(!event)return;
 const particle=verb!==azKey(row.v)?'m'+harmony(row.v).I:'';
 return render({...row,v:row.v+particle},event,ask,subject,end);
}

// Forgetting an action takes an accusative infinitive, while a forgotten
// item takes its own case ending. Keep both apart from "what I said".
// Use the same noun tables as Kainat, including softening and possession.
let tasks;
function prepareTasks(){
 const {declension}=root.SozMorphology||(typeof require==='function'&&require('./morphology.js'));
 const en=new Map(),az=new Map(),objects=new Map(),replies=[];
 function put(a,e,formal=false,direct=false){
  const entry={az:a,en:e,direct,formal};
  if(!az.has(azKey(a)))az.set(azKey(a),entry);
  const k=enKey(e);
  if(!en.has(k))en.set(k,[]);
  en.get(k)[formal?1:0]=entry;
 }
 for(const [word,name,shape] of [
  ['açar','key'],['pasport','passport'],['sənəd','document'],['bilet','ticket'],['kitab','book'],
  ['telefon','phone'],['çanta','bag'],['məktub','letter'],['ünvan','address'],['mesaj','message'],
  ['hesab','bill'],['şəkil','photo','drop'],['fayl','file'],['işıq','light','soft'],['qapı','door'],
  ['pəncərə','window'],['pul','money'],['dərman','medicine'],['çörək','bread','soft'],
  ['süd','milk'],['su','water'],['saat','time'],['xərc','cost']
 ]){
  const table=declension(word,shape),forms=[];
  const mass=/^(?:pul|süd|su|çörək|dərman|saat)$/u.test(word);
  for(const [i,det] of [[0,'the'],[1,'my'],[2,'your'],[4,'our'],[5,'your']]){
   const row=table[i].rows.find(r=>r.id==='acc'),dative=table[i].rows.find(r=>r.id==='dat');
   for(const plural of mass?[false]:[false,true]){
    const a=plural?row.plural:row.singular,e=det+' '+name+(plural?(name==='address'?'es':'s'):'');
    forms.push([a,e,i===5]);
    if(word==='məktub'||word==='mesaj')replies.push([plural?dative.plural:dative.singular,e,i===5]);
    if(!/^(?:saat|işıq|xərc)$/u.test(word))put(a,e,i===5,true);
   }
  }
  if(mass&&word!=='saat')forms.push([word,name,false]);
  if(!mass)forms.push(['bir '+word,(/^[aeiou]/u.test(name)?'an ':'a ')+name,false]);
  objects.set(word,forms);
 }
 // The case ending of a code is hyphenated and the initials stay in
 // capitals, even after a politeness marker or a recipient.
 for(const [code,name] of [['VÖEN','tax ID'],['FİN','personal identification number']]){
  const forms=[];
  for(const [ending,det] of [['i','the'],['imi','my'],['ini','your'],['imizi','our'],['inizi','your']]){
   const a=code+'-'+ending,e=det+' '+name,formal=ending==='inizi';
   forms.push([a,e,formal]);
   put(a,e,formal,true);
  }
  objects.set(code,forms);
 }
 const inflections=new Map();
 function task(stem,english,a='',e='',formal=false){
  if(!inflections.has(stem)){
   const inf=make({stem},'infinitive',1,false);
   inflections.set(stem,declension(inf,'soft')[0].rows.find(r=>r.id==='acc').singular);
  }
  const action=join(a,inflections.get(stem));
  for(const phrase of english.split('|')){
   const gloss=phrase.includes('_')?phrase.replace('_',e):join(phrase,e);
   put(action,'to '+gloss,formal);
  }
 }
 for(const [stem,verb,items] of [
  ['gətir','bring','açar pasport sənəd bilet kitab telefon çanta məktub pul dərman çörək süd su'],
  ['götür','take|pick up','açar pasport sənəd bilet kitab telefon çanta məktub pul'],
  ['al','buy','bilet kitab telefon çanta dərman çörək süd su'],
  ['daxil et','enter','VÖEN FİN'],['yoxla','check','saat ünvan mesaj bilet sənəd telefon hesab VÖEN FİN'],
  ['bağla','close|shut','qapı pəncərə'],['aç','open','qapı pəncərə'],
  ['kilidlə','lock','qapı'],['ödə','pay','hesab'],['qəbul et','take','dərman'],
  ['söndür','turn off|switch off|turn _ off|switch _ off','işıq telefon'],
  ['yandır','turn on|switch on|turn _ on|switch _ on','işıq'],
  ['əlavə et','add|include','xərc ünvan fayl şəkil VÖEN FİN'],
  ['oxu','read','kitab məktub mesaj sənəd'],['imzala','sign','sənəd məktub'],
  ['göndər','send','sənəd bilet ünvan məktub mesaj şəkil fayl pul VÖEN FİN']
 ])for(const item of items.split(' '))for(const [a,e,formal] of objects.get(item)){
  task(stem,verb,a,e,formal);
  if(stem==='göndər')for(const [to,who] of [['mənə','me'],['bizə','us'],['onlara','them']])
   task(stem,'send '+who+'|send _ to '+who,join(to,a),e,formal);
 }
 for(const [to,who] of [['mənə','me'],['sənə','you'],['bizə','us'],['onlara','them']]){
  task('zəng et','call|phone',to,who);
  task('yaz','write to',to,who);
 }
 for(const args of replies)task('cavab ver','reply to|respond to|answer',...args);
 task('əlavə et','add|include','ƏDV-ni','VAT');
 task('ödə','pay','ƏDV-ni','VAT');
 task('zəng et','call');
 task('cavab ver','reply|respond');
 task('əlavə et','add|include','çatdırılma xərclərini','the delivery costs');
 return {en,az};
}
const taskTimes=[['sabah','tomorrow'],['bu axşam','this evening'],['bu gün','today'],
 ['evdən çıxanda','when you leave home'],['evdən çıxmazdan əvvəl','before you leave home'],
 ['çıxanda','when you leave'],['çıxmazdan əvvəl','before you leave'],['evə gedərkən','on your way home']];
function taskReading(text,lang){
 const match=/^([\p{L} ’',-]+)([.!?…]*)$/u.exec(text);
 if(!match)return;
 const raw=match[1].trim().replace(/ +/gu,' '),end=match[2];
 const az=lang==='az',key=az?azKey(raw):enKey(raw);
 const please=az?/^zehmet olmasa,? /u:/^please,? /u;
 const polite=please.test(key),words=key.replace(please,'').split(' ');
 let row,subject,question=false,remember=false;
 if(az){
  row=byEnding.get(words.pop());
  if(!row||row.word!=='unutmaq')return;
  if(!row.command&&words[0]===azKey(pronouns[row.p])){
   subject=pronouns[row.p];
   words.shift();
  }
  question=end.includes('?');
 }else{
  remember=words[0]==='remember'&&words[1]==='to';
  if(remember)words.splice(0,1,"don't",'forget');
  const n=words.findIndex(w=>/^(?:forgot|forget|forgotten)$/u.test(w));
  if(n<1)return;
  row=byOpening.get(words.splice(0,n+1).join(' '));
  if(!row||end.includes('?')&&!row.isQuestion)return;
  if(polite&&row.command)row=byEnding.get(azKey('unutmayın'));
  question=row.isQuestion;
 }
 if(!words.length||polite&&!row.command||question&&row.command)return;
 let body=words.join(' ');
 const when=taskTimes.find(([a,e])=>(row.command||!e.includes('you'))&&
  (az?body.startsWith(azKey(a)+' '):body.endsWith(' '+e)));
 if(when)body=az?body.slice(when[0].length+1):body.slice(0,-when[1].length-1);
 if(!az){
  if(/\bTIN\b/u.test(raw))body=body.replace(/\btin\b/u,'tax id');
  body=body.replace(/\btaxpayer identification number\b/u,'tax id');
 }else{
  if(/\bfin(?:-|i)/u.test(body)&&!/(?:^| )(?:FİN|FIN)(?:-|[iİ])/u.test(raw))return;
  body=body.replace(/\b(voen|fin)(i|imi|ini|imizi|inizi)(?= |$)/gu,'$1-$2');
 }
 const home=az?body.endsWith(' evde'):body.endsWith(' at home');
 if(home)body=body.slice(0,az?-5:-8);
 tasks??=prepareTasks();
 const item=az?tasks.az.get(body):tasks.en.get(body)?.[row.p===4&&body.includes('your ')?1:0];
 if(!item||home&&(!item.direct||row.command)||remember&&item.direct)return;
 // Bare açarını can refer to your key or someone else's. Don't infer
 // the addressee in a third person's report or silently change register.
 if(az&&item.en.includes('your ')&&!item.formal&&row.p!==1&&row.p!==4)return;
 const reading=render(row,{az:join(when?.[0],item.az,home&&'evdə'),en:join(item.en,home&&'at home',when?.[1])},question,subject,end);
 if(!reading)return;
 if(polite){
  reading.az='Zəhmət olmasa, '+reading.az.replace(/^\p{Lu}(?=\p{Ll})/u,m=>m.toLocaleLowerCase('az'));
  reading.en='Please '+reading.en[0].toLowerCase()+reading.en.slice(1);
 }
 return reading;
}

// A reminder can change subjects without an overt pronoun. The first
// predicate names the speaker. The owner of yad in the follow-up is
// the person addressed, and must agree with the earlier recipient.
function reminder(text){
 const parts=azKey(text.trim()).match(/^([\p{L} ]+?)[,;.!] +([\p{L} ]+)\?$/u);
 if(!parts)return;
 const forgotten=byEnding.get(parts[2]);
 if(forgotten?.word!=='yadından çıxmaq'||![1,4].includes(forgotten.p))return;
 const words=parts[1].split(' ');
 const emphasis=words.at(-1)==='axi'&&words.pop();
 const verb=words.pop(),to=recipients[forgotten.p];
 if(words.pop()!==azKey(to))return;
 for(const p of [0,3]){
  const explicit=words[0]===azKey(pronouns[p]);
  const when=words.slice(Number(explicit)).join(' ');
  const time=times.find(([az])=>azKey(az)===when);
  if(when&&!time)continue;
  for(const [stem,en] of [['de','told you'],['yaz','wrote to you'],['xatırlat','reminded you']]){
   for(const tense of ['past','past_perfect']){
    const form=make({stem},tense,p,false);
    if(verb!==azKey(form))continue;
    const az=join(explicit&&pronouns[p],time?.[0],to,form,emphasis&&'axı');
    const first=join(people[p],(emphasis||tense==='past_perfect')&&'already',en,time?.[1]);
    return {az:cap(az,'az')+', '+forgotten.v+'?',en:cap(first,'en')+'. '+cap(forgotten.question,'en')+'?',
     word:forgotten.word,recall:true};
   }
  }
 }
}
function recallReading(text,lang){
 if(!text||text.length>170||/[\n\r]/u.test(text))return;
 if(lang==='az'?/(?:^| )b[iİ]l(?:[iİ]r|m[iİ]r)/iu.test(text):lang==='en'&&/\b(?:know|knew)\b/iu.test(text)){
  const known=know(text,lang);
  if(known)return known;
 }
 if(lang==='az'?!/unut|xat[iı]rla|yad[iı]/iu.test(text):!/\b(?:remember|forg[eo]t)/iu.test(text))return;
 if(!byEnding.size)preparePredicates();
 if(lang==='az'&&text.includes('?')){
  const turn=reminder(text);
  if(turn)return turn;
 }
 if((lang==='en'||lang==='az')&&/(?:unut|forg[oe]|remember to)/iu.test(text)){
  const task=taskReading(text.trim().normalize('NFC'),lang);
  if(task)return task;
 }
 if(!azEvents.size)prepareEvents();
 const match=/^([\p{L} ’']+)([.!?…]*)$/u.exec(text.trim().normalize('NFC'));
 if(!match)return;
 const raw=match[1].trim().replace(/ +/gu,' '),end=match[2];
 if(lang==='en'){
  const key=enKey(raw);
  const i=key.search(/ (?:what |the promise )/u);
  if(i<0)return;
  const row=byOpening.get(key.slice(0,i));
  if(!row||end.includes('?')&&!row.isQuestion)return;
  return render(row,eventIn(key.slice(i+1),lang),row.isQuestion,null,end);
 }
 if(lang!=='az')return;
 const words=azKey(raw).split(' ');
 const subject=words[0]==='o'&&words[1]==='gun'?undefined:pronouns.find(p=>azKey(p)===words[0]);
 if(subject)words.shift();
 for(const size of [3,2,1]){
  const row=byEnding.get(words.slice(-size).join(' '));
  if(!row||subject&&subject!==pronouns[row.p])continue;
  if(row.nominal&&subject)continue;
  const event=eventIn(words.slice(0,-size).join(' '),lang,row.nominal);
  if(event)return render(row,event,end.includes('?'),subject,end);
 }
}

// Open complements can still be translated by the model. A frequent
// failure mode is swapping the two negative predicates. Change just that
// predicate if the subject agrees and the source has one matrix clause.
function protectRecall(source,answer){
 if(!/unutmad|xatırlamır|yad(?:ım|ın|ımız|ınız|ları)dan çıx/iu.test(source))return answer;
 if(!byEnding.size)preparePredicates();
 if(/[,;.!?].+\p{L}|[,:;"“”]|\b(?:amma|lakin|ki)\b|(?:unut|xatırla)\p{L}*\s+.*(?:unut|xatırla)/iu.test(source))return answer;
 const forgotten=source.trim().match(/(?:^|\s)(yad(?:ım|ın|ımız|ınız|ları)dan çıx(?:madı|mayıb|mayacaq|dı|ıb))[.!]?$/iu);
 if(forgotten){
  // yadından may also refer to a third person. An explicit owner
  // needs a separate subject analysis, so leave it to the full model.
  if(/(?:^|\s)onun\s/iu.test(source))return answer;
  const row=byEnding.get(azKey(forgotten[1]));
  const translated=/^(I|You|We|They) (?:forgot|have forgotten|didn't forget|haven't forgotten|remember|don't remember) (?=\p{L})/iu.exec(answer);
  if(!row||!translated||people[row.p].toLowerCase()!==translated[1].toLowerCase())return answer;
  return cap(row.statement,'en')+' '+answer.slice(translated[0].length);
 }
 const end=source.trim().match(/(?:^|\s)(unutmad(?:ım|ın|ı|ıq|ınız|ılar)|xatırlamır(?:am|san|ıq|sınız|lar)?)[.!]?$/iu);
 if(!end)return answer;
 const row=byEnding.get(azKey(end[1]));
 if(!row||row.p===2)return answer;
 const model=/^(I|You|We|They) (?:do(?:n't| not)|did(?:n't| not)|can't) (remember|forget) (?=\p{L})/iu.exec(answer);
 if(!model||people[row.p].toLowerCase()!==model[1].toLowerCase())return answer;
 if((row.word==='unutmaq')!==(model[2].toLowerCase()==='remember'))return answer;
 return cap(row.statement,'en')+' '+answer.slice(model[0].length);
}
root.SozRecallReadings={recallReading,protectRecall};
})(globalThis);
