// SentencePiece unigram segmentation and byte fallback for the verified Mozilla pack.
export function sentencePiece(bytes){
 const decoder=new TextDecoder(),parts=[],score=[],trie=new Map(),byteIds=new Uint32Array(256);
 let first=-1,modelType;
 function scan(array,action){
  let i=0;
  function number(){
   let n=0,shift=0;
   while(i<array.length&&shift<70){
    const b=array[i++];n+=(b&127)*2**shift;
    if(b<128)return n;shift+=7;
   }
   throw Error('Malformed number');
  }
  const view=new DataView(array.buffer,array.byteOffset,array.byteLength);
  while(i<array.length){
   const tag=number(),field=tag>>3;
   switch(tag&7){
    case 0:action(field,number());break;
    case 1:i+=8;break;
    case 2:{const n=number();if(n>array.length-i)throw Error('truncated');action(field,array.subarray(i,i+n));i+=n;break}
    case 5:action(field,view.getFloat32(i,true));i+=4;break;
    default:throw Error('wire type');
   }
  }
 }
 scan(bytes,(field,value)=>{
  if(field===2)scan(value,(k,n)=>{if(k===3)modelType=n});
  if(field!==1)return;
  const id=parts.length;
  let token,rank,kind=1;
  scan(value,(k,y)=>{if(k===1)token=decoder.decode(y);if(k===2)rank=y;if(k===3)kind=y});
  parts.push(token);score.push(rank);
  if(kind===6){byteIds[parseInt(token.slice(3,-1),16)]=id;if(first<0)first=id}
  if(kind!==1)return;
  let m=trie;
  for(const ch of token){if(!m.has(ch))m.set(ch,new Map());m=m.get(ch)}
  m.id=id;
 });
 if(parts.length!==32000||modelType&&modelType!==1||byteIds.some(n=>!n))throw Error('Unexpected vocabulary '+modelType);
 function encode(text){
  const input=Array.from('▁'+text.trim().normalize('NFKC').replace(/\s+/gu,'▁'));
  const best=new Float64Array(input.length+1).fill(-Infinity),pre=[],out=[];
  best[0]=0;
  for(let i=0;i<input.length;i++){
   let m=trie,found=false;
   for(let j=i;j<input.length;j++){
    m=m.get(input[j]);if(!m)break;
    if(m.id===undefined)continue;
    if(j===i)found=true;
    let v=best[i]+score[m.id];
    if(v>best[j+1]){best[j+1]=v;pre[j+1]=i;out[j+1]=m.id}
   }
   if(!found&&best[i]-25>best[i+1]){
    best[i+1]=best[i]-25;pre[i+1]=i;
    out[i+1]=Array.from(new TextEncoder().encode(input[i]),v=>byteIds[v]);
   }
  }
  const tokens=[];
  for(let i=input.length;i>0;i=pre[i])tokens.push(out[i]);
  return tokens.reverse().flat();
 }
 function decode(ids){
  const buffer=[];let answer='';
  function flush(){if(buffer.length){answer+=decoder.decode(Uint8Array.from(buffer));buffer.length=0}}
  for(const id of ids){
   if(!id)break;
   if(id>=first&&id<first+256){buffer.push(id-first);continue}
   flush();answer+=parts[id];
  }
  flush();return answer.replaceAll('▁',' ').trimStart();
 }
 return {encode,decode};
}
export async function create(binary,model,vocab){
 const sp=sentencePiece(vocab);
 const {instance:{exports:m}}=await WebAssembly.instantiate(binary,{env:{exp:Math.exp}});
 if(model.byteLength!==31561787)throw Error('Invalid pack');
 const data=m.memory.buffer;
 new Uint8Array(data,m.weights(),model.byteLength).set(model);
 const position=new Float32Array(data,m.pos(),192*384);
 for(let i=0;i<192;i++)for(let j=0;j<192;j++){
  const t=i*1e-4**(j/191);
  position[i*384+j]=Math.sin(t);position[i*384+192+j]=Math.cos(t);
 }
 const tokens=new Int32Array(data,m.tokens(),256);
 const scores=new Float32Array(data,m.scores(),8*32000);
 function translate(text,beam=8){
  if(beam<1||beam>8)throw Error('Bad width');
  const src=[...sp.encode(text),0];
  if(src.length>128)throw Error('Chunk required');
  const begin=performance.now();
  tokens.set(src);
  if(m.encode(src.length))throw Error('Encode');
  const encoded=performance.now();
  let live=[{ids:[],logp:0,parent:0,word:0}],done=[];
  for(let step=0;step<Math.min(175,2*src.length+8)&&live.length;step++){
   for(const [i,path] of live.entries()){tokens[i]=path.word;tokens[i+8]=path.parent}
   if(m.step(step,live.length))throw Error('Decode');
   const all=[];
   for(let i=0;i<live.length;i++){
    const offset=i*32000,limit=offset+32000;
    let max=-Infinity;
    scores[offset+1]=-1e6;
    for(let j=offset;j<limit;j++)if(scores[j]>max)max=scores[j];
    let total=0;
    const top=new Float64Array(beam+1).fill(-Infinity),ids=new Int32Array(beam+1);
    for(let j=offset;j<limit;j++){
     const n=scores[j];
     total+=Math.exp(n-max);
     if(n<=top[beam])continue;
     let slot=beam;
     while(slot&&top[slot-1]<n){top[slot]=top[slot-1];ids[slot]=ids[slot-1];slot--}
     top[slot]=n;ids[slot]=j-offset;
    }
    const start=live[i].logp-max-Math.log(total);
    for(let j=0;j<=beam;j++)all.push({word:ids[j],parent:i,logp:start+top[j]});
   }
   all.sort((a,b)=>b.logp-a.logp);
   for(const h of all.slice(0,beam))if(!h.word){
    const ids=live[h.parent].ids;
    done.push({logp:h.logp,normalized:h.logp/(1+ids.length),text:sp.decode(ids),ids});
   }
   if(done.length&&(done.length>=2*beam||done[0].logp-all[0].logp>=6))break;
   live=all.filter(h=>h.word).slice(0,beam).map(h=>({...h,ids:[...live[h.parent].ids,h.word]}));
  }
  const results=done.sort((a,b)=>b.normalized-a.normalized).slice(0,beam);
  return {results,src,elapsed:performance.now()-begin,encoded:encoded-begin};
 }
 return {translate,sp,bytes:data.byteLength};
}
