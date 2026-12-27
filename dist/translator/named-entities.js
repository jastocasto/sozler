// A foreign name may be copied with an Azerbaijani case ending, or
// replaced with a completely different person by the sentence model.
import {spellings} from './name-forms.js?v=34d51df6aadbad0b';

const forms={az:new Map(),en:new Map()};
const latin=/(?<![\p{L}\p{M}\d_-])\p{Lu}\p{Ll}{2,}(?![\p{L}\p{M}\d_-])/gu;
const excluded=/[<>@\x60#]|https?:\/\/|www\.|[\r\n]/iu;
const wordBefore=/\p{Lu}\p{Ll}{2,} $/u,wordAfter=/^ \p{Lu}\p{Ll}{2,}(?!\p{L})/u;
const titles=/(?:^| )(?:Dr|Mr|Mrs|Ms|Prof|President|Professor|Minister|Coach|cənab|xanım|professor|prezident)\.? $/iu;
for(const [az,en,kind] of spellings){
 const pair={az,en,kind};
 forms.az.set(az,pair);
 forms.en.set(en,pair);
}
// Proper names retain their final consonant. Infer a case only if the
// entire ending matches, and regenerate its vowels on the new stem.
function inflect(stem,role){
 if(!role)return stem;
 const last=stem.toLocaleLowerCase('az').match(/[aıoueəiöü]/gu)?.at(-1);
 if(!last)return;
 const vowel=/[aıoueəiöü]$/iu.test(stem);
 const a='aıou'.includes(last)?'a':'ə';
 const i='aı'.includes(last)?'ı':'ou'.includes(last)?'u':'öü'.includes(last)?'ü':'i';
 return stem+({at:'d'+a,from:'d'+a+'n',to:(vowel?'y':'')+a,
  object:(vowel?'n':'')+i,of:(vowel?'n':'')+i+'n',with:(vowel?'y':'')+'l'+a})[role];
}
const roles=['','from','at','of','with','object','to'];
function checkStem(word,base){
 if(!word.startsWith(base)||word.length-base.length>3)return;
 return roles.find(r=>inflect(base,r)===word);
}
function identify(word,lang){
 const entry=forms[lang].get(word);
 if(entry)return {entry,role:''};
 if(lang==='en')return;
 for(let i=1;i<=3;i++){
  const entry=forms.az.get(word.slice(0,-i));
  if(!entry)continue;
  const role=checkStem(word,entry.az);
  if(role)return {entry,role};
 }
}
function words(text){
 return [...text.matchAll(latin)].map(m=>({word:m[0],at:m.index,end:m.index+m[0].length}));
}
function nearby(text,token){
 const before=text.slice(0,token.at),after=text.slice(token.end);
 return titles.test(before)||wordBefore.test(before)||wordAfter.test(after);
}
function targets(text,src){
 const items=[];
 for(const token of words(text)){
  const {word,at,end}=token;
  const ref=identify(word,src);
  if(!ref)continue;
  const {entry,role}=ref;
  // Ambiguous common nouns like King need a second personal name.
  if(entry.kind===2&&!nearby(text,token))continue;
  if(entry.kind===2&&!titles.test(text.slice(0,at))&&
    !words(text).some(other=>(other.end===at-1||other.at===end+1)&&identify(other.word,src)?.entry.kind===0))continue;
  if(!at&&!role&&!nearby(text,token)&&entry.kind!==1)continue;
  items.push({...token,entry,role});
 }
 return items;
}
function edit(text,changes){
 for(const item of changes.sort((a,b)=>b.at-a.at))text=text.slice(0,item.at)+item.value+text.slice(item.end);
 return text;
}
// Some common English personal names are too short for the automatic
// title filter, also words (Brown), or places (Jordan). Permit these
// spellings only inside a supported given name + surname, on BOTH sides.
// Never infer a person's identity from a lone first name or a title.
const given=new Map(),family=new Map();
function personal(table,en,az,...variants){
 const person={en,az,forms:Array.from(new Set([en,az,...variants]))};
 for(const key of person.forms)table.set(key,person);
}
for(const pair of [
 ['John','Con'],['Michael','Maykl'],['James','Ceyms'],['George','Corc'],
 ['William','Vilyam','Uilyam'],['Charles','Çarlz'],['Andrew','Endryu'],
 ['David','Devid'],['Paul','Pol'],['Peter','Piter'],['Stephen','Stiven'],
 ['Jane','Ceyn'],['Elizabeth','Elizabet'],['Thomas','Tomas'],['Mary','Meri'],
 ['Robert','Robert'],['Albert','Albert'],['Abraham','Avraam'],['Isaac','İsaak'],
 ['Mark','Mark'],['Daniel','Daniel'],['Harry','Harri'],['Henry','Henri'],
 ['Alexander','Aleksandr'],['Richard','Riçard'],['Arthur','Artur'],
 ['Martin','Martin'],['Edward','Edvard'],['Benjamin','Bencamin'],
 ['Jack','Cek'],['Samuel','Samuel'],['Ernest','Ernest'],['Oscar','Oskar'],
 ['Walter','Valter'],['Victor','Viktor'],['Frank','Frenk'],['Alan','Alan']
])personal(given,...pair);
for(const pair of [
 ['Jordan','Cordan'],['Jackson','Cekson'],['Smith','Smit'],['Taylor','Teylor'],
 ['Johnson','Conson'],['Williams','Uilyams','Vilyams'],['Jones','Cons'],
 ['Brown','Braun'],['White','Uayt'],['Green','Qrin'],['King','Kinq'],
 ['Walker','Uoker'],['Wright','Rayt'],['Miller','Miller'],['Shakespeare','Şekspir'],
 ['Stewart','Stüart'],['Watson','Uotson'],['Austen','Ostin'],['Ford','Ford'],
 ['Harris','Harris'],['Lewis','Lyuis'],['Scott','Skott'],['Wilson','Vilson']
])personal(family,...pair);
function familyName(word,src){
 const entry=family.get(word)||forms[src].get(word);
 if(!entry||entry.kind>0||given.has(entry.en))return;
 return entry;
}
function adjacent(tokens,index){
 const first=tokens[index],second=tokens[index+1];
 return second&&second.at===first.end+1;
}
function surnameFor(word,src){
 const direct=familyName(word,src);
 if(direct)return direct;
 if(src!=='az')return;
 for(let n=1;n<=3;n++){
  const base=word.slice(0,-n);
  const entry=familyName(base,src);
  if(entry&&checkStem(word,base))return entry;
 }
}
function personEdits(input,src,tokens){
 const originals=words(input),changes=new Map();
 for(let i=0;i<originals.length-1;i++){
  if(!adjacent(originals,i))continue;
  const first=given.get(originals[i].word);
  if(!first||src==='en'&&originals[i].word!==first.en)continue;
  const last=originals[i+1].word;
  const surname=surnameFor(last,src);
  if(!surname||src==='en'&&last!==surname.en)continue;
  for(let j=0;j<tokens.length-1;j++){
   const a=tokens[j],b=tokens[j+1];
   if(!adjacent(tokens,j)||!first.forms.includes(a.word))continue;
   const stem=(surname.forms||[surname.az,surname.en]).find(form=>checkStem(b.word,form)!=null);
   if(!stem)continue;
   const role=checkStem(b.word,stem);
   if(src==='az'&&role)continue; // do not drop a case without a preposition
   if(a.word===first[src])changes.set(a,{...a,value:src==='en'?first.az:first.en});
   if(src==='az'||stem===surname.en){
    const value=src==='en'?inflect(surname.az,role):surname.en;
    if(value)changes.set(b,{...b,value});
   }
  }
 }
 return changes;
}
export function restoreSpellings(input,answer,src){
 if(!input||!answer||excluded.test(input+answer))return answer;
 const az=src==='az',tokens=words(answer);
 const edits=personEdits(input,src,tokens);
 for(const {entry} of targets(input,src)){
  const source=entry[src],target=az?entry.en:entry.az;
  if(tokens.some(t=>az?t.word===target:checkStem(t.word,target)!=null))continue;
  const copies=tokens.filter(t=>checkStem(t.word,source)!=null);
  if(copies.length!==1)continue;
  const token=copies[0],role=checkStem(token.word,source);
  // A copied suffix in English may be part of another name. Require
  // the model to have supplied the preposition before dropping it.
  if(az&&role){
   const prep={from:'from',to:'to|into',at:'in|at',of:'of',with:'with'}[role];
   if(!prep||!new RegExp('\\b(?:'+prep+') $','iu').test(answer.slice(0,token.at)))continue;
  }
  // English spellings can legitimately be kept as written in Azerbaijani.
  if(!az&&(!role||entry.kind!==1))continue;
  const value=az?target:inflect(target,role);
  if(value&&value!==token.word)edits.set(token,{...token,value});
 }
 return edit(answer,[...edits.values()]);
}

// When a name was lost altogether, translate the same input twice with
// two different known names. Only restore if both outputs agree on the
// surrounding words, number of mentions and the required grammatical cases.
const standins=['Robert','Daniel','Rafael','Kamran','Viktor','Emin'];
const cities=['Berlin','London','Madrid','Paris'];
const amounts=s=>(s.match(/\d+/gu)||[]).sort().join('|');
const negative=(s,src)=>src==='en'?/\b(?:no|not|never|without|nothing|nobody|cannot|neither|nor)\b|n['’]t\b/iu.test(s):
 /(?:^|\s)(?:heç|yox\p{L}*|deyil\p{L}*|\p{L}+m(?:[ıiuü]r|[əa](?:d[ıiuü]|[yz]|m[ıiuü]ş))\p{L}*)(?!\p{L})/iu.test(s);
const opponents=/\b(?:lost (?:to|against)|defeated|beat|competed against|played against|won against) $/iu;
const locations=/\b(?:in|from|to|near|at|outside|towards?|via|through|around|across|visited) (?:the )?$/iu;
const azLocation=new Set(['to','from','at']);
const directions={in:'at',from:'from',to:'to'};
export function nameRetry(input,answer,src){
 if(!input||!answer||input.length>360||excluded.test(input+answer)||/[.!?…]\s+\p{Lu}|[«»“”"]/u.test(input))return;
 const az=src==='az',target=az?'en':'az';
 const output=words(answer);
 const changes=[];
 for(const token of words(input)){
  const {word,at,end}=token;
  const before=input.slice(0,at),after=input.slice(end);
  const named=identify(word,src);
  const opponent=!az&&opponents.test(before)&&!wordAfter.test(after)&&
   !/^(?:The|New|North|South|East|West|City|United|Team|Black|White|Green|Red|Blue)$/u.test(word);
  const place=named?.entry.kind===1&&(az?azLocation.has(named.role):locations.test(before));
  const person=az&&named?.entry.kind===0&&(titles.test(before)||nearby(input,token));
  if(!place&&!person&&!opponent)continue;
  // A city in a tournament title names the competition, not a second
  // participant. Require the sports sense as well as the complete title.
  const open=place&&!az&&/\b(?:in|at) the $/iu.test(before)&&
   /\b(?:lost|defeated|won|competed|beat|played|participated)\b/iu.test(before)&&/^ Open(?=[.!?]?$)/u.test(after);
  if(place&&wordAfter.test(after)&&!open)continue;
  if(/^(?:['’]|-(?:\p{L}|\d))/u.test(after))continue;
  const entry=named?.entry||{az:word,en:word};
  if(output.some(t=>az?t.word===entry.en:checkStem(t.word,entry.az)!=null))continue;
  if(input.split(word).length!==2||changes.some(c=>c.entry===entry))return;
  const expected=!az&&place?directions[before.trim().split(' ').at(-1).toLowerCase()]:null;
  changes.push({...token,entry,place,expected:open?'at':expected,role:named?.role||'',
   at:open?at-4:at,end:open?end+5:end,open});
 }
 if(!changes.length||changes.length>2)return;
 // A partial name should not become two people. The intact half must
 // reappear in the same translation.
 const available=[...standins,...cities].filter(w=>!input.includes(w)&&!answer.includes(w));
 const plans=[0,1].map((_,n)=>changes.map((c,i)=>{
  const pool=available.filter(w=>cities.includes(w)===!!c.place);
  return {...c,stem:pool[changes.slice(0,i).filter(other=>other.place===c.place).length*2+n]};
 }));
 if(plans.flat().some(c=>!c.stem))return;
 const inputs=plans.map(plan=>edit(input,plan.map(c=>({...c,value:inflect(c.stem,c.role)}))));
 const preserved=words(input).filter(t=>output.some(o=>o.word===t.word)&&t.word.length>3);
 const decode=(retry,plan)=>{
  if(!retry||retry.length<.65*answer.length||retry.length>1.65*answer.length+10||
    amounts(input)!==amounts(retry)||negative(input,src)!==negative(retry,target)||
    /[.?!]$/u.test(input)&&input.at(-1)!==retry.at(-1))return;
  const tokens=words(retry),edits=[];
  if(preserved.some(t=>!tokens.some(o=>o.word===t.word)))return;
  for(const c of plan){
   const hits=tokens.filter(t=>az?t.word===c.stem:checkStem(t.word,c.stem)!=null);
   if(hits.length!==1||retry.includes(c.entry[target]))return;
   const hit=hits[0],role=az?'':checkStem(hit.word,c.stem);
   if(c.expected&&role!==c.expected)return;
   if(az&&azLocation.has(c.role)){
    const before=retry.slice(0,hit.at);
    if(!({at:/\b(?:at|in) $/iu,to:/\b(?:to|into) $/iu,from:/\bfrom $/iu})[c.role].test(before))return;
   }
   const value=az?c.entry.en:c.open?c.entry.az+' Açıq turnirində':inflect(c.entry.az,role);
   if(!value)return;
   edits.push({...hit,value});
  }
  const value=edit(retry,edits);
  if(!available.some(w=>value.includes(w)))return value;
 };
 return {inputs,restore(a,b){
  const first=decode(a,plans[0]);
  if(!first)return;
  const second=decode(b,plans[1]);
  if(!second)return;
  if(first===second)return first;
  // Reported and simple past are both natural in a match report. Require
  // the exact same event and retain the original output's choice of tense.
  if(!az&&/\blost (?:against|to) /iu.test(input)){
   const past=/məğlub (?:oldu|olub)(?=[.!]?$)/u;
   if(past.test(answer)&&past.test(first)&&past.test(second)&&first.replace(past,'')===second.replace(past,'')){
    return first.replace(past,answer.match(past)[0]);
   }
  }
 }};
}
