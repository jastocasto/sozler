// Compare full translations only. The learned score estimates which words
// and fragments are likely to be retained by a human translator. Never
// splice the best-scoring pieces from different sentences together.
import {model} from './retention-weights.js?v=2e9cf6748caf8870';
function predict(row){
 let value=model.bias;
 for(let node of model.trees){
  while(Array.isArray(node))node=Math.fround(row[node[0]])<=node[1]?node[2]:node[3];
  value+=node;
 }
 return value;
}
function groups(text){
 const words=text.match(/[\p{L}\p{N}]+|[^\p{L}\p{N}_\s]/gu)||[];
 const chars=Array.from(words.join(''));
 const parts=[words,words.slice(1).map((b,i)=>words[i]+' '+b)];
 for(const k of [3,5]){
  const grams=[];
  for(let i=k;i<=chars.length;i++)grams.push(chars.slice(i-k,i).join(''));
  parts.push(grams);
 }
 return parts;
}
const sum=a=>a.reduce((s,v)=>s+v,0);
const length=s=>Array.from(s).length;
export function selectEnglish(text,options,best,scores){
 const n=options.length;
 if(n<2||n>8||scores.filter(Number.isFinite).length<2)return best;
 const high=Math.max(...scores.filter(Number.isFinite));
 if(!Number.isFinite(high))return best;
 const raw=scores.map(s=>s===null?-2:s-high);
 const spread=Math.max(.05,-Math.min(...raw)),rel=raw.map(s=>s/spread);
 const sizes=options.map(length),mean=sum(sizes)/n;
 const source=text.replace(/\s/gu,''),lower=source.toLowerCase(),size=length(source);
 const values=options.map((_,i)=>[raw[i],rel[i],+(i===best),1/(i+1),+(i===0)]);
 // Count repeated occurrences separately, so a second mention only
 // earns support from a candidate that also contains a second mention.
 const parts=options.map(groups);
 for(let k=0;k<4;k++){
  const terms=new Map();
  const lists=parts.map((variants,i)=>{
   const count=new Map();
   return variants[k].map((s,p)=>{
    const occurrence=count.get(s)||0;
    count.set(s,occurrence+1);
    const id=occurrence+' '+s;
    if(!terms.has(id))terms.set(id,{s,occurrence,p,hit:[]});
    const entry=terms.get(id);entry.hit.push(i);
    return entry;
   });
  });
  const hits=options.map(()=>0);
  for(const {s,occurrence,p,hit} of terms.values()){
   if(hit.length===n){for(const i of hit)hits[i]++;continue;}
   const i=hit[0],list=lists[i],m=hit.length;
   const support=hit.map(i=>rel[i]);
   // Order matches scripts/train_translation_retention.py. Model
   // thresholds use float32 inputs, as they did during training.
   const v=predict([
    k,n,size,length(s),occurrence+1,m/n,i,i/n,+hit.includes(best),+(i===0),
    Math.max(...support),Math.min(...support),sum(hit.map(i=>1/(1+i))),sum(hit)/m/n,
    sum(hit.map(i=>+(scores[i]===null))),sum(hit.map(i=>sizes[i]))/m-mean,
    (list[p-1]?.hit.length??n)/n,(list[p+1]?.hit.length??n)/n,
    +source.includes(s),+lower.includes(s.toLowerCase()),+/^\p{Lu}/u.test(s),
    +/\p{Lu}$/u.test(s),+/^\p{L}+$/u.test(s),+/^[\x00-\x7F]+$/u.test(s),+/^\p{N}+$/u.test(s),
    p/list.length,+(p===0),+(p+1===list.length)
   ]);
   for(const j of hit)hits[j]+=v;
  }
  const meanLength=sum(lists.map(a=>a.length))/n+.05;
  for(const [i,a] of lists.entries())values[i].push(hits[i]/meanLength,a.length/meanLength,
   hits[i]/(a.length+meanLength),hits[i]/Math.max(a.length,1));
 }
 // Weekday, quantity and punctuation checks leave a null score on ineligible paths.
 const output=values.map((a,i)=>scores[i]===null?-Infinity:sum(a.map((v,k)=>v*model.score[k])));
 return output.indexOf(Math.max(...output));
}
