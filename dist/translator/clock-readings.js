// In Azerbaijani the dative names the upcoming hour. Keep this reading
// separate from how long an activity lasted or how much time is left for it.
import '../time-language.js?v=5a9d77413a113ee0';
import * as nouns from '../morphology.js?v=59e3bc318aac5641';
const {declension}=globalThis.SozMorphology||nouns.default;
const {numberWords,hourForm}=globalThis.SozTimeLanguage;
const hours=['','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'];
const until=hours.map((_,i)=>i?hourForm(i,'dative'):'');
const enTens=['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];
const teens=['ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'];
export const numberNames=Array.from({length:100},(_,n)=>{
 const unit=n%10,tens=Math.floor(n/10);
 const az=n?numberWords(n):'';
 const en=tens===0?hours[unit]:tens===1?teens[unit]:[enTens[tens],hours[unit]].filter(Boolean).join('-');
 return {az,en};
});
const minuteNames=numberNames.slice(0,60);
function hourNumber(raw){
 return /^(?:[1-9]|1[0-2])$/u.test(raw)?Number(raw):hours.indexOf(raw);
}
function minuteNumber(raw,lang){
 return minuteNames.findIndex((pair,n)=>n>0&&(String(n)===raw||pair[lang]===raw));
}
function englishMinute(n){
 return n===15?'a quarter':minuteNames[n].en+(n===1?' minute':' minutes');
}
export function clockReading(text,lang){
 const ending=text.match(/[.!]$/u)?.[0]||'';
 const key=text.toLocaleLowerCase(lang).replace(/[.!]$/u,'').replaceAll('’',"'");
 if(lang==='az'){
  if(/^saat neçədir\??$/u.test(key))return 'What time is it?';
  if(key==='gecdir')return "It's late"+ending;
  if(!key.startsWith('saat '))return null;
  const rest=key.slice(5);
  for(let i=1;i<hours.length;i++){
   // At half past and during the first half-hour, Azerbaijani names
   // the next hour. Both word and numeral forms come from Saat və tarix.
   const previous=hours[i===1?12:i-1];
   if(rest===numberNames[i].az+' tamamdır'||rest===i+' tamamdır')return "It's "+hours[i]+" o'clock"+ending;
   if([hourForm(i,'genitive'),hourForm(i,'genitive',true)].some(form=>rest===form+' yarısıdır'||rest===form+' yarısı'))
    return "It's half past "+previous+ending;
   const prefix=[until[i],hourForm(i,'dative',true)].find(word=>rest.startsWith(word+' '));
   if(!prefix)continue;
   const part=rest.slice(prefix.length+1);
   if(part==='az qalıb'||part==='çox az qalıb')return "It's almost "+hours[i]+" o'clock"+ending;
   const reading=/^(.+) dəqiqə (qalıb|işləyib|işləyir)$/u.exec(part);
   if(!reading)return null;
   const n=minuteNumber(reading[1],'az'),past=reading[2]!=='qalıb';
   if(n<=0||past&&n>=30)return null;
   return "It's "+englishMinute(n)+(past?' past '+previous:' to '+hours[i])+ending;
  }
  return null;
 }
 if(/^(?:what time is it|what's the time)\??$/u.test(key))return 'Saat neçədir?';
 if(/^it(?: is|'s) late$/u.test(key))return 'Gecdir'+ending;
 const past=/^it(?: is|'s) (?:(half|(?:a )?quarter|(?:[a-z]+(?:[- ][a-z]+)?|\d{1,2})(?: minutes?)?) (?:past|after) ([a-z]+|\d{1,2})|([a-z]+|\d{1,2}) o'clock)$/u.exec(key);
 if(past){
  const h=hourNumber(past[2]||past[3]);
  const n=past[3]?0:past[1]==='half'?30:past[1].endsWith('quarter')?15:
   minuteNumber(past[1].replace(/ minutes?$/u,'').replace(' ','-'),'en');
  if(h<=0||!past[3]&&n<=0)return null;
  return globalThis.SozTimeLanguage.timeReading(h*60+n).slice(0,-1)+ending;
 }
 const m=/^it(?: is|'s) (almost|nearly|(?:a )?quarter to|(?:[a-z]+(?:[- ][a-z]+)?|\d{1,2})(?: minutes?)? to) ([a-z]+|\d{1,2})( o'clock)?$/u.exec(key);
 if(!m)return null;
 const index=hourNumber(m[2]);
 if(index<=0)return null;
 if(m[1]==='almost'||m[1]==='nearly')return m[3]?'Saat '+until[index]+' az qalıb'+ending:null;
 const amount=m[1].replace(/(?: minutes?)? to$/u,'').replace(' ','-');
 const minute=m[1].endsWith('quarter to')?15:minuteNumber(amount,'en');
 return minute>0?'Saat '+until[index]+' '+minuteNames[minute].az+' dəqiqə qalıb'+ending:null;
}

// Keep AM/PM in the meaning even when the pack drops the marker. A clock
// reading must have either minutes, a time preposition or an attached suffix.
// This avoids "I am", part numbers and bare AM radio frequencies.
const {parseTime}=globalThis.SozTimeLanguage;
export function explicitTimes(text){
 return text.replace(/(?<![\p{L}\d_:.])(\d{1,2})(:[0-5]\d)?([ \t]*)([ap]\.?m)(?![\p{L}\d_])(\.)?/giu,
  (all,h,m,gap,period,stop,offset)=>{
   if(!m&&gap&&!/\b(?:at|by|until|before|after|from|to|around|between|and|past|about|since|for)\s*$/iu.test(text.slice(0,offset)))return all;
   const n=parseTime(all);
   if(n===null)return all;
   const end=stop&&(!period.includes('.')||/^(?:\s*$|\s+\p{Lu})/u.test(text.slice(offset+all.length)))?'.':'';
   return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')+end;
  });
}
const events=[
 ['uçuş','flight'],['iclas','meeting'],['görüş','appointment'],['dərs','class'],['məşq','practice'],
 ['imtahan','exam'],['tədbir','event'],['oyun','game'],['konsert','concert'],['müsahibə','interview'],
 ['reys','flight'],['matç','match'],['konfrans','conference'],['yarış','race']
];
const moves=[['keçirildi','was moved'],['keçirilib','has been moved'],['keçiriləcək','will be moved'],['keçirilmədi','was not moved']];
const cap=(s,locale)=>s[0].toLocaleUpperCase(locale)+s.slice(1);
function timeCase(t,to){
 const n=parseTime(t);
 if(n===null)return;
 const last=n%60||Math.floor(n/60);
 const dative=hourForm(last,'dative',true).split('-')[1];
 return t+'-'+(to?dative:'d'+dative.slice(-1)+'n');
}
// The new date takes the dative. The thing being moved is accusative
// for a request or active verb, nominative in the passive. A locative
// time alone can mean 'hold the meeting', so require a complete match.
const scheduleVerbs = [
 ['keçirdim','I moved'],['keçirdik','We moved'],['keçirdilər','They moved'],
 ['keçiriblər',"They've moved"],['keçirəcəyik',"We'll move"],
 ['keçirmədilər',"They didn't move"],['keçirməyəcəyik',"We won't move"]
];
const moveActions=[
 ...scheduleVerbs,
 ['keçirəcəyəm',"I'll move"],['keçirəcəklər',"They'll move"],
 ['keçirmədim',"I didn't move"],['keçirmədik',"We didn't move"],
 ['keçirməyəcəyəm',"I won't move"],['keçirməyəcəklər',"They won't move"],
 ['keçirin','Move','request'],['keçirməyin',"Don't move",'request'],
 ['keçirək',"Let's move"],['keçirməyək',"Let's not move"],
 ['keçirə bilərsinizmi','Could you move','question'],
 ['keçirə bilərikmi','Can we move','question'],
 ['keçirək','Shall we move','question']
];
const destinations=[
 ['bu günə','today'],['sabaha','tomorrow'],['birigünə','the day after tomorrow'],
 ['bu axşama','this evening'],['sabah səhərə','tomorrow morning'],['sabah axşama','tomorrow evening'],
 ['gələn həftəyə','next week'],['gələn aya','next month'],['gələn ilə','next year']
];
for(const [day,name] of [['bazar ertəsinə','Monday'],['çərşənbə axşamına','Tuesday'],
 ['çərşənbəyə','Wednesday'],['cümə axşamına','Thursday'],['cüməyə','Friday'],
 ['şənbəyə','Saturday'],['bazar gününə','Sunday']]){
 destinations.push([day,name],['gələn '+day,'next '+name],['bu '+day,'this '+name]);
 if(['Wednesday','Friday','Saturday'].includes(name)){
  const long=day.slice(0,-2)+' gününə';
  destinations.push([long,name],['gələn '+long,'next '+name],['bu '+long,'this '+name]);
 }
}
const objects=[];
for(const [az,en] of events){
 const table=declension(az);
 for(const [owner,article] of [[0,'the'],[1,'my'],[4,'our']]){
  objects.push([table[owner].rows.find(row=>row.id==='acc').singular,article+' '+en]);
 }
}
function newTime(input,source){
 const az=source==='az',n=az?0:1;
 const date=destinations.find(pair=>pair[n].toLowerCase()===input);
 if(date)return date[1-n];
 const clock=az?/^(?:saat )?(\d{1,2}:\d{2})-y?[aə]$/u.exec(input):/^(\d{1,2}:\d{2})$/u.exec(input);
 if(!clock)return;
 const form=timeCase(clock[1],true);
 if(form&&(!az||input.endsWith(form)))return az?clock[1]:'saat '+form;
}
function changeDate(clean,source){
 const az=source==='az',n=az?0:1;
 const end=clean.match(/[.!?]$/u)?.[0]||'';
 let key=clean.slice(0,clean.length-end.length).replace(/’/gu,"'").toLocaleLowerCase(source);
 if(!az)key=key.replace(/\bdo not move\b/u,"don't move")
  .replace(/^can you (please )?move /u,(_,polite)=>(polite||'')+'could you move ')
  .replace(/^could you please move /u,'please could you move ')
  .replace(/^could we move /u,'can we move ');
 const please=(az?/^(?:zəhmət olmasa|xahiş edirəm|lütfən),? /u:/^please,? /u).exec(key)?.[0]||'';
 const body=key.slice(please.length);
 const target=az?'en':'az';
 for(const [verb,action,kind] of moveActions){
  const question=kind==='question';
  if(question!==(end==='?')||please&&kind!=='request'&&!question)continue;
  const marker=az?' '+verb:action.toLowerCase()+' ';
  if(az?!body.endsWith(marker):!body.startsWith(marker))continue;
  const rest=az?body.slice(0,-marker.length):body.slice(marker.length);
  const object=objects.find(pair=>rest.startsWith(pair[n]+(az?' ':' to ')));
  if(!object)continue;
  const time=newTime(rest.slice(object[n].length+(az?1:4)),source);
  if(!time)continue;
  let answer=az?action+' '+object[1]+' to '+time:object[0]+' '+time+' '+verb;
  if(please){
   if(!az)answer='Zəhmət olmasa, '+answer;
   else if(question)answer=answer.replace(' move ',' please move ');
   else answer='Please '+answer[0].toLowerCase()+answer.slice(1);
  }
  return cap(answer,target)+(end||'.');
 }
 if(please||end==='?')return;
 for(const event of events){
  const start=az?event[0]+' ':'the '+event[1]+' ';
  if(!body.startsWith(start))continue;
  const rest=body.slice(start.length);
  for(const [verb,action] of moves){
   const marker=az?' '+verb:action+' to ';
   if(az?!rest.endsWith(marker):!rest.startsWith(marker))continue;
   const time=newTime(az?rest.slice(0,-marker.length):rest.slice(marker.length),source);
   if(time)return cap(az?'the '+event[1]+' '+action+' to '+time:event[0]+' '+time+' '+verb,target)+(end||'.');
  }
 }
}
const decisions=[
 ['təxirə salındı','was postponed'],['təxirə salınıb','has been postponed'],
 ['təxirə salınacaq','will be postponed'],['təxirə salınmadı','was not postponed'],
 ['təxirə salınmayıb','has not been postponed'],['təxirə salınmayacaq','will not be postponed'],
 ['ləğv edildi','was canceled'],['ləğv edilib','has been canceled'],['ləğv ediləcək','will be canceled'],
 ['ləğv edilmədi','was not canceled'],['ləğv edilməyib','has not been canceled'],['ləğv edilməyəcək','will not be canceled'],
 ['ləğv olundu','was canceled'],['ləğv olunub','has been canceled'],['ləğv olunacaq','will be canceled']
];
function decision(text,source){
 const az=source==='az';
 const end=text.match(/[.!]$/u)?.[0]||'';
 const key=text.slice(0,text.length-end.length).toLocaleLowerCase(source).replace(/\bcancelled\b/u,'canceled');
 const event=events.find(([noun,en])=>key.startsWith((az?noun:'the '+en)+' '));
 if(!event)return;
 const rest=key.slice(az?event[0].length+1:event[1].length+5);
 for(const [word,action] of decisions){
  const target=az?'the '+event[1]+' '+action:event[0]+' '+word;
  if(rest===(az?word:action))return cap(target,az?'en':'az')+(end||'.');
  // The new time belongs to a postponement. Never turn the date
  // of a cancellation into the date of a future event.
  if(!action.endsWith('postponed'))continue;
  const until=az?' '+word:action+' until ';
  const to=az?until:action+' to ';
  const marker=az?rest.endsWith(until)&&until:rest.startsWith(until)?until:rest.startsWith(to)&&to;
  if(!marker)continue;
  const date=newTime(az?rest.slice(0,-marker.length):rest.slice(marker.length),source);
  if(date)return cap(az?target+' until '+date:event[0]+' '+date+' '+word,az?'en':'az')+(end||'.');
 }
}
export function rescheduled(text,source){
 if(source==='az'?/təxirə |ləğv /iu.test(text):/\b(?:postponed|cancell?ed)\b/iu.test(text))
  return decision(text.trim(),source);
 if(source==='az'?!/keçir/iu.test(text):!/(?:move|reschedule)/iu.test(text))return;
 const clean=source==='en'?explicitTimes(text.trim()).replace(/\breschedule(d?)\b/giu,'move$1'):text.trim();
 const change=changeDate(clean,source);
 if(change||!clean.includes(':'))return change;
 // Keep the original and new time together when both are supplied.
 const end=clean.match(/[.!]$/u)?.[0]||'';
 const key=clean.slice(0,clean.length-end.length).toLocaleLowerCase(source);
 if(source==='az'){
  const m=/^(\p{L}+) (?:saat )?(\d{1,2}:\d{2})-(?:dan|dən) (?:saat )?(\d{1,2}:\d{2})-y?[aə] (\p{L}+)$/u.exec(key);
  if(!m||parseTime(m[2])===null||parseTime(m[3])===null)return;
  const event=events.find(([az])=>az===m[1]),verb=moves.find(([az])=>az===m[4]);
  if(event&&verb)return 'The '+event[1]+' '+verb[1]+' from '+m[2]+' to '+m[3]+end;
 }else{
  const m=/^the ([a-z]+) (was(?: not)?|has been|will be) (?:moved|rescheduled) from (\d{1,2}:\d{2}) to (\d{1,2}:\d{2})$/u.exec(key);
  if(!m)return;
  const event=events.find(([,en])=>en===m[1]),verb=moves.find(([,en])=>en===m[2]+' moved');
  const before=timeCase(m[3],false),after=timeCase(m[4],true);
  if(event&&verb&&before&&after)return cap(event[0],'az')+' saat '+before+' '+after+' '+verb[0]+end;
 }
}
