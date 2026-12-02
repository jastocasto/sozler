/* English references are unlocked locally by the matching saved page text. */
(function (root) {
'use strict';
const pending=new Map();

async function unlock(text) {
 if (!root.crypto?.subtle || !root.SozReaderReferences) return null;
 const input=new TextEncoder().encode('sozler:reader:reference:v1\0'+text);
 const digest=new Uint8Array(await root.crypto.subtle.digest('SHA-512',input));
 const index=Array.from(digest.subarray(0,16),byte=>byte.toString(16).padStart(2,'0')).join('');
 const envelope=root.SozReaderReferences[index];
 if (!envelope) return null;
 const packed=Uint8Array.from(root.atob(envelope.replace(/-/g,'+').replace(/_/g,'/')),ch=>ch.charCodeAt(0));
 const key=await root.crypto.subtle.importKey('raw',digest.subarray(32),'AES-GCM',false,['decrypt']);
 const plain=await root.crypto.subtle.decrypt({name:'AES-GCM',iv:packed.subarray(0,12)},key,packed.subarray(12));
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(plain));
}

function reference(page) {
 const cached=pending.get(page.id);
 if (cached?.text===page.text) return cached.ref;
 const ref=unlock(page.text).catch(()=>null);
 pending.set(page.id,{text:page.text,ref});
 return ref;
}

function textRange(text,start,end) {
 const raw=text.slice(start,end);
 const leading=raw.match(/^[\s\p{P}]*/u)[0].length;
 const content=raw.slice(leading).replace(/[\s\p{P}]+$/u,'');
 return [start+leading,start+leading+content.length];
}

function sameText(text,start,end,a,b) {
 const left=textRange(text,start,end),right=textRange(text,a,b);
 return left[0]===right[0]&&left[1]===right[1];
}

function sentenceRows(data,start,end) {
 return data?.sentences.filter(([a,b])=>a<end&&b>start) ?? [];
}

function fromSentences(page,rows) {
 return {
  english:rows.map(row=>row[2]).join(' '),
  text:page.text.slice(rows[0][0],rows.at(-1)[1])
 };
}

async function onDevice(text) {
 const Translator=root.Translator;
 if (!Translator) return null;
 const languages={sourceLanguage:'az',targetLanguage:'en'};
 let translator;
 try {
  if (await Translator.availability(languages)!=='available') return null;
  translator=await Translator.create(languages);
  return await translator.translate(text);
 } catch { return null; }
 finally { translator?.destroy?.(); }
}

function reviewedGroups(page,start,end,phrases){
 if(!phrases?.length)return null;
 const [first,last]=textRange(page.text,start,end);
 const options=phrases.filter(([a,b])=>a>=first&&b<=last).sort((a,b)=>b[1]-a[1]);
 const groups=[];
 let at=first;
 while(at<last){
  const group=options.find(([a,b])=>a===at&&b>at);
  if(!group)return null;
  groups.push(group[2]);
  at=group[1]+page.text.slice(group[1],last).match(/^[\s\p{P}]*/u)[0].length;
 }
 return groups.length>1?groups.join(' … '):null;
}

function surroundingText(page,start,end,rows){
 const text=page.text;
 // Published sentence offsets include dialogue punctuation. Imported pages
 // still get bounded context without sending the whole page to the worker.
 const before=rows.length?text.slice(rows[0][0],start):text.slice(Math.max(0,start-400),start).split(/[.!?…\n]/u).at(-1);
 const after=rows.length?text.slice(end,rows.at(-1)[1]):text.slice(end,end+400).split(/(?<=[.!?…\n])/u)[0];
 if((before||'').length+(after||'').length+end-start>1200||!/[\p{L}\p{N}]/u.test(before+after))return null;
 return {before,after:after||''};
}

async function translate(page,start,end,{dictionary,progress=()=>{},active=()=>true,machine=root.SozSentenceUI?.translatePassage}={}) {
 const data=await reference(page),rows=sentenceRows(data,start,end);
 const [a,b]=textRange(page.text,start,end),source=page.text.slice(a,b);
 if (!source) return null;
 let sentence=null;
 if (rows.length) {
  sentence=fromSentences(page,rows);
  if (sameText(page.text,start,end,rows[0][0],rows.at(-1)[1])) {
   return {english:sentence.english,kind:'sentence'};
  }
 }
 const exact=data?.phrases?.find(([p,q])=>sameText(page.text,start,end,p,q));
 if (exact) return {english:exact[2],note:exact[3],headword:exact[4],sentence:exact[4]?sentence:null,kind:'phrase'};

 const groups=rows.length===1&&reviewedGroups(page,start,end,data?.phrases);
 if(groups)return {english:groups,note:'Readings of the highlighted expressions, in Azerbaijani order.',sentence,kind:'phrase'};

 // Preserve reviewed sentences or clauses inside a selection that begins or
 // ends mid-sentence. Only the uncovered fragments need inference.
 if(rows.length>1&&start>=rows[0][0]&&end<=rows.at(-1)[1]){
  const spans=rows.map(([p,q])=>[Math.max(start,p),Math.min(end,q)]);
  const reviewed=spans.some(([p,q],i)=>sameText(page.text,p,q,rows[i][0],rows[i][1])||
   data.phrases?.some(([x,y])=>sameText(page.text,p,q,x,y)));
  if(reviewed){
   const parts=[];
   for(const [p,q] of spans){
    if(!active())return null;
    const part=await translate(page,p,q,{dictionary,progress,active,machine});
    if(!part?.english)return {error:part?.error,sentence};
    const ending=page.text.slice(p,q).match(/[.!?…]$/u)?.[0];
    parts.push({...part,english:part.english+(ending&&!/[.!?…][”']?$/u.test(part.english)?ending:'')});
   }
   return {english:parts.map(p=>p.english).join(' '),machine:parts.some(p=>p.machine),kind:'passage',sentence};
  }
 }
 const headword=await Promise.resolve().then(()=>dictionary?.(source)).catch(()=>null);
 if (headword) return {...headword,sentence,kind:'dictionary'};
 if (!active()) return null;
 const fragment=page.text.slice(start,end).trim();
 const span=surroundingText(page,start,end,rows);
 let english,error;
 if(!span||!machine)english=await onDevice(fragment);
 if (!english&&machine&&active()) {
  try {english=await machine(fragment,progress,'az',span);}
  catch (cause) {error=cause?.userMessage||'The translation pack could not finish. Reconnect and try again.';}
 }
 if(!english&&span&&machine&&active())english=await onDevice(fragment);
 if (english) return {english,sentence,machine:true,kind:'phrase'};

 const related=(data?.phrases ?? []).filter(([p,q])=>a<=p&&q<=b)
  .sort((left,right)=>(right[1]-right[0])-(left[1]-left[0]))
  .find(([p,q])=>/\s/u.test(page.text.slice(p,q)));
 const part=related && {text:page.text.slice(related[0],related[1]),english:related[2],headword:related[4]};
 return {part,sentence,error};
}

async function exercises(pages,day) {
 const lists=await Promise.all(pages.map(async page=>{
  const data=await reference(page);
  if (!data) return [];
  return data.practice.map(([start,end,english,checks,note])=>{
   const text=page.text.slice(start,end);
   const rows=sentenceRows(data,start,end);
   const [a,b]=rows[0];
   const sentence=sameText(page.text,start,end,a,b);
   return {page,text,english,checks,note,start,end,
    kind:sentence?'sentence':/\s/u.test(text)?'phrase':'word',
    context:sentence?null:{before:page.text.slice(a,start),after:page.text.slice(end,b)}};
  });
 }));
 const all=lists.flat();
 const groups=['sentence','phrase','word'].map(kind=>all.filter(item=>item.kind===kind));
 const ordinal=Math.floor(Date.parse(day+'T00:00:00Z')/86400000);
 return [0,1].flatMap(round=>groups.filter(group=>round<group.length)
  .map(group=>group[(ordinal*2+round)%group.length]));
}

function compare(answer,checks) {
 const plain=value=>' '+value.toLowerCase().replace(/[’'‘]/gu,'').replace(/[^a-z0-9]+/g,' ').trim()+' ';
 const typed=plain(answer);
 const includes=alias=>typed.includes(plain(alias));
 return checks.map(([note,aliases,opposites=[]])=>({
  note,
  state:opposites.some(includes)?'reversed':aliases.some(includes)?'matched':'check'
 }));
}

root.SozReaderStudy={reference,translate,exercises,compare};
})(typeof window!=='undefined'?window:globalThis);
