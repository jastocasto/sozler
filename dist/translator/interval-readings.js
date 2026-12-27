import {numberNames} from './clock-readings.js?v=d9a4fa1053fd6ac9';
import {verbs} from './transfer-lexicon.js?v=ad6a77b2e15a58f1';
// Recurrence is different from counting two days, or doing something twice
// in one day. Keep a single interval tied to its verb across word orders.
const periods=[
 // unit, ordinary time phrase in Azerbaijani, alternate time phrase, adverb
 ['day','hər gün','iki gündən bir','daily'],
 ['week','hər həftə','iki həftədən bir','weekly'],
 ['month','hər ay','iki aydan bir','monthly'],
 ['year','hər il','iki ildən bir','yearly'],
 ['morning','hər səhər','günaşırı səhərlər'],
 ['evening','hər axşam','günaşırı axşamlar'],
 ['night','hər gecə','günaşırı gecələr']
];
const weekdays=['bazar ertəsi','çərşənbə axşamı','çərşənbə','cümə axşamı','cümə','şənbə','bazar günü'];
for(const [i,name] of ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].entries()){
 periods.push([name,'hər '+weekdays[i],'iki həftədən bir '+weekdays[i]]);
}
const upper=(s,lang)=>s[0].toLocaleUpperCase(lang)+s.slice(1);
const figures=s=>(s.match(/\d+/gu)||[]).join('|');
const unsafe=/[\n;:“”«»"\x60@#]|https?:\/\/|\bwww\./iu;
const forms={az:new Map(),en:new Map()};
for(const [unit,az,alternate,adverb] of periods){
 const en='every '+unit;
 const row={unit,az,en,alternate,adverb};
 const word=unit.toLowerCase();
 for(const item of ['every other '+word,'on alternate '+word+'s','alternate '+word+'s']){
  forms.en.set(item,row);
 }
 if(!adverb)continue;
 const explicit={...row,explicit:true};
 forms.en.set('every two '+word+'s',explicit);
 forms.az.set(alternate,explicit);
 forms.az.set('hər '+alternate,explicit);
 forms.az.set(alternate.replace(/^iki /u,'bir '),row);
 forms.az.set(az.slice(4)+'aşırı',row);
}
const patterns={};
for(const lang of ['en','az']){
 const keys=[...forms[lang].keys()].sort((a,b)=>b.length-a.length);
 patterns[lang]=new RegExp('(?<![\\p{L}\\p{N}_-])(?:'+keys.join('|')+')(?![\\p{L}\\p{N}_-])','gu');
}

function parse(text,lang){
 if(text.length>380||unsafe.test(text))return;
 const folded=text.toLocaleLowerCase(lang);
 const matches=[...folded.matchAll(patterns[lang])];
 if(matches.length!==1||text.length!==folded.length)return;
 const [{index,0:key}]=matches;
 const row=forms[lang].get(key);
 let left=text.slice(0,index),right=text.slice(index+key.length);
 // A range, a comparison, and "every other day of the week" do not
 // establish a recurring appointment. Neither does "one day later".
 if(lang==='az'&&(/^\s+\p{L}+(?:yə|ya|ə|a) (?:qədər|kimi)(?!\p{L})/iu.test(right)||/^(?: az| qədər| (?:günə?|həftə(?:yə)?|ilə?|aya?|saata?|dəqiqə(?:yə)?|dəfə|neçə|söz|addım|çox|artıq|artıqca|azacıq))(?!\p{L})/iu.test(right)||
    /(?:^|\s)(?:son|əvvəlki|bu|həmin|ötən|keçən|ilk)\s+$/iu.test(left)))return;
 if(lang==='en'&&(/^\s+(?:of|off|than|except|or|and|that|when|in which|but|from|to)\b/iu.test(right)||
    /\b(?:like|unlike|as|almost all|for)\s+$/iu.test(left)))return;
 if(key.startsWith('alternate ')&&left)return;
 let contrast=false,ordinaryFirst=false;
 const ordinary=row[lang];
 const negative=lang==='az'?' yox, ':', not ';
 if(lang==='en'&&right.toLowerCase().startsWith(negative+ordinary.toLowerCase())||
    lang==='az'&&left.toLocaleLowerCase('az').endsWith(ordinary+negative)){
  contrast=true;
  if(lang==='az')left=left.slice(0,-(ordinary+negative).length);
  else right=right.slice((negative+ordinary).length);
 }else if(lang==='en'&&left.toLowerCase().endsWith(ordinary.toLowerCase()+negative)||
          lang==='az'&&right.toLocaleLowerCase('az').startsWith(negative+ordinary)){
  contrast=true;ordinaryFirst=true;
  if(lang==='en')left=left.slice(0,-(ordinary+negative).length);
  else right=right.slice((negative+ordinary).length);
 }
 if(contrast&&((lang==='en'&&right&&!/^[.!?]$/u.test(right))||
    (lang==='az'&&left&&!/\s$/u.test(left))))return;
 if(lang==='en'?/\b(?:every|each|alternate|once|twice|daily|weekly|monthly|yearly)\b/iu.test(left+' '+right):
   /(?:^|\s)(?:hər|dəfə|gündəlik|həftəlik|aylıq|illik)(?!\p{L})/iu.test(left+' '+right))return;
 // A clause with an independent denial needs its own polarity check.
 // Never let a shortened retry turn "don't" into an affirmative schedule.
 if(/\b(?:not|cannot|never|without)\b|n['’]t\b|(?:^| )(?:yox|heç|deyil)(?!\p{L})|m[ıiuü]r(?:[ıiuü]?[kq]|[əa]m|s[əa]n|s[ıiuü]n[ıiuü]z|l[əa]r)?(?!\p{L})/iu.test(left+' '+right))return;
 const en=row.explicit?'every two '+row.unit+'s':'every other '+row.unit;
 const az=row.alternate;
 return {left,right,row,contrast,
  az:!contrast?az:ordinaryFirst?az+' yox, '+row.az:row.az+' yox, '+az,
  en:!contrast?en:ordinaryFirst?row.en+', not '+en:en+', not '+row.en};
}

// A single stay can have two independent counts. Retain both even if
// the model would repeat the first one or translate gecə as "evening".
const stays=[
 ['I','mən','qaldım','qalacağam'],['we','biz','qaldıq','qalacağıq'],
 ['you','sən','qaldın','qalacaqsan'],['you','siz','qaldınız','qalacaqsınız'],
 ['they','onlar','qaldılar','qalacaqlar']
];
function stay(text,lang){
 if(!/gecə|nights?/iu.test(text))return;
 const end=text.match(/[.!]$/u)?.[0]||'';
 const s=text.slice(0,text.length-end.length).toLocaleLowerCase(lang);
 const clause=lang==='az'?s.match(/^(?:(mən|sən|siz|biz|onlar) )?(.+?) gün(?:,| və)? (.+?) gecə (\p{L}+)$/u):
  s.match(/^(i|we|you|they) (stayed|will stay) (?:for )?(.+?) days?(?:,| and) (.+?) nights?$/u);
 if(!clause)return;
 const person=stays.find(([en,az,past,future])=>lang==='az'?
  (!clause[1]||clause[1]===az)&&(past===clause[4]||future===clause[4]):en.toLowerCase()===clause[1]);
 if(!person)return;
 const target=lang==='az'?'en':'az';
 function count(raw){
  if(/^[1-9]\d{0,2}$/u.test(raw))return raw;
  return numberNames.find(pair=>pair[lang]===raw)?.[target];
 }
 const days=count(clause[lang==='az'?2:3]),nights=count(clause[lang==='az'?3:4]);
 if(!days||!nights)return;
 const plural=v=>v==='one'||v==='1'?'':'s';
 if(lang==='az'){
  const action=clause[4]===person[2]?'stayed':'will stay';
  return upper(person[0]+' '+action+' for '+days+' day'+plural(days)+' and '+nights+' night'+plural(nights),'en')+end;
 }
 return upper(days+' gün, '+nights+' gecə '+person[clause[2]==='stayed'?2:3],'az')+end;
}
export function intervalReading(text,lang){
 const duration=stay(text,lang);
 if(duration)return duration;
 const plan=parse(text,lang);
 if(!plan)return;
 const {left,right,az,en,contrast}=plan;
 const end=right.match(/[.!?]$/u)?.[0]||'';
 const rest=right.slice(0,right.length-end.length);
 if(!left&&!rest)return upper(lang==='az'?en:az,lang==='az'?'en':'az')+end;
 if(contrast||end==='?')return;
 if(lang==='en'&&!rest){
  // Keep recurring communication in the present. The person who
  // receives the call or message takes the dative in Azerbaijani.
  const contact=/^(i|you|we|they|she|he) (call|phone|text|write)(s?) (?:to )?(me|you|him|her|us|them) $/iu.exec(left);
  if(contact){
   const [,who,action,ending,whom]=contact.map(w=>w.toLowerCase());
   const p={i:0,you:1,he:2,she:2,we:3,they:5}[who];
   if((p===2)!==!!ending||(/ to /iu.test(left)&&action!=='write'))return;
   const subject=['Mən','Sən','O,','Biz','Siz','Onlar'][p];
   const recipient={me:'mənə',you:'sənə',him:'ona',her:'ona',us:'bizə',them:'onlara'}[whom];
   const [noun,profile]=action==='text'?['mesaj',{stem:'göndər'}]:
    action==='write'?['',{stem:'yaz'}]:['zəng',{stem:'et',vowelStem:'ed'}];
   return [subject,az,recipient,noun,verbs.make(profile,'present',p,false)].filter(Boolean).join(' ')+end;
  }
  const practice=/^(my|your|our|their) (?:practice|training|training session) is $/iu.exec(left);
  if(practice){
   const noun={my:'məşqim',your:'məşqiniz',our:'məşqimiz',their:'məşqləri'}[practice[1].toLowerCase()];
   return upper(noun,'az')+' '+az+' olur'+end;
  }
 }
 // Reported instructions are not statements of what the patient does.
 if(lang==='en'&&!rest){
  const request=/^(?:(?:the|my) doctor told me to )?take (?:(this|the) )?(medicine|medication|pill|tablet) $/iu.exec(left);
  if(!request||!request[1]&&/pill|tablet/iu.test(request[2]))return;
  const item=(request[1]?.toLowerCase()==='this'?'bu ':'')+
   (/pill|tablet/iu.test(request[2])?'həbi':request[1]?'dərmanı':'dərman');
  if(/^take /iu.test(left))return upper(item,'az')+' '+az+' qəbul edin'+end;
  return (/^my /iu.test(left)?'Həkimim':'Həkim')+' mənə '+item+' '+az+' qəbul etməyi tapşırdı'+end;
 }
 if(lang==='az'){
  const request=/^(?:(həkim|həkimim) mənə )?(?:(bu )?(dərman|dərmanı|həbi) )?@ (?:(bu )?(dərman|dərmanı|həbi) )?(içməyi tapşırdı|qəbul etməyi tapşırdı|qəbul edin|için)$/u.exec((left+'@'+rest).toLocaleLowerCase('az'));
  if(!request||!!request[3]===!!request[5]||!!request[1]!==request[6].endsWith('tapşırdı'))return;
  const item=request[3]||request[5],thisOne=request[2]||request[4];
  const noun=(thisOne?'this ':item==='dərman'?'':'the ')+(item==='həbi'?'pill':'medicine');
  const intro=request[1]?(request[1]==='həkimim'?'My':'The')+' doctor told me to take ':'Take ';
  return intro+noun+' '+en+end;
 }
}

// A complete first translation wins. On a lost interval, translate the
// clause with an ordinary frequency and restore only a single matching slot.
export function intervalFrame(text,lang){
 const plan=parse(text,lang);
 if(!plan)return;
 const {left,right,row,contrast}=plan;
 const to=lang==='en'?'az':'en';
 const input=left+(left?row[lang]:upper(row[lang],lang))+right;
 const anchor=to==='en'?'(?:every(?: single)?|each) '+row.unit+(row.adverb?'|'+row.adverb:''):row.az;
 const pattern=new RegExp('(?<![\\p{L}\\p{N}_-])(?:'+anchor+')(?![\\p{L}\\p{N}_-])','giu');
 const desired=plan[to];
 return {input,
  review(answer){
   if(!answer||contrast||figures(text)!==figures(answer))return;
   const s=answer.toLocaleLowerCase(to);
   if(to==='az'&&s.includes(row.alternate))return answer;
   if(to==='en'&&(s.includes('every two '+row.unit+'s')||s.includes('every other '+row.unit)))return answer;
  },
  render(answer){
   if(!answer||figures(input)!==figures(answer))return;
   if(/\b(?:not|never|cannot)\b|n['’]t\b|(?:^|\s)(?:yox|deyil)(?!\p{L})/iu.test(answer))return;
   const hits=[...answer.matchAll(pattern)];
   if(hits.length!==1)return;
   const [{index,0:slot}]=hits;
   const tail=answer.slice(index+slot.length);
   if(row.adverb&&slot.toLowerCase()===row.adverb&&tail&&!/^[.!?,]/u.test(tail))return;
   const other=answer.slice(0,index)+' '+tail;
   if(to==='en'?/\b(?:every|each|twice|daily|weekly|monthly|yearly)\b/iu.test(other):
      /(?:^|\s)(?:hər|gündəlik|həftəlik|aylıq|illik)(?!\p{L})/iu.test(other))return;
   if(contrast&&to==='en'&&tail&&!/^[.!?]$/u.test(tail))return;
   let output=answer.slice(0,index)+(index?desired:upper(desired,to))+tail;
   if(lang==='az'&&/^(?:mən |biz )?hər (?:gün|həftə|ay|il) məşq edir(?:əm|ik)[.!]?$/iu.test(input)){
    output=output.replace(/^(I|We) work (?=every )/u,'$1 train ');
   }
   return output;
  }};
}

// Hər iki gün is often "both days" with a completed event or description.
// The ablative in hər iki gündən bir is essential for a recurring time.
// Avoid present habits and ambiguous bare units.
export function restoreInterval(text,answer,lang){
 if(unsafe.test(text)||unsafe.test(answer))return answer;
 if(lang==='en'){
  if(/^we meet (?:every|on alternate) /iu.test(text))answer=answer.replace(/ görüşük(?=[.!]?$)/u,' görüşürük');
  if(/^i(?: will|['’]ll) (?:return|be back|come back) in (?:half an hour|(?:an?|\d+|one|two|three|four|five|six|seven|eight|nine|ten) (?:minutes?|hours?|days?|weeks?)(?: and a half)?)[.!]?$/iu.test(text)){
   answer=answer.replace(/ sonra qayıda(?:m| bilərəm)(?=[.!]?$)/u,' sonra qayıdacağam');
  }
  return answer;
 }
 if(/(?:^| )hər iki /iu.test(text)&&!/[,:;]|(?:^| )(?:bir|dəfə|və|amma|ancaq|yaxud|yox|deyil)(?!\p{L})/iu.test(text)){
  const part=/(?:^| )hər iki (gün|həftə|ay|il)(də|da|ün|nin|ın|in)? (.+)/iu.exec(text);
  if(!part)return answer;
  const [,noun,suffix,predicate]=part;
  const unit=({gün:'day',həftə:'week',ay:'month',il:'year'})[noun.toLocaleLowerCase('az')];
  const boundary=/^(?:əvvəlində|ortasında|sonunda|sonu|əvvəli)(?: |$)/iu.test(predicate);
  if(suffix&&suffix!=='də'&&suffix!=='da'&&!boundary)return answer;
  if(!boundary&&!/(?:^| )(?:idi|keçdi|oldu|yağdı|yağırdı|yağmışdı|olmuşdu|keçmişdi)[.!]?$/iu.test(predicate))return answer;
  const period=new RegExp('\\bevery (?:two|2) '+unit+'s\\b','giu');
  if([...answer.matchAll(period)].length!==1)return answer;
  return answer.replace(period,(s,i)=>i?'both '+unit+'s':'Both '+unit+'s');
 }
 return answer;
}
