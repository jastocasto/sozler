import {numberNames} from './clock-readings.js?v=d9a4fa1053fd6ac9';
// Keep measured values intact when a compact unit would be decoded as a
// name or part of a word. Leave identifiers and literal spans untouched.
const protectedSpan=/(?:https?:\/\/|www\.)\S+|\x60[^\x60]*\x60|[\w.+-]+@[\w.-]+|[#@][\p{L}\d_-]+/giu;
export function inProse(text,transform){
 let out='',cursor=0;
 for(const {index,0:span} of text.matchAll(protectedSpan)){
  out+=transform(text.slice(cursor,index))+span;
  cursor=index+span.length;
 }
 return out+transform(text.slice(cursor));
}
// A range in a weather forecast is not a decade. Do not infer a temperature
// scale from the language or change an independently dated sentence.
const forecast=/\b(temperatures? (?:(?:(?:are|is) expected to |(?:will|may|could|should) )?(?:be |(?:rise|climb|drop|fall|dip) into |reach )|(?:was|were|is|are) )?(?:in )?)the (?:(low|lower|mid|upper|high)[ -])?([1-9]0|100)s\b(?!\s+(?:(?:were|are|was|is)(?! expected)|had|have|compared|than|saw|set|and the)\b)/giu;
function weatherBands(text){
 if(/\b(?:century|decades?|history|historical|during|since|throughout|back in|(?:18|19|20)\d\d)\b/iu.test(text))return text;
 return text.replace(forecast,(all,prefix,band,tens)=>{
  if(!/ (?:in|into|reach) $/iu.test(prefix))return all;
  const [lo,hi]=({low:[0,3],lower:[0,3],mid:[4,6],high:[7,9],upper:[7,9]})[band?.toLowerCase()]||[0,9];
  const span=(Number(tens)+lo)+'–'+(Number(tens)+hi)+' degrees';
  const bare=/^temperatures? in $/iu.test(prefix);
  return prefix.replace(/(?:in|into) $/iu,m=>bare?'of ':m.toLowerCase()==='into '?'to ':'')+(band?'roughly ':'')+span;
 });
}
export function prepareMeasurements(text,source){
 text=prepareBounds(text,source);
 if(source==='en'&&/\b(?:mph|kph|kmph)\b/iu.test(text)){
  // Use the same number vocabulary as "at most". Require a boundary
  // before the entire count, so "one hundred and five" is not 100 and 5.
  text=inProse(text,part=>part.replace(countPattern.en,(word,offset)=>{
   if(!/^(?:mph|kph|kmph)\b/iu.test(part.slice(offset+word.length).trimStart())||
      !/(?:^|\b(?:at|of|was|is|were|are|from|to|than|reached) )$/iu.test(part.slice(0,offset)))return word;
   return numberValues.en.get(word.toLowerCase().replace('-',' '))??word;
  }));
 }
 if(!/\d/u.test(text))return text;
 return inProse(text,part=>{
  if(source==='en'){
   if(/temperatures? /iu.test(part))part=weatherBands(part);
   // "At 50 mph" can turn into a time of day. Make the denominator
   // explicit without converting miles to kilometres or changing a value.
   part=part.replace(/(?<![\p{L}\d_.])(\d+(?:[.,]\d+)?)\s*(mph|kph|kmph)(?![\p{L}\d_])/giu,
    (_,n,unit)=>n+(unit.toLowerCase()==='mph'?' miles per hour':' km/h'));
   part=part.replace(/\bat (\d+(?:[.,]\d+)?) (miles per hour|kilomet(?:er|re)s per hour)\b/giu,'at a speed of $1 $2');
   part=part.replace(/(?<![\p{L}\d_.])(\d+(?:[.,]\d+)?) degrees? (Celsius|Fahrenheit)\b/giu,
    (_,n,unit)=>n+' °'+unit[0].toUpperCase());
   part=part.replace(/(?<![\p{L}\d_.])(\d{1,2})h\s*([0-5]?\d)m(?![\p{L}\d_])/gu,
    (_,h,m)=>h+(h==='1'?' hour ':' hours ')+Number(m)+(Number(m)===1?' minute':' minutes'));
   // "Went from" leaves the direction implicit. Give the decoder the
   // direction only for two explicit, comparable, unequal percentages.
   part=part.replace(/\bwent from (\d+(?:\.\d+)?)% to (\d+(?:\.\d+)?)%/giu,(all,a,b)=>
    Number(a)===Number(b)?all:(Number(a)<Number(b)?'increased':'decreased')+' from '+a+'% to '+b+'%');
   part=part.replace(/\bat (\d+(?:[.,]\d+)?)\s*km\/h(?![\p{L}\d])/giu,'at a speed of $1 km/h');
  }else{
   // The temperature scale takes the case ending. Keep it on the
   // abbreviation so the decoder still sees "from" and "to".
   part=part.replace(/(?<![\p{L}\d_.])(\d+(?:[.,]\d+)?) dərəcə (farenheyt|fahrenheit)(ə|də|dən|dir|in|i)?(?!\p{L})/giu,
    (_,n,unit,ending)=>n+' °F'+(ending?'-'+ending:''));
  }
  return part.replace(/(?<![\p{L}\d_])(\d+(?:[.,]\d+)?)(km|kq|kg|cm|mm|ml|mg)(?![\p{L}\d_])/gu,'$1 $2');
 });
}

// A currency change must never be inferred from language alone. Match
// amount and currency together. A mixed-currency comparison stays intact.
function manatAmounts(input,answer){
 if(!/manat|AZN|₼/iu.test(input)||/[$£€₽]|dollar|avro|funt|rubl|lirə|qəpik|\b(?:USD|EUR|RUB|GBP)\b/iu.test(input))return answer;
 const values=new Set();
 const canonical=n=>n.replace(',','.');
 for(const m of input.matchAll(/(?<![\p{L}\d.,])(\d+(?:[.,]\d{1,2})?)\s*(?:AZN|₼|manat(?:dan|da|a|ın|ı|la|dır|lıq)?)(?!\p{L})/giu))values.add(canonical(m[1]));
 if(!values.size)return answer;
 return inProse(answer,part=>part.replace(/(?:[$£€₽]\s*(\d+(?:[.,]\d{1,2})?)(?!\d|[.,]\d)(?:\s+(?:dollars?|pounds?|euros?|rubles?|manats?))?|(?<![\d.,])(\d+(?:[.,]\d{1,2})?)\s+(?:dollars?|pounds?|euros?|rubles?|bucks?)\b)/giu,
  (all,leading,trailing)=>{
   const n=canonical(leading||trailing);
   return values.has(n)?n+(Number(n)===1?' manat':' manats'):all;
  }));
}

// "7 min 500 nəfər" is a single count. Match both the multiplier and
// the remainder before changing how it is printed. A decimal, range,
// address or a short "min" duration is not a grouped number.
const thousands=/(?<![\p{L}\d_.,+-])([1-9]\d{0,2}) (min|thousand)(?: ([1-9]\d{0,2}))?(?![\p{L}\d_]|[.,]\d|\s+\d)/giu;
// With the wrong punctuation, "12 500" can become "12.500" in English.
// Only reprint a number whose grouping and full digit sequence the source
// establishes. Never infer thousands from a three-place decimal alone.
const count=/(?<![\p{L}\d_:/+#@]|\d[.,\s-])([1-9]\d{0,2})([., \u00a0\u202f])(\d{3}(?:\2\d{3}){0,3})(?:([.,])(\d+))?(?![\p{L}\d_:/]|[.,\s-]\d)/gu;
function displayCounts(input,answer,source){
 const english=source==='en',known=new Map(),ambiguous=new Set();
 if(/(?:\b(?:tel|phone|mobile|fax|isbn|iban|pin|id|ip|code|version)\b|telefon|nömrəsi|kodu|versiya)/iu.test(input))return answer;
 inProse(input,s=>{
  for(const [,head,sep,tail,point,fraction] of s.matchAll(count)){
   const groups=[head,...tail.split(sep)],key=groups.join('')+':'+(fraction||'');
   const grouped=english?sep===',':!sep.trim();
   if(!grouped||point&&point!==(english?'.':',')){
    ambiguous.add(key);
    continue;
   }
   known.set(key,groups.join(english?' ':',')+(fraction?(english?',':'.')+fraction:''));
  }
  return s;
 });
 if(!known.size)return answer;
 return inProse(answer,s=>s.replace(count,(raw,head,sep,tail,point,fraction)=>{
  if(point===sep)return raw;
  const key=head+tail.split(sep).join('')+':'+(fraction||'');
  return ambiguous.has(key)?raw:known.get(key)||raw;
 }));
}
export function expandCounts(text,lang){
 const unit=lang==='en'?'thousand':'min';
 return inProse(text,s=>s.replace(thousands,(all,a,label,b)=>
  label.toLowerCase()===unit?a+(b||'').padStart(3,'0'):all));
}
function printCounts(input,answer,source){
 answer=displayCounts(input,answer,source);
 if(source==='en')return answer;
 const values=new Set(expandCounts(input,'az').match(/\b[1-9]\d{3,5}\b/gu));
 if(!values.size)return answer;
 return inProse(answer,s=>s.replace(thousands,(all,a,label,b)=>{
  const rest=(b||'').padStart(3,'0');
  return label.toLowerCase()==='thousand'&&values.has(a+rest)?a+','+rest:all;
 }));
}

export function restoreMeasurements(input,answer,source){
 answer=restoreBounds(input,answer,source);
 if(source==='az'&&/(?:ıncı|inci|uncu|üncü|\d-c[ıiuü])(?!\p{L})/iu.test(input)){
  // Regular English -th attaches after the change of final y to ie.
  answer=inProse(answer,part=>part.replace(/\b(twent|thirt|fort|fift|sixt|sevent|eight|ninet)yth\b/giu,'$1ieth'));
 }
 if(!/\d/u.test(input))return answer;
 answer=printCounts(input,answer,source);
 if(source==='az'){
  answer=manatAmounts(input,answer);
  // An explicit payment towards rent can lose its purpose even when
  // the amount survives. Never infer renting from the currency or a home.
  const rent=/^(?:mən |biz |o,? |onlar )?kirayəyə (?:(ayda|ildə|həftədə) )?(\d+) manat (?:verir|ödəyir)(?:əm|ik|lər)?[.!]?$/iu.exec(input);
  if(rent){
   const rate=({ayda:'month',ildə:'year',həftədə:'week'})[rent[1]];
   answer=answer.replace(/^((?:I|We|They) pay|(?:He|She) pays) (\d+) manats?(?: (?:a|per) (month|year|week))?(?=[.!]?$)/u,
    (all,actor,amount,frequency)=>amount===rent[2]&&frequency===rate?all+' in rent':all);
  }
 }
 return inProse(answer,part=>{
  // The model sometimes translates both “degrees” and “hot” as isti.
  if(source==='en'&&/\bhot\b/iu.test(input)&&/\btemperatures?\b/iu.test(input))
   part=part.replace(/(\d dərəcə) isti(?:lik)? olan isti(?= )/gu,'$1 olan isti');
  if(/\d\s*AZN/u.test(input))part=part.replace(/(\d)AZN\b/gu,'$1 AZN');
  if(/\d\s*°\s*[CF]|\bdegrees? (?:Celsius|Fahrenheit)\b|dərəcə (?:farenheyt|fahrenheit)/iu.test(input))
   part=part.replace(/(\d)\s*°\s*([CF])(?=[-\s.,!?;:]|$)/gu,'$1 °$2')
    .replace(/(°[CF]) +-(?=y?ə|də|dir|in)/gu,'$1-');
  if(/\d\s*km\/(?:saat|h)/iu.test(input))part=part.replace(/(\d)\s*km\/(saat|h)/gu,'$1 km/$2');
  if(/\d:\d{2}/u.test(input))part=part.replace(/(\d{1,2}):\s+(\d{2})(?!\d)/gu,'$1:$2');
  if(source==='en'){
   // A separated suffix makes a year or a time look like subtraction.
   // Join only the numbers the source actually supplies. Leave ranges,
   // literal text and arbitrary codes alone.
   part=part.replace(/(?<![\p{L}\d_-])([1-9]\d{3})[ \t]*-[ \t]*[Cc][ıiuüIİUÜ] [iIİ]l(də|dən|in|i|ə)?(?!\p{L})/gu,
    (raw,n,end='')=>new RegExp('\\b'+n+'\\b','u').test(input)?
     n+'-'+globalThis.SozTimeLanguage.hourForm(+n,'ordinal').slice(-2)+' il'+end:raw);
   part=part.replace(/(?<!\p{L})([Ss]aat )([01]?\d|2[0-3]):[ \t]*([0-5]\d)(?!\d)(?:[ \t]*-[ \t]*([Dd][aə]n?)(?!\p{L}))?/gu,
    (_,prefix,h,m,suffix)=>prefix+h+':'+m+(suffix?'-'+suffix.toLowerCase():''));
   // "In room 12 at six" can emerge as two times. Only repair an
   // explicit matching room number immediately beside the room noun.
   const rooms=Array.from(input.matchAll(/\bin room (?:no\. |number )?(\d{1,4})(?![\p{L}\d:-])/giu));
   if(rooms.length===1&&!/["“”«»]/u.test(input)){
    part=part.replace(/(?<!\p{L})[Ss]aat (\d{1,4})-d[aə] otaqda(?!\p{L})/gu,
     (raw,n)=>n===rooms[0][1]?n+' nömrəli otaqda':raw);
   }
  }else if(/(?<![\p{L}\d.,])1 (?:ABŞ |avro)?sent(?:i|ə|in|də|dən|dir)?(?!\p{L})/iu.test(input)){
   part=part.replace(/(?<![\p{L}\d.,])1 ((?:US |U\.S\. |euro )?)cents\b/gu,'1 $1cent');
  }
  return part;
 });
}

// In a numeric limit, ən çoxu means "at most". Outside that construction
// çoxu can refer to the majority. Keep quoted material and identifiers intact.
const opaque=/[\n;“”«»"\x60@#]|https?:\/\/|\bwww\.|[.!?]\s+\p{L}/iu;
const upperAz=/(?<![\p{L}\d_-])ən çoxu (?=(?:\d|(?:bir(?! neçə)|iki|üç|dörd|beş|altı|yeddi|səkkiz|doqquz|on|iyirmi|otuz|qırx|əlli|altmış|yetmiş|səksən|doxsan|yüz|min)(?!\p{L})))/giu;
function prepareBounds(text,source){
 if(opaque.test(text))return text;
 if(source==='az'){
  return text.replace(upperAz,word=>word.startsWith('Ə')?'Maksimum ':'maksimum ');
 }
 // Sentence-final "shortly" in a future event means soon. It does not
 // name a period of days, or signal the manner of someone's speech.
 if(/\b(?:will|shall)\b|['’]ll\b/iu.test(text)){
  return text.replace(/\b(arrive|start|begin|return|end|depart|leave|open|close|be back|be ready|call you|see you) shortly(?=[.?!]?$)/iu,'$1 soon');
 }
 return text;
}

const levels={
 az:['ən azı','ən çoxu'],
 en:['at least','at most']
};
const limitPattern={
 az:/(?<![\p{L}\d_-])(ən azı?|minimum|ən çoxu?|maksimum)(?!\p{L})/giu,
 en:/\b(at least|a minimum of|no (?:less|fewer) than|at most|a maximum of|no more than|up to)\b/giu
};
const manat=[/^manat(?:a|ı|ın|dan|da|la)?$/iu,/^manats?$/iu];
const countUnits=[
 [/^nəfər/iu,/^(?:people|persons?)$/iu],
 [/^saniyə/iu,/^seconds?$/iu],
 [/^dəqiqə/iu,/^minutes?$/iu],
 [/^saat(?:a|ı|ın|dan|da|lıq)?$/iu,/^hours?$/iu],
 [/^gün(?:ə|ü|ün|dən|də|lük)?$/iu,/^days?$/iu],
 [/^həftə/iu,/^weeks?$/iu],
 [/^ay(?:a|ı|da|dan|ın)?$/iu,/^months?$/iu],
 [/^il(?:ə|i|də|dən|in)?$/iu,/^years?$/iu],
 manat,
 [/^kilometr/iu,/^kilomet(?:er|re)s?$/iu]
];
function oneMatch(text,pattern){
 const matches=[...text.matchAll(pattern)];
 return matches.length===1?matches[0]:null;
}
function amount(text,lang){
 // Match the whole number first. A suffix such as "five" in "twenty
 // five" must never align with a different, isolated five.
 const hits=[...text.matchAll(countPattern[lang])];
 if(hits.length!==1)return null;
 const hit=hits[0],label=hit[0].toLocaleLowerCase(lang).replaceAll('-',' ');
 const n=numberValues[lang].get(label)??Number(label);
 if(!Number.isSafeInteger(n))return null;
 const rest=text.slice(hit.index+hit[0].length);
 const unit=/^ (\p{L}+)/u.exec(rest)?.[1]||'';
 const kind=countUnits.find(pair=>pair[lang==='az'?0:1].test(unit));
 return {n,kind,hit,rest};
}
const numberValues={},countPattern={};
for(const lang of ['az','en']){
 const words=numberNames.slice(1).map((row,index)=>[row[lang].replaceAll('-',' '),index+1]);
 numberValues[lang]=new Map(words);
 const names=words.map(([s])=>s.replace(' ','[ -]')).sort((a,b)=>b.length-a.length);
 countPattern[lang]=new RegExp('(?<!\\d[.,])(?<![\\p{L}\\d_+-])(?:\\d+|'+names.join('|')+')(?![\\p{L}\\d_-]|[.,]\\d)','giu');
}
function restoreBounds(input,answer,source){
 if(opaque.test(input)||opaque.test(answer))return answer;
 if(source==='az'&&/(?<!\p{L})bir azdan (?!çox|az|artıq)/iu.test(input)&&/\bwill\b|['’]ll\b/iu.test(answer)){
  answer=answer.replace(/\bfor a (little while|bit|moment)(?=[.!?]?$)/iu,'in a $1');
 }
 const dest=source==='az'?'en':'az';
 const marker=oneMatch(input,limitPattern[source]);
 if(!marker||/^(?:ən çox|ən az|up to)$/iu.test(marker[0]))return answer;
 if(/(?:\b(?:not|never|under|over|between|nearly|about|than) |(?:deyil|təxminən) )$/iu.test(input.slice(0,marker.index)))return answer;
 const from=amount(input,source),to=amount(answer,dest);
 if(!from||!to||from.n!==to.n||!from.kind||marker.index+marker[0].length+1!==from.hit.index)return answer;
 if(source==='az'&&from.kind===manat&&!to.kind&&/^[.!?]?$/u.test(to.rest)&&
    /\bpay(?:s|ing)?\b|\bpaid\b/iu.test(answer)&&!/[$€£₼]|dollar|euro|manat|AZN/iu.test(answer)){
  const end=to.hit.index+to.hit[0].length;
  answer=answer.slice(0,end)+(to.n===1?' manat':' manats')+answer.slice(end);
 }else if(from.kind!==to.kind)return answer;
 const limits=[...answer.matchAll(limitPattern[dest])];
 const found=limits[0];
 if(limits.length>1||found&&found.index+found[0].length+1!==to.hit.index)return answer;
 const level=m=>Number(/çox|maksimum|at most|maximum|more than|up to/iu.test(m[0]));
 const expected=level(marker);
 if(found&&level(found)===expected)return answer;
 // Avoid doubling natural alternatives or changing a negative construction.
 if(/(?:\b(?:not|only|under|over|about|around|within|roughly|approximately|exactly|than|nearly|between|another|just)\b|təxminən|yalnız|cəmi|qədər|az deyil|çox deyil|artıq deyil|az olmayaraq|çox olmayaraq|[$€£₼%])/iu.test(answer))return answer;
 const index=found?.index??to.hit.index;
 const phrase=levels[dest][expected];
 const opening=index===0?phrase[0].toLocaleUpperCase(dest)+phrase.slice(1):phrase;
 return answer.slice(0,index)+opening+' '+to.hit[0].toLocaleLowerCase(dest)+answer.slice(to.hit.index+to.hit[0].length);
}
