/* Match letter counts in Kainat without generating permutations or loading definitions. */
(function(root){
'use strict';
const alphabet=/^[abcçdeəfgğhxıijkqlmnoöprsştuüvyz]+$/u;
const lower=s=>s.normalize('NFC').toLocaleLowerCase('az');
function counts(text){
 const result=new Map();
 for(const letter of text)result.set(letter,1+(result.get(letter)||0));
 return result;
}
function contains(word,needs){
 for(const [letter,count] of needs){
  let at=-1;
  for(let n=0;n<count;n++){
   at=word.indexOf(letter,at+1);
   if(at<0)return false;
  }
 }
 return true;
}
function createIndex(model){
 // Shortest extensions first. Within a length use corpus order, then
 // Azerbaijani dictionary order for words without a frequency rank.
 const lengths=[],seen=new Set();
 function add(node){
  if(node.nameOnly)return;
  const key=node.lower||lower(node.w);
  if(!alphabet.test(key)||seen.has(key))return;
  seen.add(key);
  (lengths[key.length]??=[]).push({key,word:node.w});
 }
 for(const node of model.commonWords())add(node);
 for(const node of model.alphabetical)add(node);
 return input=>{
  const letters=lower(input).replace(/[\s,.-]+/gu,'');
  const exact=[],extra=[];
  const result={letters,exact,extra,invalid:!!letters&&!alphabet.test(letters)};
  if(!letters||result.invalid||letters.length>=lengths.length)return result;
  const needs=counts(letters);
  for(let length=letters.length;length<lengths.length;length++){
   if(!lengths[length])continue;
   const group=length===letters.length?exact:extra;
   for(const item of lengths[length])if(contains(item.key,needs))group.push(item.word);
  }
  return result;
 };
}

function mount({host,model,openWord}){
 const input=host.querySelector('#letterQuery'),clear=host.querySelector('#letterClear');
 const keys=host.querySelector('.finder-keys'),output=host.querySelector('#letterMatches');
 const status=host.querySelector('#letterStatus'),page=document.getElementById('studyPage');
 const search=createIndex(model);
 const format=new Intl.NumberFormat('az');
 let savedTop=0;
 function element(tag,cls,text){
  const e=document.createElement(tag);
  e.className=cls;
  if(text!==undefined)e.textContent=text;
  return e;
 }
 function button(cls,text,action){
  const b=element('button',cls+' g2-surface',text);
  b.type='button';b.onclick=action;
  return b;
 }
 function examples(){
  output.append(element('h2','finder-heading','Nümunələr'));
  const list=element('div','finder-examples');
  for(const seed of ['alma','kitab','şəkil']){
   const sample=button('finder-example',undefined,()=>{
    input.value=seed;render();
   });
   const rack=element('span','finder-rack');
   for(const c of seed)rack.append(element('span','g2-surface',c.toLocaleUpperCase('az')));
   const icon=element('span','finder-arrow','→');
   icon.setAttribute('aria-hidden','true');
   const words=search(seed).exact.join(', ');
   sample.setAttribute('aria-label',seed+' · '+words);
   sample.append(rack,element('span','finder-preview',words),icon);
   list.append(sample);
  }
  output.append(list);
 }
 function resultChip(word,letters){
  const b=button('finder-word',undefined,()=>{
   savedTop=page.scrollTop;
   openWord(word);
  });
  b.setAttribute('aria-label',word+' · Kainatda aç');
  if(word.length===letters.length)b.textContent=word;
  else{
   const needed=counts(letters);
   let run='',extra=false;
   const flush=()=>{if(run)b.append(element('span',extra?'finder-added':'',run));};
   for(const c of word){
    const key=lower(c),left=needed.get(key)||0;
    const added=left===0;
    if(added!==extra){flush();run='';extra=added;}
    if(left)needed.set(key,left-1);
    run+=c;
   }
   flush();
  }
  return b;
 }
 function group(title,words,letters,exact){
  const section=element('section',exact?'finder-exact':'finder-extra');
  const head=element('div','finder-heading');
  const count=element('span','finder-count',format.format(words.length));
  head.append(element('h2','',title),count);
  section.append(head);output.append(section);
  if(!words.length){
   section.append(element('p','study-note','Uyğun söz tapılmadı.'));
   return;
  }
  const list=element('div','finder-words');
  let visible=words,shown=0;
  const more=button('study-button finder-more','Daha çox göstər',()=>appendPage(true));
  function appendPage(focus){
   const end=Math.min(visible.length,shown+36);
   const first=shown;
   while(shown<end)list.append(resultChip(visible[shown++],letters));
   more.hidden=shown===visible.length;
   if(focus&&first<shown)list.children[first].focus({preventScroll:true});
  }
  if(!exact&&words[0].length!==words.at(-1).length){
   const filter=element('select','finder-length g2-surface');
   filter.setAttribute('aria-label','Sözün uzunluğu');
   const lengths=new Set(words.map(w=>w.length));
   for(const size of [0,...lengths]){
    const opt=element('option','',size?size+' hərf':'Hamısı');
    opt.value=String(size);filter.append(opt);
   }
   filter.onchange=()=>{
    const size=Number(filter.value);
    visible=size?words.filter(w=>w.length===size):words;
    count.textContent=format.format(visible.length);
    list.replaceChildren();shown=0;appendPage(false);
   };
   head.append(filter);
  }
  section.append(list,more);appendPage(false);
 }
 function render(){
  output.replaceChildren();savedTop=0;page.scrollTop=0;
  clear.hidden=!input.value;
  const {letters,exact,extra,invalid}=search(input.value);
  input.setAttribute('aria-invalid',String(invalid));
  if(invalid){status.textContent='Azərbaycan əlifbasının hərflərini yaz.';return;}
  if(!letters){
   status.textContent='Hərfləri istənilən ardıcıllıqla yaz. Eyni hərfi bir neçə dəfə işlədə bilərsən.';
   examples();return;
  }
  if(!exact.length&&!extra.length){
   status.textContent='Bu hərflərin hamısının olduğu söz tapılmadı. Bir hərfi silib yenidən yoxla.';return;
  }
  status.textContent=letters.length+' hərf · '+format.format(exact.length+extra.length)+' söz';
  group('Eyni hərflərlə',exact,letters,true);
  group('Əlavə hərflərlə',extra,letters,false);
 }
 for(const c of 'əıöüğçş'){
  const key=button('finder-key',c,()=>{
   const start=input.selectionStart??input.value.length,end=input.selectionEnd??start;
   input.value=input.value.slice(0,start)+c+input.value.slice(end);
   input.focus({preventScroll:true});input.setSelectionRange?.(start+1,start+1);
   render();
  });
  key.onpointerdown=e=>e.preventDefault();
  keys.append(key);
 }
 clear.onclick=()=>{input.value='';render();input.focus({preventScroll:true});};
 input.addEventListener('input',e=>{if(!e.isComposing)render();});
 input.addEventListener('compositionend',render);
 input.addEventListener('keydown',e=>{
  if(e.isComposing)return;
  if(e.key==='Enter')input.blur();
  if(e.key==='Escape')clear.click();
 });
 render();
 return {scrollTop:()=>savedTop};
}
root.SozLetterFinder={createIndex,mount};
})(window);
