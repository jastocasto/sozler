import {canRestoreQuestion,questionCues} from './question-cues.js?v=c859b5eff3357368';

// Split off a stance marker only when it governs a complete clause. Translate
// the variable clause with the same model, retaining its names, tense and actor.
const lowerEnglish=/^(The|My|Your|His|Her|Our|Their|We|They|You|He|She|It|This|That|There|Nobody|No one|A|An)(?=\s|'|’)/u;
const lowerAzerbaijani=/^(Mən|Sən|O|Biz|Siz|Onlar|Bu|Bir|Heç|Bütün|Hər|Artıq|Hələ|Bizim|Sizin|Mənim|Onun|Onların)(?=\s)/u;
function opening(text,lang,source='') {
 // In Azerbaijani a translated object often moves to the front. Preserve
 // potential proper nouns and acronyms when the source contains a name.
 if(lang==='az'&&source&&!/\b[A-Z][a-z]+/u.test(source.replace(/\b(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)s?\b/gu,'').replace(/^(?:I|We|You|He|She|They|The|My|Our|It|Luckily|Fortunately)\b/u,''))){
  return text.replace(/^\p{Lu}(?=\p{Ll})/u,letter=>letter.toLocaleLowerCase('az'));
 }
 return text.replace(lang==='az'?lowerAzerbaijani:lowerEnglish,word=>word.toLocaleLowerCase(lang));
}
function framed(input,prefix,language) {
 return {input,render:clause=>prefix+opening(clause,language,input)};
}

// Eventive past only. “She almost always walks” and “it is nearly noon”
// quantify frequency or degree and must retain an ordinary translation.
const pastEvent=/^(?:[a-z]+ed|fell|forgot|lost|left|missed|broke|went|ran|drove|took|sent|gave|bought|sold|got|said|wrote|won|chose|caught|cut|hit|put|threw|flew|drew|made|paid|spoke|swam|tore|woke|ate|drank)(?=\s|[.!…]|$)/iu;
const directive=/^(?:pay|open|close|touch|share|send|enter|leave|forget|cross|sign|tell|give|take|go|park|drive|walk|stop|turn|move|use|press|click|switch|disconnect|plug|remove|bring|interrupt|post|publish|copy|delete|read|write|miss|feed|mix|add|start|put|break|buy|sell|let|drink|eat)\b/iu;
const deadline=/\b(?:arriv\w*|reach\w*|finish\w*|tell|told|warn\w*|notif\w*|get|got|send|sent|call(?:ed)?|return\w*|submit\w*)\b[^.!?;]*\bin time(?=[.!?…]?$| (?:for|to)\b)/iu;

// Compare only a single capitalized subject of a marked clause. An ordinary
// sentence-initial common noun, a place adjective or a different argument
// must never be “corrected” into a person.
const subjectAfterMarker=/^(?:[Ss]ən demə,? |[Gg]ərək |[Nn]ə yaxşı ki,? |[Yy]axşı ki,? )(\p{Lu}\p{Ll}+)(?= )/u;
let names;
export async function namedSubject(text) {
 const match=subjectAfterMarker.exec(text);
 if(!match||/^(?: üçün| ilə| kimi| haqqında| barəsində| əvəzinə| barədə)(?= |$)/u.test(text.slice(match[0].length)))return null;
 const spelling=match[1];
 if(!globalThis.SozNameSpellings){
  try{await import('../name-spellings.js?v=3b6f3f57f03734d4');}catch{return null;}
 }
 names??=new Set(Object.values(globalThis.SozNameSpellings).flatMap(list=>list.split(' ')));
 return names.has(spelling)?spelling:null;
}
export function retainName(answer,name){
 if(!name)return answer;
 // Require a proper-name subject in *both* languages. Leave pronouns,
 // articles and common English openers intact.
 return answer.replace(/^((?:It turns out |Luckily, )?)(\p{Lu}\p{Ll}+)(?= (?:has|had|should|will|must|is|was|said|called|told|went|came|bought|registered)\b)/u,
  (full,prefix,word)=>/^(?:He|She|It|The|There|This|That|We|They|What|Who|Someone|Nobody|Everyone)$/u.test(word)?full:prefix+name);
}
export function deadlineWording(source,output) {
 return deadline.test(source)&&!/^in time\b/iu.test(source)&&!/\b(?:over time|eventually)\b/iu.test(source)
  ?output.replace(/(^|[^\p{L}])(zamanla)(?!\p{L})/giu,(_,start,word)=>start+(word==='Zamanla'?'Vaxtında':'vaxtında')):output;
}

export function needsModalForms(text){
 return /(?:^|[.!?…]\s+|\n)\s*(?:(?:(?:mən|sən|o|biz|siz|onlar) )?gərək|az qaldı)\s/iu.test(text);
}

// A bare conditional is used only inside the engine to elicit the English
// participle with its own subject and complements. Reject incomplete parses.
function obligation(clause){
 const match=/^if (?:only )?([^,;.!?]{1,70}?) (?:had( not|n['’]t)?|would have) (.+)$/iu.exec(clause);
 if(!match)return null;
 const [,subject,negative,action]=match;
 if(/^(?:a|an|the|any|some|no|to)\b/iu.test(action))return null;
 return subject[0].toUpperCase()+subject.slice(1)+(negative?" shouldn't have ":" should have ")+action;
}
const pastPersons=new Map([['ım','ım'],['im','ım'],['ın','ın'],['in','ın'],['ı','ı'],['i','ı'],
 ['ıq','ıq'],['ik','ıq'],['ınız','ınız'],['iniz','ınız'],['ılar','ılar'],['ilər','ılar']]);
function modalReading(text,forms){
 if(!forms||/[,;:]/u.test(text))return null;
 let m=/^gərək\s+(.*?)([\p{L}]+[aə])yd(ınız|iniz|ılar|ilər|ım|im|ın|in|ıq|ik|ı|i)([.!…]*)$/iu.exec(text);
 if(m&&!/(?:^|\s)(?:sabah|birigün|gələn (?:ay|həftə|il))(?=\s)/iu.test(m[1])){
  const perfect=forms.optatives.get(m[2].toLocaleLowerCase('az'))?.perfect;
  if(perfect)return {input:'Əgər '+m[1]+perfect+' olsayd'+pastPersons.get(m[3])+m[4],render:obligation};
 }
 // “Siz gərək … edəsiniz” is present advice. The same inflection engine
 // can express the obligation explicitly and preserve its grammatical person.
 m=/^((?:mən|sən|o|biz|siz|onlar) )?gərək\s+(.*?)([\p{L}]+)([.!…]*)$/iu.exec(text);
 const necessary=m&&forms.necessity?.(m[3].toLocaleLowerCase('az'));
 if(necessary)return {input:(m[1]||'')+m[2]+necessary+m[4],render:answer=>{
  if(!/\b(?:should|must|needs?|have to|has to|ought to|supposed to)\b/iu.test(answer))return null;
  if(/(?:^|\s)sabah(?=\s)/iu.test(text)&&!/(?:səhər|sabah tezdən|sabah erkən)/iu.test(text))
   answer=answer.replace(/\bin the morning\b/iu,match=>match[0]==='I'?'Tomorrow':'tomorrow');
  return answer;
 }};
 m=/^az qaldı\s+(.*?)([\p{L}]+)([.!…]*)$/iu.exec(text);
 const past=m&&forms.imminent.get(m[2].toLocaleLowerCase('az'));
 return past?{input:'Az qala '+m[1]+past+m[3],render:answer=>/\b(?:almost|nearly)\b/iu.test(answer)?answer:null}:null;
}

export function clauseReading(text,lang,forms){
 if(/[\n;“”«»"]/u.test(text))return null;
 if(lang==='az'){
  const lead=/^(zəhmət olmasa|deyəsən|görəsən)(?:,\s*|\s+)(?!ki(?:\s|,|$))([\p{L}\p{N}][^.!?]*[.!?]?)$/iu.exec(text);
  if(lead){
   const marker=lead[1].toLocaleLowerCase('az'),input=lead[2];
   if(marker==='zəhmət olmasa')return {input,render:answer=>{
    if(/\bplease\b/iu.test(answer))return answer;
    return answer.replace(/([.!?]?)$/u,(_,end)=>', please'+(end||'.'));
   }};
   if(marker==='deyəsən'&&!input.endsWith('?'))return framed(input,'It seems ','en');
   if(marker==='görəsən'&&(input.endsWith('?')||canRestoreQuestion(input,questionCues(input))))return {input:input.replace(/\??$/u,'?'),render:answer=>{
    // A direct question accepts a trailing “I wonder” without inverting its subject.
    if(/\bI wonder\b/iu.test(answer))return answer;
    return answer.replace(/[.!?]*$/u,', I wonder?');
   }};
  }
 }
 if(/[?]\s*$/u.test(text))return null;
 if(lang==='en'){
  if(/^(?:I|we|you|they|he|she) (?:arrived|got to|reached|returned|came)\b[^,;.!?]* in time for (?:the |our |my |your |his |her |their |a |an )?(?:meeting|interview|appointment|flight|class|lesson|concert|show|game|exam)\b/iu.test(text))
   return {input:text.replace(/ in time for /iu,' without being late for '),render:answer=>answer};
  let m=/^(it turns out that|it turned out that|as it turns out,|as it turned out,)\s+(.+)$/iu.exec(text);
  if(m)return framed(m[2],/turned/iu.test(m[1])?'Məlum oldu ki, ':'Sən demə, ','az');
  m=/^(?:luckily|fortunately),\s+(.+)$/iu.exec(text);
  if(m)return framed(m[1],'Yaxşı ki, ','az');
  // A handheld object can physically fall. Phone calls and prices can also
  // “drop”, so restrict the reading to a concrete, possessed direct object.
  m=/^(I|you|we|he|she|they) ((?:almost |nearly |accidentally )?)dropped ((?:my|your|his|her|our|their) (?:phone|keys|glass|cup|pen|camera|wallet|book|plate|passport))([.!…]*)$/iu.exec(text);
  if(m){
   const input=m[1]+' lost '+m[3]+m[4],near=/almost|nearly/iu.test(m[2]);
   return {input,render:answer=>{
    const endings={m:'m',n:'n','':'',k:'q',niz:'nız','lər':'lar'};
    const verb=/(?:^|\s)itirdi(m|niz|k|lər|n)?(?=[.!…]*$)/iu;
    if(!verb.test(answer))return null;
    const clause=answer.replace(verb,(_,ending)=>' yerə saldı'+endings[ending||'']).trim();
    return near?'Az qala '+opening(clause,'az',input):m[2]?'Təsadüfən '+opening(clause,'az',input):clause;
   }};
  }
  m=/^(I|you|we|he|she|they) (?:nearly|almost) (.+)$/iu.exec(text);
  if(m&&pastEvent.test(m[2]))return framed(m[1]+' '+m[2],'Az qala ','az');
  m=/^you must(?: not|n['’]t)\s+(.+)$/iu.exec(text);
  if(m&&directive.test(m[1]))return {input:'You are not allowed to '+m[1],render:answer=>
   answer.replace(/(m[əa][kq]) (?:mümkün|lazım) deyil(?=[.!…]*$)/u,'$1 olmaz')};
  return null;
 }
 const modal=modalReading(text,forms);
 if(modal)return modal;
 // Intransitive alışmaq with a combustible subject means to catch fire.
 // A dative experiencer's complement (soyuğa alışdı) cannot match here.
 const ignition=/(?:^|\s)(?:odun|kağız|ot|kömür|saman|pərdə)(?: (?:birdən|dərhal|tez|gec))? (alışdı|alışmadı)([.!…]*)$/iu.exec(text);
 if(ignition&&!/[,;:]/u.test(text)){
  const negative=ignition[1].toLocaleLowerCase('az')==='alışmadı';
  return {input:text.replace(/alış(?:ma)?dı(?=[.!…]*$)/iu,negative?'alovlanmadı':'alovlandı'),render:answer=>{
   if(negative)return /\b(?:not|didn't|didn’t|never)\b/iu.test(answer)
    ?answer.replace(/\bset fire(?=[.!…]*$)/iu,'catch fire'):null;
   const event=answer.replace(/\b(?:was|were) ((?:immediately |quickly |suddenly )?)(?:burning|ignited|on fire)\b/iu,'$1caught fire');
   return /\b(?:caught fire|ignited|caught alight|burst into flames|started (?:to burn|burning))\b/iu.test(event)?event:null;
  }};
 }
 let m=/^(?:nə yaxşı ki|yaxşı ki)\s*,?\s+(.+)$/iu.exec(text);
 if(m)return framed(m[1],'Luckily, ','en');
 // The same two words can mean “you, don't tell”. Only infer a discovery
 // when punctuation or reported morphology supports that reading.
 m=/^sən demə(,?)\s+(.+)$/iu.exec(text);
 if(m?.[1]&&speakingInstead(m[2])){
  const subject=/^biz /iu.test(m[2])?'we':'I';
  const ending=m[2].match(/[.!…]+$/u)?.[0]||'';
  const message=/danış/iu.test(m[2])?'do the talking':'say it';
  return {input:m[2],render:()=>`Don't say anything. ${subject==='I'?"I'll":"We'll"} ${message}${ending}`};
 }
 if(m&&!/^(?:ki(?=\s)|qoy(?:\s|$)|(?:mən|o|biz|onlar) (?:deyərəm|deyəcəyəm|deyim|desin|deyək|desinlər|danışım|danışsın)(?=[.!…\s]|$))/iu.test(m[2])&&
    (m[1]||/(?:imiş|[miy][ıiuü]ş)(?:[\p{L}]*)(?=[.!…]|$)/u.test(m[2]))){
  return {input:m[2],render:answer=>'It turns out '+opening(answer.replace(/^(?:apparently,? |it turns out (?:that )?)/iu,''),'en')};
 }
 return null;
}

export function speakingInstead(clause){
 return /^(?:mən (?:deyərəm|deyim|deyəcəyəm|danışım)|biz (?:deyərik|deyək|deyəcəyik|danışaq))[.!…]*$/iu.test(clause);
}
