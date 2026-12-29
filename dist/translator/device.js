import {speechFrame} from './mixed-speech.js?v=80124499e5e3be66';
import {maskAbbreviations} from './prose.js?v=7da3edd20b46bf3f';
import {quantityCheck} from './quantity-checks.js?v=0639990c31fed6d5';
import {shortOutputRatio,openings} from './coverage.js?v=48bc498f19a3acb6';
import {spelling,nativeCodeSwitch} from './text-normalization.js?v=14829a9245891461';

// Mozilla's English ↔ Azerbaijani models run in a dedicated Bergamot worker.
const registry = new URL('models.json', import.meta.url);
const cacheName = 'soz-translation-packs-v1';
let packs, worker, current, currentBeam, nextId = 0, queue = Promise.resolve();
const pending = new Map();

function failure(message,cause) {
 const error=new Error(message,{cause});
 error.userMessage=message;
 return error;
}
async function packFor(source) {
 if (!packs) {
  try {
   const response=await fetch(registry);
   if (!response.ok) throw Error('HTTP '+response.status);
   packs=await response.json();
  } catch (cause) {throw failure('The language pack list could not be loaded. Reconnect and retry.',cause);}
 }
 const pack=packs.find(pack=>pack.from===source);
 if (!pack) throw failure('This translation direction has no installed language pack.');
 return pack;
}
async function cacheStore() {
 try { return await caches.open(cacheName); } catch { return null; }
}
const address = file => new URL('../'+file.name,import.meta.url).href;
export async function available(source) {
 if (current === source) return true;
 const cache = await cacheStore();
 if (!cache) return false;
 const pack = await packFor(source);
 return (await Promise.all(Object.values(pack.files).map(file=>cache.match(address(file))))).every(Boolean);
}
async function verifiedBytes(response,file) {
 if (!response?.ok) return null;
 const buffer=await response.arrayBuffer();
 if (buffer.byteLength!==file.bytes) return null;
 const hash=await crypto.subtle.digest('SHA-256',buffer);
 const hex=Array.from(new Uint8Array(hash),byte=>byte.toString(16).padStart(2,'0')).join('');
 return hex===file.expectedSha256Hash ? buffer : null;
}
async function readFile(cache,file) {
 const url=address(file);
 if (cache) {
  try {
   const stored=await cache.match(url);
   if (stored) {
    const valid=await verifiedBytes(stored,file);
    if (valid) return valid;
    await cache.delete(url);
   }
  } catch { /* Cache access can fail in a private or low-storage browser. */ }
 }
 let response;
 try {response=await fetch(url,{cache:'reload'});}
 catch (cause) {throw failure('The language pack download was interrupted. Reconnect and tap Retry translation.',cause);}
 if (!response.ok) throw failure('The language pack download returned HTTP '+response.status+'. Try again.');
 let bytes;
 try {bytes=await verifiedBytes(response,file);}
 catch (cause) {throw failure('The browser could not finish reading the language pack download. Try again.',cause);}
 if (!bytes) throw failure('The downloaded language pack file is incomplete or damaged. Retry to download it again.');
 try {await cache?.put(url,new Response(bytes));} catch { /* Usable in memory for this session. */ }
 return bytes;
}
async function loadFiles(pack,progress) {
 const cache=await cacheStore();
 const total=Object.values(pack.files).reduce((sum,file)=>sum+file.bytes,0);
 let done=0;
 const parts={};
 progress('Dil paketi açılır · '+Math.ceil(total/1000000)+' MB');
 for (const [part,file] of Object.entries(pack.files)) {
  parts[part]=await readFile(cache,file);
  done+=file.bytes;
  progress('Dil paketi açılır · '+Math.round(100*done/total)+'%');
 }
 return parts;
}
// This decoder uses fixed tensor offsets and lexical features from the two
// pinned Mozilla releases below. A different pack always follows the standard path.
const rankedPacks={
 az:{
  model:'21d16602a6b21738d2f750e918bc369b01d83e3d11d4ad1f9ce0a9c99599f50c',
  vocab:'9ae0beed517ad39a95b4e1ae95be4ddfdeba8b004139886d40a3a50874e16aa6',
  lex:'d534a8a29537e2539cac09d23360f27291765a030d424e108b9b0cabaa593672'
 },
 en:{
  model:'fcf1f5f36dd586db7078e938252f17ecb90ae6f2d1b28952fc3878738f81336a',
  vocab:'ebe0ebd2e652a03e2f23c2209b8c297930df2c5da9391c4afe7762ec04af899a',
  lex:'6b2f36c13a98c677af7a5f4e0087636fe2af44e004dd142add1ac2207cfa8ad1'
 }
};
// A single unusual sentence must not disable ranking for the rest of
// the session. Back off after worker failures, then try on the next
// eligible request. No timer or persistent state is needed.
let ranking=false,retryRankingAt=0,rankingDelay=30000;
function rankingRecovered(){
 retryRankingAt=0;rankingDelay=30000;
}
// Rank a short paragraph sentence by sentence. Never let an uncertain
// boundary split a name, quotation or abbreviation into independent inputs.
export function rankingSegments(text,source='en'){
 if(!text.trim()||text.length>480||/[\r\n<>]|https?:\/\//iu.test(text))return null;
 // "Room No. 8", "Dr. Əliyev" and similar forms belong to one sentence.
 // Sending them to the fallback splitter can separate the number or name.
 const breaks=/[.!?…]\s+\S/u;
 if(!breaks.test(text)||!breaks.test(maskAbbreviations(text)))return [text];
 if(/["“”«»()\[\]\x60@#…]|\.\.|\b(?:[a-z]|mr|mrs|ms|dr|prof|sr|jr|st|mt|rev|gen|vs|no|fig|dept|inc|ltd|etc)\.\s/iu.test(text))return null;
 const units=segments(text,source,t=>t);
 if(units.length<2||units.length>4||units.join('')!==text)return null;
 for(const [index,unit] of units.entries()){
  if(index>0&&!/^\p{Lu}/u.test(unit))return null;
  if((unit.match(/\p{L}+/gu)||[]).length<2||/[.!?…]\s+\S/u.test(unit))return null;
  if(index<units.length-1&&!/[.!?]\s+$/u.test(unit))return null;
 }
 return units;
}
const maxRankedChars=640,maxRankedUnits=12;
function rankedGroups(pack,texts,beam,html){
 const rankedPack=rankedPacks[pack.from];
 if(Date.now()<retryRankingAt||html||beam!==defaultBeam||!rankedPack||pack.to!==(pack.from==='az'?'en':'az')||
  !Object.keys(rankedPack).every(k=>pack.files[k]?.expectedSha256Hash===rankedPack[k])||
  texts.reduce((size,t)=>size+t.length,0)>maxRankedChars)return null;
 const groups=texts.map(text=>rankingSegments(text,pack.from));
 return groups.every(Boolean)&&groups.flat().length<=maxRankedUnits?groups:null;
}
function reset(reason=Error('Translation worker stopped.')) {
 worker?.terminate();worker=null;current=null;ranking=false;
 for (const job of pending.values()) job.reject(reason);
 pending.clear();
}
function call(name,args,transfer=[]) {
 return new Promise((resolve,reject)=>{
  const id = ++nextId;
  const timeout=ranking?(name==='initialize'?10000:30000):120000;
  const timer = setTimeout(()=>reset(Error('Translation worker timed out.')),timeout);
  pending.set(id,{resolve:value=>{clearTimeout(timer);resolve(value);},reject:error=>{clearTimeout(timer);reject(error);}});
  try {worker.postMessage({id,name,args},transfer);}
  catch(error){pending.get(id).reject(error);pending.delete(id);}
 });
}
async function start(pack,progress,beam,compact=false,ranked=false) {
 reset();
 const {model,lex,vocab} = await loadFiles(pack,progress);
 try {
  ranking=ranked;
  worker=ranked?new Worker(new URL('./ranked-worker.js?v=b67a308cb894e9f3',import.meta.url),{type:'module'}):
   new Worker(new URL('bergamot/worker/translator-worker.js',import.meta.url));
  const active=worker;
  worker.onerror=event=>{if(worker===active)reset(Error(event.message || 'Translation worker stopped.'));};
  worker.onmessage=({data})=>{
   const job=pending.get(data.id);
   if (!job) return;
   pending.delete(data.id);
   if (data.error) job.reject(Error(data.error.message)); else job.resolve(data.result);
  };
  await call('initialize',[{cacheSize:compact?0:512}]);
 } catch (cause) {
  if(ranked)throw cause;
  throw failure('The browser could not start the WebAssembly translator. Try reopening the page in an up-to-date browser.',cause);
 }
 try {
  await call('loadTranslationModel',[{from:pack.from,to:pack.to},{model,shortlist:lex,vocabs:[vocab],config:{'beam-size':beam,'skip-cost':false,...(compact?{workspace:32,'mini-batch-words':128,'max-length-break':64}:{})}}],[model,lex,vocab]);
 } catch (cause) {
  const error=failure('The pack was downloaded, but the browser could not open the model. Close other tabs and retry.',cause);
  error.stage='model';throw error;
 }
 current = pack.from;currentBeam = beam;
}
// Keep one width for the active language, including reader selections.
// Changing it reloads the pack. A failed start still uses the compact path.
const defaultBeam=3;
async function infer(texts,source,progress,beam,html=false) {
 const pack=await packFor(source);

 const request={models:[{from:source,to:pack.to}],texts:texts.map(text=>({text,html,qualityScores:false}))};
 const run=async(payload=request)=>{
  const results=await call('translate',[payload]);
  if(results?.length!==payload.texts.length || results.some(row=>!row?.target?.text?.trim()))
   throw Error('Empty translation result');
  return results.map(row=>row.target.text.trim());
 };
 // A failed optional worker must not take the translator down. Keep only
 // one worker alive and fall back to the standard pack before compact mode.
 const groups=rankedGroups(pack,texts,beam,html);
 if(groups){
  try{
   if(!ranking||current!==source)await start(pack,progress,beam,false,true);
   progress('Bu cihazda tərcümə edilir…');
   if(groups.every(group=>group.length===1)){
    const result=await run();
    rankingRecovered();
    return result;
   }
   const inputs=groups.flat();
   const answers=await run({...request,texts:inputs.map(t=>({text:t.trim(),html:false,qualityScores:false}))});
   rankingRecovered();
   let index=0;
   return groups.map(group=>group.map(unit=>{
    const answer=answers[index++];
    if(brokenOutput(unit,answer)||looksCutOff(unit,answer)||unusuallyShort(unit,answer,source)||
       /[.!?]$/u.test(unit.trim())&&!/[.!?]$/u.test(answer))throw Error('Chunk required');
    return unit.replace(unit.trim(),()=>answer);
   }).join('').trim());
  }catch(error){
   reset();
   // Surface connection failures from the normal verified pack loader.
   if(error.userMessage&&error.stage!=='model')throw error;
   if(!['Chunk required','No complete candidate','Use standard segmentation','Empty translation result'].includes(error.message)){
    retryRankingAt=Date.now()+rankingDelay;
    rankingDelay=Math.min(300000,rankingDelay*2);
   }
  }
 }
 let started=false;
 try {
  if(ranking || current!==source || currentBeam!==beam)await start(pack,progress,beam);
  started=true;progress('Bu cihazda tərcümə edilir…');
  return await run();
 } catch(error){
  if(!started && error.stage!=='model')throw error;
  progress('Tərcümə yenidən başladılır…');
  await start(pack,progress,1,true);
  // Reuse this working model for subsequent requests at the original setting.
  currentBeam=beam;
  try {return await run();}
  catch(cause){throw failure('The on-device model stopped while translating. Try a shorter passage or retry.',cause);}
 }
}
// Bergamot restores inline markup using source–target alignment. Keeping the
// sentence intact lets the model disambiguate a fragment before projecting it.
export function translateSelection(text,{before,after},progress=()=>{}){
 const escape=value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 async function project(left,selected,right){
  const marked=escape(left)+'<em>'+escape(selected)+'</em>'+escape(right);
  const [result]=await infer([marked],'az',progress,defaultBeam,true);
  const pieces=Array.from(result.matchAll(/<em>([^<>]*)<\/em>/giu),m=>m[1].trim().replace(/^[,;:]\s*/u,'')).filter(Boolean);
  if(!pieces.length)return '';
  // A tag that swallowed the entire translation supplies no local alignment.
  if((before.trim()||after.trim())&&!/[\p{L}\p{N}]/u.test(result.replace(/<em>[^<>]*<\/em>/giu,'')))return '';
  const english=pieces.join(' … ').replace(/&(amp|lt|gt|quot|apos|#39);/gu,(_,entity)=>
   ({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",'#39':"'"})[entity]);
  return /[\p{L}\p{N}]$/u.test(text)?english.replace(/[.,;:!?]+$/u,''):english;
 }
 const job=queue.then(async()=>{
  const ordinary=await project(before,text,after);
  const context=await loadContext();
  if(!context?.sensesFor)return ordinary;
  const full=before+text+after,start=before.length,end=start+text.length;
  const plans=(await context.sensesFor(full,'az')).filter(({token})=>token.start>=start&&token.end<=end);
  for(let attempt=0;attempt<2;attempt++){
   const retry=context.senseRetry(full,plans,ordinary,attempt);
   if(!retry)break;
   try{
    const aligned=await project(retry.rewrite(0,start),retry.rewrite(start,end),retry.rewrite(end,full.length));
    const corrected=retry.restore(aligned);
    if(corrected)return context.formatSenseSelection(corrected,plans,text,before);
   }catch{break;}
  }
  return context.formatSenseSelection(ordinary,plans,text,before);
 });
 queue=job.catch(()=>reset());
 return job;
}
// The worker can report success for a single byte of a title, or return
// malformed text. Apply the same checks to every decoding, including variants.
function brokenOutput(input,answer){
 if(answer.includes('\uFFFD')&&!input.includes('\uFFFD'))return true;
 if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/u.test(answer))return true;
 const words=input.match(/[\p{L}\p{N}]+/gu)||[];
 const letters=answer.replace(/[^\p{L}\p{N}]/gu,'');
 if(words.length&&!letters)return true;
 if(words.join('').length>=9&&letters.length<=3){
  const short=letters.toLowerCase(),keys=words.map(w=>w.toLowerCase());
  if(!keys.includes(short)&&(short.length===1||words.length>=2&&keys.some(w=>w.startsWith(short))))return true;
 }
 // Both target languages use Latin script. Allow names and quotations that
 // already use Cyrillic in the source, as well as explicit language questions.
 return /\p{Script=Cyrillic}{2,}/u.test(answer)&&!/\p{Script=Cyrillic}/u.test(input)&&
  !/russ(?:ian|ki)|rusca|rus dil|cyrillic|kiril|ukrain|ukrayn/iu.test(input);
}
function looksCutOff(input,answer){
 const closed=/[.!?…][”’"'»)]*$/u;
 return closed.test(input.trimEnd()) && !closed.test(answer) &&
  (input.match(/[\p{L}\p{N}]+/gu)||[]).length>=14 && answer.length<input.trim().length*0.65;
}
// A split abbreviation can make the decoder emit an address twice.
function repairOpening(input,answer,source) {
 const comma=input.indexOf(',');
 if(comma<1 || comma>48)return answer;
 const lead=input.slice(0,comma).trim().toLocaleLowerCase(source);
 for(const [az,en] of openings){
  const [original,target]=source==='az'?[az,en]:[en,az];
  if(lead!==original.toLocaleLowerCase(source))continue;
  // Preserve deliberately repeated openings on the source side.
  if(input.slice(comma+1).trimStart().toLocaleLowerCase(source).startsWith(lead))return answer;
  const first=target.split(' ')[0];
  const output=answer.toLocaleLowerCase(source==='az'?'en':'az');
  for(const separator of [' ', ', ']){
   const excess=first+separator;
   if(output.startsWith((excess+target+',').toLocaleLowerCase(source==='az'?'en':'az')))
    return answer.slice(excess.length);
  }
 }
 return answer;
}

function unusuallyShort(input,answer,source) {
 const tokens=input.match(/[\p{L}\p{N}]+/gu) || [];
 if(tokens.length<14)return false;
 const letters=tokens.join('').length;
 const output=answer.replace(/[^\p{L}\p{N}]/gu,'').length;
 // Allow additional variation beyond the observed first percentile.
 return output < letters*shortOutputRatio[source]*0.75;
}

function independentParts(input,source) {
 // Punctuation inside codes, URLs, or quotations can be part of the literal.
 if(/https?:\/\/|@|[`“”«»"]/u.test(input))return [];
 const sentences=segments(input,source,t=>t);
 const units=sentences.length>1?sentences:input.split(/(?<=;)\s+(?=\p{L})|(?<=,)\s+(?=(?:but|yet|amma|lakin)\s)/iu);
 const parts=units.map(part=>part.trim()).filter(Boolean);
 return parts.length>1 && parts.every(part=>(part.match(/\p{L}+/gu)||[]).length>=3)?parts:[];
}

async function recoverPassage(input,answer,source,progress,beam) {
 const parts=independentParts(input,source);
 if(!parts.length)return null;
 const recovered=[];
 for(let i=0;i<parts.length;i+=12){
  const batch=parts.slice(i,i+12);
  const outputs=await infer(batch,source,progress,beam);
  if(outputs.some((out,j)=>brokenOutput(batch[j],out) || looksCutOff(batch[j],out) || unusuallyShort(batch[j],out,source)))return null;
  recovered.push(...outputs);
 }
 const result=recovered.join(' ');
 return (brokenOutput(input,answer)||result.length>answer.length)&&!unusuallyShort(input,result,source)?result:null;
}
// A short sentence in the middle can disappear even when a paragraph
// still looks long enough and ends with the right punctuation. Require an
// ordered subsequence of complete translations before filling any gaps.
// A legitimate merger of two sentences will not match this test.
function sentences(text,lang){
 if(!text || /[\r\n@#<>"“”«»\x60…]|\.\.|https?:\/\/|(?:^|\s)(?:\p{L}|[Mm]r[s]?|[Mm]s|[Dd]r|[Pp]rof|[Ss]t|[Nn]o|[Vv]s|etc|və s)\.\s|\p{L}\.\p{L}\./u.test(text))return;
 const parts=segments(text,lang,t=>t);
 if(parts.length>12||parts.join('')!==text||parts.some(s=>!/[.!?]\s*$/u.test(s)||!/\p{L}/u.test(s)))return;
 return parts;
}
async function restoreSentences(input,answer,source,progress,beam){
 if(!/[.!?]\s+\p{Lu}/u.test(input))return;
 const from=sentences(input,source);
 if(!from||from.length<2||from.some(s=>!(/^\p{Lu}/u.test(s.trim()))))return;
 const target=source==='az'?'en':'az';
 const to=sentences(answer,target);
 if(!to?.length||from.length<=to.length)return;
 const clean=s=>s.trim().replace(/\s+/gu,' ');
 const batch=from.map(s=>s.trim());
 try{
  const pieces=await infer(batch,source,progress,beam);
  let next=0;
  const result=[];
  for(const [i,piece] of pieces.entries()){
   if(brokenOutput(batch[i],piece)||unusuallyShort(batch[i],piece,source)||
      batch[i].at(-1)!==piece.at(-1)||sentences(piece,target)?.length!==1)return;
   if(next<to.length&&clean(to[next])===clean(piece))next++;
   else{
    // Do not introduce a duplicate, invent a quantity, or insert a
    // source-language echo from a failed isolated translation.
    const check=quantityCheck(batch[i],source);
    if(to.some(s=>clean(s)===clean(piece))||clean(piece)===clean(batch[i])||
       (check?!check(piece):/\d/u.test(piece)))return;
   }
   result.push(from[i].replace(batch[i],()=>piece));
  }
  if(next===to.length)return result.join('').trim();
 }catch{ /* A failed optional check cannot discard the original answer. */ }
}


// Do not let one long paragraph switch unrelated sentences to the
// fallback decoder. Batch complete inputs only. Leave internal boundaries
// of quoted, unusually long or ambiguous passages to standard segmentation.
function* sentenceBatches(texts,source,beam){
 const standard=[];
 let group=[],chars=0,units=0;
 for(const text of texts){
  const n=beam===defaultBeam?rankingSegments(text,source)?.length||0:0;
  if(!n){standard.push(text);continue;}
  if(group.length&&(n+units>maxRankedUnits||chars+text.length>maxRankedChars)){
   yield group;
   group=[];chars=0;units=0;
  }
  group.push(text);
  chars+=text.length;units+=n;
 }
 if(group.length)yield group;
 // Keep a single worker resident, even when input alternates between
 // short sentences and material needing the standard segmenter.
 for(let i=0;i<standard.length;i+=maxRankedUnits)yield standard.slice(i,i+maxRankedUnits);
}

export function translateParts(texts,source,progress=()=>{},beam=defaultBeam) {
 const job = queue.then(async()=>{
  // Inputs already contain their context-specific adjustments. Reuse
  // exact repeats only within this request, after all recovery checks.
  const translated=new Map();
  for(const batch of sentenceBatches(new Set(texts),source,beam)){
   const answers=await infer(batch,source,progress,beam);
   const suspect=[];
   for(const [j,input] of batch.entries()){
    if(brokenOutput(input,answers[j]) || looksCutOff(input,answers[j]))suspect.push(j);
    else if(unusuallyShort(input,answers[j],source)){
     // Length alone cannot invalidate an idiomatic translation. Only replace
     // it when separately translating complete units recovers missing text.
     answers[j]=await recoverPassage(input,answers[j],source,progress,beam) || answers[j];
    }else answers[j]=await restoreSentences(input,answers[j],source,progress,beam)||answers[j];
   }
   if(suspect.length){
    const retried=await infer(suspect.map(j=>batch[j]),source,progress,beam===1?3:1);
    for(const [k,j] of suspect.entries()){
     const retry=retried[k];
     const broken=brokenOutput(batch[j],retry);
     if(broken || looksCutOff(batch[j],retry) || unusuallyShort(batch[j],retry,source)){
      const recovered=await recoverPassage(batch[j],retry,source,progress,beam);
      if(recovered){answers[j]=recovered;continue;}
      // Short headings and chat messages often have no sentence ending.
      // Give a failing phrase its own request with an explicit end boundary.
      if(broken && /\p{L}$/u.test(batch[j]) && !/[\/@\x60]/u.test(batch[j])){
       const [isolated]=await infer([batch[j]+'.'],source,progress,beam===1?3:1);
       if(!brokenOutput(batch[j],isolated)&&!unusuallyShort(batch[j],isolated,source)){
        answers[j]=isolated.replace(/\.$/u,'');continue;
       }
      }
      if(broken || looksCutOff(batch[j],retry)){
       const error=failure('The translation appears incomplete. Try translating the clauses separately.');
       error.stage='incomplete';
       throw error;
      }
     }
     answers[j]=retry;
    }
   }
   for(const [j,input] of batch.entries())translated.set(input,repairOpening(input,answers[j],source));
  }
  return texts.map(text=>translated.get(text));
 });
 queue = job.then(()=>undefined,()=>reset());
 return job;
}

// Render polite indirect questions as a polite introduction plus a direct
// question in Azerbaijani. Keep the tense and the subject of the inner clause.
function embeddedQuestion(text) {
 const request=/^(?:could|can|would) you (?:please )?(?:tell me|let me know) (when|where|why) (.+?)[?.!]*$/iu.exec(text.trim());
 if (!request) return null;
 const [,wh,clause]=request;
 const auxiliary=/^(.+?) (is|are|was|were|will|can|could) (.+)$/iu.exec(clause);
 if (auxiliary) return wh+' '+auxiliary[2]+' '+auxiliary[1]+' '+auxiliary[3]+'?';
 const simple=/^(.+?) (leaves|departs|arrives|opens|closes|starts|ends|stops|begins|works|lives)(\s.*)?$/iu.exec(clause);
 if (!simple) return null;
 const infinitive=simple[2].toLowerCase().slice(0,-1);
 return wh+' does '+simple[1]+' '+infinitive+(simple[3]||'')+'?';
}
const discourse = new Map([
 ['iş elə gətirdi ki','As it happened'],['düzünü desəm','To be honest'],
 ['sözün düzü','To tell the truth'],['bildiyimə görə','As far as I know'],
 ['deyilənə görə','Reportedly'],
 // Spoken openers the model drops or garbles (neynək: dropped; əşi: repeated "no").
 ['neynək','Oh well'],['nə etmək olar','Oh well'],['əşi','Come on'],['yox əşi','No way'],['vallah','Honestly'],
 ['canım','Darling'],['qurban olum','Darling'],['afərin','Well done'],['afərin sənə','Well done'],['əhsən','Well done'],
 ['qısası','In short'],['bir sözlə','In short'],['boş ver','Forget it'],['eybi yox','Never mind'],['eybi yoxdur','Never mind'],
 ['ay sağ ol','Oh, thank you'],['mənə nə','What do I care'],['səndən nə gizlədim','To be honest'],
 ['xeyirli olsun','Congratulations'],['gözün aydın','Congratulations'],['gözünüz aydın','Congratulations'],
 ['ayıbdır','Shame on you'],['özündən muğayat ol','Take care of yourself'],['özünüzdən muğayat olun','Take care of yourselves'],['özünə yaxşı bax','Take care of yourself'],['özünüzə yaxşı baxın','Take care of yourselves'],['ayıbdı','Shame on you'],['ayıb olsun','Shame on you'],
 ['hər nəysə','Anyway'],['nəysə','Anyway'],['ağzına sağlıq','Well said'],['əllərinə sağlıq','Thank you'],['əllərinizə sağlıq','Thank you'],['düzdür','True'],
 ['əlinə sağlıq','Thank you'],['əlinizə sağlıq','Thank you'],['səhv etmirəmsə',"If I'm not mistaken"],['yanılmıramsa',"If I'm not mistaken"]
]);
// These introduce a finite clause in speech, often without a written comma.
const spokenLeads=new Map([
 ['mənə elə gəlir ki','It seems to me that'],['düşünürəm ki','I think'],
 ['deyək ki',"Let's say"],['tutaq ki','Suppose'],['çox güman ki','Most likely,'],
 ['səhv etmirəmsə',"If I'm not mistaken,"],['yanılmıramsa',"If I'm not mistaken,"],
 ['de görüm','Tell me,'],['deyin görüm','Tell me,']
]);
const requests = new Map(Object.entries({
 opening:'open',closing:'close',waiting:'wait',sending:'send',telling:'tell',calling:'call',
 bringing:'bring',checking:'check',moving:'move',showing:'show',turning:'turn',speaking:'speak',
 passing:'pass',explaining:'explain',helping:'help',writing:'write',reading:'read'
}));
function politeRequest(text) {
 const match=/^would you mind (\w+) ([^?.!]+)[?.!]*$/iu.exec(text.trim());
 const verb=match && requests.get(match[1].toLowerCase());
 return verb && 'Could you please '+verb+' '+match[2]+'?';
}
// Preserve offsets and whitespace between sentences, especially paragraph breaks.
const segmenters = new Map();
function segments(text,source,sentenceBoundaries) {
 if (!Intl.Segmenter) return [text];
 try {
  if (!segmenters.has(source)) segmenters.set(source,new Intl.Segmenter(source,{granularity:'sentence'}));
  return Array.from(segmenters.get(source).segment(sentenceBoundaries(text)),item=>text.slice(item.index,item.index+item.segment.length));
 } catch {return [text];}
}

function prepare(text,source,clarify,clauseReading,forms,construction) {
 const frame=construction||clauseReading?.(text,source,forms);
 if(frame?.review)return {input:clarify(text,source),reviewPlan:frame};
 if(frame)return {input:clarify(frame.input,source),frame};
 const question=source==='en' && embeddedQuestion(text);
 const lead=source==='az' && /^([^,]+),\s*([\s\S]+)$/u.exec(text.trim());
 const spoken=source==='az' && /^(mənə elə gəlir ki|düşünürəm ki|deyək ki|tutaq ki|çox güman ki|səhv etmirəmsə|yanılmıramsa|de görüm|deyin görüm)(?:,\s*|\s+)([\s\S]+)$/iu.exec(text.trim());
 if(spoken)return {input:clarify(spoken[2],source),intro:spokenLeads.get(spoken[1].toLocaleLowerCase('az')),spoken:true,clause:spoken[2]};
 const intro=lead && discourse.get(lead[1].toLocaleLowerCase('az'));
 const sourceSentence=intro?lead[2]:question || (source==='en' && politeRequest(text)) || text;
 return {input:clarify(sourceSentence,source),intro,question,clause:intro?lead[2]:''};
}
function finish(text,source,prepared,raw,restoreTerms) {
 if (!raw) throw Error('No translation returned.');
 const {intro,question}=prepared;
 let answer=restoreTerms(text,raw,source);
 if (prepared.frame) return prepared.frame.render(answer);
 if (intro) {
  // After the opener, keep a capital only for I or a name that is capitalized in the source clause too.
  const named=/^\p{Lu}/u.test(prepared.clause||'')&&!/^(?:It|It['’]s|The|There|This|That|These|Those|We|He|She|They|You|My|Our|Your|His|Her|Their|A|An|In|At|On|To|From|With|Yesterday|Today|Tomorrow|Now|Everything|Everyone|Nobody|Nothing|What|Why|How|Where|When|Who|Don['’]t|Do|Does|Is|Are|Can|Let['’]s)(?=[\s,]|$)/u.test(answer);
  const clause=named?answer:answer.replace(/^(\p{Lu})(\p{Ll}*)(?=[\s,'’.!?]|$)/u,(word,first,rest)=>word==='I'?word:first.toLowerCase()+rest);
  return intro+(prepared.spoken?' ':', ')+clause;
 }
 if (source==='az' && /\bxahiş edirik[.!]?$/iu.test(text.trim()))
  answer=answer.replace(/^We (?:encourage|urge) you to /u,'We ask you to ');
 if (source==='az' && /(?:^|[^\p{L}])mən çatana qədər(?!\p{L})/iu.test(text))
  answer=answer.replace(/until I get it\b/iu,'until I arrive');
 if (question) {
  const transit=/\b(?:bus|train|tram|ferry|flight)\b.+\b(?:leave|depart)\b/iu.test(question);
  const wording=transit?answer.replace(/(^|[^\p{L}])ayrılır(?=[?.!]*$)/u,'$1yola düşür'):answer;
  return 'Deyə bilərsinizmi, '+wording.replace(/^(Son|Sonuncu|İlk|Bu|Həmin|O|Niyə|Harada|Nə)(?=\s)/u,w=>w.toLocaleLowerCase('az')).replace(/[?.!]+$/u,'')+'?';
 }
 // In a sentence-initial time adjunct, standard Azerbaijani sabah is tomorrow.
 // Exclude greetings, explicit morning references, and possessive constructions.
 if (source==='az' && /^sabah\s/iu.test(text.trim()) &&
     !/səhər|sabah tezdən|sabah erkən|sabah namaz|sabah vaxt/iu.test(text) &&
     /(?:acaq|əcək|acağ|əcəy)(?:[\p{L}]+)?(?:[.!?,\s]|$)/iu.test(text)) {
  return answer.replace(/\bin the morning\b/iu,match=>match[0]==='I'?'Tomorrow':'tomorrow');
 }
 return answer;
}

const loadContext=()=>import('./context.js?v=aed97d1bd1a3f377').catch(()=>null);
export async function translate(text,source,progress=()=>{},beam=defaultBeam,reviewed,context) {
 if(context===undefined)context=await loadContext();
 // A missing optional wording module must not block the bilingual model.
 if(!context)return (await translateParts([text],source,progress,beam))[0];
 if(source==='az'){
  const readings=context.spellingReadings?.(text);
  if(readings)return readings[0][1];
 }
 text=await spelling(text,source);
 const {sentenceBoundaries,clarify,restoreTerms,protectLiterals,scheduleReading}=context;
 const habit=await context.habitGrammarFor?.(text,source);
 const construction=async body=>context.intervalFrame?.(body,source)||context.reportFrame?.(body,source)||(await habit?.(body,source))||(await context.timeFrame?.(body,source))||
  globalThis.SozEventReadings?.conditionFrame(body,source);
 let forms=null;
 if(source==='az'&&context.needsModalForms?.(text)){
  try {forms=await (await import('./modal-forms.js?v=418c213a47a25d16')).modalForms();}catch{}
 }
 const parts=[];
 const spans=context.messageSpans?.(text,source)||[{text}];
 const units=Array.from(spans).flatMap(span=>span.literal!==undefined?[span]:
  segments(span.text,source,sentenceBoundaries).map(segment=>({segment})));
 for (const {segment,literal} of units) {
  if(literal!==undefined){parts.push({segment:literal});continue;}
  const body=segment.trim();
  const steps=source==='en' && context.instructionSteps?.(body);
  if(steps){
   for(const [i,step] of steps.entries()){
    const spacing=i===0?segment.match(/^\s*/u)[0]+step+' ':step+segment.match(/\s*$/u)[0];
    const prepared=prepare(step,source,clarify,context.clauseReading,forms,await construction(step));
    const sensePlans=await context.sensesFor?.(prepared.input,source);
    parts.push({segment:spacing,body:step,prepared,sensePlans,senseInput:prepared.input});
   }
   continue;
  }
  const conversation=body&&context.chatClause?.(body,source);
  let known=body && (reviewed?.(body,source) || conversation?.answer || (source==='az' && context.chatReply?.(body)) || scheduleReading(body,source) || await context.earlierEvent?.(body,source));
  let standard=body;
  if(source==='az'&&!known){
   standard=nativeCodeSwitch(body);
   standard=context.clarifyOffTargetThrow?.(standard)??standard;
  }
  const phrase=source==='az'&&!known&&speechFrame(standard);
  if(phrase?.answer)known=phrase.answer;
  if(!known&&standard!==body){
   // Try a complete grammatical reading of the standardized clause first.
   // When the clause needs more context, pass its standard wording to the model.
   const rules=await import('./rule-engine.js?v=495a776c1a0c9295');
   known=await rules.translateClause(standard,source,reviewed);
   // Russian-loan words read through the standard wording still get the source's own fixes (probkada qaldım).
   if(known)known=restoreTerms(body,known,source);
  }
  const prepared=body && !known && prepare(standard,source,clarify,context.clauseReading,forms,phrase||conversation||await construction(standard));
  if(prepared&&!prepared.frame&&!prepared.reviewPlan&&globalThis.SozAcronyms){
   prepared.input=globalThis.SozAcronyms.expand(prepared.input,source);
  }
  const sensePlans=prepared&&context.sensesFor?await context.sensesFor(prepared.input,source):[];
  // Keep ordinary prose together. A quotation, initials, or an ellipsis can
  // look like a sentence break while the model still needs the next clause.
  const localTerms=source==='az'?/skleroz|qəpi[kqy]|keçiriblər|xahiş edirik|mən çatana qədər|təriflə|^sabah\s/iu:/\bcents?\b|\bsclerosis\b/iu;
  const plain=prepared && !sensePlans.length && prepared.input===body && !prepared.reviewPlan && !prepared.frame && !prepared.intro && !prepared.question && !localTerms.test(body) && !context.hasLocation?.(body,source) && !context.hasScheduleDetails?.(body,source);
  const previous=parts.at(-1);
  if (plain && previous?.plain && !/[\r\n]\s*$/u.test(previous.segment)) {
   previous.segment+=segment;
   previous.body=previous.segment.trim();
   previous.prepared.input=previous.body;
  } else {
   const name=prepared?.frame&&source==='az'?await context.namedSubject?.(body):null;
   parts.push({segment,body,known,prepared,plain,name,sensePlans,senseInput:prepared?.input});
  }
 }
 const inputs=parts.filter(part=>part.prepared).map(part=>part.prepared.input);
 const answers=inputs.length ? await translateParts(inputs,source,progress,beam) : [];
 // Prefer the whole-sentence translation. A second pass on the main clause
 // is useful only when the first loses the timing, the actor or the action.
 const clauseRetries=[];
 const translatedParts=parts.filter(part=>part.prepared);
 translatedParts.forEach(({prepared},i)=>{
  if(!prepared.reviewPlan)return;
  const checked=prepared.reviewPlan.review(answers[i]);
  if(checked)answers[i]=checked;
  else if(prepared.reviewPlan.input)clauseRetries.push({i,plan:prepared.reviewPlan});
 });
 if(clauseRetries.length){
  try{
   const matrix=await translateParts(clauseRetries.map(({plan})=>plan.input),source,progress,beam);
   clauseRetries.forEach(({i,plan},j)=>{answers[i]=plan.render(matrix[j])||answers[i];});
  }catch{ /* Keep the complete first translation if the optional retry fails. */ }
 }
 // Retry the original speech only if a normalization lost a recognizable
 // content word. Keep the original reading when it recovers more concepts.
 if(source==='az' && context.missingSpokenTerms){
  const retry=[];
  let i=0;
  for(const part of parts){
   if(!part.prepared)continue;
   if(!part.prepared.intro && !part.prepared.frame && part.body!==inputs[i]){
    const missing=context.missingSpokenTerms(part.body,answers[i]);
    if(missing)retry.push({i,body:part.body,missing});
   }
   i++;
  }
  if(retry.length){
   const original=await translateParts(retry.map(item=>item.body),source,progress,beam);
   retry.forEach(({i,body,missing},k)=>{
    if(context.missingSpokenTerms(body,original[k])<missing)answers[i]=original[k];
   });
  }
 }
 // A frame whose auxiliary was lost cannot safely supply the main reading.
 // Retry the original sentence through the ordinary translation path.
 const ordinary=[];
 let candidate=0;
 for(const part of parts){
  if(!part.prepared)continue;
  if(part.prepared.frame&&!part.prepared.frame.render(answers[candidate]))ordinary.push({part,i:candidate});
  candidate++;
 }
 if(ordinary.length){
  const original=await translateParts(ordinary.map(({part})=>part.body),source,progress,beam);
  ordinary.forEach(({part,i},j)=>{part.prepared={input:part.body};inputs[i]=part.body;answers[i]=original[j];});
 }
 // Substitute only a context-supported sense, preserving the first translation
 // if the model omits the substitute or its grammatical form cannot be recovered.
 let alternatives=[];
 let answerIndex=0;
 for(const part of parts){
  if(!part.prepared)continue;
  const i=answerIndex++;
  if(!part.sensePlans?.length||inputs[i]!==part.senseInput)continue;
  const retry=context.senseRetry(inputs[i],part.sensePlans,answers[i]);
  if(retry)alternatives.push({i,retry,plans:part.sensePlans});
 }
 for(let attempt=0;alternatives.length&&attempt<2;attempt++){
  try{
   const variants=await translateParts(alternatives.map(({retry})=>retry.rewrite()),source,progress,beam);
   const remaining=[];
   alternatives.forEach(({i,retry,plans},j)=>{
    const corrected=retry.restore(variants[j]);
    if(corrected){answers[i]=corrected;return;}
    if(attempt===0){
     const next=context.senseRetry(inputs[i],plans,answers[i],1);
     if(next)remaining.push({i,retry:next,plans});
    }
   });
   alternatives=remaining;
  }catch{break;} // The ordinary translations are still available.
 }
 // A city can disappear even from a fluent, complete model translation.
 // Retry only the affected sentence and leave other specialized readings alone.
 const locations=[];
 translatedParts.forEach(({prepared,sensePlans},i)=>{
  if(prepared.reviewPlan||prepared.frame||prepared.intro||prepared.question||sensePlans?.length)return;
  const plan=context.locationRetry?.(inputs[i],answers[i],source);
  if(plan)locations.push({i,plan});
 });
 if(locations.length){
  try{
   const variants=await translateParts(locations.map(({plan})=>plan.input),source,progress,beam);
   locations.forEach(({i,plan},j)=>{answers[i]=plan.restore(variants[j])||answers[i];});
  }catch{ /* Preserve the first translation when the optional retry fails. */ }
 }
 // Optional proper-name checks. Load only for prose with an internal
 // capital or a full name. Keep all first translations on any error.
 let conventionalNames;
 const named=translatedParts.flatMap(({prepared,sensePlans},i)=>
  !prepared.frame&&!prepared.reviewPlan&&!prepared.intro&&!prepared.question&&!sensePlans?.length&&
  /\s\p{Lu}\p{Ll}{2,}/u.test(translatedParts[i].body)?[i]:[]);
 if(named.length){
  try{
   const {restoreSpellings,nameRetry}=await import('./named-entities.js?v=da3a35ff60785b93');
   conventionalNames=restoreSpellings;
   const plans=[];
   for(const i of named){
    if(inputs[i]!==translatedParts[i].body)continue;
    const plan=plans.length<3&&nameRetry(inputs[i],answers[i],source);
    if(plan)plans.push({i,plan});
   }
   if(plans.length){
    const variants=await translateParts(plans.flatMap(r=>r.plan.inputs),source,progress,beam);
    plans.forEach(({i,plan},k)=>{answers[i]=plan.restore(variants[2*k],variants[2*k+1])||answers[i];});
   }
  }catch{ /* The ordinary translations remain usable offline. */ }
 }

 const repairs=[];
 for (let i=0;i<inputs.length;i++) {
  const protection=protectLiterals(inputs[i],answers[i]);
  if (protection) repairs.push({i,...protection});
 }
 if (repairs.length) {
  const retried=await translateParts(repairs.map(repair=>repair.masked),source,progress,beam);
  repairs.forEach((repair,index)=>{
   answers[repair.i]=repair.restore(retried[index]) || answers[repair.i];
  });
 }
 let index=0;
 return parts.map(({segment,body,known,prepared,name})=>{
  if (!body) return segment;
  let translated=known || finish(body,source,prepared,answers[index++],restoreTerms);
  if(!known&&source==='en'&&context.deadlineWording)translated=context.deadlineWording(body,translated);
  if(!known&&conventionalNames&&named.includes(index-1))translated=conventionalNames(body,translated,source);
  if(name)translated=context.retainName(translated,name);
  return segment.replace(body,()=>translated);
 }).join('').trim();
}
