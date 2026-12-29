// "Dünən aldığım kitabı bu gün qaytardım." The first time modifies the
// participle, the second modifies the finite verb. Keep both owners and
// both times with their predicates even when the word order changes.
import {verbs,english,nounForm} from './transfer-lexicon.js?v=3198bdf977e6defc';
import {numberNames} from './clock-readings.js?v=8e222b5bd698832b';

const subjects=['mən','sən','o','biz','siz','onlar'];
const owners=['mənim','sənin','onun','bizim','sizin','onların'];
const pronouns=['I','you','they','we','you','they'];
const person={i:0,you:1,he:2,she:2,we:3,they:5};
const objects=[
 ['kitab','book'],['bilet','ticket'],['məktub','letter'],['mesaj','message'],
 ['fayl','file'],['hesabat','report'],['sənəd','document'],['məqalə','article'],
 ['şəkil','photo','drop'],['hədiyyə','gift'],['telefon','phone'],['çanta','bag'],
 ['qələm','pen'],['açar','key'],['maşın','car']
];
const actions=[
 ['al','buy'],['yaz','write'],['oxu','read'],['göndər','send'],['hazırla','prepare'],
 ['tap','find'],['gətir','bring'],['sat','sell'],['qaytar','return'],['aç','open'],
 ['sil','delete'],['saxla','save'],['itir','lose'],['seç','choose'],['yoxla','check'],
 ['göstər','show'],['imzala','sign'],['dəyişdir','change'],['unut','forget']
];
const times=[
 ['bu gün','today'],['bu səhər','this morning'],['dünən','yesterday'],
 ['dünən axşam','last night'],['srağagün','the day before yesterday'],
 ['keçən həftə','last week'],['keçən ay','last month'],['keçən il','last year']
];
const periods=[['gün','day'],['həftə','week'],['ay','month'],['il','year']];
const cap=(s,lang)=>s[0].toLocaleUpperCase(lang)+s.slice(1);
let tables;
function build(){
 const noun=new Map(),outer=new Map(),inner=new Map(),dates=new Map(),main=new Map();
 function pair(map,a,b){map.set(a,b);map.set(b,a)}
 for(const [az,en] of times){pair(dates,az,en);pair(main,az,en)}
 for(const [az,en] of periods){
  for(const [i,n] of numberNames.entries()){
   if(!i)continue;
   const unit=en+(i===1?'':'s');
   pair(dates,n.az+' '+az+' əvvəl',n.en+' '+unit+' ago');
   pair(dates,i+' '+az+' əvvəl',i+' '+unit+' ago');
  }
 }
 for(const [az,en,shape] of objects){
  pair(noun,nounForm([az,null,null,shape],0,'singular','acc'),en);
  pair(noun,nounForm([az,null,null,shape],0,'plural','acc'),en+'s');
 }
 for(const [stem,base] of actions){
  const {past,participle}=english.principal(base);
  for(let p=0;p<6;p++){
   const profile={stem,...(stem==='unut'?{vowelStem:'unud'}:{})};
   const verb=verbs.make(profile,'past',p,false),relative=verbs.make(profile,'possessive_past',p,false);
   outer.set(verb,{p,en:past});
   inner.set(relative,{p,en:participle});
   outer.set(p+past,verb);
   inner.set(p+participle,relative);
  }
 }
 return {noun,outer,inner,dates,main};
}
// Almaq is normally 'receive' with correspondence.
const received=/^(?:letters?|messages?|reports?|files?|documents?)$/u;
export {objects,actions,received};
function toEnglish(body,{noun,outer,inner,dates,main}){
 const words=body.split(' '),event=outer.get(words.pop());
 if(!event||typeof event==='string')return;
 const subject=subjects.indexOf(words[0].replace(/,$/u,''));
 if(subject!==-1){
  if(event.p!==subject)return;
  words.shift();
 }
 const i=words.findIndex(w=>inner.has(w));
 if(i<1)return;
 const relative=inner.get(words[i]),object=noun.get(words[i+1]);
 if(!object||typeof relative==='string')return;
 const left=words.slice(0,i),right=words.slice(i+2).join(' ');
 const by=owners.indexOf(left[0]);
 if(by!==-1){
  if(by!==relative.p)return;
  left.shift();
 }
 const before=dates.get(left.join(' ')),when=main.get(right);
 if(!before||!when||when===before)return;
 const reading=verb=>verb==='bought'&&received.test(object)?'received':verb;
 return cap(when,'en')+', '+pronouns[event.p]+' '+reading(event.en)+' the '+object+' '+pronouns[relative.p]+' had '+reading(relative.en)+' '+before;
}
function toAzerbaijani(body,{noun,outer,inner,dates,main}){
 // Require an explicit outer time. A single final "yesterday" could
 // belong to either event. Leave quoted, coordinated or nested text alone.
 const match=/^([a-z ]+?),? (i|you|he|she|we|they) ([a-z ]+) the ([a-z]+) (?:that |which )?(i|you|he|she|we|they) had ([a-z]+) (.+)$/u.exec(body);
 if(!match)return;
 const [,time,a,verb,item,b,part,earlier]=match;
 const when=main.get(time),before=dates.get(earlier),p=person[a],q=person[b];
 // The Azerbaijani form is shared, even though the English senses differ.
 const reading=v=>v==='received'&&received.test(item)?'bought':v;
 const action=outer.get(p+reading(verb)),object=noun.get(item),relative=inner.get(q+reading(part));
 if(!when||!before||before===when||!action||!object||!relative||(p===q&&a!==b))return;
 return cap([subjects[p]+(p===2?',':''),p!==q?owners[q]:'',before,relative,object,when,action].filter(Boolean).join(' '),'az');
}
export function relativeEvents(text,lang){
 if(text.length>180||/[?:"“”«»\n]/u.test(text))return;
 if(lang==='en'?!/\bhad\b/iu.test(text):!/d[ıiuü](?:[ğy]|[qk]l)/iu.test(text))return;
 const end=text.match(/[.!…]+$/u)?.[0]||'';
 const body=text.slice(0,text.length-end.length).normalize('NFC').toLocaleLowerCase(lang);
 tables??=build();
 const value=lang==='az'?toEnglish(body,tables):toAzerbaijani(body,tables);
 return value?value+end:undefined;
}
