// Check single, explicit details against the date lesson. Avoid aligning
// several days by position since a translation may reorder the clauses.
import '../time-language.js?v=5a9d77413a113ee0';
const {weekdays}=globalThis.SozTimeLanguage;
const days=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const enDay=new RegExp('(?<![\\p{L}\\d_])('+days.join('|')+')(s?)(?: (morning|evening|night|afternoon)s?)?(?![\\p{L}\\d_])','giu');
const azDay=new RegExp('(?<![\\p{L}\\d_])('+[...weekdays].sort((a,b)=>b.length-a.length).join('|')+')( günləri| günü)?(?: (səhər|axşam|gecə|günorta))?(?![\\p{L}\\d_])','giu');
const parts={morning:'səhər',evening:'axşam',night:'gecə',afternoon:'günorta'};
const unsafe=/[\n;“”«»"\x60@#]|https?:\/\/|\bwww\.|[.?!]\s+\p{L}/iu;
// A two-word weekday must count as one, before considering its first
// word. Bazar without günü is ambiguous. Remove a case or a copular
// ending only from the last part of a complete weekday expression.
function weekdayIds(text,lang){
 if(/[\n@#<>]|https?:\/\//iu.test(text)||/\b(?:Black|Good|Easter|Cyber) (?:Friday|Monday|Sunday)\b/iu.test(text))return;
 if(lang==='az')text=text.toLocaleLowerCase('az')
  .replace(/(?<!\p{L})(bazar ertəsi|günü|günləri)(?:n(?:ə|i|də|dən|in)|d[üi]r)(?!\p{L})/gu,'$1')
  .replace(/(?<!\p{L})((?:çərşənbə|cümə) axşamı)(?:n(?:a|ı|da|dan|ın)|dır)(?!\p{L})/gu,'$1')
  .replace(/(?<!\p{L})(şənbə|çərşənbə|cümə)(?:yə|ni|də|dən|nin|dir)(?!\p{L})/gu,'$1');
 const result=[];
 for(const m of text.matchAll(lang==='en'?enDay:azDay)){
  if(lang==='en'){
   result.push(days.findIndex(d=>d.toLowerCase()===m[1].toLowerCase()));
  }else{
   const id=weekdays.indexOf(m[1].toLocaleLowerCase('az'));
   if(id<0||id===0&&!m[2]||/^ (?:ertəs|axşamı|gün[üəl])/u.test(text.slice(m.index+m[0].length)))return;
   result.push(id);
  }
 }
 return result.sort().join(',');
}
export function weekdayCheck(source,lang){
 const ids=weekdayIds(source,lang);
 if(ids)return answer=>weekdayIds(answer,lang==='az'?'en':'az')===ids;
}
function single(text,re){
 const matches=[...text.matchAll(re)];
 return matches.length===1?matches[0]:null;
}
function put(text,match,phrase,lang){
 if(match[0]===phrase)return text;
 if(/^\p{Lu}/u.test(match[0]))phrase=phrase[0].toLocaleUpperCase(lang)+phrase.slice(1);
 return text.slice(0,match.index)+phrase+text.slice(match.index+match[0].length);
}
function weekday(en,az,source){
 const e=single(en,enDay),a=single(az,azDay);
 // A calendar weekday may have been interpreted as a religious term.
 // Only change an explicit calendar reference, never religious observance.
 if(source==='az'&&!e&&a&&a[1].toLocaleLowerCase('az')==='şənbə'&&a[2]&&
    !/şabbat|şənbə ayini|ibadət|sinaqoq|yəhudi|müqəddəs|saxla|riayət/iu.test(az)){
  const literal=single(en,/\b(?:the )?Sabbath(?: day)?\b/giu);
  if(literal)return put(en,literal,a[2]===' günləri'?'Saturdays':'Saturday','en');
 }
 if(!e||!a||/\bFriday the 13th\b/iu.test(en))return source==='en'?az:en;
 if(/(?:\b(?:Black|Good|Easter|Cyber)\s+|[/'’\-])$/iu.test(en.slice(0,e.index))||/^[-/'’]/u.test(en.slice(e.index+e[0].length)))return source==='en'?az:en;
 const day=days.findIndex(d=>d.toLowerCase()===e[1].toLowerCase());
 const index=weekdays.indexOf(a[1].toLocaleLowerCase('az'));
 // Bazar alone may refer to a market. Do not reinterpret the first
 // word of a declined compound such as bazar ertəsinə or cümə axşamına.
 const rest=az.slice(a.index+a[0].length);
 if(index<0||(index===0&&!a[2])||/^ (?:ertəsi|axşamı|gün[ül]|günortadan|səhərdən|gecəsi)/iu.test(rest))return source==='en'?az:en;
 if(source==='az'){
  const part=Object.keys(parts).find(p=>parts[p]===a[3]?.toLocaleLowerCase('az'));
  // Axşamı is part of the weekday. Even with the day correct, a model
  // can invent “Tuesday night”. Preserve separate time cues anywhere
  // in the clause, including an explicitly stated hour or a meal.
  const elsewhere=az.slice(0,a.index)+' '+rest;
  const literalEvening=(index===2||index===4)&&!part&&/^(?:evening|night)$/iu.test(e[3])&&
   !/(?:axşam|gecə|səhər|günorta|sübh|qaranlıq|şər qarış|saat|şam yeməyi|\d{1,2}[:.]\d{2})/iu.test(elsewhere);
  const time=part||(literalEvening?'':e[3]);
  const plural=(a[2]===' günləri'||/s$/iu.test(e[0]))&&!/\b(?:each|every)\s+$/iu.test(en.slice(0,e.index));
  if(day===index&&!part&&!plural&&!literalEvening)return en;
  return put(en,e,days[index]+(time?' '+time:'')+(plural?'s':''),'en');
 }
 const explicit=parts[e[3]?.toLowerCase()];
 const recurring=/s$/iu.test(e[0])&&!/(?<!\p{L})hər\s*$/iu.test(az.slice(0,a.index));
 if(day===index&&(!explicit||explicit===a[3])&&(!recurring||a[2]===' günləri'))return az;
 // Çərşənbə axşamı is Tuesday, cümə axşamı is Thursday. Spell out
 // “günü axşam” for an actual Wednesday or Friday evening.
 const suffix=recurring?' günləri':explicit||day===0?' günü':a[2]||'';
 return put(az,a,weekdays[day]+suffix+(explicit||a[3]?' '+(explicit||a[3]):''),'az');
}

const enMeal=/\b(breakfast|lunch|dinner|supper)(?:time)?\b/giu;
const azMeal=/(?<![\p{L}\d_])(?:(səhər|günorta|nahar|axşam|şam) yeməyi(ndən|ndə|nə|ni|nin|lə)?|(nahar)(dan|da|a|ı|ın|la)?)(?![\p{L}\d_])/giu;
const mealName={səhər:'breakfast',günorta:'lunch',nahar:'lunch',axşam:'dinner',şam:'dinner'};
const inflections={'':'',dan:'ndən',da:'ndə',a:'nə',ı:'ni',ın:'nin',la:'lə'};
function meal(en,az,source){
 const e=single(en,enMeal),a=single(az,azMeal);
 const kind=mealName[(a?.[1]||a?.[3]||'').toLocaleLowerCase('az')];
 if(/\b(?:brunch|midday dinner|school dinner|dinner (?:party|jacket|plate|table|ware)|lunch break|lunch box|lunch money|bed and breakfast)\b/iu.test(en))return source==='en'?az:en;
 if(source==='az'){
  if(!kind)return en;
  // In a complete question the source identifies the meal, the time
  // and the past action. The decoder may even drop the meal or suggest
  // a future action, so don't require a particular English paraphrase.
  const prep=/^(?:(bu gün|dünən|srağagün) )?(?:(?:səhər|günorta|nahar|axşam|şam) yeməyini|naharı) kim (hazırla(?:yıb|dı)|bişir(?:ib|di))\??$/iu.exec(az.toLocaleLowerCase('az'));
  if(prep){
   const when={'bu gün':' today',dünən:' yesterday',srağagün:' the day before yesterday'}[prep[1]]||'';
   return 'Who '+(prep[2].startsWith('bişir')?'cooked ':'made ')+kind+when+'?';
  }
  if(e){
   // Bir yerdə / birlikdə in an invitation describes company, even
   // if the decoder already got the meal right.
   if(/^(?:(?:sən|siz) )?(?:bir yerdə|birlikdə) (?:\p{L}+ ){1,2}yemək istəyir(?:sən|siniz)\?$/iu.test(az)&&
      /^(?:do you want|would you like) to (?:eat|have) (?:some )?(?:breakfast|lunch|dinner|supper)(?: somewhere)?\?$/iu.test(en))
    return en.replace(/\b(?:eat|have) .+\?$/iu,'have '+kind+' together?');
   if(e[1].toLowerCase()===kind||kind==='dinner'&&/^supper$/iu.test(e[1]))return en;
   return put(en,e,kind,'en');
  }
  if(en.match(enMeal))return en;
  if((a[2]==='nə'||a[4]==='a')&&/bizə gəl|evə gəl/iu.test(az))
   return en.replace(/\bcome (?:to us|to our (?:house|place)|home|over)(?=[.!?]*$)/iu,w=>w+' for '+kind);
  if(/(?<!\p{L})bir yerdə(?!\p{L})/iu.test(az)&&/yemək istəyir/iu.test(az))
   return en.replace(/\beat (?:somewhere|together)(?=[.?]*$)/iu,'have '+kind+' together');
  return en;
 }
 if(!e)return az;
 const wanted=e[1].toLowerCase().replace('supper','dinner');
 if(kind===wanted)return az;
 const prefix={breakfast:'səhər',lunch:'günorta',dinner:'axşam'}[wanted];
 if(!a){
  // Restore a lost modifier only on an unambiguous meal-time adjunct.
  if(!/\b(?:before|after|during) (?:breakfast|lunch|dinner|supper)\b/iu.test(en)||/yemək\s+\p{L}+maq|nahar|yeməyi|şam et/iu.test(az))return az;
  const adjunct=single(az,/(?<!\p{L})yemək(dən (?=əvvəl|sonra)|(?= zamanı))/giu);
  return adjunct?put(az,adjunct,prefix+' yeməyi'+(adjunct[1]?'ndən ':''),'az'):az;
 }
 if(a[3]&&!a[4]&&/^ (?:et|ed|elə)/iu.test(az.slice(a.index+a[0].length))){
  return wanted==='dinner'?put(az,a,'şam','az'):az;
 }
 return put(az,a,prefix+' yeməyi'+(a[2]||inflections[a[4]||'']),'az');
}

// All evening, all night and all day differ even in otherwise fluent
// translations. Limit the comparison to one explicit duration phrase.
const durations={morning:'səhər',evening:'axşam',night:'gecə',day:'gün'};
const spanEn=/\b(?:all|the whole|the entire) (morning|evening|night|day)(?: long)?\b/giu;
const spanAz=/(?<!\p{L})(?:(?:bütün|bütöv) (səhər|axşam|gecə|gün)(?: boyu)?|(səhər|axşam|gecə|gün) boyu)(?!\p{L})/giu;
function duration(en,az,source){
 const e=single(en,spanEn),a=single(az,spanAz);
 if(!e||!a||/\b(?:all day and|day and night|night and day|night long ago|night shifts?|all night trains?)\b/iu.test(en))return source==='en'?az:en;
 const time=(a[1]||a[2]).toLocaleLowerCase('az');
 const name=e[1].toLowerCase();
 if(durations[name]===time)return source==='en'?az:en;
 if(source==='en')return put(az,a,a[0].replace(/səhər|axşam|gecə|gün/iu,durations[name]),'az');
 const expected=Object.keys(durations).find(k=>durations[k]===time);
 return expected?put(en,e,e[0].replace(/morning|evening|night|day/iu,expected),'en'):en;
}

// A postponement leaves the event on the calendar. A cancellation
// removes it. Only compare one explicit change in a single sentence.
const eventAz=/(?<!\p{L})(?:reys|uçuş|oyun|matç|görüş|iclas|toplantı|tədbir|imtahan|konsert|dərs|məşq|yarış|səfər|səyahət|müsahibə|konfrans|festival|tamaşa)\p{L}*(?!\p{L})/giu;
const eventEn=/\b(?:flight|game|match|meeting|appointment|event|exam|concert|class|lesson|practice|race|trip|interview|conference|festival|show)s?\b/giu;
const changeAz=/(?<!\p{L})(təxirə salın|ləğv (?:edil|olun))(\p{L}+)(?!\p{L})/giu;
const changeEn=/\b(postpone[sd]?|cancel(?:s|l?ed)?)\b/giu;
const datesAz=/(?:sabaha|birisi günə|gələn (?:həftəyə|aya|ilə)|bazar ertəsinə|(?:çərşənbə|cümə) axşamına|(?:bazar|şənbə|çərşənbə|cümə) gününə|(?:cümə|şənbə|çərşənbə)yə|\d{1,2}-n?[aə]) keçir(?:ildi|ilib|iləcək)(?!\p{L})/iu;
const heldOn=/\bheld (?:on )?((?:(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day|tomorrow|next (?:week|month|year)|(?:January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}(?:st|nd|rd|th)?))\b/giu;
function eventChange(az,en,intoAz){
 const original=intoAz?az:en;
 if(!single(az,eventAz)||!single(en,eventEn))return original;
 const a=single(az,changeAz),e=single(en,changeEn);
 if(!a&&!e&&!intoAz&&!/(?:ləğv|təxirə)/iu.test(az)&&datesAz.test(az)){
  // Dative gününə marks a new date. Locative or bare günü can
  // simply tell us when the event took place.
  const held=single(en,heldOn);
  if(held&&!/\b(?:moved|rescheduled|postponed|cancell?ed)\b/iu.test(en))
   return put(en,held,'moved to '+held[1],'en');
 }
 if(!a||!e||/təxirə .+ləğv|ləğv .+təxirə|ertələ|gecikdir/iu.test(az)||
    /\b(?:delay(?:ed)?|rescheduled|called off|put off|moved to)\b/iu.test(en))return original;
 const postponed=a[1].toLocaleLowerCase('az').startsWith('təxirə');
 if(postponed===/^postpone/iu.test(e[0]))return original;
 if(intoAz){
  // salın- and olun- share back vowels, but not every suffix.
  // Use matched forms only. Preserve the original number and tense.
  const suffixes=[['dı','di','du'],['dılar','dilər','dular'],['ır','ir','ur'],['ıb','ib','ub'],
   ['ıbsa','ibsə','ubsa'],['ıbmış','ibmiş','ubmuş'],['mış','miş','muş'],
   ['acaq','əcək','acaq'],['madı','mədi','madı'],['mayıb','məyib','mayıb'],['mayacaq','məyəcək','mayacaq']];
  const index=postponed?0:/edil$/iu.test(a[1])?1:2;
  const forms=suffixes.find(row=>row[index]===a[2]);
  if(!forms)return original;
  return put(az,a,postponed?'ləğv olun'+forms[2]:'təxirə salın'+forms[0],'az');
 }
 const word=postponed?'postpone':'cancel';
 const verb=/ed$/iu.test(e[0])?postponed?'postponed':'canceled':word+(/s$/iu.test(e[0])?'s':'');
 const result=put(en,e,verb,'en');
 if(!postponed)return result;
 if(/(?:sabaha|gələn (?:həftəyə|aya|ilə)) təxirə salın/iu.test(az))
  return result.replace(/\bpostponed (tomorrow|next (?:week|month|year))\b/iu,'postponed until $1');
 if(/sabahkı /iu.test(az))
  return result.replace(/^The (\w+) (was|has been) postponed tomorrow\b/u,"Tomorrow's $1 $2 postponed");
 return result;
}

// Deadline and elapsed time are distinct. A sentence about learning
// something "in time" may well mean zamanla, so require a timed action.
const timedAz=/(?<!\p{L})vaxtında (?:xəbər(?:dar| ver| tut)|çat|gəl|qayıt|göndər|bildir|yola çıx|təqdim et|təqdim ed|de(?:[mdy]|sə)|ödə|başla)/iu;
const deadlineEn=/\b(?:in|on) time\b/iu;
const arrivalEn=/\b(?:arriv\w*|reach(?:es|ed|ing)?|warn(?:s|ed|ing)?|notif(?:y|ies|ied|ying)|inform(?:s|ed|ing)?|alert(?:s|ed|ing)?|send(?:s|ing)?|sent|submit(?:s|ted|ting)?|deliver(?:s|ed|ing)?|finish(?:es|ed|ing)?|pay(?:s|ing)?|paid|tell|told)\b/iu;
const receivingAz=/(?<!\p{L})xəbər tut(?:du|muş|ub|acaq|ur|ma(?:dı|yıb))\p{L}*(?!\p{L})/iu;
const notifyAz=/(?<!\p{L})(?:xəbər ver|bildir|məlumat ver|danış|de[dy]|açıqla|bəyan et)/iu;
const receivesEn=/\b(?:(?:finds?|found|finding) out|learn(?:s|t|ed|ing)?|hear(?:s|d)?|became aware|was informed|were informed|got word|discovered)\b/iu;
function deadline(text,lang){
 if(lang==='az')return timedAz.test(text)&&
  !/(?<!\p{L})(?:indi|o vaxt|həmin vaxt|bu vaxt|zamanla|(?:iş|nahar|dərs|oyun|müharibə|imtahan|fasilə) vaxtında)(?!\p{L})/iu.test(text);
 return deadlineEn.test(text)&&arrivalEn.test(text)&&
  !/(?:^|[,;] )in time\b|\b(?:point|moment|back|changes?|travel|step|difference) in time\b|\b(?:in|on) time (?:for|and|with|zones?)\b/iu.test(text);
}
export function timingCheck(text,lang){
 if(unsafe.test(text))return;
 const checks=[];
 if(deadline(text,lang))checks.push(lang==='az'?/\b(?:(?:in|on) time|promptly|punctually|timely|soon enough|on schedule)\b/iu:
  /(?<!\p{L})(?:vaxtında|vaxtlı-vaxtında|zamanında)(?!\p{L})/iu);
 if(lang==='az'){
  if(receivingAz.test(text)&&!notifyAz.test(text))checks.push(receivesEn);
  if(/(?<!\p{L})dünən(?:ki)?(?!\p{L})/iu.test(text))checks.push(/\byesterday\b/iu);
  if(/(?<!\p{L})bu gün(?:kü)?(?!\p{L})/iu.test(text))checks.push(/\b(?:today|this day)\b/iu);
  if(/(?<!\p{L})sabah(?:kı)?(?!\p{L})/iu.test(text)&&!/xeyir|sabah-sabah/iu.test(text))checks.push(/\btomorrow\b/iu);
 }
 if(checks.length)return option=>checks.every(re=>re.test(option));
}
function restoreTiming(input,answer,source){
 if(source==='en'&&/\btraffic jams?\b/iu.test(input)&&!/\b(?:jam|preserves?)\b/iu.test(input.replace(/\btraffic jams?\b/giu,''))){
  const jam=single(answer,/(?<!\p{L})(?:trafik|nəqliyyat) mürəbbəsi(\p{L}*)/giu);
  const forms=new Map([['','tıxac'],['nə','tıxaca'],['ni','tıxacı'],['ndə','tıxacda'],['ndən','tıxacdan'],['nin','tıxacın']]);
  if(jam&&forms.has(jam[1]))answer=put(answer,jam,forms.get(jam[1]),'az');
 }
 if(source==='az'&&receivingAz.test(input)&&!notifyAz.test(input)&&!receivesEn.test(answer)){
  // xəbər tutdu receives the news. xəbər verdi passes it on.
  const reported=single(answer,/\b(?:reported|announced|stated) that\b/giu);
  if(reported&&!/\b(?:was|were|been|is|are|have|has|had) (?:reported|announced|stated) that\b/iu.test(answer))
   answer=put(answer,reported,'found out that','en');
 }
 if(!deadline(input,source))return answer;
 if(source==='en'){
  const over=single(answer,/(?<!\p{L})(?:zamanla|vaxt keçdikcə)(?!\p{L})/giu);
  if(over&&!/vaxtında|zamanında/iu.test(answer)&&!/\b(?:over time|eventually|gradually)\b/iu.test(input))
   return put(answer,over,'vaxtında','az');
 }else if(!deadlineEn.test(answer)){
  const now=single(answer,/\b(?:(?:right )?now|at (?:this |that |the )?time)\b/giu);
  if(now&&!/\b(?:by now|now that|now and then)\b/iu.test(answer))
   return put(answer,now,'in time','en');
 }
 return answer;
}

// Keep adjacent sentences separate when a specific meal, duration or
// weekday would otherwise get mixed with its neighbour.
export function hasScheduleDetails(text,lang){
 const patterns=lang==='en'?[enDay,spanEn,enMeal,changeEn]:[azDay,spanAz,azMeal,changeAz];
 if(deadline(text,lang)||lang==='az'&&(datesAz.test(text)||receivingAz.test(text)))return true;
 return patterns.some(pattern=>single(text,pattern));
}

export function restoreScheduleDetails(input,answer,source){
 if(unsafe.test(input)||unsafe.test(answer))return answer;
 const intoAz=source==='en';
 answer=restoreTiming(input,answer,source);
 answer=intoAz?eventChange(answer,input,true):eventChange(input,answer,false);
 // Avoid two successive -dan sonra clauses for "when" and "after".
 // A separate time phrase following the return keeps its own postposition.
 if(intoAz&&/^when (?:I|you|we|they|he|she) (?:gets? back|returns?), .+\bafter\b/iu.test(input))
  answer=answer.replace(/^(?:(mən|biz|siz|sən|o|onlar) )?(?:geri )?qayıtdıqdan sonra(?= .+d[əa]n sonra\b)/iu,
   (_,subject)=>subject?subject+' qayıdanda':'Qayıdanda');
 const byDay=intoAz?weekday(input,answer,source):weekday(answer,input,source);
 const byMeal=intoAz?meal(input,byDay,source):meal(byDay,input,source);
 return intoAz?duration(input,byMeal,source):duration(byMeal,input,source);
}
