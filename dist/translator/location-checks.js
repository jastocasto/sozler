// A fluent complete sentence may still have lost a city, or even substituted
// a different country. Check only explicit place readings, and use the same
// vowel harmony and direction forms as the travel lesson.
import {locationForms} from './location-readings.js?v=587a3d9c6c058ab9';
import * as conjugation from '../conjugation-engine.js?v=0b9fd4e7f72d0b6b';
const {harmony}=globalThis.ConjugationEngine||conjugation.default;
const aliases=new Map([
 ['Türkiyə',['Türkiye']],['Kiyev',['Kiev','Kyiv']],['Tokio',['Tokyo','Tokio']],
 ['Münhen',['München']],['Pekin',['Peking']],['Vyana',['Wien']],
 ['Sankt-Peterburq',['St. Petersburg','St Petersburg']],['Niderland',['Holland']],
 ['Gəncə',['Gänjä']],['Şəki',['Sheki']],['Sumqayıt',['Sumqayit']],['Naxçıvan',['Nakhichevan']],
 ['Kəlbəcər',['Kalbajar']],['Qəbələ',['Qabala']],['Meksika',['México']]
]);
// Names of people, holidays, common nouns and exceptional declensions need
// further context. Never treat a substring of a larger proper name as a place.
const skip=new Set(['Qəza','Anadır','Pasxa','ABŞ','Çad','Darvin','Nom','Veyk','Sofiya','Sidney','Douson',
 'Roma','Cersi','Qana','Butan','Mali','Salvador','Tovuz','Füzuli','İsmayıllı']);
const places=new Map(),azIndex=new Map(),enIndex=new Map();
function unique(table,key,entry){
 if(!table.has(key))table.set(key,entry);
 else if(table.get(key)?.place.az!==entry.place.az)table.set(key,null);
}
for(const form of locationForms){
 if(skip.has(form.az))continue;
 const {az,en}=form;
 const vowel=/[aıouəeiöü]$/u.test(az);
 const {I}=harmony(az);
 const place={...form,of:az+(vowel?'n':'')+I+'n',object:az+(vowel?'n':'')+I,
  local:form.at+'k'+(form.at.endsWith('a')?'ı':'i')};
 places.set(az,place);
 for(const role of ['az','to','from','at','of','object','local'])unique(azIndex,place[role],{place,role});
 if(az!=='Qüds')unique(enIndex,en.replace(/^the /u,''),{place});
}
// For disambiguation, a country or region can be a modifier, a
// possessor, or part of a longer title. No new translation is inferred.
// Keep ambiguous skipped entries out of automatic route retries.
const geography=new Set(locationForms.map(p=>p.az));
const geoNoun=/^\s+(?:əyaləti|rayonu|kəndi|respublikası|ərazisi|sahili|dağı|səhrası|paytaxtı|sərhədi|ordusu|hökuməti|krallığı|muzeyi|universiteti|beynəlxalq hava limanı)/iu;
const geoPrefix=/(?:^|\s)(?:şimali|cənubi|şərqi|qərbi|mərkəzi|qədim|şimali-qərbi|cənub-şərqi) $/iu;
const sharedNames=new Set(['Viktoriya','Alberta','Virciniya','Mədinə','Qafqaz','İsrail','Riyad','Afina','İndiana','Asiya','Florida','Misir']);
// Share the place inventory and case endings with the keyboard reader.
// Leave out names of people and ambiguous forms rather than guessing.
export function* geographicSpellings(){
 for(const [word,entry] of azIndex){
  if(entry&&!sharedNames.has(entry.place.az)&&/^\p{Lu}\p{Ll}{3,}$/u.test(word))yield word;
 }
}
export function geographicUse(word,stem,before,after){
 const ref=azIndex.get(word);
 const place=ref?.place.az||stem;
 // Clear geographic classifiers are useful for out-of-list rivers,
 // islands and settlements too. A simple locative (şəhərdə) is not one.
 if(/^\s+(?:çayı|gölü|dənizi|okeanı|adası|şəhəri|ştatı|vilayəti|körfəzi|yarımadası)(?:n\p{L}*)?(?!\p{L})/iu.test(after))return true;
 if(/(?:^|\s)(?:Santa|San|Nyu) $/u.test(before))return true;
 if(!geography.has(place))return false;
 if(geoNoun.test(after)||geoPrefix.test(before))return true;
 if(!ref)return false;
 // A place can double as a first name. Check the role before shielding
 // a recipient, speaker or family name from the usual name handling.
 if(sharedNames.has(place)){
  if(/^\s+\p{Lu}\p{Ll}+(?:ov|ova|yev|yeva|zadə)(?!\p{L})/u.test(after))return false;
  if(/^\s+(?:zəng|məktub|mesaj|kömək|salam|görüş|danış|soruş|yazdı|oxudu|çalış|işlə|gördü|dedi|deyir|gülür|otur|ayağa|oyna)/iu.test(after))return false;
  if(ref.role==='az'&&/^\s+(?:gəl|get|ged|qaç)/iu.test(after))return false;
 }
 return true;
}
const protectedText=/[“”"«»\x60@#<>]|(?:https?:|www\.)|\p{L}+-\d|[\r\n]|[.!?…]\s+\p{Lu}/u;
const termPattern=/[\p{Lu}][\p{L}\p{M}]*(?:-[\p{L}\p{M}]+)*/gu;
const prep=/(?:^|\s)(in|from|to|into|near|through|outside|across|towards?|around|between|via|inside) $/iu;
const beforeName=/(?:^|[\s(])(?:North|South|East|West|New|Old|San|Saint|Şimali|Cənubi|Yeni|Şərqi|Qərbi|Köhnə|Kiçik|Böyük) $/u;
const boundary=/[\p{L}\p{M}-]/u;
function hasWord(text,word){
 for(let i=text.indexOf(word);i!==-1;i=text.indexOf(word,i+1)){
  if(!boundary.test(text[i-1]||'')&&!boundary.test(text[i+word.length]||''))return true;
 }
 return false;
}
function indexedWord(rest,index){
 const pair=/^\p{Lu}[\p{L}-]+ (?:\p{Lu}[\p{L}-]+|ştatı\p{L}*)/u.exec(rest)?.[0];
 return pair&&index.has(pair)?pair:/^\p{Lu}[\p{L}-]*/u.exec(rest)?.[0];
}
function references(text,lang){
 const az=lang==='az',index=az?azIndex:enIndex;
 const result=[];
 let end=0;
 for(const m of text.matchAll(termPattern)){
  const start=m.index;
  if(start<end||start&&/[\p{L}\p{M}\d'-]/u.test(text[start-1]))continue;
  const rest=text.slice(start);
  const word=indexedWord(rest,index);
  const match=index.get(word);
  if(!match)continue;
  end=start+word.length;
  const after=text.slice(end),before=text.slice(0,start);
  if(/^[\p{L}\p{M}\d_'-]/u.test(after))continue;
  const direction=!az&&prep.exec(before.replace(/the $/u,''))?.[1].toLowerCase();
  const governed=az?['at','from','to','local'].includes(match.role):!!direction;
  // Londondan Parisə contains two adjacent declined names. Neither
  // is part of a title such as London Bridge or West Virginia.
  const next=az&&match.role==='from'&&after.startsWith(' ')&&azIndex.get(indexedWord(after.slice(1),azIndex));
  const precedesDestination=next?.role==='to';
  const bareCountry=az&&match.role==='az'&&adjectives.has(word);
  const named=beforeName.test(before);
  const personal=az&&sharedNames.has(match.place.az)&&!geographicUse(word,match.place.az,before,after);
  const eligible=(governed||bareCountry)&&!named&&!personal&&(precedesDestination||!/^ \p{Lu}|^ (?:xanım|bəy|müəllim|Universiteti|şirkəti|University|State|City|Street|River)(?!\p{L})/u.test(after));
  const article=!az&&match.place.en.startsWith('the ')&&/the $/iu.test(before);
  result.push({...match,start:article?start-4:start,end,eligible,direction});
 }
 return result;
}
export function hasLocation(text,lang){
 return !protectedText.test(text)&&references(text,lang).some(m=>m.eligible);
}
function targetForms(place,src){
 if(src==='en'){
  const forms=place.az==='Yerusəlim'?[place,places.get('Qüds')]:[place];
  return forms.flatMap(p=>['az','at','from','to','of','object','local'].map(key=>p[key]));
 }
 const name=place.en.replace(/^the /u,'');
 const plain=name.normalize('NFD').replace(/\p{M}/gu,'');
 return [name,...(aliases.get(place.az)||[]),...(name===plain?[]:[plain])];
}
function contains(answer,place,src){
 return targetForms(place,src).some(form=>hasWord(answer,form));
}
const adjectives=new Map([
 ['Fələstin','Palestinian'],['İsrail','Israeli'],['Azərbaycan','Azerbaijani'],['Ermənistan','Armenian'],
 ['Hindistan','Indian'],['Pakistan','Pakistani'],['Ukrayna','Ukrainian'],['İspaniya','Spanish'],
 ['Almaniya','German'],['Fransa','French'],['Braziliya','Brazilian'],['Avstraliya','Australian']
]);
function roleMatches(mention,hit,src){
 if(src==='en'){
  const expected={from:'from',to:'to',into:'to',in:'at',inside:'at'}[mention.direction];
  return !expected||hit.role===expected||(expected==='at'&&hit.role==='local');
 }
 if(mention.role==='az')return true;
 const {direction}=hit;
 if(mention.role==='from')return direction==='from';
 if(mention.role==='to')return ['to','into','toward','towards'].includes(direction);
 return !direction||!['from','to','toward','towards'].includes(direction);
}
// A decoder sometimes quotes a bare place and appends the case
// outside the quotes. Join only an exact, already correct surface form
// licensed by a matching source preposition. Never remove a user's quotes.
export function joinPlaceEndings(input,answer){
 if(!/["”»]\p{Ll}/u.test(answer)||protectedText.test(input))return answer;
 const mentions=references(input,'en').filter(m=>m.eligible&&/^(?:in|inside|to|into|from)$/u.test(m.direction));
 if(!mentions.length)return answer;
 return answer.replace(/(?<![\p{L}\p{N}])(["“«])(\p{Lu}[\p{L}-]*(?: [\p{L}-]+){0,2})(["”»])(\p{Ll}{1,5})(?![\p{L}\p{M}])/gu,
  (whole,open,base,close,ending)=>{
   if(!['""','“”','«»'].includes(open+close))return whole;
   const form=azIndex.get(base+ending);
   if(!form||form.place.az!==base)return whole;
   return mentions.some(m=>m.place===form.place&&roleMatches(m,form,'en'))?base+ending:whole;
  });
}
const carriers=['Berlin','London','Madrid','Kanada','Paris','Almaniya','Vyana'];
function substitute(source,changes){
 let value=source;
 for(const {start,end,replacement} of changes.sort((a,b)=>b.start-a.start))value=value.slice(0,start)+replacement+value.slice(end);
 return value;
}
const numbers=text=>(text.match(/\d+/gu)||[]).join('|');
const negative=(s,lang)=>lang==='en'?/\b(?:no|not|never|without|nothing|nobody|cannot|neither|nor)\b|n['’]t\b/iu.test(s):
 /(?:^|\s)(?:heç|yox\p{L}*|deyil\p{L}*|\p{L}+m(?:[ıiuü]r|[əa](?:d[ıiuü]|[yz]|m[ıiuü]ş))\p{L}*)(?!\p{L})/iu.test(s);

// Only a bounded retry. A second copy of the same carrier or a different
// name, number, polarity or clause boundary invalidates the reconstruction.
export function locationRetry(input,answer,src){
 if(!input||!answer||input.length>480||protectedText.test(input)||!/\p{Lu}/u.test(input))return;
 const mentions=references(input,src);
 const missing=mentions.filter(m=>m.eligible&&!contains(answer,m.place,src)&&
  !(m.role==='az'&&adjectives.has(m.place.az)&&hasWord(answer,adjectives.get(m.place.az))));
 if(!missing.length||missing.length>2||mentions.length>4)return;
 if(new Set(mentions.map(m=>m.place.az)).size!==mentions.length)return;
 const swaps=[];
 for(const m of missing){
  // A bare name can govern a separate vowel-harmonized particle (də / da).
  const choices=m.role!=='az'?carriers:harmony(m.place.az).A==='ə'?['İsveç','İsveçrə']:['Kanada','Almaniya','İspaniya'];
  const carrier=choices.map(name=>places.get(name)).find(p=>p&&
   ![input,answer].some(value=>value.includes(p.az)||value.includes(p.en))&&
   !mentions.some(ref=>ref.place===p)&&!swaps.some(s=>s.carrier===p));
  if(!carrier)return;
  swaps.push({...m,carrier,replacement:src==='az'?carrier[m.role]:carrier.en});
 }
 const target=src==='az'?'en':'az';
 const present=mentions.filter(m=>contains(answer,m.place,src));
 // A person can also be transliterated between scripts (Ceyms → James).
 // Retain additional proper names when the source contains one.
 const extraNames=[...input.matchAll(termPattern)].filter(m=>m.index&&m[0]!=='I'&&!mentions.some(ref=>ref.start<=m.index&&ref.end>m.index));
 const otherNames=new Set(extraNames.map(m=>m[0]).filter(name=>hasWord(answer,name)));
 if(extraNames.length){
  const oldPlaces=references(answer,target);
  for(const m of answer.matchAll(termPattern)){
   if(m.index&&m[0]!=='I'&&!oldPlaces.some(ref=>ref.start<=m.index&&ref.end>m.index))otherNames.add(m[0]);
  }
 }
 const rewritten=substitute(input,swaps);
 return {input:rewritten,restore(retry){
  if(!retry||numbers(answer)!==numbers(retry)||numbers(input)!==numbers(retry)||negative(answer,target)!==negative(retry,target))return;
  if(retry.length<answer.length*.72||retry.length>answer.length*1.75+15)return;
  if(/[.!?…]$/u.test(answer)&&retry.at(-1)!==answer.at(-1))return;
  const decoded=references(retry,target),changes=[];
  for(const swap of swaps){
   const {place,carrier}=swap;
   const hits=decoded.filter(m=>m.place===carrier);
   if(hits.length!==1||contains(retry,place,src))return;
   const hit=hits[0];
   if(!roleMatches(swap,hit,src))return;
   let replacement=src==='az'?place.en:place[hit.role];
   if(!hit.start&&replacement.startsWith('the '))replacement='The '+replacement.slice(4);
   changes.push({...hit,replacement});
  }
  const fixed=substitute(retry,changes);
  if([...otherNames].some(name=>!hasWord(fixed,name)))return;
  if(present.some(m=>!contains(fixed,m.place,src)))return;
  const final=references(fixed,target);
  for(const mention of present.filter(m=>m.eligible)){
   const hit=final.find(m=>m.place===mention.place);
   if(hit&&!roleMatches(mention,hit,src))return;
  }
  if(final.some(m=>!mentions.some(ref=>ref.place===m.place)&&!contains(answer,m.place,src)))return;
  if(swaps.some(m=>fixed.includes(m.carrier.az)||fixed.includes(m.carrier.en)))return;
  return fixed;
 }};
}
