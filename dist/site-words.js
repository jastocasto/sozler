/* Look up printed vocabulary as well as dictionary headwords. Keep a literary
   sense beside the book or poem that supplies it, including on shared spellings. */
(function(root){
'use strict';
const tokens=/[\p{L}\p{M}]+(?:[-’'][\p{L}\p{M}]+)*/gu;
const key=s=>s.normalize('NFC').trim().toLocaleLowerCase('az');
function index(){
 const terms=new Map();
 function record(text,entry){
  if(!text)return;
  const k=key(text),old=terms.get(k);
  if(!old||(!old.en&&entry.en))terms.set(k,{...entry,word:text});
 }
 function passage(text,entry){
  for(const [word] of (text||'').matchAll(tokens))if(!terms.has(key(word)))record(word,entry);
 }
 const book=root.SozReaderBook;
 for(const term of book?.glossary||[])for(const spelling of [term.word,...term.forms||[]])
  record(spelling,{label:'Qaranlıq günəş',en:term.en,az:term.az,base:term.word});
 for(const name of book?.names||[])for(const spelling of [name.word,...name.aliases||[]])
  record(spelling,{label:'Qaranlıq günəş',en:name.description,base:name.word});
 for(const poem of root.SozPoems||[]){
  for(const [word,en] of Object.entries(poem.glosses||{}))
   record(word,{label:poem.title,en,base:root.SozPoemIndex?.[poem.id]?.[word]});
  passage(poem.text,{label:poem.title});
 }
 let saved=[];
 try {saved=root.SozStudyReader?.storedPages(root.localStorage)||[];}catch{}
 for(const page of [...(root.SozReaderBookPages||[]),...saved])
  passage(page.text,{label:page.title+(page.page?' · '+page.page:'')});
 for(const row of [...(root.SozStudyListening||[]),...(root.SozStudyContent||[])]){
  if(row.surface&&row.wordEn)record(row.surface,{label:'Study',en:row.wordEn,base:row.word});
  passage(row.az,{label:'Study'});
  for(const variant of row.accept||[])passage(variant,{label:'Study'});
 }
 for(const row of root.SozFormPractice?.items||[])passage(row.az,{label:'Formanı seç'});
 for(const row of root.SozSentenceGamesData?.sentences||[])passage(row.parts.join(' '),{label:'Cümləni qur'});
 for(const scene of root.SozSentenceGamesData?.dialogues||[]){
  const source={label:'Söhbəti davam etdir'};
  for(const turn of scene.turns){
   passage(turn.az,source);
   for(const reply of turn.choices)passage(reply.az,source);
  }
  passage(scene.ending[0],source);
 }
 for(const row of root.SozClozeItems||[])passage(row.sentence.replace('___',row.answer),{label:'Study'});
 for(const pattern of root.SozStudyPatternData||[])for(const ex of pattern.examples||[])
  for(const k of ['side','main','sideAz','mainAz'])passage(ex[k],{label:'Study'});
 return terms;
}
let printed;
function find(text){printed??=index();return printed.get(key(text));}
function invalidate(){printed=null;}
root.addEventListener?.('storage',invalidate);
root.addEventListener?.('soz-reading-changed',invalidate);

function holdDefinitions(card,open){
 const selector='#meaningDefinition,#meaningEnglish,.sense-az,.sense-en,.homonym-gloss,#wordPoemSense [lang],#wordNameSense [lang]';
 const doc=card.ownerDocument;
 let press,swallowUntil=0;
 function cancel(){clearTimeout(press?.timer);press=null;}
 function at(x,y,element){
  const caret=doc.caretPositionFromPoint?.(x,y);
  const range=caret?null:doc.caretRangeFromPoint?.(x,y);
  const text=caret?.offsetNode||range?.startContainer,offset=caret?.offset??range?.startOffset;
  if(text?.nodeType!==3||!element.contains(text))return;
  for(const match of text.data.matchAll(tokens)){
   const end=match.index+match[0].length;
   if(offset<match.index||offset>end)continue;
   const bound=doc.createRange();bound.setStart(text,match.index);bound.setEnd(text,end);
   if([...bound.getClientRects()].some(r=>x>=r.left-1&&x<=r.right+1&&y>=r.top-2&&y<=r.bottom+2))return match[0];
  }
 }
 function activate(text,element){doc.getSelection?.()?.removeAllRanges();open(text,element.closest('[lang]')?.lang||'az');}
 card.addEventListener('pointerdown',event=>{
  cancel();const el=event.target.closest?.(selector);
  if(!el||event.button!==0||event.isPrimary===false)return;
  const {clientX:x,clientY:y,pointerId:id}=event;
  const word=at(x,y,el);
  if(!word)return;
  press={x,y,id,timer:setTimeout(()=>{cancel();swallowUntil=Date.now()+850;activate(word,el);},450)};
 });
 card.addEventListener('pointermove',e=>{if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>9)cancel();});
 for(const event of ['pointerup','pointercancel','scroll'])card.addEventListener(event,cancel,true);
 card.addEventListener('click',e=>{if(Date.now()<swallowUntil){e.preventDefault();e.stopImmediatePropagation();}},true);
 card.addEventListener('contextmenu',e=>{if(press||Date.now()<swallowUntil)e.preventDefault();});
 doc.addEventListener('keydown',e=>{
  if(e.key!=='Enter')return;
  const selection=doc.getSelection?.(),el=selection?.anchorNode?.parentElement?.closest(selector);
  if(!el||!card.contains(el)||!el.contains(selection.focusNode)||!selection.toString().trim())return;
  e.preventDefault();activate(selection.toString().trim(),el);
 });
}
root.SozSiteWords={find,holdDefinitions};
})(typeof window==='undefined'?globalThis:window);
