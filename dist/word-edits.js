/* The owner's own corrections to a word's meanings. They are kept on this
   device, synced through the private save, and laid over the dictionary. */
(function(root){
'use strict';
const storageKey='soz-toxumasi:word-edits';
const limits={text:600,senses:12};
const clean=value=>typeof value==='string'?value.replace(/\s+/gu,' ').trim():'';
function checkedEdit(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||!Number.isSafeInteger(value.at)||value.at<0)return null;
 if(value.deleted===true)return {deleted:true,at:value.at};
 const az=clean(value.az),en=clean(value.en);
 if(!az&&!en||az.length>limits.text||en.length>limits.text||!Array.isArray(value.senses)||value.senses.length>limits.senses)return null;
 const senses=[];
 for(const sense of value.senses){
  if(!sense||typeof sense!=='object')return null;
  const sAz=clean(sense.az),sEn=clean(sense.en);
  if(sAz.length>limits.text||sEn.length>limits.text)return null;
  if(sAz||sEn)senses.push({az:sAz,en:sEn});
 }
 return {az,en,senses,at:value.at};
}
function readAll(storage){
 let data;
 try{data=JSON.parse(storage?.getItem(storageKey)||'{}');}catch{return {};}
 if(!data||typeof data!=='object'||Array.isArray(data))return {};
 const result={};
 for(const [word,value] of Object.entries(data)){const edit=checkedEdit(value);if(edit&&word.length<=300)result[word]=edit;}
 return result;
}
function writeAll(storage,edits){
 const sorted=Object.fromEntries(Object.entries(edits).sort(([a],[b])=>a<b?-1:a>b?1:0));
 storage.setItem(storageKey,JSON.stringify(sorted));
}
function mount({model,storage=root.localStorage,doc=root.document,onChange=()=>{}}){
 const applied=new Map();
 function sync(){
  const edits=readAll(storage);let changed=false;
  for(const [word,edit] of Object.entries(edits)){
   const value=edit.deleted?null:edit,key=JSON.stringify(value);
   if(applied.get(word)===key)continue;
   if(value||applied.has(word)){model.setPersonalDefinition?.(word,value);changed=true;}
   if(value)applied.set(word,key);else applied.delete(word);
  }
  for(const word of [...applied.keys()])if(!edits[word]){model.setPersonalDefinition?.(word,null);applied.delete(word);changed=true;}
  return changed;
 }
 sync();
 const dialog=doc.createElement('dialog');dialog.className='learning-dialog word-edit-dialog';dialog.id='wordEditDialog';
 dialog.setAttribute('aria-labelledby','wordEditTitle');
 dialog.innerHTML='<form method="dialog" class="word-edit-form"><div class="dialog-header"><div><div class="eyebrow">İZAHI REDAKTƏ ET</div>'+
  '<h2 id="wordEditTitle" lang="az"></h2></div><button type="button" class="close-button" data-close aria-label="Bağla">×</button></div>'+
  '<label class="word-edit-field"><span>Əsas izah · Azərbaycanca</span><textarea name="az" rows="3" lang="az" maxlength="600"></textarea></label>'+
  '<label class="word-edit-field"><span lang="en">Main meaning · English</span><textarea name="en" rows="3" lang="en" maxlength="600"></textarea></label>'+
  '<fieldset class="word-edit-senses"><legend>Digər mənalar · Other meanings</legend><ol></ol>'+
  '<button type="button" class="study-text-link" data-add>Məna əlavə et · Add a meaning</button></fieldset>'+
  '<p class="word-edit-note">Dəyişiklik bu cihazda saxlanılır və şəxsi yaddaş qoşulubsa digər cihazlarınıza ötürülür. · Saved on this device and synced to your other devices through your private save.</p>'+
  '<p class="word-edit-status" role="status"></p>'+
  '<div class="word-edit-actions"><button type="button" class="study-text-link" data-restore>Lüğətdəki izahı bərpa et · Restore the dictionary text</button>'+
  '<button type="button" class="study-button" data-cancel>Ləğv et</button><button type="submit" class="study-cta" data-save>Yadda saxla</button></div></form>';
 doc.body.append(dialog);
 const form=dialog.querySelector('form'),title=dialog.querySelector('#wordEditTitle'),list=dialog.querySelector('ol'),status=dialog.querySelector('.word-edit-status');
 const restore=dialog.querySelector('[data-restore]'),azField=form.querySelector('[name=az]'),enField=form.querySelector('[name=en]');
 const isOpen=()=>Boolean(dialog.open||dialog.hasAttribute('open'));
 let current=null,done=null,opener=null;
 function senseRow(sense={az:'',en:''}){
  const li=doc.createElement('li');li.className='word-edit-sense';
  const az=doc.createElement('textarea');az.rows=3;az.lang='az';az.maxLength=600;az.value=sense.az;az.dataset.part='az';az.setAttribute('aria-label','Azərbaycanca');az.placeholder='Azərbaycanca';
  const en=doc.createElement('textarea');en.rows=3;en.lang='en';en.maxLength=600;en.value=sense.en;en.dataset.part='en';en.setAttribute('aria-label','English');en.placeholder='English';
  const remove=doc.createElement('button');remove.type='button';remove.className='close-button';remove.textContent='×';remove.setAttribute('aria-label','Bu mənanı sil · Remove this meaning');
  remove.addEventListener('click',()=>{li.remove();});
  li.append(az,en,remove);return li;
 }
 function fill(values){
  azField.value=values.az;enField.value=values.en;
  list.replaceChildren(...values.senses.map(senseRow));
 }
 function close(){if(isOpen())dialog.close();}
 dialog.addEventListener('close',()=>{opener?.focus?.({preventScroll:true});opener=null;});
 dialog.addEventListener('click',event=>{
  if(event.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)close();
 });
 dialog.querySelector('[data-close]').addEventListener('click',close);
 dialog.querySelector('[data-cancel]').addEventListener('click',close);
 dialog.querySelector('[data-add]').addEventListener('click',()=>{const row=senseRow();list.append(row);row.querySelector('textarea').focus();});
 function save(value){
  const edits=readAll(storage);
  edits[current]=value;
  try{writeAll(storage,edits);}catch{status.textContent='Brauzer dəyişikliyi saxlaya bilmədi. · This browser could not save the change.';return false;}
  sync();
  root.dispatchEvent?.(new root.Event('soz-private-field'));
  onChange(current);done?.(current);
  return true;
 }
 restore.addEventListener('click',()=>{
  if(!current)return;
  if(save({deleted:true,at:Date.now()}))close();
 });
 form.addEventListener('submit',event=>{
  event.preventDefault();
  if(!current)return;
  const senses=[...list.children].map(li=>({az:li.querySelector('[data-part=az]').value,en:li.querySelector('[data-part=en]').value}));
  const edit=checkedEdit({az:azField.value,en:enField.value,senses,at:Date.now()});
  if(!edit){status.textContent='Ən azı bir dildə əsas izah yazın. · Write the main meaning in at least one language.';azField.focus();return;}
  if(save(edit))close();
 });
 function open(word,{onSaved,from}={}){
  const node=model.byWord?.get(word);if(!node)return false;
  current=word;done=onSaved||null;opener=from||doc.activeElement;status.textContent='';
  title.textContent=word;
  const show=()=>{
   const edit=model.personalDefinition?.(word),original=model.originalDefinition?.(word)||{az:node.az||'',en:node.en||'',senses:[]};
   fill(edit||original);restore.hidden=!edit;
   if(!isOpen())dialog.showModal();
   azField.focus({preventScroll:true});
  };
  const ready=model.ensureCardSenses?model.ensureCardSenses(node):true;
  if(ready&&typeof ready.then==='function')ready.then(show,show);else show();
  return true;
 }
 function refresh(){if(sync())onChange(null);}
 root.addEventListener?.('soz-library-restored',refresh);
 root.addEventListener?.('storage',event=>{if(event.key===storageKey)refresh();});
 const instance={open,isEdited:word=>applied.has(word),refresh};
 api.active=instance;
 return instance;
}
function button(doc,label){
 const control=doc.createElement('button');control.type='button';control.className='word-edit-button';
 control.setAttribute('aria-label',label);control.title=label;
 const ns='http://www.w3.org/2000/svg',svg=doc.createElementNS(ns,'svg'),path=doc.createElementNS(ns,'path');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
 path.setAttribute('d','M4 20h4L19 9l-4-4L4 16v4Zm9-13 4 4M14 20h6');
 svg.append(path);control.append(svg);return control;
}
const api={storageKey,checkedEdit,readAll,mount,button};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SozWordEdits=api;
})(typeof window!=='undefined'?window:globalThis);
