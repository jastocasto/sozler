// Lexical transfer uses the same declensions and finite forms as the study screens.
import {lexicon,memory,names} from './lexicon-data.js?v=07ff8ffccf5c9258';
import * as azVerbs from '../conjugation-engine.js?v=0b9fd4e7f72d0b6b';
import * as enVerbs from '../conjugation-english.js?v=ac9f14ec3fac6378';
import * as nouns from '../morphology.js?v=59e3bc318aac5641';
export const verbs=globalThis.ConjugationEngine||azVerbs.default;
export const english=globalThis.ConjugationEnglish||enVerbs.default;
export const nominal=globalThis.SozMorphology||nouns.default;
export const lower=(s,lang)=>s.normalize('NFC').toLocaleLowerCase(lang).replace(/[‘’]/gu,"'");
export const initial=(s,lang)=>s?s[0].toLocaleUpperCase(lang)+s.slice(1):s;
export const firstMeaning=r=>r[2].split('|',1)[0];
export const personalNames=new Set(names.split(' ').map(w=>lower(w,'az')));
const azIndex=new Map(),enIndex=new Map(),stemIndex=new Map();
const memoryIndex={az:new Map(),en:new Map()};
const key=(s,lang)=>lower(s,lang).replace(/\s+/gu,' ').trim();
for(const [az,en] of memory){
 for(const [lang,from,to] of [['az',az,en],['en',en,az]]){
  const k=key(from,lang);if(!memoryIndex[lang].has(k))memoryIndex[lang].set(k,to);
 }
}
export function remembered(s,lang){
 const k=key(s,lang),table=memoryIndex[lang];
 return table.get(k)||(!/[!?….]$/u.test(s)&&table.get(k+'.'))||null;
}
function index(map,key,value){
 const found=map.get(key);if(found)found.push(value);else map.set(key,[value]);
}
// Prefer these everyday meanings where an English gloss has multiple dictionary headwords.
const preferences=[
 ['sual vermək','v','ask a question'],['şəkil çəkmək','v','take a picture|take a photo'],
 ['xəbər vermək','v','let someone know|inform'],['kömək istəmək','v','ask for help'],
 ['göndərmək','v','send|mail'],['icazə vermək','v','allow|permit'],['düşünmək','v','reflect|meditate|think'],
 ['fasilə vermək','v','pause'],['danışmaq','v','speak|talk'],['yağmaq','v','rain'],
 ['yazı','n','writing'],['müqəddəs yazı','n','scripture'],['müqəddəs ruh','n','holy spirit'],
 ['əlavə','j','extra'],['açıq','j','open'],['bağlı','j','closed'],['sual','n','question'],['qısa müddətə','a','briefly'],
 ['çatmaq','v','arrive|reach'],['ayrılmaq','v','leave'],['yedirmək','v','feed'],
 ['şam yeməyi','n','dinner'],['nahar','n','lunch'],['səhər yeməyi','n','breakfast'],
 ['ünvan','n','address'],['tıxac','n','traffic jam'],['işıq','n','light'],
 ['gec','j','late'],['soyuq','j','cold'],['isti','j','warm|hot'],['sərin','j','cool'],
 ['getmək','v','go','ged'],['gəlmək','v','come'],['etmək','v','do','ed'],
 ['hazırlamaq','v','prepare'],['yazmaq','v','write'],['oxumaq','v','read'],['almaq','v','buy|take'],
 ['götürmək','v','take'],['göndərmək','v','send'],['gətirmək','v','bring'],['qaytarmaq','v','give back'],
 ['qayıtmaq','v','return|come back'],['danışmaq','v','speak|talk'],['demək','v','say'],
 ['söyləmək','v','tell'],['axtarmaq','v','look for|search for'],['tapmaq','v','find'],
 ['izləmək','v','watch|follow'],['baxmaq','v','look at|watch'],['dinləmək','v','listen to'],
 ['gözləmək','v','wait for|wait'],['zəng etmək','v','call|phone','zəng ed'],['yola düşmək','v','depart'],
 ['səhv etmək','v','make a mistake|err','səhv ed'],['səhv','n','mistake|error'],['hamı','n','everyone|everybody'],
 ['çalışmaq','v','try'],['görüşmək','v','meet'],['bişirmək','v','cook'],['öyrənmək','v','learn'],
 ['dərs oxumaq','v','study'],['öyrətmək','v','teach'],['sürmək','v','drive'],['işləmək','v','work'],
 ['yaşamaq','v','live'],['kömək etmək','v','help','kömək ed'],['xoşlamaq','v','like'],
 ['bəyənmək','v','like|approve'],['sevmək','v','love'],['gəzmək','v','walk'],['unutmaq','v','forget','unud'],
 ['oynamaq','v','play'],['düşünmək','v','think'],['olmaq','v','be|become'],
 ['dayanacaq','n','bus stop|stop'],['qapı','n','door'],['söz','n','word'],['ev','n','house|home'],['yemək','n','food|meal'],
 ['çay','n','tea|river'],['su','n','water'],['qəhvə','n','coffee'],['çörək','n','bread','soft'],
 ['bilet','n','ticket'],['mesaj','n','message'],['telefon','n','phone|telephone'],['uşaq','n','child','soft'],
 ['dost','n','friend'],['oğlan','n','boy'],['qız','n','girl'],['müəllim','n','teacher'],['kitab','n','book'],
 ['ana','n','mother'],['ata','n','father'],['bacı','n','sister'],['qardaş','n','brother'],
 ['maşın','n','car'],['qatar','n','train'],['avtobus','n','bus'],['park','n','park'],['iş','n','work|job'],
 ['mağaza','n','shop|store'],['vokzal','n','station'],['vağzal','n','railway station'],
 ['xəstəxana','n','hospital'],['gün','n','day'],['həftə','n','week'],['kitabxana','n','library'],
 ['komanda','n','team'],['oyunçu','n','player'],['disk','n','disc|disk'],['frizbi','n','frisbee'],
 ['təcrübəli','j','experienced'],['yorğun','j','tired'],
 ['xoşbəxt','j','happy'],['hazır','j','ready'],['gözəl','j','beautiful'],['kiçik','j','small'],
 ['sakit','j','quiet'],['köhnə','j','old'],['sürətli','j','fast'],['yavaş','a','slowly']
];
for(const row of [...preferences,...lexicon]){
 const [az,kind,senses,shape]=row;
 index(azIndex,az,row);
 const stem=kind==='v'?az.slice(0,-3):az;
 const changed=kind==='v'?shape:shape==='drop'?stem.slice(0,-2)+stem.at(-1):
  shape==='soft'?stem.slice(0,-1)+(stem.endsWith('q')?'ğ':'y'):stem==='su'?'suy':null;
 index(stemIndex,stem,row);
 if(changed && changed!==stem)index(stemIndex,changed,row);
 for(const sense of senses.split('|')){
  index(enIndex,sense,{row,form:'base'});
  if(kind==='n')index(enIndex,nominal.pluralize(sense),{row,form:'plural'});
  if(kind==='v'){
   const forms=english.principal(sense);
   if(forms)for(const f of ['past','third','ing','participle'])index(enIndex,forms[f],{row,form:f});
  }
 }
}
// The typo reader checks hundreds of single-letter alternatives. Those are
// already lowercase ASCII, so avoid repeated normalization and array scans.
export function hasEnglishForm(s){return enIndex.has(s);}
export function englishForms(){return enIndex.keys();}
export function fromEnglish(s,kind,forms){
 return enIndex.get(lower(s,'en'))?.find(x=>(!kind||x.row[1]===kind)&&(!forms||forms.includes(x.form)));
}
export function fromAz(s,kind){return azIndex.get(lower(s,'az'))?.find(x=>!kind||x[1]===kind);}
export function profile(row){return {stem:row[0].slice(0,-3),vowelStem:row[3]};}
function candidates(s,kind){
 const rows=[],seen=new Set();
 for(let i=s.length;i>0;i--){
  for(const r of stemIndex.get(s.slice(0,i))||[]){
   if(r[1]!==kind||seen.has(r[0]))continue;
   seen.add(r[0]);rows.push(r);
  }
 }
 return rows;
}
const nounCache=new Map(),verbCache=new Map();
function cached(cache,key,build){
 if(cache.has(key))return cache.get(key);
 if(cache.size>=1000)cache.clear();
 const value=build();cache.set(key,value);return value;
}
export function nounForm(row,owner,number,kase){
 return nominal.declension(row[0],row[3])[owner].rows.find(r=>r.id===kase)[number];
}
export function readNouns(word){
 const s=lower(word,'az');
 return cached(nounCache,s,()=>{
  const out=[];
  for(const r of candidates(s,'n')){
   const table=nominal.declension(r[0],r[3]);
   for(const [owner,col] of table.entries())for(const form of col.rows){
    for(const number of ['singular','plural'])if(form[number]===s)out.push({row:r,owner,number,kase:form.id});
   }
  }
  return out;
 });
}
const tenses=['present','past','future','past_continuous','perfect','necessity','past_perfect','aorist','imperative','conditional','ability_present','ability_past','ability_future'];
export function readVerbs(word){
 const s=lower(word,'az');
 return cached(verbCache,s,()=>{
  const out=[];
  for(const row of candidates(s,'v')){
   const p=profile(row);
   // The reported past also uses -ıb/-ib/-ub/-üb in the second and third persons.
   // Keep its person and tense when a nearby present-tense spelling is more frequent.
   if(/[ıiuü]b(?:s[aə]n|s[ıiuü]n[ıiuü]z|l[aə]r|d[ıiuü]r(?:l[aə]r)?)?$/u.test(s)){
    for(const negative of [false,true]){
     const base=verbs.make(p,'converb_ip',2,negative);
     const {A,I}=verbs.harmony(base);
     const endings=[[1,'s'+A+'n'],[2,''],[2,'d'+I+'r'],[4,'s'+I+'n'+I+'z'],[5,'l'+A+'r'],[5,'d'+I+'rl'+A+'r']];
     for(const [person,ending] of endings)if(base+ending===s)out.push({row,tense:'perfect',negative,person});
    }
   }
   for(const tense of tenses)for(const negative of [false,true])for(let person=0;person<6;person++){
    const form=verbs.make(p,tense,person,negative);
    if(form===s)out.push({row,tense,negative,person});
    if(tense==='ability_present'&&s.includes(' bil')){
     const lead=form.slice(0,form.lastIndexOf(' ')+1);
     if(lead+verbs.make({stem:'bil'},'aorist',person,negative)===s)out.push({row,tense,negative,person});
    }
   }
  }
  return out;
 });
}
const temporalCache=new Map();
export function readShortConverb(text){
 const spelling=lower(text,'az');
 for(const row of candidates(spelling,'v')){
  const stem=profile(row);
  if(verbs.make(stem,'converb_a',2,false)===spelling)return {row,negative:false};
  if(verbs.make(stem,'converb_a',2,true)===spelling)return {row,negative:true};
 }
 return null;
}
export function readDependent(text){
 const s=lower(text,'az');
 return cached(temporalCache,s,()=>{
  const out=[];
  for(const row of candidates(s,'v')){
   const p=profile(row);
   for(const [relation,id] of [['when','when'],['while','while'],['as soon as','as_soon_as'],['until','until'],['as','as']])for(const negative of [false,true]){
    if(verbs.make(p,id,2,negative)===s)out.push({row,relation,negative});
   }
   for(const negative of [false,true])for(let person=0;person<6;person++){
    if(verbs.make(p,'conditional',person,negative)===s)out.push({row,relation:'if',negative,person});
   }
  }
  return out;
 });
}

export function knownAzForm(s){
 if(fromAz(s)||readNouns(s).length||readVerbs(s).length)return true;
 for(const row of candidates(s,'v')){
  const p=profile(row);
  for(const r of verbs.rows){
   if(tenses.includes(r.id))continue;
   for(const negative of [false,true])for(let who=0;who<(r.personal||r.possessed?6:1);who++){
    if(verbs.make(p,r.id,who,negative)===s)return true;
   }
  }
 }
 // A substantivized adjective can be possessed and declined (dolusu,
 // yaxşısını). Keep the exact stem and require the generated ending.
 if(/s[ıiuü](?:n[ıiuü]|n[ıiuü]n|n[əa]|nd[əa]n?)?$/u.test(s)){
  for(const adj of candidates(s,'j')){
   if(/[aəıiuüoö]$/u.test(adj[0])&&nominal.declension(adj[0])[3].rows.some(r=>r.singular===s))return true;
  }
 }
 // Plural past copula, as in qadir idilər -> qadirdilər. This is
 // distinct from the written present ending -dırlar / -dirlər.
 const past=/^(.{2,}?)d([ıiuü])l([aə])r$/u.exec(s);
 if(past&&!/[aəıioöuü]$/u.test(past[1])&&(fromAz(past[1],'j')||fromAz(past[1],'n'))){
  const {I,A}=verbs.harmony(past[1]);
  if(past[2]===I&&past[3]===A)return true;
 }
 // A noun or adjective may itself carry the distinct personal or copular suffix.
 const cop=/^(.{2,}?)(?:y?[aə]m|s[aə]n|y?[ıiuü][qk]|s[ıiuü]n[ıiuü]z|d[ıiuü]r(?:l[əa]r)?)$/u.exec(s);
 return !!cop&&(!!fromAz(cop[1])||readNouns(cop[1]).length>0);
}

const embeddedCache=new Map();
export function readEmbedded(text){
 const s=lower(text,'az'),hyphen=s.lastIndexOf('-'),head=hyphen<0?s:s.slice(hyphen+1);
 return cached(embeddedCache,s,()=>{
  const matches=[];
  for(const row of candidates(head,'v')){
   const p=profile(row),whether=hyphen>=0;
   if(whether&&verbs.make(p,'converb_ip',2,false)!==s.slice(0,hyphen))continue;
   for(const [tense,id] of [['present','possessive_past'],['future','possessive_future']])for(const negative of [false,true])for(let person=0;person<6;person++){
    if(whether&&!negative)continue;
    const owned=verbs.make(p,id,person,negative);
    const object=owned+verbs.harmony(owned).I;
    const accusative=/[aıouəeiöü]$/u.test(owned)?owned+'n'+verbs.harmony(owned).I:object;
    if(head===accusative)matches.push({row,tense,person,negative:negative&&!whether,whether});
   }
  }
  return matches;
 });
}
