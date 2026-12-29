// Restore only spellings compatible with the letters the writer actually supplied.
import data from './keyboard-data.js?v=074b81a23babb7bf';
import {spokenForms} from './spoken-forms.js?v=15694f4eaea0d028';
import {geographicSpellings} from './location-checks.js?v=7a4cd1f706588127';

import speech from './keyboard-speech.js?v=40c6d25a9d6af3b5';
import paradigms from './keyboard-paradigms.js?v=7591138e373b163c';
import participles from './keyboard-participles.js?v=fed06b67ca549a7d';
import supplement from './keyboard-supplement.js?v=a548c49aa8fd5cd5';
const typed=globalThis.SozTypedAzerbaijani||(await import('../typed-azerbaijani.js?v=423b2a054f75365d')).default||globalThis.SozTypedAzerbaijani;
const alternatives={ə:'e',ı:'i',ö:'o',ü:'u',ğ:'g',ç:'c',ş:'s'};
const fold=text=>text.replace(/[əıöüğçş]/gu,c=>alternatives[c]);
const key=text=>fold(text.replace(/sh|ch|w/gu,c=>c==='ch'?'ç':'ş'));
const families=new Map();
for(const [bucket,row] of Object.entries(data.vocabulary)){
 for(const word of row.split(' ')){
  const k=fold(word);
  if(!families.has(k))families.set(k,[]);
  families.get(k).push({word,weight:Number(bucket)});
 }
}
// Spellings observed in Azerbaijani web text (scripts/build_keyboard_supplement.py).
// They only add words whose plain-keyboard spelling the chat vocabulary lacks.
for(const [bucket,row] of Object.entries(supplement.vocabulary)){
 for(const word of row.split(' ')){
  const k=fold(word);
  if(families.has(k)&&!families.get(k).supplement)continue;
  if(!families.has(k)){const family=[];family.supplement=true;families.set(k,family);}
  families.get(k).push({word,weight:Number(bucket)});
 }
}
// A word spelled exactly as in the chat vocabulary is a real word, never a typo
// (bizim is not bilim, çoxdur is not yoxdur).
// How often the chat vocabulary saw this exact spelling (0 when never).
export function spellingWeight(word){
 return families.get(fold(word))?.find(form=>form.word===word)?.weight??-1;
}
export function attestedWord(word){
 const k=fold(word);
 return !!families.get(k)?.some(form=>form.word===word);
}
const neighbors=new Map(data.context.map(row=>{const [w,...cues]=row.split(' ');return [w,new Set(cues)];}));
const possibleNames=new Set(data.names.split(' '));
const literals=new Set(data.literal.split(' '));
function stemIndex(rows){
 const stems=new Map();
 for(const [endings,bases] of rows){
  const suffixes=new Map();
  // A paradigm with perfect or future forms conjugates verbs.
  suffixes.verbal=/(?:^| )m[ıiuü]ş|(?:^| )[aə]c[aə][kq]/u.test(endings);
  for(const pair of endings.split(' ')){
   const [typed,full=typed]=pair.split('~'),k=fold(typed);
   if(!suffixes.has(k))suffixes.set(k,[]);
   suffixes.get(k).push([typed,full]);
  }
  for(const base of bases.split(' ')){
   const k=fold(base);
   if(!stems.has(k))stems.set(k,[]);
   stems.get(k).push({base,suffixes});
  }
 }

 return stems;
}
const stems=stemIndex(paradigms.concat(participles));
const contractions=stemIndex(speech);

function inflection(raw,k,finite=false,index=stems,start=''){
 const readings=new Set();
 for(let n=1;n<=k.length;n++){
  for(const {base,suffixes} of index.get(k.slice(0,n))||[]){
   if(finite&&!suffixes.verbal)continue;
   for(const [typed,full] of suffixes.get(k.slice(n))||[]){
    // A finite verb ends in a personal ending or a third-person tense marker.
    if(finite&&!/(?:[mnqkz]|l[aə]r|d[ıiuü]r?|[aəıiuü]r)$/u.test(full))continue;
    if((!start||(base+full).startsWith(start))&&compatible(raw,base+typed))readings.add(base+full);
   }
  }
 }
 return readings.size===1?readings.values().next().value:null;
}
// Used only to decide whether a counter can follow “neçə”. Manner questions and
// quantity questions share the plain-keyboard spelling “nece”.
const counters=new Set('nəfər adam dəqiqə saat gün həftə ay il dəfə manat kilo kilometr kitab bilet otaq sual uşaq səhifə dərs'.split(' ').map(fold));
const azAnchor=new Set('mən sən bu bir biz siz onlar üçün amma sonra sabah dünən indi salam kitab saat nə necə neçə evdə var yoxdur deyil niyə ilə ki hara yaxşı heyif'.split(' ').map(fold));
const english=new Set('a an the i he she it we you they for my your in on at to is are was were am do does can would with that how what why and or this thanks thank where yes no will these those of from which come go please should'.split(' '));
const collisions=new Set('men sen gun her ten gel bel bend on in is as at can sir has his red son tar set sat met'.split(' '));
const proper=new Set('ali vali gul cox sheila leyla aysel ilham elvin nuran turan sevil emil chin washington windows'.split(' '));

function compatible(raw,word){
 let i=0;
 for(const c of word){
  if(c==='ç'&&raw.startsWith('ch',i)||c==='ş'&&raw.startsWith('sh',i))i+=2;
  else if(raw[i]===c||raw[i]===alternatives[c]||c==='ş'&&raw[i]==='w')i++;
  else return false;
 }
 return i===raw.length;
}

const casual=new Map();
function add(typed,standard){
 const k=fold(typed);
 if(!casual.has(k))casual.set(k,[]);
 casual.get(k).push([typed,standard]);
}
for(const [typed,standard] of spokenForms)add(typed,standard);
// Personal endings compose with each of these conversational verb stems.
for(const [short,full] of [['neynir','nə edir'],['neyniyir','nə edir'],['eliyir','eləyir'],['istiyir','istəyir']]){
 for(const [suffix,ending] of [['',''],['əm','əm'],['sən','sən'],['ik','ik'],['siz','siniz'],['siniz','siniz'],['lər','lər']])
  add(short+suffix,full+ending);
}
for(const [short,full] of [['harda','harada'],['burda','burada'],['orda','orada']]){
 for(const [suffix,ending] of [['',''],['n','n'],['yam','yam'],['san','san'],['yıq','yıq'],['sız','sınız'],['sınız','sınız'],['dı','dır'],['dır','dır'],['dılar','dırlar']])
  add(short+suffix,full+ending);
}
for(const [short,full] of [['heçnə','heç nə'],['heçnəyi','heç nəyi'],['heçnəyə','heç nəyə'],['heçnədən','heç nədən'],
 ['yoxdu','yoxdur'],['sağol','sağ ol'],['sağolun','sağ olun'],['neynim','nə edim'],['neyniyək','nə edək'],
 ['bağlıdı','bağlıdır'],['maraqlıdı','maraqlıdır'],['lazımdı','lazımdır']])add(short,full);
// In texting the unstressed vowel in eləmək is often written as it sounds.
for(const [typed,standard] of [['eliyən','eləyən'],['eliyəndə','eləyəndə'],['eliyənlər','eləyənlər'],
 ['eləmiyin','eləməyin'],['eləmiyək','eləməyək'],['eləmiyən','eləməyən']])add(typed,standard);
for(const ending of ['','yam','san','dur','yuq','sunuz','lar','larım','nun','nu','ya','da','dan'])
 add('oyuncu'+ending,'oyunçu'+ending);

// The same spoken -nnan/-nnən can be an ablative (from someone)
// or a companion (with someone). Explicit possessives are unambiguous.
// Otherwise only an agreeing verb or postposition supplies the case.
const companions=new Map([
  ['mennen',['məndən','mənimlə']],['sennen',['səndən','səninlə']],
  ['onnan',['ondan','onunla']],['biznen',['bizdən','bizimlə']],
  ['siznen',['sizdən','sizinlə']],['onnarnan',['onlardan','onlarla']]
 ]);
function company(words,i){
 const row=companions.get(key(words[i]));
 if(!row)return;
 for(const next of words.slice(i+1,i+6).map(key)){
  if(/^(?:otru$|evvel$|sonra$|sora$|asili|basqa$|inc[iy]|xahis|xeber|sorus|iste[yms]|qorx|oyren|narazi|cavab|gozle|gozlu)/u.test(next))return row[0];
  if(/^(?:birge$|birlikde$|beraber$|danis|sohbet|gorus|gel|ge[dt]|oyna|razi|fexr|tanis|gez|isle|isli|yasa|dalas|baris|evlen|bolus)/u.test(next))return row[1];
 }
}
for(const [short,full] of [['mənimnən','mənimlə'],['səninnən','səninlə'],['onunnan','onunla'],['bizimnən','bizimlə'],['sizinnən','sizinlə']])add(short,full);

function plausible(raw){
 const k=key(raw);
 return !english.has(raw)&&!collisions.has(raw)&&(azAnchor.has(k)||casual.has(k)||
  /[əıöüğçş]/u.test(raw)||families.get(k)?.some(c=>c.word!==raw&&compatible(raw,c.word))||
  !families.has(k)&&raw.length>=5&&/^[a-z]+$/u.test(raw)&&Boolean(predicate(raw)));
}

export function keyboardContext(words){
 const noisy=words.some(w=>{
  const candidates=families.get(key(w));
  if(candidates)return !candidates.some(c=>c.word===w)&&candidates.some(c=>compatible(w,c.word));
  if(w.length>=7&&w.length<=32){
   const form=inflection(w,key(w));
   return form&&form!==w;
  }
  return false;
 });
 const supported=words.some(plausible);
 const connected=words.length>1&&(noisy||words.some(w=>/[əıöüğçş]/u.test(w))||
  words.filter(w=>azAnchor.has(key(w))&&!english.has(w)).length>=2);
 return {supported,noisy,connected};
}
export function englishRun(words){
 const count=words.filter(w=>english.has(w)).length;
 return count>=2&&!words.some(w=>/[əıöüğçş]/u.test(w)||azAnchor.has(key(w))&&!collisions.has(w)&&!english.has(w));
}

// A spelling with no decisive context can stay exactly as the writer typed it.
// A spelling typed in the standard keyboard alphabet that names a known word.
function known(form){
 if(!/^[a-zəıöüğçş]{2,32}$/u.test(form))return null;
 const k=key(form),family=families.get(k);
 if(family){
  const options=family.filter(c=>compatible(form,c.word)).sort((a,b)=>b.weight-a.weight);
  if(!options.length)return null;
  const exact=options.find(c=>c.word===form);
  if(exact&&/[əıöüğçş]/u.test(form))return exact;
  if(options.length>1&&options[0].weight-options[1].weight<3)return exact||null;
  return options[0];
 }
 if(literals.has(form)||azAnchor.has(k))return {word:form,weight:3};
 const inflected=form.length>=4?inflection(form,k):null;
 return inflected?{word:inflected,weight:2}:null;
}
// A personal ending on a noun or adjective (evdəyəm, işdəyik, buradasan,
// xəstədir): the stem is restored on its own and the ending follows its last
// vowel, as Azerbaijani vowel harmony requires.
const predicateEndings=[['am','əm','am','əm'],['ıq','ik','uq','ük'],['san','sən','san','sən'],
 ['sınız','siniz','sunuz','sünüz'],['dır','dir','dur','dür']];
function predicate(raw){
 const readings=new Set();
 for(const forms of predicateEndings){
  for(const typedEnding of new Set(forms.map(fold))){
   for(const glide of ['','y']){
    const ending=glide+typedEnding;
    if(!raw.endsWith(ending)||raw.length-ending.length<3)continue;
    const found=known(raw.slice(0,-ending.length));
    if(!found||found.word.includes(' '))continue;
    const vowel=[...found.word].reverse().find(c=>'aıoueəiöü'.includes(c));
    if(!vowel)continue;
    const full=forms['aı'.includes(vowel)?0:'ou'.includes(vowel)?2:'eəi'.includes(vowel)?1:3];
    const buffer=/[aıoueəiöü]$/u.test(found.word)&&forms!==predicateEndings[2]&&forms!==predicateEndings[3]&&forms!==predicateEndings[4];
    if(buffer!==(glide==='y'))continue;
    if(!compatible(ending,(buffer?'y':'')+full))continue;
    readings.add(found.word+(buffer?'y':'')+full);
   }
  }
 }
 return readings.size===1?readings.values().next().value:null;
}
// Proposals from typed-azerbaijani.js for a word the keyboard reading does not
// know: another alphabet's letters, texting habits, letters stretched for emphasis,
// or a particle joined to the verb. Frequency decides, less the cost of each rule.
function looseWord(raw,words,i){
 if(raw.length<3||english.has(raw)||collisions.has(raw))return null;
 const left=key(words[i-1]||''),right=key(words[i+1]||'');
 const scored=[];
 const consider=(word,weight,cost)=>{
  const cues=neighbors.get(word.split(' ')[0]);
  const hits=Number(!!left&&!!cues?.has('<'+left))+Number(!!right&&!!cues?.has('>'+right));
  scored.push({word,score:weight-4*cost+hits*6});
 };
 for(const {form,cost} of typed.latinForms(raw)){
  const found=known(form);
  if(found)consider(found.word,found.weight,cost);
 }
 if(!scored.length&&/^[a-zəıöüğçş]+$/u.test(raw)){
  const reading=predicate(raw);
  if(reading)consider(reading,4,0.5);
 }
 if(!scored.length){
  for(const {base,particle,cost} of typed.joinedParticles(raw)){
   const reading=inflection(base,key(base),true);
   if(reading)consider(reading+' '+particle,4,cost);
  }
 }
 if(!scored.length)return null;
 const best=new Map();
 for(const item of scored)if(!best.has(item.word)||best.get(item.word).score<item.score)best.set(item.word,item);
 const [first,second]=[...best.values()].sort((a,b)=>b.score-a.score);
 if(first.score<1||second&&first.score-second.score<3)return null;
 return first.word;
}
// Cyrillic Azerbaijani becomes the Latin alphabet before any other reading.
// The Azerbaijani Cyrillic alphabet maps letter for letter. Typed on a Russian
// keyboard, г, к and х each have two readings: the one naming a known word wins,
// otherwise the standard value (q, k, x) stands.
export function cyrillicText(text){
 if(!typed.hasCyrillic(text))return text;
 const proper=typed.properCyrillic(text);
 return text.replace(/[\p{L}\p{M}]+/gu,word=>{
  if(!typed.hasCyrillic(word))return word;
  const forms=typed.cyrillicForms(word,proper);
  let choice=forms[0];
  const named=forms.map(form=>({form,found:known(form)})).filter(x=>x.found).sort((a,b)=>b.found.weight-a.found.weight);
  if(named.length&&!(proper&&named[0].form!==forms[0]&&known(forms[0])))choice=named[0].found.word;
  else if(forms.length>1){
   // No reading is a known word: keep the one that begins with the longest
   // known stem, as Azerbaijani adds its endings to an unchanged stem.
   const stem=form=>{for(let n=form.length-1;n>=3;n--)if(known(form.slice(0,n)))return n;return 0;};
   choice=forms.map((form,rank)=>({form,rank,stem:stem(form)})).sort((a,b)=>b.stem-a.stem||a.rank-b.rank)[0].form;
  }
  const upper=word!==word.toLocaleLowerCase('ru');
  return word===word.toLocaleUpperCase('ru')&&word.length>1?choice.toLocaleUpperCase('az'):upper?choice[0].toLocaleUpperCase('az')+choice.slice(1):choice;
 });
}

const writtenPlaces=new Map();
for(const place of geographicSpellings()){
 const word=place.toLocaleLowerCase('az'),k=fold(word);
 writtenPlaces.set(k,writtenPlaces.has(k)?null:word);
}
const institution=/^(?:universitet|institut|fakultə|məktəb|kollec|nazirli[ky]|idarə|mərkəz|şöbə|şura|xidmət|dövlət|respublika|beynəlxalq|təhsil|hüquq|mədəniyyət|araşdırma|tədqiqat|cəmiyyət|şirkət|şəhər|bələdiyyə|səhiyyə|nəqliyyat|təhlükəsizli[ky]|komitə|səfirli[ky]|kitabxana|akademiya)/u;
function titledReading(raw,k,original,first){
 if(!/^\p{Lu}\p{Ll}+$/u.test(original))return;
 const spelling=original.startsWith('I')?'i'+raw.slice(1):raw;
 const place=writtenPlaces.get(k);
 if(place&&compatible(spelling,place))return place;
 const word=known(spelling)?.word;
 if(first&&word?.startsWith('i')&&original.startsWith('I')&&word.length>=4&&
    !known(raw)&&!possibleNames.has(spelling)&&!proper.has(k))return word;
 if(word&&institution.test(word))return word;
}
function connector(raw,left,right){
 if(raw==='ve'&&left&&right)return 'və';
 // A destination before motion or starting work differs from the
 // contrast marker isə. Leave pronoun + isə alone without a second cue.
 if(raw==='ise'&&right&&/^(?:ged|get|gel|basla|cat|qayit|qayid|gecik)/u.test(right)&&
    /^(?:sabah|seher|dunen|gun|birge|menimle|seninle|bizimle|sizinle|onunla|indi|teze|tez|saatda|hergun|avtobusla|piyada)$/u.test(left))return 'işə';
 if(raw==='ise'&&left&&right)return 'isə';
 if(raw==='gel'&&!right&&/^(?:de|ora|bura|sabah|tez|indi|geri|mutleq|bizimle|menimle)$/u.test(left))return 'gəl';
 if(raw==='her'&&right&&!english.has(right))return 'hər';
 if(raw==='oz'&&right&&!/^\d/u.test(left))return 'öz';
 if(raw==='en'&&/^(?:az|cox|yaxsi|gozel|boyuk|kicik|yuksek|asagi|yeni|kohne|uzun|qisa|tez|gec|son|birinci|vacib|muhum|cetin|asan|agir|suretl|meshur|yaxin|uzaq|pis|bahali|ucuz|maraqli)/u.test(right))return 'ən';
 // "Tell me" uses the imperative de. A subject + də before an
 // inflected predicate, on the other hand, means "also".
 if(raw==='de'&&/^(?:men|sen|biz|siz|onlar|bir|hele|hem)$/u.test(left)&&right&&right!=='ki')return 'də';
 if(raw==='seher'&&(/^(?:saat|tezd|erken|yemeyi|dur|oyan|seherde)/u.test(right)||/^(?:dunen|sabah)$/u.test(left)))return 'səhər';
 if(raw==='uc'&&counters.has(right))return 'üç';
}
export function keyboardWord(raw,original,words,i,{supported,noisy,connected}){
 if(raw.length>32)return null;
 if(!/^[a-zəıöüğçş]+$/u.test(raw))return /^[a-zəıöüğçşä4-6'’]+$/u.test(raw)&&/[a-zəıöüğçşä]/u.test(raw)?looseWord(raw,words,i):null;
 const left=words[i-1]||'',right=words[i+1]||'';
 const k=key(raw),l=key(left),r=key(right);
 const caps=original!==original.toLocaleLowerCase('az');
 if(connected&&caps){
  const title=titledReading(raw,k,original,i===0);
  if(title)return title;
 }
 if(connected&&(!caps||i===0)){
  const reading=connector(raw,l,r);
  if(reading)return reading;
 }
 if(caps&&(proper.has(k)||possibleNames.has(raw)||possibleNames.has(k)||
   i>0&&original!==original.toLocaleUpperCase('az')))return null;
 if(english.has(raw)||collisions.has(raw)&&!supported||!supported&&(english.has(left)||english.has(right)))return null;
 if(raw.length<=3&&/[əıöüğçş]/u.test(raw))return raw;

 if(raw==='mende'||raw==='sende'){
  const first=raw==='mende';
  if(/^(?:var|qalib|qaldi|yoxdur|yoxdu)$/u.test(r)||/^(?:var|yoxdur|yoxdu)$/u.test(key(words[i+2]||'')))return first?'məndə':'səndə';
  if(/^(?:gel|ged|bil|istey|dey|duwun|dusun|gor|yaz|oxuy|isley|gozley)/u.test(r)
     &&(first?/r[aiue]m$|ecem$/u:/rs[ae]n$|[ae]c[ae]ks[ae]n$/u).test(r))return first?'mən də':'sən də';
  return null;
 }
 if(companions.has(k)){
  const reading=company(words,i);
  if(reading)return reading;
 }
 // Eləmək and ələmək (to sift) share a plain-key spelling. Restore
 // the light verb only with its complement or a clear question.
 if(/^(?:zeng|xahis|teklif|tesekkur|komek|sifaris|davet|qebul|mesq|tercume|izah|davam|sehv|narahat|ne|nece|bele|ele|bunu|onu)$/u.test(l)&&/^eliy/u.test(k)&&raw[0]!=='ə'){
  const full=inflection(raw,k,false,contractions,'el');
  if(full)return full;
 }
 if(raw==='sora'&&/(?:dan|den|mazdan|mezden)$/u.test(l))return 'sonra';
 if(/^ney[nl]iy/u.test(k)){
  // neyniyəcəm and neyliyəcəm contain a question word and a verb.
  // Restore any recognized personal ending, not just the first person.
  const form=inflection(raw.replace(/^neyl/u,'neyn'),k.replace(/^neyl/u,'neyn'),false,contractions);
  if(form?.startsWith('neynəy'))return 'nə ed'+form.slice(6);
 }
 if(raw==='birazdan'&&(supported||connected))return 'bir azdan';
 const informal=casual.get(k)?.find(([form])=>compatible(raw,form));
 if(informal)return informal[1];
 if(supported&&raw==='ne'&&(words.length>1))return 'nə';
 const family=families.get(k);
 if(!family&&literals.has(raw))return raw;
 // Read contracted endings only on dictionary stems. Respect a competing
 // standard verb or noun, especially gözlüyün (your spectacles).
 // A final -sız can also mean 'without' (dəyərsiz, yararsız).
 // Don't turn an attested adjective into a second-person verb.
 const adjective=/rs[ıiuü]z$/u.test(raw)&&family?.some(c=>compatible(raw,c.word));
 if(k.length>=5&&!adjective&&!english.has(raw)&&!collisions.has(raw)){
  const heard=inflection(raw,k,false,contractions);
  if(heard&&heard!==raw){
   const regular=inflection(raw,k);
   if((!regular||regular===heard)&&k!=='gozluyun')return heard;
  }
 }
 if(!family)return (raw.length>=5&&!english.has(raw)&&!collisions.has(raw)?inflection(raw,k):null)||looseWord(raw,words,i);
 const options=family.filter(form=>compatible(raw,form.word));
 if(!options.length)return null;
 // Explicit accents and digraphs narrow the choice. “neçe” unambiguously has ç.
 if(options.length===1)return options[0].word;
 const exact=options.find(c=>c.word===raw);
 if(exact&&/[əıöüğçş]/u.test(raw))return raw;
 if(k==='nece'){
  if(l==='bir'||counters.has(r)||/^yas(?:in|iniz)?$/u.test(r))return 'neçə';
  if(/^(?:yazil|oxun|gedir|isley|deyil|deyer|geldi|oldu|olur|olsun)/u.test(r)||r==='tercume'&&/^(?:ol|ed)/u.test(key(words[i+2]||'')))return 'necə';
 }
 // Conditions for changing an already valid word are deliberately stricter.
 // Short unaccented words such as ol/öl, de/də and uc/üç retain their literal reading.
 if(exact&&raw.length<=2)return raw;
 const scored=options.map(c=>{
  const cues=neighbors.get(c.word);
  const hits=Number(!!l&&!!cues?.has('<'+l))+Number(!!r&&!!cues?.has('>'+r));
  return {word:c.word,hits,score:c.weight+hits*6};
 }).sort((a,b)=>b.score-a.score);
 const [best,runner]=scored;
 if(best.word===raw)return raw;
 if(exact){
  if(!supported)return raw;
  if(!['sen','men','gun','ile'].includes(raw)){
   if(!best.hits)return raw;
   // For a real word such as qalib (winner), a neighboring word alone does
   // not establish that the writer left the dot off qalıb (has remained).
   if(!noisy)return raw;
  }
 }
 if(best.score-runner.score<(exact?5:3)||(!best.hits&&!supported))return null;
 return best.word;
}
