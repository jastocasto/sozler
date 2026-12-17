// Correct an unknown token only if a single common spelling is one keyboard edit away.
// All exact dictionary headwords and productive noun/verb forms outrank a correction.
import {lexicon,englishSpellings} from './lexicon-data.js?v=54191ba66db724a9';
import {lower,knownAzForm,fromEnglish,english,verbs,nominal,profile} from './transfer-lexicon.js?v=4c7734ba33732c1b';
const functionWords={en:'which where would should could these those because always together tomorrow yesterday between already enough their there people friend friends please really before after during never morning evening without anyone anything someone something',az:'çünki həmişə sabah dünən hələ indi sonra əvvəl birlikdə artıq bunlar onlar buradan oradan buraya oraya xahiş təşəkkür zəhmət həqiqətən məktəb axşam səhər ümumiyyətlə məsələn deməli'};
const indexes={},cache={az:new Map(),en:new Map()};
const attestedEnglish=new Set(englishSpellings.split(' '));
function keys(s){const out=new Set([s]);for(let i=0;i<s.length;i++)out.add(s.slice(0,i)+s.slice(i+1));return out;}
function oneEdit(a,b){
 if(a===b||Math.abs(a.length-b.length)>1)return false;
 let i=0;while(a[i]===b[i])i++;
 if(a.length===b.length)return a.slice(i+1)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));
 return a.length>b.length?a.slice(i+1)===b.slice(i):a.slice(i)===b.slice(i+1);
}
function vocabulary(lang){
 if(indexes[lang])return indexes[lang];
 const words=new Set(functionWords[lang].split(' '));
 for(const row of lexicon.slice(0,3500)){
  const [az,kind,list]=row,base=list.split('|')[0];
  if(lang==='az'){
   words.add(az);
   if(kind==='v'&&!az.includes(' '))for(const tense of ['present','past','future'])for(let p=0;p<6;p++)words.add(verbs.make(profile(row),tense,p,false));
  }else{
   words.add(base);
   if(kind==='v'){const forms=english.principal(base);if(forms)for(const k of ['ing','past','third'])words.add(forms[k]);}
   if(kind==='n')words.add(nominal.pluralize(base));
  }
 }
 const index=new Map();
 for(const w of words){
  if(w.length<5||w.length>18||!/^[\p{Ll}]+$/u.test(w))continue;
  for(const k of keys(w)){
   if(!index.has(k))index.set(k,[]);index.get(k).push(w);
  }
 }
 return indexes[lang]=index;
}
// Closed-class words and spoken forms that are correct as written. Without them
// a one-letter neighbour wins (bizim: bilim, lakin: sakin, olursa: olursan).
const keptAz=new Set(('mənim məndən mənimlə sənin səndən səninlə onların onlardan onlara onları onlarda onunla '+
 'bizim bizdən bizimlə sizin sizdən sizinlə bunun bundan bunlar bunların bunları bunlara bunlarda bunlardan '+
 'həmin həminki kimsə nəsə hamısı hamını hamıya birini birinə birindən birinin ikisi ikisini ikisinə üçünü '+
 'lakin ancaq yalnız həmçinin hardan hardadır burdan ordan yadda sirri etdirir etdirmək etdirdi qurunu').split(' '));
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
export function repairWord(word,lang){
 const s=lower(word,lang);
 if(word!==s||s.length<5||s.length>18||!/^[\p{Ll}]+$/u.test(s))return word;
 const saved=cache[lang];
 if(saved.has(s))return saved.get(s);
 const spoken=lang==='az'&&!knownAzForm(s)?spokenAz(s):null;
 const valid=lang==='en'?(attestedEnglish.has(s)||fromEnglish(s)):knownAzForm(s)||!!spoken;
 let result=spoken||s;
 if(!valid){
  const index=vocabulary(lang),near=new Set();
  for(const k of keys(s))for(const other of index.get(k)||[])if(oneEdit(s,other))near.add(other);
  if(near.size===1)result=near.values().next().value;
 }
 if(saved.size>3000)saved.clear();saved.set(s,result);return result;
}
