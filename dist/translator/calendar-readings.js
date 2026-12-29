// A day in a month is a possessed number. Keep its suffix attached
// (iyunun birində = on June 1) before the decoder can drop a place value.
import '../time-language.js?v=5a9d77413a113ee0';
const {months,hourForm,monthForm}=globalThis.SozTimeLanguage;
const names=['January','February','March','April','May','June','July','August','September','October','November','December'];
const limits=[31,29,31,30,31,30,31,31,30,31,30,31];
const ordinals=['','first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth','eleventh',
 'twelfth','thirteenth','fourteenth','fifteenth','sixteenth','seventeenth','eighteenth','nineteenth','twentieth'];
for(let i=1;i<=9;i++)ordinals.push('twenty-'+ordinals[i]);
ordinals.push('thirtieth','thirty-first');
const endings=n=>n>10&&n<14?'th':({1:'st',2:'nd',3:'rd'})[n%10]||'th';
// A long ordinal can lose a tens digit, turning the fiftieth birthday
// into the first. Use unambiguous numeric forms before the same noun.
// Preserve dates, titles, compound hundreds and ordinary cardinals.
const sequence={az:new Map(),en:new Map()};
const tens=['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];
for(let n=10;n<100;n++){
 const ten=tens[Math.floor(n/10)];
 const word=ordinals[n]||(n%10?ten+'-'+ordinals[n%10]:ten.slice(0,-1)+'ieth');
 const az=hourForm(n,'ordinal');
 sequence.en.set(word,n+endings(n));
 sequence.az.set(az,n+'-'+az.slice(-2));
}
const ordinalPattern=(lang,noun)=>new RegExp('(?<![\\p{L}\\d_-])('+
 [...sequence[lang].keys()].sort((a,b)=>b.length-a.length).join('|')+')(?= (?:'+noun+'))','gu');
const sequences={
 en:ordinalPattern('en','(?:time|floor|page|place|row|seat|chapter|lesson|day|week|attempt|anniversary|birthday|goal|minute|match|race|round)(?![\\p{L}-])'),
 az:ordinalPattern('az','dəfə|mərtəbə|səhifə|yer(?!li)|sıra|fəsil|dərs|gün|həftə|cəhd|ildönümü|doğum gün|ad gün|qol|dəqiqə|oyun|yarış|tur(?!ist)')
};
export function clarifySequence(text,lang){
 if(!safe(text))return text;
 const lower=text.toLocaleLowerCase(lang);
 if(lower.length!==text.length||/(?<!\p{L})(?:yüz|min|milyon|milyard|hundred|thousand|million|billion)(?!\p{L})/u.test(lower))return text;
 const pattern=sequences[lang],matches=Array.from(lower.matchAll(pattern));
 // Keep all unmatched text, especially case-sensitive proper names.
 for(const {0:word,index} of matches.reverse()){
  text=text.slice(0,index)+sequence[lang].get(word)+text.slice(index+word.length);
 }
 return text;
}
const genitives=months.map((_,i)=>monthForm(i));
const forms=new Map(),numbers=new Map();
for(let n=1;n<=31;n++){
 const day=hourForm(n,'possessive'),a=/[ıu]$/u.test(day)?'a':'ə';
 for(const [suffix,short] of [['nd'+a,'d'+a],['nd'+a+'n','d'+a+'n'],['n'+a,'n'+a],['n'+a+'dək','n'+a+'dək']]){
  forms.set(day+suffix,{n,digits:n+'-'+short});
 }
 numbers.set(day,n);
 numbers.set(day+'d'+day.at(-1)+'r',n);
}
const alphabetic=items=>[...items].sort((a,b)=>b.length-a.length).join('|');
const boundary='(?![\\p{L}\\p{M}\\d_-])';
const azDate=new RegExp('(?<![\\p{L}\\d_-])('+alphabetic(genitives).replaceAll('i','[iİ]')+') ('+alphabetic(forms.keys()).replaceAll('i','[iİ]')+')'+boundary,'giu');
const wordDay='('+alphabetic(ordinals.slice(1)).replaceAll('-','[- ]')+')';
const enDate=new RegExp('\\bthe '+wordDay+' of ('+names.join('|')+')'+boundary,'giu');
const enSuffix=new RegExp('\\b('+names.join('|')+') ([1-9]|[12]\\d|3[01])(st|nd|rd|th)'+boundary,'gu');
const dayOf=s=>ordinals.indexOf(s.toLowerCase().replaceAll(' ','-'));
// XIX əsr, 19-cu əsr and the nineteenth century describe the same
// period. Normalize only for comparison and only alongside the noun.
const centuries=new Map();
for(let n=1;n<=31;n++){
 const roman='X'.repeat(Math.floor(n/10))+['','I','II','III','IV','V','VI','VII','VIII','IX'][n%10];
 centuries.set(roman,n);
}
const centuryWords=new RegExp('\\b'+wordDay+'(?=[ -]century\\b)','giu');
export function centuryDigits(text,lang){
 if(lang==='az'){
  if(!/əsr/iu.test(text))return text;
  return text.replace(/(?<![\p{L}\d])([XIV]+|\d{1,2}-c[ıiuü])(?= əsr)/gu,(term,value)=>
   centuries.get(value)??value.replace(/-c[ıiuü]$/u,''));
 }
 if(!/\bcentury\b/iu.test(text))return text;
 return text.replace(centuryWords,(_,word)=>dayOf(word))
  .replace(/\b(\d{1,2})(st|nd|rd|th)(?=[ -]century\b)/giu,(all,n,suffix)=>endings(+n)===suffix.toLowerCase()?n:all);
}
const safe=text=>!/[“”«»"\x60@#<>]|https?:\/\/|\bwww\./iu.test(text);
// Numbers alone cannot distinguish March 5 and May 3, or tell which
// of two days belongs to which month. Only align explicit month/day
// pairs. Standalone May and March can be verbs or people's names.
const numeral='([12]?\\d|3[01])';
const enMonth='('+names.join('|')+')';
const azMonth='('+months.join('|')+')';
const enPair=new RegExp('\\b(?:'+enMonth+' '+numeral+'|'+numeral+'(?:st|nd|rd|th)? (?:of )?'+enMonth+')(?:st|nd|rd|th)?\\b','gu');
const azPair=new RegExp('(?<![\\p{L}\\d_-])(?:'+azMonth+'(?:ın|in|un|ün) '+numeral+'|'+numeral+' '+azMonth+
 '(?:ın|in|un|ün|a|ə|da|də|dan|dən)?)'+'(?![\\p{L}\\d_])','gu');
function calendarPairs(text,lang){
 if(!safe(text))return;
 const en=lang==='en',found=[];
 const value=en?text:text.toLocaleLowerCase('az');
 for(const [,name,n,day,month] of value.matchAll(en?enPair:azPair)){
  const i=(en?names:months).indexOf(name||month);
  const d=Number(n||day);
  if(!valid(d,i))return;
  found.push(i+'/'+d);
 }
 return found.sort().join(',');
}
export function dateCheck(text,lang){
 const wanted=calendarPairs(text,lang);
 if(wanted)return answer=>calendarPairs(answer,lang==='en'?'az':'en')===wanted;
}
function valid(n,i,year){
 if(n<1||n>limits[i]||i<0)return false;
 if(n!==29||i!==1||!year)return true;
 return year%4===0&&(year%100!==0||year%400===0);
}
export function clarifyDates(text,lang){
 if(!safe(text))return text;
 if(lang==='az')return text.replace(azDate,(all,month,form,at)=>{
  const i=genitives.indexOf(month.toLocaleLowerCase('az'));
  const day=forms.get(form.toLocaleLowerCase('az'));
  const year=text.slice(0,at).match(/(\d{4})-c[ıiuü] il $/u)?.[1];
  return day&&valid(day.n,i,year)?month+' '+day.digits:all;
 });
 const index=s=>names.findIndex(w=>w.toLowerCase()===s.toLowerCase());
 const yearAt=(input,end)=>input.slice(end).match(/^,? (\d{4})\b/u)?.[1];
 // The Fifth of May can be a date. “The first of May's books” is not.
 const normalized=text.replace(enDate,(all,word,month,at)=>{
  if(/^['’]/u.test(text.slice(at+all.length)))return all;
  const n=dayOf(word),i=index(month);
  return valid(n,i,yearAt(text,at+all.length))?names[i]+' '+n:all;
 });
 return normalized.replace(enSuffix,(all,month,day,suffix,at)=>{
  const n=+day;
  return valid(n,index(month),yearAt(normalized,at+all.length))&&endings(n)===suffix?month+' '+day:all;
 });
}
const when=[['bu gün','today','is'],['dünən','yesterday','was'],['sabah','tomorrow','is']];
const cap=(word,l)=>word[0].toLocaleUpperCase(l)+word.slice(1);
const azDay=n=>hourForm(n,'possessive');
const azLabel=(n,past)=>azDay(n)+(past?' idi':'d'+azDay(n).at(-1)+'r');
const enLabel=n=>n+endings(n);
function readDay(body,lang){
 const key=body.toLocaleLowerCase(lang).replaceAll('’',"'");
 if(lang==='az'?/^(?:bu gün )?ayın neçəsidir$/u.test(key):
  /^(?:what(?: is|'s) (?:today's date|the date today)|what date is it(?: today)?)$/u.test(key))
  return {az:'bu gün ayın neçəsidir',en:"what is today's date",ask:true};
 for(const [az,en,verb] of when){
  if(lang==='az'&&key.startsWith(az+' ')){
   const part=key.slice(az.length+1),gap=part.indexOf(' ');
   const month=part.slice(0,gap),i=genitives.indexOf(month),label=part.slice(gap+1);
   if(gap<1||i<0&&month!=='ayın')continue;
   const n=numbers.get(label.replace(/ idi$/u,''));
   if(!n||month!=='ayın'&&!valid(n,i)||![azLabel(n,verb==='was'),azDay(n)].includes(label))continue;
   return {az:key,en:en+' '+verb+' '+(i<0?'the '+enLabel(n):names[i]+' '+n)};
  }
  if(lang==='en'&&key.startsWith(en+' '+verb+' ')){
   const part=clarifyDates(body,'en').slice(en.length+verb.length+2);
   const m=/^([a-z]+) (\d{1,2})$/iu.exec(part);
   if(!m)continue;
   const n=+m[2],i=names.findIndex(name=>name.toLowerCase()===m[1].toLowerCase());
   if(!valid(n,i))continue;
   return {az:az+' '+genitives[i]+' '+azLabel(n,verb==='was'),en:body};
  }
 }
}
export function calendarReading(text,lang){
 if(!text||text.length>90||!safe(text))return;
 const raw=text.trim().normalize('NFC'),end=raw.match(/[.!?…]+$/u)?.[0]||'';
 const body=raw.slice(0,raw.length-end.length);
 const pair=readDay(body,lang);
 if(!pair||!pair.ask&&end.includes('?'))return;
 const punctuation=pair.ask?'?':end;
 return {az:cap(pair.az,'az')+punctuation,en:cap(pair.en,'en')+punctuation,word:'tarix'};
}
