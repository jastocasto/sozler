// A single common neighbor is a candidate, not evidence of a typo.
// All exact dictionary headwords and productive noun/verb forms outrank a correction.
import * as typedModule from '../typed-azerbaijani.js?v=423b2a054f75365d';
import {lexicon,englishSpellings} from './lexicon-data.js?v=07ff8ffccf5c9258';
import {lower,knownAzForm,fromAz,hasEnglishForm,verbs,profile,personalNames} from './transfer-lexicon.js?v=3198bdf977e6defc';
import protectedSpellings from './english-guard.js?v=95dc4b6344ef8eed';
const typed=globalThis.SozTypedAzerbaijani||typedModule.default;
const functionWords='çünki həmişə sabah dünən hələ indi sonra əvvəl birlikdə artıq bunlar onlar buradan oradan buraya oraya xahiş təşəkkür zəhmət həqiqətən məktəb axşam səhər ümumiyyətlə məsələn deməli';
let azIndex;
const cache={az:new Map(),en:new Map()};
const attestedEnglish=new Set(englishSpellings.split(' '));
const leaveAlone=new Set(protectedSpellings.split(' '));
export const englishWord=s=>attestedEnglish.has(s)||hasEnglishForm(s);
// Ask the complete dictionary about one mechanical slip. A guard word
// can prevent a change but cannot itself be suggested as a correction.
export function protectedEnglish(s){
 if(!/^[a-z]+$/u.test(s)||englishWord(s)||leaveAlone.has(s))return true;
 const prefixed=/^(?:re|un|over|pre)([a-z]{5,})$/u.exec(s);
 if(prefixed&&englishWord(prefixed[1]))return true;
 // Keep legitimate British and American consonant doubling conventions.
 return /([a-z])\1(?:ing|ed|er|ers)$/u.test(s)&&englishWord(s.replace(/([a-z])\1(?=ing$|ed$|ers?$)/u,'$1'));
}
function englishSlip(s){
 if(protectedEnglish(s))return s;
 let match;
 function tryWord(w){
  if(match===w||!englishWord(w))return true;
  if(match)return false;
  match=w;
  return true;
 }
 for(let i=0;i<s.length-1;i++){
  const a=s.slice(0,i),b=s.slice(i+2);
  if(s[i]===s[i+1]){
   if(!tryWord(a+s[i]+b))return s;
  }else if(!tryWord(a+s[i+1]+s[i]+b))return s;
 }
 // A missing letter inside a word. Do not invent a prefix or an ending.
 for(let i=1;i<s.length;i++){
  const a=s.slice(0,i),b=s.slice(i);
  for(const letter of 'abcdefghijklmnopqrstuvwxyz'){
   const w=a+letter+b;
   if(!tryWord(w))return s;
   // Alternative ae/e and oe/e spellings, e.g. anaemia and anemia.
   if(w===match&&b.startsWith('e')&&/[ao]/u.test(letter))return s;
  }
 }
 return match||s;
}
function keys(s){const out=new Set([s]);for(let i=0;i<s.length;i++)out.add(s.slice(0,i)+s.slice(i+1));return out;}
function oneEdit(a,b){
 if(a===b||Math.abs(a.length-b.length)>1)return false;
 let i=0;while(a[i]===b[i])i++;
 if(a.length===b.length)return a.slice(i+1)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));
 return a.length>b.length?a.slice(i+1)===b.slice(i):a.slice(i)===b.slice(i+1);
}
// The small candidate index is not a dictionary of all valid words.
// Arbitrary substitutions or stripping endings can change a perfectly good
// word (commuter/computer, olduqda/olduqca, qalibi/qalib). Look for a
// mechanical error as well. Keep curated exceptions in text-normalization.
function probableSlip(raw,candidate){
 let i=0;
 while(raw[i]===candidate[i])i++;
 if(raw.length===candidate.length){
  if(raw[i]===candidate[i+1]&&raw[i+1]===candidate[i])return true;
  if(typed.latinForms(raw).some(x=>x.form===candidate))return true;
  // A missing vowel in an initial Azerbaijani consonant cluster, e.g. mpvcud.
  return i===1&&/^[^aeəıioöuü]{3}/u.test(raw)&&/[aeəıioöuü]/u.test(candidate[i]);
 }
 const longer=raw.length>candidate.length?raw:candidate;
 if(i>0&&longer[i]===longer[i-1])return true;
 // Restore a dropped medial vowel inside an unlikely cluster (kitabxna).
 return longer===candidate&&i>1&&i<raw.length-1&&
  /[aeəıioöuü]/u.test(candidate[i])&&/[^aeəıioöuü]{3}/u.test(raw.slice(i-2,i+2));
}
function vocabulary(){
 if(azIndex)return azIndex;
 const words=new Set(functionWords.split(' '));
 for(const row of lexicon.slice(0,3500)){
  const [az,kind]=row;
  words.add(az);
  if(kind==='v'&&!az.includes(' '))for(const tense of ['present','past','future'])for(let p=0;p<6;p++)words.add(verbs.make(profile(row),tense,p,false));
 }
 const index=new Map();
 for(const w of words){
  if(w.length<5||w.length>18||!/^[\p{Ll}]+$/u.test(w))continue;
  for(const k of keys(w)){
   if(!index.has(k))index.set(k,[]);index.get(k).push(w);
  }
 }
 return azIndex=index;
}
// Closed-class words and spoken forms that are correct as written. Without them
// a one-letter neighbour wins (bizim: bilim, lakin: sakin, olursa: olursan).
const keptAz=new Set(('mənim məndən mənimlə sənin səndən səninlə onların onlardan onlara onları onlarda onunla '+
 'biz bizi bizə bizdə siz sizi sizə sizdə bir bizim bizdən bizimlə sizin sizdən sizinlə bunun bundan bunlar bunların bunları bunlara bunlarda bunlardan '+
 'həmin həminki kimsə nəsə hamısı hamını hamıya birini birinə birindən birinin ikisi ikisini ikisinə üçünü '+
 'onun ona onu onda ondan bunun buna bunu bunda bundan guya lakin ancaq yalnız həmçinin hara harada haradan haraya haradadır hardan hardadır burdan ordan yadda sirri etdirir etdirmək etdirdi qurunu').split(' '));
// Returns the standard form, the word itself when it is already correct, or null.
function spokenAz(s){
 if(keptAz.has(s))return s;
 // Conditional copula: olursa, yayırsa next to olursan, yayırsan.
 if(/s[aə]$/u.test(s)&&knownAzForm(s+'n'))return s;
 // Spoken future in the first person keeps its person: olacam is olacağam, not olacaq.
 const future=/^(.+[aə])c([aə])(m|yıq|yik)$/u.exec(s);
 if(future){
  const [,stem,a,end]=future,hard=a==='a';
  const full=end==='m'?stem+(hard?'cağam':'cəyəm'):stem+(hard?'cağıq':'cəyik');
  if(knownAzForm(full))return full;
 }
 return null;
}
// A word typed without Azerbaijani letters (sesin, xosdu, gulmekden): the one
// reading that restores ə ı ö ü ğ ç ş to a known form. A spoken copula without
// its r (xoşdu) reads as the full form. Null when no reading or several fit.
const plainLetters={e:'eə',i:'iı',o:'oö',u:'uü',g:'gğ',c:'cç',s:'sş'};
function knownOrCopula(form){
 if(knownAzForm(form))return form;
 if(/d[ıiuü]$/u.test(form)&&knownAzForm(form+'r'))return form+'r';
 if(/d[ıiuü]lar$|d[ıiuü]lər$/u.test(form)){const full=form.replace(/(d[ıiuü])(l[aə]r)$/u,'$1r$2');if(knownAzForm(full))return full;}
 return null;
}
export const knownAz=s=>keptAz.has(s)||knownAzForm(s);
export const keptWord=s=>keptAz.has(s);
export const isName=s=>personalNames.has(s);
export function accentReading(s){
 if(s.length<4||s.length>18||!/^[a-zəıöüğçşx]+$/u.test(s)||!/[eiougcs]/u.test(s))return null;
 // Qualities can stand on their own with a possessive ending (ən pisi,
 // ən gözəli). Reaccenting the stem would change "the worst" to "doughnut".
 const quality=/^(.{2,}[^aeəıioöuü])([ıiuü])$/u.exec(s);
 if(quality&&harmonic(s)&&fromAz(quality[1],'j'))return null;
 // In a long genitive, keep an attested stem even if the standard form
 // normally drops a vowel. "beyinin" (brain) must not turn into "bəyinin".
 const owner=/^(.{4,}[^aeəıioöuü])[ıiuü]n$/u.exec(s);
 if(owner&&harmonic(s)&&fromAz(owner[1],'n'))return null;
 // A valid spoken ending takes precedence over an invented accent (nitodu → nitodür).
 if(/d[ıiuü]$/u.test(s)&&harmonic(s)&&knownAzForm(s+'r'))return null;
 let forms=[''];
 for(const c of s){
  const options=plainLetters[c]||c;
  forms=forms.flatMap(f=>[...options].map(o=>f+o));
  if(forms.length>512)return null;
 }
 const found=new Set();
 for(const form of forms){
  if(form===s)continue;
  const reading=knownOrCopula(form);
  if(reading)found.add(reading);
  if(found.size>4)return null;
 }
 // Several readings: an ending that breaks vowel harmony (xoşdür) gives way.
 const kept=found.size>1?[...found].filter(harmonic):[...found];
 return kept.length===1?kept[0]:null;
}
const front=new Set('eəiöü'),rounded=new Set('oöuü'),high=new Set('ıiuü');
function harmonic(word){
 const vowels=[...word].filter(c=>'aeəıioöuü'.includes(c));
 if(vowels.length<2)return true;
 const [a,b]=vowels.slice(-2);
 if(front.has(a)!==front.has(b))return false;
 return !high.has(b)||rounded.has(a)===rounded.has(b);
}
export function repairWord(word,lang){
 const s=lower(word,lang);
 if(word!==s||s.length<5||s.length>18||!/^[\p{Ll}]+$/u.test(s))return word;
 const saved=cache[lang];
 if(saved.has(s))return saved.get(s);
 let result=lang==='en'?englishSlip(s):s;
 if(lang==='az'&&!knownAzForm(s)){
  const restored=spokenAz(s)||accentReading(s);
  if(restored){if(saved.size>3000)saved.clear();saved.set(s,restored);return restored;}
  const index=vocabulary(),near=new Set();
  for(const k of keys(s))for(const other of index.get(k)||[])if(oneEdit(s,other))near.add(other);
  if(near.size===1){
   const candidate=near.values().next().value;
   if(probableSlip(s,candidate))result=candidate;
  }
 }
 if(saved.size>3000)saved.clear();saved.set(s,result);return result;
}
