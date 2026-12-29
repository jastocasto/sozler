import {shortUtterance} from './short-utterances.js?v=5e60736f489649d9';
import {dateCheck} from './calendar-readings.js?v=e77f8281d7253f1d';
import {selectEnglish} from './retention.js?v=60cd12f14f2ec915';
import {weekdayCheck,timingCheck} from './schedule-details.js?v=3a732d40e00a7e5a';
import {quantityCheck} from './quantity-checks.js?v=0639990c31fed6d5';
// Lightweight candidate selection. Do not read any text except the source
// sentence and the predictions from this sentence's beam.
function counter(values){
 const c=new Map();
 for(const item of values)c.set(item,(c.get(item)||0)+1);
 c.total=values.length;
 return c;
}
function words(text){return text.replaceAll('İ','i').replaceAll('I','ı').toLowerCase().match(/[\p{L}\p{N}_]+/gu)||[]}
function overlap(a,b){
 let amount=0;
 for(const [key,count] of a)amount+=Math.min(count,b.get(key)||0);
 return amount;
}
function f1(a,b){return a.total+b.total===0?1:2*overlap(a,b)/(a.total+b.total)}
function chars(seq,n){
 const grams=[];
 for(let i=n;i<=seq.length;i++)grams.push(seq.slice(i-n,i).join(''));
 return counter(grams);
}
function stats(values){return values.length?[sum(values),sum(values)/values.length,Math.min(...values)]:[0,0,0]}
function sum(values){return values.reduce((x,y)=>x+y,0)}
function digits(s){return counter(s.match(/\p{Nd}+/gu)||[])}
function caps(s){return s.trim().split(/\s+/u).filter(w=>/^\p{Lu}/u.test(w))}
function sized(n){return n||1}
export function makeRanker(proc,lex,weights){
 const index=new DataView(lex.buffer,lex.byteOffset,lex.byteLength);
 const offset=48+8*32001;
 const count=index.getUint32(offset-8,true);
 if(lex.byteLength<offset+count*4||weights.length!==75||!weights.every(Number.isFinite))throw Error('Ranker data');
 const table=new Uint32Array(lex.buffer,lex.byteOffset+offset,count);
 return function rank(source,candidates){
  const ids=proc.encode(source),w=counter(words(source)),places=new Set(caps(source)),numbers=digits(source);
  const eligible=new Set(ids);
  for(const id of ids){
   const lo=index.getUint32(48+id*8,true),hi=index.getUint32(48+id*8+8,true);
   if(hi>count||hi<lo)throw Error('Lexical index');
   for(let i=lo;i<hi;i++)eligible.add(table[i]);
  }
  const forms=[],sourceLength=Array.from(source).length;
  const matrix=candidates.map((text,i)=>{
   const pieces=proc.encode(text),unique=new Set(pieces).size,ws=words(text),wc=counter(ws),seq=Array.from(text.replace(/\s/gu,''));
   forms.push([1,2,4,6].map(n=>chars(seq,n)).concat([wc,counter(ws.slice(1).map((v,j)=>ws[j]+' '+v)),counter(pieces)]));
   const o=overlap(w,wc),similar=f1(numbers,digits(text)),length=Array.from(text).length;
   const az=(text.match(/[əƏĞğİıŞşÇç]/gu)||[]).length;
   const commas=text.split(',').length;
   const row=[length,pieces.length,ws.length,wc.size,unique,pieces.length/sized(ws.length),length/sized(ws.length),
    wc.size/sized(ws.length),unique/sized(pieces.length),o,o/sized(ws.length),caps(text).filter(t=>places.has(t)).length,
    f1(w,wc),similar,+(similar===1),+(source.at(-1)===text.at(-1)),+/^\p{Lu}/u.test(text),+text.includes('�'),+(az>0),az,
    commas,...['-','"',' ',"'"].map(k=>text.split(k).length-1),Math.abs(commas-source.split(',').length),i,+(i===0),1/(i+1)];
   for(const [a,b] of [[pieces.length,ids.length],[length,sourceLength],[ws.length,w.total]]){
    const r=a/sized(b),l=Math.log(Math.max(.01,r));
    row.push(r,l,Math.abs(l));
   }
   for(const k of [5,400,3000])row.push(...stats(pieces.filter(t=>t>=k).map(t=>+eligible.has(t))));
   return row;
  });
  const denom=sum(forms.map((_,j)=>1/(j+1)));
  const sim=forms.map((a,i)=>forms.map((b,j)=>a.map((v,k)=>i===j?1:f1(v,b[k]))));
  const scores=matrix.map((row,i)=>{
   const byFeature=forms[i].map((_,k)=>sim[i].map(v=>v[k]));
   row.push(...byFeature.map(v=>sum(v)/v.length),...byFeature.map(v=>Math.min(...v)),...sim[i][0],
    ...byFeature.map(v=>sum(v.map((s,j)=>s/(j+1)))/denom));
   return sum(row.map((n,k)=>n*weights[k]));
  });
  return {scores,best:scores.indexOf(Math.max(...scores))};
 };
}

// Do not invent a correction. If one of the model's complete sentences
// preserves all the explicit details, prefer those paths. If every path
// misses something, leave the ordinary choice to the context pass.
const details=[
 [/\byesterday\b/iu,/(?<!\p{L})dünən(?:ki)?(?!\p{L})/iu],
 [/\btomorrow\b/iu,/(?<!\p{L})sabah(?:kı)?(?!\p{L})/iu],
 [/\btoday\b/iu,/(?<!\p{L})bu ?gün(?:kü)?(?!\p{L})/iu],
 [/\b(?:last|previous) week\b/iu,/(?<!\p{L})(?:ötən|keçən|əvvəlki) həftə/iu],
 [/\b(?:next|following) week\b/iu,/(?<!\p{L})(?:gələn|növbəti) həftə/iu],
 [/\b(?:last|previous) year\b/iu,/(?<!\p{L})(?:ötən|keçən|əvvəlki) il(?:də|in|i)?(?!\p{L})/iu],
 [/\b(?:next|following) year\b/iu,/(?<!\p{L})(?:gələn|növbəti) il(?:də|in|i)?(?!\p{L})/iu],
 [/\bmayors?\b/iu,/(?<!\p{L})(?:mer(?:i|lər|in)?|bələdiyyə sədr\p{L}*|şəhər başçıs\p{L}*)(?!\p{L})/iu],
 [/\bprime ministers?\b/iu,/(?<!\p{L})baş nazir/iu],
 [/\b(?:physician|doctor)s?\b/iu,/(?<!\p{L})həkim/iu,/\bdoctor (?:of|the)\b/iu],
 [/\b(?:nurse|nurses)\b/iu,/(?<!\p{L})tibb bacı/iu],
 [/\b(?:teacher|instructor)s?\b/iu,/(?<!\p{L})müəllim/iu],
 [/\b(?:driver|motorist)s?\b/iu,/(?<!\p{L})sürücü/iu],
 [/\bpassengers?\b/iu,/(?<!\p{L})sərnişin/iu],
 [/\b(?:reporter|journalist)s?\b/iu,/(?<!\p{L})(?:jurnalist|müxbir)/iu],
 [/\b(?:training|practice|workout)\b/iu,/(?<!\p{L})məşq(?:ə|də|dən|lərə|ləri|ini|i|in)?(?!\p{L})/iu,/\b(?:in practice|practice (?:law|medicine)|training (?:data|model))\b/iu]
];
export function preferDetails(text,options,{best,scores}){
 const timing=timingCheck(text,'en');
 const tests=[];
 for(const pair of details){
  if(!pair[0].test(text))continue;
  // Skip phrases where a title or a type of training has another meaning.
  if(pair[2]?.test(text))continue;
  tests.push(pair[1]);
 }
 const numbers=quantityCheck(text,'en'),days=weekdayCheck(text,'en'),dates=dateCheck(text,'en');
 if(!tests.length&&!numbers&&!days&&!dates&&!timing)return best;
 const valid=option=>(!days||days(option))&&(!dates||dates(option))&&tests.every(check=>check.test(option));
 // Keep a compatible surface reading, including a digit in a numbered
 // century. Allow equivalent scales or Roman numerals when needed.
 const basic=numbers&&quantityCheck(text,'en',false);
 const keepTiming=timing&&options.some(o=>valid(o)&&(!numbers||numbers(o))&&(!basic||basic(o))&&timing(o));
 const validDetails=option=>valid(option)&&(!numbers||numbers(option))&&(!keepTiming||timing(option));
 if(validDetails(options[best])&&(!basic||basic(options[best])))return best;
 const accurate=options.map(validDetails);
 const aligned=options.map((option,i)=>accurate[i]&&(!basic||basic(option)));
 const accept=aligned.some(Boolean)?aligned:accurate.some(Boolean)?accurate:
  options.map(option=>valid(option)&&!!basic&&basic(option));
 if(accept[best])return best;
 let next=-1;
 for(const i of options.keys()){
  if(accept[i]&&(next===-1||scores[i]>scores[next]))next=i;
 }
 return next<0?best:next;
}

// A price must not turn into a size, time or count when the item is
// unfamiliar. Keep competing phrasings like "what does ... cost?".
function asksPrice(text){
 return /(?:^|\s)(?:ne[çc](?:[əei])y[əe](?:dir?)?|ne[çc][əe] manat(?:d[ıi]r?)?|qiym[əe]ti n[əe] q[əe]d[əe]r(?:dir?)?)[?!.]?$/iu.test(text);
}
const mentionsPrice=s=>/\b(?:how much|costs?|price|how expensive)\b/iu.test(s);

// English candidates from the Azerbaijani model. Prefer a complete reading
// close to the other high-probability translations of this same sentence.
// No reference translations or other requests are available in the worker.
export function englishConsensus(source,options){
 const grams=options.map(s=>{
  const letters=Array.from(s.toLowerCase().replace(/\s/gu,''));
  return [2,4,6].map(n=>chars(letters,n));
 });
 const numbers=quantityCheck(source,'az'),days=weekdayCheck(source,'az');
 const basic=numbers&&quantityCheck(source,'az',false);
 const complete=s=>!/[.!?]$/u.test(source)||s.endsWith(source.at(-1));
 const eligible=options.map(s=>complete(s)&&(!basic||basic(s)));
 // Keep voters stable. A new check on a unit or sign should stay silent
 // if every candidate misses it. Allow a converted metric value when no
 // complete translation has the original notation.
 const exact=numbers&&options.map(s=>complete(s)&&numbers(s));
 if(exact?.some(Boolean)&&!exact.some((ok,i)=>ok&&eligible[i])){
  for(const [i,ok] of exact.entries())eligible[i]=ok;
 }
 // Keep the same voters even if a candidate omits a weekday. Otherwise
 // a detail already present in the winner can change unrelated wording.
 const keepDay=days&&options.some((s,i)=>eligible[i]&&days(s));
 const keepPrice=asksPrice(source)&&options.some((s,i)=>eligible[i]&&(!keepDay||days(s))&&mentionsPrice(s));
 const dates=dateCheck(source,'az');
 const allowed=(s,i)=>eligible[i]&&(!keepDay||days(s))&&(!keepPrice||mentionsPrice(s));
 const keepDate=dates&&options.some((s,i)=>allowed(s,i)&&dates(s));
 const keepMeasure=exact?.some((ok,i)=>ok&&allowed(options[i],i)&&(!keepDate||dates(options[i])));
 const timing=timingCheck(source,'az');
 const compatible=(s,i)=>allowed(s,i)&&(!keepDate||dates(s))&&(!keepMeasure||exact[i]);
 const keepTiming=timing&&options.some((s,i)=>compatible(s,i)&&timing(s));
 let best=0,high=-Infinity;
 const scores=options.map(()=>null);
 for(const [i,a] of grams.entries()){
  if(!compatible(options[i],i)||keepTiming&&!timing(options[i]))continue;
  let score=0;
  for(const [j,b] of grams.entries()){
   if(eligible[j])score+=sum(a.map((g,k)=>f1(g,b[k])))/Math.sqrt(j+1);
  }
  scores[i]=score;
  if(score>high){high=score;best=i;}
 }
 return shortUtterance(source,options,scores,selectEnglish(source,options,best,scores));
}
