// Exact matches around one aligned variable preserve the human translation and its grammar.
import {memoryPatterns} from './lexicon-data.js?v=ae94e2b677b00057';
import {fromEnglish,personalNames,firstMeaning,readNouns,nounForm,nominal,initial,lower} from './transfer-lexicon.js?v=fa9c242b4f3b6dcd';
const indexes={az:new Map(),en:new Map()},knownNames=new Set('tom mary john alice leyla aysel kamal rəşad ayla murad nigar emin joe anna eldar aydın nərmin orxan'.split(' '));
function key(s,lang){
 const normalized=lower(s,lang).replace(/\s+/gu,' ').trim().replace(/[.!]$/u,'');
 return lang==='en'?normalized.replace(/\ban ~/gu,'a ~'):normalized;
}
for(const row of memoryPatterns){
 for(const lang of ['az','en']){
  const k=key(row[lang==='az'?0:1],lang);
  const list=indexes[lang].get(k);
  if(list)list.push(row);else indexes[lang].set(k,[row]);
 }
}
function nameBase(s,kase){
 if(kase==='nom')return s;
 for(let i=s.length-1;i>1;i--){
  const base=s.slice(0,i);
  if(!knownNames.has(lower(base,'az'))&&!personalNames.has(lower(base,'az')))continue;
  if(nounForm([base,'n',''],0,'singular',kase)===lower(s,'az'))return base;
 }
}
export function exampleReading(text,lang){
 if(text.length>500||/[\x60@#]|:\/\//u.test(text))return null;
 const end=text.match(/[.!?]$/u)?.[0];
 for(const m of text.matchAll(/[\p{L}\p{N}]+/gu)){
  const word=m[0],k=key(text.slice(0,m.index)+'~'+text.slice(m.index+word.length),lang),rows=indexes[lang].get(k);
  if(!rows)continue;
  const candidates=new Set();
  for(const [az,en,kind,owner,number,kase,plural] of rows){
   let value;
   if(kind==='number'){
    if(!/^\d+$/u.test(word))continue;value=word;
   }else if(kind==='name'){
    if(!/^\p{Lu}[\p{L}]+$/u.test(word)||lang==='en'&&!knownNames.has(lower(word,'en'))&&!personalNames.has(lower(word,'az')))continue;
    if(lang==='en'){const bare=lower(word,'az');value=word+nounForm([bare,'n',''],0,'singular',kase).slice(bare.length);}
    else value=nameBase(word,kase);
   }else if(lang==='en'){
    const noun=fromEnglish(word,'n',[plural?'plural':'base']);
    if(noun)value=nounForm(noun.row,owner,number,kase);
   }else{
    const noun=readNouns(word).find(f=>f.owner===owner&&f.number===number&&f.kase===kase);
    if(noun){const base=firstMeaning(noun.row);value=plural?nominal.pluralize(base):base;}
   }
   if(!value)continue;
   let frame=lang==='en'?az:en;
   if(lang==='az')frame=frame.replace(/\b(a|an) ~/iu,(_,a)=>(/^[aeiou]/iu.test(value)?(a[0]==='A'?'An':'an'):(a[0]==='A'?'A':'a'))+' ~');
   if(frame.startsWith('~'))value=initial(value,lang==='en'?'az':'en');
   const answer=frame.replace('~',()=>value);
   candidates.add(end?answer.replace(/[.!?]$/u,'')+end:answer);
  }
  if(candidates.size===1)return candidates.values().next().value;
 }
 return null;
}
