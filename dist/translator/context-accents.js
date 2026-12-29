// Batch independent runs in a single message. Keep one worker across
// keystrokes. Neither slow devices nor missing optional assets should
// prevent the translator from falling back to the first spelling pass.
const plain='eiougcs',marked='əıöüğçş';
const pending=new Map();
let worker,nextId=0;
function stop(){
 worker?.terminate();
 worker=null;
 for(const item of pending.values()){
  clearTimeout(item.timeout);
  item.reject(new Error('Context reader unavailable'));
 }
 pending.clear();
}
async function predict(lines){
 if(typeof document==='undefined'||typeof Worker!=='function'){
  const {logits}=await import('./context-net.js?v=3ba57b887e7660dc');
  return lines.map(logits);
 }
 if(!worker){
  worker=new Worker(new URL('./context-net.js?v=3ba57b887e7660dc',import.meta.url),{type:'module'});
  worker.onerror=event=>{event.preventDefault();stop();};
  worker.onmessageerror=stop;
  worker.onmessage=({data:{id,scores}})=>{
   const item=pending.get(id);
   if(!item)return;
   clearTimeout(item.timeout);
   pending.delete(id);
   item.resolve(scores);
  };
 }
 return new Promise((resolve,reject)=>{
  const id=++nextId;
  pending.set(id,{resolve,reject,timeout:setTimeout(stop,12000)});
  try{worker.postMessage({id,lines});}catch{stop();}
 });
}

const lower=s=>s.replaceAll('İ','i').replaceAll('I','i').toLowerCase();
const spelled=s=>lower(s).replace(/sh|ch|w/gu,c=>c==='ch'?'ç':'ş');
const flatten=s=>s.replace(/[əıöüğçş]/gu,c=>plain[marked.indexOf(c)]);
const key=s=>flatten(spelled(s));
// Some short, frequent words are also spellings in other languages.
// Trust only these readings, with a changed neighbour and a strong score.
const shared=new Set('mən sən hər üç və heç necə neçə artıq ilə hamı səs baş yenidən zəng mətn alət isə işə də ən yəni gəl'.split(' '));
const possible=new Set([...shared].map(flatten));
function allowShort(low,run,i,after){
 const left=i?key(run[i-1][0]):'',right=i+1<run.length?key(run[i+1][0]):'';
 if(low==='de'){
  // Keep the imperative in “mənə de”, “de ki” and clause-final “de”.
  return right&&right!=='ki'&&/^(?:men|sen|biz|siz|onlar|hami|bir|hele|hem|ele|indi|hec|o|bu|onda|sizde|mende|sende|.*(?:se|ler|dikde|ende))$/u.test(left);
 }
 // En is also a real noun (width), especially in dimensions.
 if(low==='en')return right&&!/^(?:route|masse|ve|ile|boy|hundurluk|uzunluq|olcu|nece|qeder|lazim|var|yox)$/u.test(right)&&/^[ \t]+$/u.test(after.slice(run[i].index+2,run[i+1].index));
 if(low==='gel')return /^(?:de|ora|bura|sabah|tez|indi|geri|bir|mutleq|sen|bizimle|menimle)$/u.test(left)&&!right;
 if(low==='yeni')return right==='ki'||after[run[i].index+4]===',';
 return true;
}

// Infer marks only in a run with actual keyboard evidence. The caller
// masks handles, literals, code switching and identified English spans.
export async function inContext(before,after,token,check){
 const old=Array.from(before.matchAll(token)).filter(m=>m[1]);
 const words=Array.from(after.matchAll(token)).filter(m=>m[1]);
 if(old.length!==words.length||words.length<2)return after;
 const changes=[],runs=[];
 for(let start=0;start<words.length;){
  let end=start+1;
  while(end<words.length&&/^[ \t,;:()–—-]+$/u.test(after.slice(words[end-1].index+words[end-1][0].length,words[end].index)))end++;
  const run=words.slice(start,end);
  let evidence=0,context=' ';
  const candidates=[];
  for(const [i,entry] of run.entries()){
   const raw=old[start+i][0],text=entry[0],written=spelled(text),flat=flatten(written);
   if(raw!==text&&key(raw)===flat&&/[ıəüöğşçİƏÖÜĞÇŞ]/u.test(text))evidence++;
   const pos=context.length;
   context+=flat+' ';
   if(raw!==text||!(/^[a-zəıöüğçş]{2,32}$/u.test(text)||i===0&&/^[A-ZƏÖÜĞŞÇİ][a-zəıöüğçş]{1,31}$/u.test(text)))continue;
   const low=lower(text),cross=possible.has(low);
   if(cross&&!allowShort(low,run,i,after))continue;
   if(!/[eiougcsw]/u.test(low)||!cross&&(low.length<4||check.isName(low)||check.englishWord(low)||check.attested(low)||check.knownAz(low)))continue;
   // Even at the beginning of a sentence, preserve an unfamiliar
   // surname. A common suffix is weak evidence about the name's vowels.
   if(text!==text.toLowerCase()&&/(?:sk[iy]|skiy|[oe]va?|viç|vich|adze|şvili)$/u.test(written))continue;
   if(check.namedPerson(text,after.slice(entry.index+text.length)))continue;
   candidates.push({entry,text,written,flat,pos,cross});
  }
  start=end;
  if(!evidence||!candidates.length)continue;
  runs.push({context,candidates,evidence});
 }
 if(!runs.length)return after;
 const predicted=await predict(runs.map(run=>run.context));
 for(const [i,{candidates,evidence}] of runs.entries()){
  const scores=predicted[i];
  for(const {entry,text,written,flat,pos,cross} of candidates){
   let result='',weakest=Infinity;
   for(let j=0;j<flat.length;j++){
    const k=plain.indexOf(flat[j]);
    if(k<0||written[j]!==flat[j]){result+=written[j];continue;}
    const score=scores[pos+j];
    if(score>0)weakest=Math.min(weakest,score);
    result+=score>0?marked[k]:flat[j];
   }
   if(result===lower(text)||!/[əıöüğçş]/u.test(result))continue;
   if(cross&&!shared.has(result))continue;
   const known=cross||check.attested(result)||check.knownAz(result);
   // A frequent unambiguous reading between several restored words
   // needs less evidence than a previously unseen inflection.
   const familiar=cross&&evidence>=2&&/^(?:səs|mətn|zəng|hər|mən|sən|və|heç|artıq|hamı|gəl)$/u.test(result);
   const threshold=familiar?2.5:known?3.5:5;
   if(weakest<threshold||!known&&(!Number.isFinite(weakest)||result.length<6))continue;
   if(check.isName(result)&&text!==text.toLowerCase())continue;
   if(text!==text.toLowerCase())result=result[0].toLocaleUpperCase('az')+result.slice(1);
   changes.push([entry.index,text.length,result]);
  }
 }
 let cursor=0,output='';
 for(const [i,n,replacement] of changes){output+=after.slice(cursor,i)+replacement;cursor=i+n;}
 return output+after.slice(cursor);
}
