/* A second copy of the owner's progress, kept in this browser's IndexedDB.
   localStorage stays the working copy. If a day's records, the saved words or
   the reading shelf go missing there (a storage error, a full quota, a key the
   browser dropped), the copy puts them back the next time the site opens.
   The copy only grows: a snapshot with fewer study records never replaces it.

   The site also answers at two older addresses, and each address keeps its own
   browser storage. On those addresses a banner offers to carry this device's
   progress over to the main address in one tap. */
(function(root){
'use strict';
const mainHost='sozler-aze.vercel.app';
const olderHosts=['soz-toxumasi.vercel.app','sozler-app.vercel.app'];
const keys={bookmarks:'soz-toxumasi:saved',pages:'soz-toxumasi:reader:v1',place:'soz-toxumasi:reader-place',edits:'soz-toxumasi:word-edits',notes:'soz-toxumasi:bible-notes:v1'};
const carriedKey='soz-toxumasi:carried',carrySession='soz-carry',carryLimit=1500000;
const format='sozler-personal-study';

function journalEvents(text){
 try{const data=JSON.parse(text);return data&&data.format===format&&Array.isArray(data.events)?data.events:[];}catch{return [];}
}
function readKey(storage,key){
 try{
  const raw=storage.getItem(key);
  if(raw===null)return {missing:true};
  return {value:JSON.parse(raw)};
 }catch{return {missing:true};}
}
function readText(storage,key){try{return storage.getItem(key);}catch{return null;}}

// Everything the owner would miss, as one plain object.
function gather({storage,study}){
 study.refresh?.();
 const bookmarks=readKey(storage,keys.bookmarks),pages=readKey(storage,keys.pages),edits=readKey(storage,keys.edits),notes=readKey(storage,keys.notes);
 const plain=value=>value&&typeof value==='object'&&!Array.isArray(value)?value:null;
 return {
  journal:study.exportJSON(),
  bookmarks:Array.isArray(bookmarks.value)?bookmarks.value.filter(w=>typeof w==='string'):null,
  pages:Array.isArray(pages.value)?pages.value:null,
  place:readText(storage,keys.place),
  edits:plain(edits.value),
  notes:plain(notes.value),
 };
}
// The new copy keeps every study record either copy has, and keeps the older
// copy's words, pages and edits wherever this browser has lost its own.
function grow(previous,next){
 if(!previous)return next;
 const events=new Map(journalEvents(previous.journal).map(e=>[e?.id,e]));
 const before=events.size;
 for(const e of journalEvents(next.journal))events.set(e?.id,e);
 let journal=next.journal;
 if(events.size>journalEvents(next.journal).length){
  try{const data=JSON.parse(next.journal);data.events=[...events.values()];journal=JSON.stringify(data);}
  catch{journal=previous.journal;}
 }
 const edits={...(previous.edits||{})};
 for(const [word,edit] of Object.entries(next.edits||{}))if(!edits[word]||!(edits[word].at>edit.at))edits[word]=edit;
 // The owner's own wording of Bible verses: the newest wording of each verse wins.
 const notes={...(previous.notes||{})};
 for(const [ref,note] of Object.entries(next.notes||{}))if(!notes[ref]||!(notes[ref].at>note.at))notes[ref]=note;
 return {
  journal,
  bookmarks:next.bookmarks??previous.bookmarks??null,
  pages:next.pages??previous.pages??null,
  place:next.place??previous.place??null,
  edits:Object.keys(edits).length?edits:null,
  notes:Object.keys(notes).length?notes:null,
  records:Math.max(before,events.size),
 };
}
function mergePages(current,incoming,validate){
 const pages=new Map((current||[]).map(p=>[p.id,p]));let added=0;
 for(const page of validate(incoming||[])){
  const old=pages.get(page.id);
  if(!old||page.updated>old.updated){pages.set(page.id,page);if(!old)added++;}
 }
 return {pages:[...pages.values()],added};
}
// Put a copy (the device's own, or one carried from an older address) back.
// mode 'missing' only fills what this browser has lost; mode 'merge' adds to it.
function apply(copy,{storage,study,restoreBookmarks,validatePages=x=>x,checkEdit=x=>x,checkNote=x=>x},mode='missing'){
 const result={records:0,bookmarks:0,pages:0,edits:0,notes:0};
 if(!copy)return result;
 if(copy.journal){
  try{result.records=study.importJSON(copy.journal,{lenient:true}).added;}catch{}
 }
 const bookmarks=readKey(storage,keys.bookmarks);
 if(Array.isArray(copy.bookmarks)&&copy.bookmarks.length&&(mode==='merge'||bookmarks.missing)){
  try{result.bookmarks=restoreBookmarks(copy.bookmarks.filter(w=>typeof w==='string'&&w.trim()&&w.length<=300)).added;}catch{}
 }
 const pages=readKey(storage,keys.pages);
 if(Array.isArray(copy.pages)&&copy.pages.length&&(mode==='merge'||pages.missing)){
  try{
   const current=pages.missing?[]:validatePages(pages.value),merged=mergePages(current,copy.pages,validatePages);
   if(merged.added||pages.missing){storage.setItem(keys.pages,JSON.stringify(merged.pages));result.pages=merged.added;}
  }catch{}
 }
 if(typeof copy.place==='string'&&copy.place&&readText(storage,keys.place)===null){
  try{storage.setItem(keys.place,copy.place);}catch{}
 }
 const edits=readKey(storage,keys.edits);
 if(copy.edits&&typeof copy.edits==='object'&&(mode==='merge'||edits.missing)){
  const current=edits.missing||!edits.value||typeof edits.value!=='object'?{}:{...edits.value};
  for(const [word,value] of Object.entries(copy.edits)){
   const edit=checkEdit(value);
   if(edit&&word.length<=300&&!(current[word]?.at>=edit.at)){current[word]=edit;result.edits++;}
  }
  if(result.edits){try{storage.setItem(keys.edits,JSON.stringify(current));}catch{result.edits=0;}}
 }
 const notes=readKey(storage,keys.notes);
 if(copy.notes&&typeof copy.notes==='object'&&(mode==='merge'||notes.missing)){
  const current=notes.missing||!notes.value||typeof notes.value!=='object'||Array.isArray(notes.value)?{}:{...notes.value};
  for(const [ref,value] of Object.entries(copy.notes)){
   const note=checkNote(value);
   if(note&&/^(?:[a-z]{2}\.)?[a-z]{3}-\d{1,3}-\d{1,3}$/.test(ref)&&!(current[ref]?.at>=note.at)){current[ref]=note;result.notes++;}
  }
  if(result.notes){try{storage.setItem(keys.notes,JSON.stringify(current));}catch{result.notes=0;}}
 }
 return result;
}

// ---- IndexedDB copy ----
function idbStore(indexedDB=root.indexedDB){
 if(!indexedDB)return null;
 let opening=null;
 const open=()=>opening||(opening=new Promise((resolve,reject)=>{
  const req=indexedDB.open('sozler-keeper',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('copies');
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('blocked'));
 }));
 const run=(mode,fn)=>open().then(db=>new Promise((resolve,reject)=>{
  const tx=db.transaction('copies',mode),req=fn(tx.objectStore('copies'));let value;
  req.onsuccess=()=>{value=req.result;};
  tx.oncomplete=()=>resolve(value);tx.onerror=tx.onabort=()=>reject(tx.error);
 }));
 return {get:key=>run('readonly',s=>s.get(key)),put:(key,value)=>run('readwrite',s=>s.put(value,key))};
}

// ---- carrying progress between addresses ----
const b64url=bytes=>{let s='';for(let i=0;i<bytes.length;i+=32768)s+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');};
const unb64url=text=>{const s=atob(text.replace(/-/g,'+').replace(/_/g,'/'));const out=new Uint8Array(s.length);for(let i=0;i<s.length;i++)out[i]=s.charCodeAt(i);return out;};
async function streamBytes(bytes,Stream){return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new Stream('gzip'))).arrayBuffer());}
async function encodeCarry(copy){
 const bytes=new TextEncoder().encode(JSON.stringify({format:'sozler-carry',version:1,...copy}));
 if(root.CompressionStream)return 'g.'+b64url(await streamBytes(bytes,root.CompressionStream));
 return 'j.'+b64url(bytes);
}
async function decodeCarry(text){
 const [kind,body]=[text.slice(0,2),text.slice(2)];
 let bytes=unb64url(body);
 if(kind==='g.')bytes=await streamBytes(bytes,root.DecompressionStream);
 else if(kind!=='j.')throw Error('Unknown carry');
 const data=JSON.parse(new TextDecoder().decode(bytes));
 if(data?.format!=='sozler-carry'||data.version!==1)throw Error('Unknown carry');
 return data;
}
async function carryLink(copy){
 let link=await encodeCarry(copy);
 if(link.length>carryLimit&&copy.pages?.length)link=await encodeCarry({...copy,pages:null});
 return link.length>carryLimit?null:'https://'+mainHost+'/#carry='+link;
}

function mount({study,restoreBookmarks,onRestored=()=>{},toast=()=>{},storage=root.localStorage,store=idbStore(),
 host=root.location?.hostname,doc=root.document,session=root.sessionStorage,referrer=doc?.referrer||''}){
 const reader=root.SozStudyReader,edits=root.SozWordEdits;
 const context=()=>({storage,study:study(),restoreBookmarks,
  validatePages:reader?.validatePages||(x=>x),checkEdit:edits?.checkedEdit||(x=>x),
  checkNote:root.SozStudyBible?.checkedNote||(x=>x)});
 const told=r=>[[r.records,'study record'],[r.bookmarks,'saved word'],[r.pages,'reading page'],[r.notes,'Bible verse note']]
  .filter(([n])=>n).map(([n,label])=>n+' '+label+(n===1?'':'s')).join(', ');
 let saving=null,again=false,timer=null;
 async function save(){
  if(!store)return;
  if(saving){again=true;return saving;}
  saving=(async()=>{
   try{
    const previous=await store.get('latest'),next=grow(previous,gather({storage,study:study()}));
    next.savedAt=Date.now();await store.put('latest',next);
   }catch{}
  })();
  await saving;saving=null;
  if(again){again=false;return save();}
 }
 const soon=()=>{clearTimeout(timer);timer=setTimeout(save,1500);};
 async function restoreOwnCopy(){
  if(!store)return null;
  let copy;try{copy=await store.get('latest');}catch{return null;}
  const result=apply(copy,context(),'missing');
  if(result.records||result.bookmarks||result.pages||result.edits||result.notes){
   onRestored(result);toast('Restored from this device’s backup copy: '+told(result)+'.');
  }
  return result;
 }
 async function receiveCarry(){
  let text=null;try{text=session?.getItem(carrySession);session?.removeItem(carrySession);}catch{}
  if(!text||host!==mainHost)return null;
  let from='';try{from=new URL(referrer).hostname;}catch{}
  if(!olderHosts.includes(from)&&!root.confirm?.('Bring progress from another Sözlər address into this one?'))return null;
  try{
   const copy=await decodeCarry(text),result=apply(copy,context(),'merge');
   onRestored(result);
   toast(told(result)?'Brought over '+told(result)+'.':'Your progress was already here. Nothing new to bring over.');
   return result;
  }catch{toast('That progress link could not be read. Use a backup file from Settings instead.');return null;}
 }
 function offerCarry(){
  if(!olderHosts.includes(host)||!doc?.body)return null;
  const counts=study().counts?.()||{events:0};
  let carried=0;try{carried=Number(storage.getItem(carriedKey))||0;}catch{}
  try{if(session?.getItem('soz-carry-later'))return null;}catch{}
  if(!counts.events||counts.events<=carried)return null;
  const bar=doc.createElement('div');bar.className='carry-banner';bar.setAttribute('role','region');bar.setAttribute('aria-label','Move progress');
  const text=doc.createElement('p');
  text.textContent='Your progress on this address ('+counts.rated+' rated words) is not on the main address, '+mainHost+'. Move it there?';
  const go=doc.createElement('button');go.type='button';go.className='carry-go';go.textContent='Move my progress';
  const later=doc.createElement('button');later.type='button';later.className='carry-later';later.textContent='Not now';
  later.onclick=()=>{try{session?.setItem('soz-carry-later','1');}catch{}bar.remove();};
  go.onclick=async()=>{
   go.disabled=true;go.textContent='Preparing…';
   try{
    const link=await carryLink(gather({storage,study:study()}));
    if(!link){text.textContent='Your progress is too large for a link. Download a backup in Settings & backup and open it on '+mainHost+'.';go.remove();return;}
    try{storage.setItem(carriedKey,String(counts.events));}catch{}
    root.location.assign(link);
   }catch{text.textContent='This browser could not prepare the move. Download a backup in Settings & backup instead.';go.remove();}
  };
  bar.append(text,go,later);doc.body.append(bar);
  return bar;
 }
 const ready=(async()=>{
  await restoreOwnCopy();
  await receiveCarry();
  await save();
  offerCarry();
 })();
 for(const name of ['soz-personal-change','soz-private-field','soz-reading-changed','soz-library-restored'])root.addEventListener?.(name,soon);
 root.addEventListener?.('pagehide',save);
 doc?.addEventListener?.('visibilitychange',()=>{if(doc.visibilityState==='hidden')save();});
 return {ready,save};
}
const api={mount,gather,grow,apply,encodeCarry,decodeCarry,carryLink,idbStore,mainHost,olderHosts};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SozProgressKeeper=api;
})(typeof window!=='undefined'?window:globalThis);
