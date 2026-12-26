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
function recallReading(text,lang){
 if(!text||text.length>170||/[\n\r]/u.test(text))return;
 if(lang==='az'?!/unut|xat[iı]rla|yad[iı]/iu.test(text):!/\b(?:remember|forg[eo]t)/iu.test(text))return;
 if(!byEnding.size)preparePredicates();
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
