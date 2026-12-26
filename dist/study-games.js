/* Short games share the study journal. Solving a puzzle never rates a word. */
(function(root){
'use strict';
const practice=root.SozFormPractice.items;
const pairKeys={mine:'pairs:mine',common:'pairs:common',wheel:'pairs:wheel'};
const lessonKeys=[...practice.map(item=>item.key),...Object.values(pairKeys),...root.SozCasePractice.lessonKeys,...root.SozSentenceGames.lessonKeys];
const lower=text=>text.normalize('NFC').trim().toLocaleLowerCase('az').replace(/\s+/gu,' ');
const initial=text=>text[0].toLocaleUpperCase('az')+text.slice(1);
const shuffle=root.SozWordWheel.shuffle;
function accepts(item,text){
 const guess=lower(text);
 return guess===lower(item.answer)||item.slot==='with'&&guess===lower(item.parts[0]+' ilə');
}

function reviewPriority(history,day){
 if(!history)return 2;
 if(!history.due||history.due>day)return 3;
 return Object.values(history.evidence).some(e=>e.lastCorrect===false)?0:1;
}

// Adjacent meanings that govern different endings make better feedback
// than an unrelated example which happens to contain the same noun.
const contrasts=[
 ['sual vermək','soruşmaq'],['borc almaq','borc vermək'],
 ['xəbər vermək','xəbərdar etmək'],['dərs almaq','dərs vermək'],
 ['qatılmaq','iştirak etmək'],['bənzəmək','fərqlənmək'],
 ['qarşılaşmaq','rast gəlmək'],['dinləmək','qulaq asmaq'],
 ['xatırlamaq','xatırlatmaq'],['minmək','düşmək'],
 ['dəstəkləmək','kömək etmək'],['görmək','görüşmək']
];
function contrastFor(item,guess){
 const pair=contrasts.find(words=>words.includes(item.verb));
 const matches=practice.filter(other=>other.base===item.base&&accepts(other,guess));
 return matches.find(other=>pair?.includes(other.verb))||matches[0];
}
// Prioritize due mistakes, unless a word or a particular example was requested.
function formSet(study,verb,previous){
 const day=study.day();
 const ranked=shuffle(practice).map(item=>{
  const rank=reviewPriority(study.lesson(item.key),day);
  return {item,rank:rank===3&&previous.has(item.key)?4:rank};
 }).sort((a,b)=>a.rank-b.rank).map(r=>r.item);
 const first=verb?ranked.find(item=>item.verb===verb||item.key===verb):!study.lesson(practice[0].key)?practice[0]:null;
 const cards=first?[first]:[];
 for(const item of ranked){
  if(cards.some(c=>c.verb===item.verb))continue;
  if(cards.filter(c=>c.slot===item.slot).length>=2)continue;
  cards.push(item);
  if(cards.length===5)break;
 }
 return cards;
}

const excluded=new Set(root.SozWheelData.excluded);
function pairCandidates(nodes,model){
 const seen=new Set(),chosen=[],meanings=new Set();
 for(const node of nodes){
  if(!node||node.nameOnly||excluded.has(node.id)||seen.has(node.w)||node.w.length>20||!node.en)continue;
  seen.add(node.w);
  const gloss=root.SozWordWheel.shortMeaning(node);
  const en=gloss.split(', ')[0];
  if(!en||en.length>27||en.split(' ').length>4||!/[a-z]/i.test(en)||lower(en)===lower(node.w)||
     /^(as (a|an) |in (the |a )?\w+|used to |form of |of |past form|abbreviation |symbol |a type of )|[«»*…:“”]/i.test(en))continue;
  // Two otherwise valid targets can share a sense, e.g. vaxt and zaman.
  const senses=gloss.toLowerCase().split(', ').map(g=>g.replace(/^to /,''));
  if(senses.some(g=>meanings.has(g)))continue;
  if(model.related(node,new Set(['syn'])).some(link=>chosen.some(c=>c.word===link.node.w)))continue;
  for(const sense of senses)meanings.add(sense);
  chosen.push({word:node.w,en});
  if(chosen.length===5)break;
 }
 return chosen;
}
function el(tag,cls,text,lang){
 const n=document.createElement(tag);
 if(cls)n.className=cls;
 if(text!==undefined)n.textContent=text;
 if(lang)n.lang=lang;
 return n;
}
function button(text,fn,cls=''){
 const b=el('button',cls+' g2-surface',text);
 b.type='button';b.addEventListener('click',fn);
 return b;
}
function bar(label,count){
 const row=el('div','game-row');
 row.append(el('span','game-label',label),el('strong','game-count',count));
 return row;
}
function tabs(label,items,selected,choose){
 const group=el('div','game-tabs g2-surface');
 group.setAttribute('role','group');group.setAttribute('aria-label',label);
 for(const [id,title] of items){
  const control=button(title,()=>{if(id!==selected)choose(id);});
  control.setAttribute('aria-pressed',String(id===selected));
  group.append(control);
 }
 return group;
}
function typedAnswer(host,check,focus){
 const form=el('form','game-entry'),input=el('input','g2-surface'),send=el('button','game-next g2-surface','Yoxla');
 input.autocomplete='off';input.spellcheck=false;input.maxLength=35;input.required=true;
 input.setAttribute('autocapitalize','none');input.setAttribute('autocorrect','off');
 input.placeholder='Sözün uyğun formasını yaz';input.setAttribute('aria-label',input.placeholder);
 const keys=el('div','game-keys');
 for(const letter of 'əıöüşçğ'){
  const key=button(letter,()=>{
   input.setRangeText(letter,input.selectionStart,input.selectionEnd,'end');
   input.focus({preventScroll:true});
  });
  key.addEventListener('pointerdown',e=>e.preventDefault());
  keys.append(key);
 }
 send.type='submit';form.append(input,keys,send);
 form.addEventListener('submit',e=>{e.preventDefault();check(input.value);});
 host.append(form);
 if(focus)input.focus({preventScroll:true});
}
function mount({boxes,model,study,openWord,navigate,onChange}){
 function record(key,correct,typed=false,retry=false){
  study.record({kind:'lesson',key,channel:typed?'recall':'recognize',correct,
   condition:retry?'supported':'independent',selfReported:false});
  onChange();
 }
 function saveButton(word){
  const control=button('',()=>{
   study.trackWord(word);onChange();refresh();
  },'game-save');
  function refresh(){
   control.disabled=Boolean(study.word(word));
   control.textContent=control.disabled?'Əlavə edildi':'+ Əlavə et';
   control.setAttribute('aria-label',word+' · '+(control.disabled?'Sözlərimdədir':'Sözlərimə əlavə et'));
  }
  refresh();
  return control;
 }
 function reviewRow(word,text,mistake,lang='en'){
  const row=el('div','game-review-row');
  if(mistake)row.classList.add('needs-practice');
  const link=button('',()=>openWord(word),'game-word');
  link.setAttribute('aria-label',word+' · Kainatda aç');
  link.append(el('strong','',word),el('span','',text,lang));
  row.append(link,saveButton(word));
  return row;
 }
 const formsHost=boxes.forms,pairsHost=boxes.pairs;
 const changes=root.SozCasePractice.mount({host:formsHost,navigate,openWord,record,el,button,study,tabs,typedAnswer,accepts,reviewPriority});
 let formRound,mode='pick';
 function startForms(verb){
  const cards=formSet(study,verb,new Set(formRound?.cards.map(item=>item.key)));
  formRound={verb,cards,turn:0,marks:[],missed:[],tried:null};
  renderForm();
 }
 function forms(key){
  let verb='';
  try{verb=decodeURIComponent(key);}catch{}
  if(verb==='change'||verb.startsWith('change/'))return changes.open(verb);
  if(!practice.some(item=>item.verb===verb||item.key===verb))verb='';
  if(!formRound||verb!==formRound.verb)startForms(verb);
  else renderForm();
 }
 function renderForm(focus=false){
  const r=formRound;
  const retry=r.turn>=r.cards.length;
  const index=retry?r.turn-r.cards.length:r.turn,deck=retry?r.missed:r.cards;
  if(index>=deck.length){
   const title=el('h2','game-title','İlk cəhddə '+(r.cards.length-r.missed.length)+' / '+r.cards.length);
   const summary=el('div','game-summary');
   summary.append(title,el('p','game-caption',r.missed.length?
    'Təkrarda '+r.marks.slice(r.cards.length).filter(Boolean).length+' / '+r.missed.length+' düzgün cavab':'Hamısı düzdür!'));
   for(const item of r.cards)summary.append(reviewRow(item.verb,item.az,r.missed.includes(item),'az'));
   summary.append(button('Daha 5 cümlə',()=>r.verb?navigate('forms'):startForms(''),'game-next'));
   formsHost.replaceChildren(summary);
   title.tabIndex=-1;title.focus({preventScroll:true});
   return;
  }
  const item=deck[index],answered=r.tried!==null;
  const head=bar(retry?'Təkrar':'Cümlə',(index+1)+' / '+deck.length);
  const swap=root.SozCaseSentences.verbs.includes(item.verb)?'/'+encodeURIComponent(item.verb):'';
  head.append(button('Cümləni dəyiş →',()=>navigate('forms/change'+swap),'case-link case-open'));
  const steps=el('div','game-steps');
  steps.setAttribute('aria-hidden','true');
  for(let i=0;i<deck.length;i++){
   const mark=r.marks[i+(retry?r.cards.length:0)];
   steps.append(el('i',mark===undefined?(i===index?'now':''):mark?'right':'wrong'));
  }
  const challenge=el('div','game-question g2-surface');
  const [before,after]=item.line.split('_'),show=text=>before?text:initial(text);
  const line=el('h2','game-sentence');
  line.tabIndex=-1;
  line.append(before,el('span',answered?'solved':'blank',answered?show(item.answer):'___'),after);
  challenge.append(el('span','game-base',item.base+' · '+item.verb),line,el('p','game-english',item.en,'en'));
  formsHost.replaceChildren(head,steps,challenge);
  function check(text){
   if(r!==formRound||r.tried!==null||!text.trim())return;
   const correct=accepts(item,text);
   r.tried=text.trim();r.marks.push(correct);
   if(!correct&&!retry)r.missed.push(item);
   record(item.key,correct,mode==='type',retry||mode==='type'&&r.sawChoices);
   renderForm();
  }
  if(answered){
   const ok=r.marks.at(-1);
   const note=el('div','game-explanation');
   note.setAttribute('role','status');
   const feedback=el('strong',ok?'game-correct':'game-incorrect',ok?'Düzdür!':r.tried+' → ');
   if(!ok)feedback.append(el('span','game-correct',item.answer));
   note.append(feedback,
    el('p','game-split',item.parts.join(' + ')+' → '+item.answer),
    el('p','game-label',root.SozVerbCases.slotName(item.slot)+' · '+root.SozVerbCases.question(item.slot)),
    el('p','game-reason',item.why,'en'));
   // A wrong case here may be exactly right with another verb.
   const contrast=!ok&&contrastFor(item,r.tried);
   if(contrast){
    const example=el('div','game-contrast');
    const [start,end]=contrast.line.split('_');
    const az=el('p');
    az.append(start,el('strong','',start?contrast.answer:initial(contrast.answer)),end);
    example.append(az,el('p','',contrast.en,'en'));
    note.append(example);
   }
   const last=index===deck.length-1;
   const next=button(last?(!retry&&r.missed.length?'Səhvləri təkrarla':'Nəticə'):'Növbəti',()=>{
    if(r.tried===null)return;
    r.turn++;r.tried=null;r.sawChoices=false;renderForm(true);
   },'game-next');
   formsHost.append(note,next,button(item.verb+' · Kainatda aç',()=>openWord(item.verb),'game-link'));
   next.focus({preventScroll:true});
   return;
  }
  const toggle=tabs('Cavab üsulu',[['pick','Seç'],['type','Özün yaz']],mode,value=>{
   mode=value;renderForm(true);
  });
  formsHost.append(toggle);
  if(mode==='pick'){
   r.sawChoices=true;
   const options=el('div','game-options');
   const other=item.options.filter((w,i)=>w!==item.answer&&(item!==practice[0]||i!==3));
   for(const choice of shuffle([item.answer,...shuffle(other).slice(0,3)]))
    options.append(button(show(choice),()=>check(choice),'game-option'));
   formsHost.append(options);
   if(focus)line.focus({preventScroll:true});
  }else{
   typedAnswer(formsHost,check,focus);
  }
 }

 let source='',missed=[],pairsRound,request=0;
 function fromWheel(words){
  if(missed!==words){missed=words;pairsRound=null;}
  navigate('pairs/wheel');
 }
 function pairs(key){
  const wheel=key==='wheel';

  const next=wheel?'wheel':source&&source!=='wheel'?source:study.words().length>=5?'mine':'common';
  if(source===next&&pairsRound)renderPairs();
  else startPairs(next);
 }
 function pairHeader(){
  return source==='wheel'?button('← Söz halqasına qayıt',()=>navigate('wheel'),'game-link'):
   tabs('Sözləri seç',[['mine','Sözlərim'],['common','İlk 1000 söz']],source,startPairs);
 }
 function startPairs(next){
  const token=++request;
  const last=next===source?pairsRound:null;
  source=next;pairsRound=null;
  function deal(){
   if(token!==request)return;
   let pool;
   if(source==='wheel')pool=missed.map(w=>model.byWord.get(w));
   else if(source==='common')pool=model.commonWords().filter(n=>model.frequency(n).rank<=1000);
   else pool=study.words().map(row=>model.byWord.get(row.key)).filter(Boolean);
   const previous=last?.seen||new Set();
   // Show unpractised words before repeating a set. For the wheel, prefer
   // high-frequency misses. For saved words, bring the least familiar first.
   const ratings=study.wordRatings();
   const priority=node=>{
    if(last?.mistakes.has(node.w))return -1;
    if(previous.has(node.w))return 100000;
    if(source==='mine')return ratings.get(node.w)??0;
    if(source==='wheel')return Math.floor((model.frequency(node)?.rank??100000)/2000);
    return 0;
   };
   const ordered=shuffle(pool).sort((a,b)=>priority(a)-priority(b));
   const cards=pairCandidates(ordered,model);
   if(cards.length<2){
    const blank=el('div','game-summary');
    blank.append(el('p','',source==='mine'?'Oynamaq üçün qısa ingiliscə mənaları fərqli olan ən azı iki söz əlavə et.':'Bu dəstdə kifayət qədər fərqli qısa məna yoxdur.'),
     button(source==='wheel'?'Söz halqasına qayıt':'Söz bazarı',()=>navigate(source==='wheel'?'wheel':'vocab'),'game-next'));
    pairsHost.replaceChildren(pairHeader(),blank);return;
   }
   const right=shuffle(cards);
   if(right.every((c,i)=>c===cards[i]))right.push(right.shift());
   if(cards.every(c=>previous.has(c.word)))previous.clear();
   for(const card of cards)previous.add(card.word);
   pairsRound={cards,right,seen:previous,mistakes:new Set(),matched:new Set(),selected:null,review:false};
   renderPairs();
  }
  function failed(){
   if(token!==request)return;
   pairsHost.replaceChildren(pairHeader(),el('p','','Sözlər yüklənmədi.'),button('Yenidən cəhd et',()=>startPairs(next),'game-next'));
  }
  const loading=model.ensureText();
  if(loading===true){deal();return;}
  pairsHost.replaceChildren(pairHeader(),el('p','game-caption','Sözlər yüklənir…'));
  loading.then(deal,failed);
 }
 function renderPairs(){
  const r=pairsRound,total=r.cards.length;
  if(r.review){
   const summary=el('div','game-summary');
   summary.append(el('h2','game-title','İlk cəhddə '+(total-r.mistakes.size)+' / '+total));
   for(const {word,en} of r.cards)summary.append(reviewRow(word,en,r.mistakes.has(word)));
   summary.append(button('Yenidən oyna',()=>startPairs(source),'game-next'));
   pairsHost.replaceChildren(pairHeader(),summary);
   summary.firstElementChild.tabIndex=-1;summary.firstElementChild.focus({preventScroll:true});
   return;
  }
  const title=source==='wheel'?'Qaçırdığın sözlər':'Cütləri tap';
  const head=bar(title,r.matched.size+' / '+total);
  pairsHost.replaceChildren(pairHeader(),head);
  const grid=el('div','pair-board'),line=el('div','pair-feedback');
  line.setAttribute('role','status');
  const ns='http://www.w3.org/2000/svg',links=document.createElementNS(ns,'svg');
  links.setAttribute('viewBox','0 0 100 '+total*100);links.setAttribute('preserveAspectRatio','none');
  links.setAttribute('aria-hidden','true');grid.append(links);
  const cells=[];
  function paint(){
   links.replaceChildren();
   head.lastElementChild.textContent=r.matched.size+' / '+total;
   for(const cell of cells){
    const matched=r.matched.has(cell.card);
    cell.control.disabled=matched;
    cell.control.classList.toggle('paired',matched);
    if(matched)cell.control.setAttribute('aria-label',cell.card.word+' · '+cell.card.en);
    cell.control.setAttribute('aria-pressed',String(cell===r.selected));
    if(!matched||cell.side)continue;
    const path=document.createElementNS(ns,'path');
    const y=cell.index*100+50,end=r.right.indexOf(cell.card)*100+50;
    // Horizontal ends curve gradually into the diagonal at both tiles.
    const mid=(y+end)/2;
    path.setAttribute('d','M0 '+y+' C34 '+y+' 34 '+y+' 50 '+mid+' S66 '+end+' 100 '+end);
    links.append(path);
   }
   if(r.matched.size===total){
    const result=button('Nəticə · '+(total-r.mistakes.size)+' / '+total,()=>{
     r.review=true;renderPairs();
    },'game-next');
    line.replaceChildren(result);
    if(!pairsHost.hidden)result.focus({preventScroll:true});
   }
  }
  function pick(cell){
   if(r!==pairsRound||r.matched.has(cell.card))return;
   for(const c of cells)c.control.classList.remove('mismatch');
   const first=r.selected;
   r.selected=null;
   if(!first||first.side===cell.side){
    if(first!==cell)r.selected=cell;
    line.textContent=r.selected?(cell.side?'Azərbaycanca sözü seç':'İngiliscə mənanı seç'):'';
   }else if(first.card===cell.card){
    r.matched.add(cell.card);
    record(pairKeys[source],true,false,r.mistakes.has(cell.card.word));
    line.textContent=cell.card.word+' · '+cell.card.en;
   }else{
    const az=cell.side?first:cell;
    r.mistakes.add(az.card.word);
    record(pairKeys[source],false);
    first.control.classList.add('mismatch');cell.control.classList.add('mismatch');
    line.textContent='Bir də cəhd et';
   }
   paint();
  }
  for(let i=0;i<total;i++){
   for(const side of [0,1]){
    const card=(side?r.right:r.cards)[i],cell={card,side,index:i};
    const control=button(side?card.en:card.word,()=>pick(cell),'pair-tile');
    control.lang=side?'en':'az';
    cell.control=control;cells.push(cell);
    grid.append(control);
   }
  }
  r.selected=null;
  pairsHost.append(grid,line);
  paint();
 }
 const sentenceGames=root.SozSentenceGames.mount({boxes,study,openWord,navigate,record,saveButton,el,button,bar,tabs});
 return {...sentenceGames,forms,closeForms:changes.close,pairs,fromWheel,saveButton,hasWheel:()=>missed.length>0};
}
root.SozStudyGames={mount,lessonKeys,formSet,pairCandidates,accepts};
})(globalThis);
