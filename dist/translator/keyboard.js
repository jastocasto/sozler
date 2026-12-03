// Restore only spellings compatible with the letters the writer actually supplied.
import data from './keyboard-data.js?v=074b81a23babb7bf';
import {spokenForms} from './spoken-forms.js?v=15694f4eaea0d028';

import paradigms from './keyboard-paradigms.js?v=7591138e373b163c';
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
const neighbors=new Map(data.context.map(row=>{const [w,...cues]=row.split(' ');return [w,new Set(cues)];}));
const possibleNames=new Set(data.names.split(' '));
const literals=new Set(data.literal.split(' '));
const stems=new Map();
for(const [endings,bases] of paradigms){
 const suffixes=new Map();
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

function inflection(raw,k){
 const readings=new Set();
 for(let n=1;n<=k.length;n++){
  for(const {base,suffixes} of stems.get(k.slice(0,n))||[]){
   for(const [typed,full] of suffixes.get(k.slice(n))||[]){
    if(compatible(raw,base+typed))readings.add(base+full);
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

function plausible(raw){
 const k=key(raw);
 return !english.has(raw)&&!collisions.has(raw)&&(azAnchor.has(k)||casual.has(k)||
  /[əıöüğçş]/u.test(raw)||families.get(k)?.some(c=>c.word!==raw&&compatible(raw,c.word)));
}

export function keyboardContext(words){
 const noisy=words.some(w=>{
  const candidates=families.get(key(w));
  return candidates&&!candidates.some(c=>c.word===w)&&candidates.some(c=>compatible(w,c.word));
 });
 return {supported:words.some(plausible),noisy};
}
export function englishRun(words){
 const count=words.filter(w=>english.has(w)).length;
 return count>=2&&!words.some(w=>/[əıöüğçş]/u.test(w)||azAnchor.has(key(w))&&!collisions.has(w)&&!english.has(w));
}

// A spelling with no decisive context can stay exactly as the writer typed it.
export function keyboardWord(raw,original,words,i,{supported,noisy}){
 if(!/^[a-zəıöüğçş]+$/u.test(raw)||raw.length>32)return null;
 const left=words[i-1]||'',right=words[i+1]||'';
 const k=key(raw),l=key(left),r=key(right);
 const caps=original!==original.toLocaleLowerCase('az');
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
 const informal=casual.get(k)?.find(([form])=>compatible(raw,form));
 if(informal)return informal[1];
 if(supported&&raw==='ne'&&(words.length>1))return 'nə';
 const family=families.get(k);
 if(!family&&literals.has(raw))return raw;
 if(!family)return raw.length>=5&&!english.has(raw)&&!collisions.has(raw)?inflection(raw,k):null;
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
