// One-pack lightweight ranker. Do not read any text except the source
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
