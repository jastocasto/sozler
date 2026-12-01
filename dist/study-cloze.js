(function(root){
'use strict';
const items=root.SozClozeItems;
const size=10;
// A focused signal round still contrasts several expressions, so selecting a
// focus never tells the learner the answer to every question in the round.
const signalGroups=[
 ['explain','Explaining & giving examples',['generally','example','rephrase','consequence','inference']],
 ['stance','Opinions & emphasis',['opinion','impression','actually','reminder','degree']],
 ['conversation','Hypotheses & asides',['suppose','lets-say','aside','speaking-of','hesitate']],
 ['reference','Reference & word choice',['that-same','already','issue','relationship','opportunity']]
];
const key=item=>'cloze-'+item.id;
function hash(text){
 let value=2166136261;
 for(const letter of text)value=Math.imul(value^letter.charCodeAt(0),16777619);
 return value>>>0;
}
function ordered(rows,seed,identity){
 return [...rows].sort((a,b)=>hash(seed+identity(a))-hash(seed+identity(b)));
}
function roundItems(mode,focus,day,round){
 const selected=mode==='signals'?signalGroups.find(group=>group[0]===focus)?.[2]:[focus];
 const pool=items.filter(item=>item.mode===mode&&(!focus||selected.includes(item.topic)));
 const batches=Math.ceil(pool.length/size);
 const seed=[day,mode,focus,Math.floor(round/batches)].join('/');
 const groups=new Map();
 for(const item of ordered(pool,seed,item=>item.id)){
  if(!groups.has(item.topic))groups.set(item.topic,[]);
  groups.get(item.topic).push(item);
 }
 const sequence=[];
 for(let index=0;sequence.length<pool.length;index++){
  for(const group of groups.values())if(group[index])sequence.push(group[index]);
 }
 const start=(round%batches)*size;
 return sequence.slice(start,start+size);
}
function mount({host,study,navigate,onChange}){
 const doc=host.ownerDocument;
 function el(tag,cls,text){
  const node=doc.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;
 }
 function button(text,cls,click){
  const b=el('button',cls,text);b.type='button';b.addEventListener('click',click);return b;
 }
 function open(mode,requested){
  const topics=new Map(mode==='signals'?signalGroups.map(([id,label])=>[id,label]):items.filter(i=>i.mode===mode).map(i=>[i.topic,i.label]));
  const focus=topics.has(requested)?requested:'',day=study.day();
  let round=0,rows,series;
  function setRound(){
   rows=roundItems(mode,focus,day,round);
   series=['cloze',day,mode,focus||'mixed',round].join(':');
  }
  // Saved answers are the position in the round, including after a backup restore.
  // Advance past completed rounds on re-entry, leaving partial rounds in place.
  const attempt=(item,review)=>series+':'+item.id+(review?':corrected':'');
  function resolved(item){return study.attempt(attempt(item,false))?.correct||study.hasAttempt(attempt(item,true));}
  setRound();
  while(rows.every(resolved)){round++;setRound();}
  function render(moveFocus=false){
   const panel=el('section','study-section cloze-panel'),toolbar=el('div','cloze-toolbar');
   const selector=el('label','cloze-filter');selector.append(el('span','study-note','Practice focus'));
   const select=el('select');
   for(const [value,label] of [['','Mixed practice'],...topics]){
    const option=el('option','',label);option.value=value;option.selected=value===focus;select.append(option);
   }
   select.addEventListener('change',()=>navigate(mode+(select.value?'/'+select.value:'')));
   selector.append(select);toolbar.append(selector);
   const first=rows.find(i=>!study.hasAttempt(attempt(i,false)));
   const item=first||rows.find(i=>!resolved(i));
   const completed=rows.filter(i=>study.hasAttempt(attempt(i,false))).length;
   const right=rows.filter(i=>study.attempt(attempt(i,false))?.correct).length;
   host.replaceChildren(panel);panel.append(toolbar);
   if(!item){
    const heading=el('h2','','Round complete');heading.tabIndex=-1;
    panel.append(heading,el('p','',right+' of '+rows.length+' correct on the first try.'),
     button('Another round','study-cta',()=>{round++;setRound();render(true);}),button('Back to Home','study-text-link',()=>navigate('today')));
    if(moveFocus)heading.focus();return;
   }
   const review=!first;
   toolbar.append(el('span','study-note',review?'Retry · '+rows.filter(i=>!resolved(i)).length+' left':(completed+1)+' / '+rows.length));
   const line=el('p','cloze-line');line.lang='az';line.tabIndex=-1;
   const [before,after]=item.sentence.split('___');
   const gap=el('span','cloze-gap','_____');gap.setAttribute('aria-label','blank');
   line.append(doc.createTextNode(before),gap,doc.createTextNode(after));
   const cue=el('p','cloze-cue',item.cue),options=el('div','cloze-options');
   const feedback=el('div','cloze-feedback');feedback.setAttribute('role','status');
   panel.append(line,cue,options,feedback);
   const answers=ordered([item.answer,...item.others],series+item.id+(review?'r':''),x=>x);
   for(const answer of answers){
    const choice=button(answer,'study-button',()=>{
     if(choice.disabled)return;
     const correct=answer===item.answer;
     if(!review||correct)study.record({id:attempt(item,review),kind:'lesson',key:key(item),channel:'recognize',correct,
      condition:review?'supported':'independent',selfReported:false});
     onChange();
     for(const option of options.children){
      option.disabled=true;
      if(option.textContent===item.answer)option.dataset.result='correct';
      else if(option===choice)option.dataset.result='incorrect';
     }
     const startsSentence=!before.trim()||/[.!?…]\s*[—–]?\s*$/u.test(before);
     const filled=startsSentence?item.answer[0].toLocaleUpperCase('az')+item.answer.slice(1):item.answer;
     gap.textContent=filled;gap.removeAttribute('aria-label');gap.dataset.filled='true';
     feedback.append(el('strong','',correct?'Correct.':'The intended answer is '+item.answer+'.'),el('p','',item.note));
     const next=button(review&&!correct?'Try again':'Continue','study-cta',()=>render(true));
     panel.append(next);next.focus({preventScroll:true});
    });
    choice.lang='az';options.append(choice);
   }
   if(moveFocus)line.focus({preventScroll:true});
  }
  render();
 }
 return {open};
}
root.SozCloze={items,key,mount};
})(window);
