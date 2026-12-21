/* One owner's encrypted library. Device storage remains usable while offline. */
(function(root){
'use strict';
const codeKey='sozler:personal-save:code',metaKey='sozler:personal-save:fields',lastKey='sozler:personal-save:last';
const marksKey='soz-toxumasi:saved',pagesKey='soz-toxumasi:reader:v1',editsKey='soz-toxumasi:word-edits',notesKey='soz-toxumasi:bible-notes:v1';
const preferences={place:'soz-toxumasi:reader-place',font:'soz-toxumasi:reader-font',theme:'soz-toxumasi:study-theme',
 comparison:'soz-toxumasi:compared-words',labels:'soz-toxumasi:zone-labels'};
const watched=new Set([marksKey,pagesKey,editsKey,notesKey,...Object.values(preferences)]);
const limit=4*1024*1024;
const encode64=bytes=>root.btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
function problem(kind){return Object.assign(new Error(kind),{kind});}
async function keysFor(code){
 if(!/^[a-zA-Z0-9_-]{32}$/.test(code))throw problem('code');
 if(!root.crypto?.subtle)throw problem('secure');
 const digest=label=>root.crypto.subtle.digest('SHA-256',new TextEncoder().encode('sozler:'+label+':v1:'+code));
 const [login,secret]=await Promise.all([digest('owner-login'),digest('library-data')]);
 return {token:encode64(new Uint8Array(login)),key:await root.crypto.subtle.importKey('raw',secret,'AES-GCM',false,['encrypt','decrypt'])};
}
async function seal(key,text){
 let bytes=new TextEncoder().encode(text),compressed=0;
 if(root.CompressionStream){
  bytes=await new Response(new Blob([bytes]).stream().pipeThrough(new root.CompressionStream('gzip'))).arrayBuffer();
  compressed=1;
 }
 if(bytes.byteLength+30>limit)throw problem('large');
 const iv=root.crypto.getRandomValues(new Uint8Array(12));
 const header=Uint8Array.of(1,compressed);
 const cipher=await root.crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:header},key,bytes);
 const out=new Uint8Array(14+cipher.byteLength);out.set(header);out.set(iv,2);out.set(new Uint8Array(cipher),14);
 return out;
}
async function unseal(key,buffer){
 const bytes=new Uint8Array(buffer);
 if(bytes.length<30||bytes.length>limit||bytes[0]!==1||bytes[1]>1)throw problem('damaged');
 try{
  const plain=await root.crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.subarray(2,14),additionalData:bytes.subarray(0,2)},key,bytes.subarray(14));
  if(bytes[1]&&!root.DecompressionStream)throw problem('secure');
  const text=bytes[1]?await new Response(new Blob([plain]).stream().pipeThrough(new root.DecompressionStream('gzip'))).text():new TextDecoder().decode(plain);
  return JSON.parse(text);
 }catch(error){throw error.kind?error:problem('damaged');}
}
const compare=(a,b)=>a<b?-1:a>b?1:0;
const byKey=(a,b)=>compare(a[0],b[0]);
const isWord=w=>typeof w==='string'&&w.trim()&&w.length<=300;
function validFields(fields){
 if(!fields||!Array.isArray(fields.marks)||!Array.isArray(fields.prefs))throw problem('damaged');
 const valid=(list,key,value)=>list.every(row=>Array.isArray(row)&&row.length===3&&key(row[0])&&Number.isSafeInteger(row[1])&&row[1]>=0&&value(row[2]));
 if(!valid(fields.marks,isWord,v=>typeof v==='boolean')||
    !valid(fields.prefs,k=>Object.hasOwn(preferences,k),v=>v===null||typeof v==='string'&&v.length<=12000))throw problem('damaged');
 // Word edits arrived later; copies saved before them simply have none.
 if(fields.edits!==undefined&&(!Array.isArray(fields.edits)||!valid(fields.edits,isWord,v=>typeof v==='string'&&v.length<=12000&&editValue(v))))throw problem('damaged');
 // The owner's Bible wording arrived later still.
 if(fields.notes!==undefined&&(!Array.isArray(fields.notes)||!valid(fields.notes,isVerse,v=>typeof v==='string'&&v.length<=12000&&noteValue(v))))throw problem('damaged');
 return fields;
}
// 'gal-1-3' an older note beside the 2008 text, 'my.gal-1-3' his own translation, 'en.gal-1-3' his English.
const isVerse=ref=>typeof ref==='string'&&/^(?:[a-z]{2}\.)?[a-z]{3}-\d{1,3}-\d{1,3}$/.test(ref);
function noteValue(text){
 try{const value=JSON.parse(text),note=root.SozStudyBible?.checkedNote?root.SozStudyBible.checkedNote(value):value;
  return Boolean(note&&typeof note==='object'&&typeof note.text==='string');}catch{return false;}
}
function readNotes(storage){
 const raw=storage.getItem(notesKey);if(raw===null)return new Map();
 const data=JSON.parse(raw);
 if(!data||typeof data!=='object'||Array.isArray(data))throw problem('device');
 return new Map(Object.entries(data).filter(([ref])=>isVerse(ref)).map(([ref,value])=>[ref,JSON.stringify(value)]).filter(([,text])=>noteValue(text)));
}
// One word's edit, or a removal, as the stored JSON text.
function editValue(text){
 try{const edit=root.SozWordEdits?.checkedEdit?root.SozWordEdits.checkedEdit(JSON.parse(text)):JSON.parse(text);return Boolean(edit&&typeof edit==='object');}catch{return false;}
}
function readEdits(storage){
 const raw=storage.getItem(editsKey);if(raw===null)return new Map();
 const data=JSON.parse(raw);
 if(!data||typeof data!=='object'||Array.isArray(data))throw problem('device');
 return new Map(Object.entries(data).filter(([word])=>isWord(word)).map(([word,value])=>[word,JSON.stringify(value)]).filter(([,text])=>editValue(text)));
}
function combineRows(left,right){
 const map=new Map(left.map(row=>[row[0],row]));
 for(const row of right){
  const old=map.get(row[0]);
  // Break concurrent ties consistently; a removal wins over an addition.
  if(!old||row[1]>old[1]||row[1]===old[1]&&JSON.stringify(row[2])<JSON.stringify(old[2]))map.set(row[0],row);
 }
 return [...map.values()].sort(byKey);
}
// Each Bible wording carries its own time, so the newer wording of a verse wins on any device.
function combineNotes(left,right){
 const at=row=>{try{return JSON.parse(row[2]).at||0;}catch{return 0;}};
 const map=new Map(left.map(row=>[row[0],row]));
 for(const row of right){
  const old=map.get(row[0]);
  if(!old||at(row)>at(old)||at(row)===at(old)&&row[2]<old[2])map.set(row[0],row);
 }
 return [...map.values()].sort(byKey);
}
function captureFields(storage,now){
 const previous=storage.getItem(metaKey),base=validFields(previous?JSON.parse(previous):{marks:[],prefs:[]});
 base.edits??=[];base.notes??=[];
 function observe(rows,values,absent,includeAbsent){
  const result=new Map(rows.map(row=>[row[0],row]));
  if(includeAbsent)for(const k of result.keys())if(!values.has(k))values.set(k,absent);
  for(const [key,value] of values){
   const old=result.get(key);
   if(!old||old[2]!==value)result.set(key,[key,previous?Math.max(now,1+(old?.[1]||0)):0,value]);
  }
  return [...result.values()].sort(byKey);
 }
 const raw=storage.getItem(marksKey),marks=raw===null?[]:JSON.parse(raw);
 if(!Array.isArray(marks)||!marks.every(isWord))throw problem('device');
 const prefs=new Map();
 for(const [name,key] of Object.entries(preferences)){
  const value=storage.getItem(key);
  if(value!==null)prefs.set(name,value);
 }
 // A missing storage key on a fresh device carries no deletion intent.
 return {marks:observe(base.marks,new Map(marks.map(w=>[w,true])),false,raw!==null),
  prefs:observe(base.prefs,prefs,null,false),edits:observe(base.edits,readEdits(storage),null,false),
  notes:observe(base.notes,readNotes(storage),null,false)};
}
function writeIfChanged(storage,key,value){
 if(storage.getItem(key)===value)return false;
 if(value===null)storage.removeItem(key);else storage.setItem(key,value);
 return true;
}
function library({storage,study,reader,restored=()=>{},now=Date.now}){
 return function reconcile(remote){
  const store=study();
  store.refresh();
  // Keep the read path open when a device journal is damaged. The validated
  // backup can still supply missing ratings, even if an upload is unsafe.
  let incoming,remotePages,changed=false;
  if(remote){
   if(remote.version!==1)throw problem('damaged');
   try{
    incoming=validFields(remote.fields);
    remotePages=reader.validatePages(remote.pages);
    const place=incoming.prefs.find(row=>row[0]==='place');
    if(place)reader.validatePlace(place[2]);
    const imported=store.importJSON(JSON.stringify(remote.study));
    changed=Boolean(imported.added||imported.reconciled);
   }catch{throw problem('damaged');}
  }
  let local,localPages;
  try{
   local=captureFields(storage,now());
   localPages=reader.storedPages(storage);
  }catch{
   // A broken local reading shelf must not hide recovered flashcards.
   if(changed)restored();
   throw problem('device');
  }
  let {marks,prefs,edits,notes}=local;
  const pages=new Map(localPages.map(page=>[page.id,page]));
  if(remote){
   const fields=incoming;
   marks=combineRows(marks,fields.marks);prefs=combineRows(prefs,fields.prefs);edits=combineRows(edits,fields.edits||[]);notes=combineNotes(notes,fields.notes||[]);
   for(const page of remotePages){
    const old=pages.get(page.id);
    if(!old||page.updated>old.updated||page.updated===old.updated&&JSON.stringify(page)<JSON.stringify(old))pages.set(page.id,page);
   }
  }
  const orderedPages=[...pages.values()].sort((a,b)=>compare(a.id,b.id));
  if(remote){
   const present=marks.filter(row=>row[2]).map(row=>row[0]);
   if(marks.length)changed=writeIfChanged(storage,marksKey,JSON.stringify(present))||changed;
   if(orderedPages.length)changed=writeIfChanged(storage,pagesKey,JSON.stringify(orderedPages))||changed;
   for(const [name,,value] of prefs)changed=writeIfChanged(storage,preferences[name],value)||changed;
   if(edits.length){
    const merged=Object.fromEntries(edits.map(([word,,value])=>[word,JSON.parse(value)]));
    const current=storage.getItem(editsKey),same=current!==null&&JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(current)).sort(byKey)))===JSON.stringify(merged);
    if(!same){storage.setItem(editsKey,JSON.stringify(merged));changed=true;}
   }
   if(notes.length){
    const merged=Object.fromEntries(notes.map(([ref,,value])=>[ref,JSON.parse(value)]));
    const current=storage.getItem(notesKey),same=current!==null&&JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(current)).sort(byKey)))===JSON.stringify(merged);
    if(!same){storage.setItem(notesKey,JSON.stringify(merged));changed=true;}
   }
  }
  const fields={marks,prefs,edits,notes};writeIfChanged(storage,metaKey,JSON.stringify(fields));
  if(changed)restored();
  const status=store.status();
  if(status.reason==='invalid-data'||status.skipped)throw problem('partial');
  if(!status.persistent)throw problem('device');
  return {version:1,study:JSON.parse(store.exportJSON()),fields,pages:orderedPages};
 };
}
async function synchronize({keys,request,reconcile,active=()=>true,authenticated=()=>{}}){
 const headers={Authorization:'Bearer '+keys.token};
 for(let attempt=0;attempt<3;attempt++){
  const response=await request({method:'GET',headers,cache:'no-store'});
  if(!active())return;
  if(response.headers.get('X-Soz-Library-State')==='setup')throw problem('setup');
  if(response.status===401)throw problem('code');
  if(![200,204].includes(response.status))throw problem('service');
  const revision=response.headers.get('ETag');
  if(response.status===200&&!revision)throw problem('service');
  const remote=response.status===200?await unseal(keys.key,await response.arrayBuffer()):null;
  if(response.status===200&&remote?.version!==1)throw problem('damaged');
  if(!active())return;
  authenticated();
  const text=JSON.stringify(reconcile(remote));
  if(remote&&text===JSON.stringify(remote))return;
  const body=await seal(keys.key,text);
  if(!active())return;
  const result=await request({method:'PUT',headers:{...headers,'Content-Type':'application/octet-stream',
   ...(revision?{'If-Match':revision}:{'If-None-Match':'*'})},body,cache:'no-store'});
  if(result.headers.get('X-Soz-Library-State')==='setup')throw problem('setup');
  if(result.status===412)continue;
  if(result.status===413)throw problem('large');
  if(result.status===401)throw problem('code');
  if(!result.ok)throw problem('service');
  return;
 }
 throw problem('retry');
}
function mount({study,restored}){
 const doc=root.document,form=doc.getElementById('privateSaveForm'),input=doc.getElementById('privateSaveCode');
 const status=doc.getElementById('privateSaveStatus'),disconnect=doc.getElementById('privateSaveDisconnect');
 const intro=doc.getElementById('privateSaveIntro'),settings=doc.getElementById('studySettings');
 let storage,code='',savedCode='',busy=false,epoch=0,changes=0,timer=null,retry=0,lastRead=0;
 let availability='unknown',checkedAt=0,checking=false;
 try{storage=root.localStorage;savedCode=code=storage.getItem(codeKey)||'';}catch{}
 const messages={local:'Hazırda yalnız bu cihazda saxlanılır.',pending:'Dəyişikliklər saxlanmağı gözləyir.',working:'Şəxsi yaddaşla əlaqə qurulur…',
  setup:'Bulud yaddaşı hələ qoşulmayıb. Məlumatlarınız bu cihazda saxlanılır.',
  offline:'Oflaynsınız. Bağlantı qayıdanda dəyişikliklər saxlanacaq.',code:'Şəxsi kod düzgün deyil.',
  service:'Şəxsi yaddaşa hazırda qoşulmaq olmur.',device:'Brauzer şəxsi məlumatları bu cihazda saxlaya bilmədi.',
  partial:'Bəzi məşq qeydləri oxunmadı. Şəxsi nüsxənin üzərinə yazılmadı.',
  large:'Kitabxana bir dəfəyə göndərilə biləcək həcmdən böyükdür.',damaged:'Şəxsi nüsxə oxunmadı. Məlumatlarınızın üzərinə yazılmadı.',
  secure:'Şəxsi yaddaş üçün HTTPS və müasir brauzer lazımdır.',retry:'Dəyişikliklər yenidən yoxlanacaq.'};
 function show(state){
  form.hidden=Boolean(savedCode)||availability!=='configured';intro.hidden=form.hidden;disconnect.hidden=!savedCode;
  form.querySelector('button').disabled=busy;
  status.textContent=state==='saved'?'Şəxsi yaddaşda saxlanıldı · '+new Date(lastRead).toLocaleString('az-AZ'):messages[state];
 }
 function request(opts){
  return root.fetch('/api/personal-save',{...opts,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:root.AbortSignal?.timeout?.(30000)});
 }
 async function checkSettings(){
  if(savedCode||checking||settings.hidden||root.navigator.onLine===false||Date.now()-checkedAt<60000)return;
  checking=true;checkedAt=Date.now();
  try{
   const response=await request({method:'HEAD',cache:'no-store'});
   const state=response.headers.get('X-Soz-Library-State');
   if(response.ok&&(state==='configured'||state==='setup')){
    availability=state;
    if(!code)show(state==='setup'?'setup':'local');
   }else if(!code)show('service');
  }catch{if(!code)show('service');}
  finally{checking=false;}
 }
 function schedule(delay){
  if(!code||timer!==null)return;
  timer=root.setTimeout(()=>{timer=null;void run();},delay);
 }
 function changed(){
  if(!code)return;
  changes++;show(root.navigator.onLine===false?'offline':'pending');
  if(root.navigator.onLine!==false)schedule(12000);
 }
 async function run(){
  if(!code||busy)return;
  if(root.navigator.onLine===false){show('offline');return;}
  busy=true;const thisCode=code,turn=epoch,initialChanges=changes;show('working');
  let next=null;
  try{
   if(!storage)throw problem('device');
   const keys=await keysFor(thisCode);
   await synchronize({keys,request,active:()=>epoch===turn,
    authenticated:()=>{availability='configured';if(savedCode!==thisCode){storage.setItem(codeKey,thisCode);savedCode=thisCode;}},
    reconcile:library({storage,study,reader:root.SozStudyReader,restored})});
   if(turn!==epoch)return;
   lastRead=Date.now();storage.setItem(lastKey,String(lastRead));retry=0;
   next=initialChanges===changes?'saved':'pending';
   if(next==='pending')schedule(12000);
  }catch(error){
   if(turn!==epoch)return;
   next=error.kind||(root.navigator.onLine===false?'offline':'service');
   if(next==='code'){availability='configured';storage?.removeItem(codeKey);code=savedCode='';}
   else if(next==='setup'){availability='setup';if(!savedCode)code='';}
   else if(savedCode&&['service','retry'].includes(next)&&root.navigator.onLine!==false){
    retry=Math.min(retry+1,6);schedule(Math.min(300000,10000*2**retry));
   }
  }finally{
   busy=false;if(next)show(next);
   if(turn!==epoch){if(code)schedule(0);else show('local');}
  }
 }
 form.addEventListener('submit',event=>{
  event.preventDefault();if(busy)return;
  code=input.value.trim();if(!code){show('code');return;}
  epoch++;void run().then(()=>{if(savedCode)input.value='';});
 });
 disconnect.addEventListener('click',()=>{
  epoch++;code=savedCode='';root.clearTimeout(timer);timer=null;
  try{storage.removeItem(codeKey);storage.removeItem(lastKey);}catch{}
  input.value='';show('local');void checkSettings();
 });
 root.addEventListener('soz-private-settings',checkSettings);
 root.addEventListener('soz-private-check',()=>{if(savedCode)void run();});
 root.addEventListener('soz-personal-change',changed);
 root.addEventListener('soz-reading-changed',changed);
 root.addEventListener('soz-private-field',()=>{
  if(!savedCode)return;
  try{writeIfChanged(storage,metaKey,JSON.stringify(captureFields(storage,Date.now())));}catch{show('device');return;}
  changed();
 });
 root.addEventListener('storage',event=>{
  if(event.key===codeKey){
   code=savedCode=storage.getItem(codeKey)||'';epoch++;show(code?'pending':'local');if(code)schedule(0);
  }else if(watched.has(event.key)||event.key?.startsWith('soz-toxumasi:study:v1:'))changed();
 });
 root.addEventListener('online',()=>{if(code)void run();else{checkedAt=0;void checkSettings();}});
 doc.addEventListener('visibilitychange',()=>{
  if(!code)return;
  if(doc.hidden&&timer!==null||!doc.hidden&&Date.now()-lastRead>300000){root.clearTimeout(timer);timer=null;void run();}
 });
 show(code?'pending':'local');if(code)schedule(0);else void checkSettings();
}
const api={keysFor,seal,unseal,library,synchronize,mount};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SozPersonalSave=api;
})(typeof window!=='undefined'?window:globalThis);
