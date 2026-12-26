/* Both games use the same device-local lesson journal as the rest of study.
   Store the result of each attempt, never the learner's draft or a word rating. */
(function(root){
'use strict';
const {sentences,dialogues,printed}=root.SozSentenceGamesData;
const shuffle=root.SozWordWheel.shuffle;
const lessonKeys=[...sentences,...dialogues.flatMap(s=>s.turns)].map(t=>t.key);
const levels=[['short','Qısa'],['daily','Gündəlik'],['long','Uzun'],['advanced','Çətin']];
function prefix(card,answer){
 // Use the best matching reading, including when the learner starts a
 // different valid order before requesting a hint.
 let size=-1,best;
 for(const order of card.orders){
  let i=0;
  while(i<answer.length&&card.parts[answer[i]]===card.parts[order[i]])i++;
  if(i>size){size=i;best=order;}
 }
 return {size,order:best,solved:size===card.parts.length};
}
function scramble(card){
 const order=shuffle(card.orders[0]);
 // Never present a solved puzzle. Rotations are bounded even with a fixed RNG.
 for(let i=0;i<order.length&&prefix(card,order).solved;i++)order.push(order.shift());
 return order;
}
function deal(pool,study,previous,count){
 const day=study.day();
 function rank(turn){
  const row=study.lesson(turn.key);
  if(!row)return 2;
  if(row.due&&row.due<=day)return Object.values(row.evidence).some(e=>e.lastCorrect===false)?0:1;
  return 4;
 }
 const ranked=shuffle(pool).map(card=>{
  const scores=(card.turns||[card]).map(rank);
  const priority=previous.includes(card)?5:Math.min(...scores);
  return {card,priority};
 }).sort((a,b)=>a.priority-b.priority);
 // Start the first visit with a familiar example.
 if(ranked.length&&ranked.every(r=>r.priority===2)){
  const first=ranked.findIndex(r=>r.card===pool[0]);
  ranked.unshift(...ranked.splice(first,1));
 }
 return ranked.slice(0,count).map(r=>r.card);
}
// Work in rows first. A long word in the same row should win over a
// closer centre on the next line. The source keeps its space until drop.
function dropAt(rects,from,x,y){
 if(!rects.length)return {to:0};
 let row=Infinity,nearest=Infinity,index=0;
 rects.forEach((r,i)=>{
  const vertical=Math.max(0,r.top-y,y-r.bottom);
  const horizontal=Math.max(0,r.left-x,x-r.right);
  if(vertical<row||vertical===row&&horizontal<nearest){
   row=vertical;nearest=horizontal;index=i;
  }
 });
 const r=rects[index];
 // Dropping on a neighbour's centre moves into its position in either
 // direction. The near edge is also usable for inserting between tiles.
 const bias=from<0?0:Math.min(9,r.width*.18)*Math.sign(from-index);
 const after=x>=(r.left+r.right)/2+bias;
 const slot=index+Number(after);
 return {index,after,to:slot-Number(from>=0&&slot>from)};
}
function mount({boxes,study,openWord,navigate,record,saveButton,el,button,bar,tabs}){
 const build=boxes.build,chat=boxes.chat;
 const rounds=new Map();
 let level='short',conversation,focus='',chatKey='';
 const conversations=new Map();
 const roundKey=()=>focus||level;
 const englishKey='soz-toxumasi:builder-english';
 let showEnglish=true;
 try{showEnglish=root.localStorage.getItem(englishKey)!=='off';}catch{}
 function englishButton(prompt){
  const toggle=button('',()=>{
   showEnglish=!showEnglish;
   sync();
   try{root.localStorage.setItem(englishKey,showEnglish?'on':'off');}catch{}
  },'builder-english');
  toggle.setAttribute('aria-label','İngiliscə cümlə');
  toggle.setAttribute('aria-controls',prompt.id);
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
  const path=document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  svg.append(path);toggle.append(svg);
  function sync(){
   prompt.hidden=!showEnglish;
   toggle.setAttribute('aria-pressed',String(showEnglish));
   toggle.title=showEnglish?'İngiliscə cümləni gizlət':'İngiliscə cümləni göstər';
   path.setAttribute('d',showEnglish
    ?'M2 12s3.8-6 10-6 10 6 10 6-3.8 6-10 6-10-6-10-6ZM14.6 12a2.6 2.6 0 1 1-5.2 0 2.6 2.6 0 1 1 5.2 0'
    :'M4 4l16 16M9.7 6.2Q10.8 6 12 6c6.2 0 10 6 10 6s-1 1.6-3 3.2M6.3 7.8A17 17 0 0 0 2 12s3.8 6 10 6q2.7 0 5-1.1M10.2 10.2a2.6 2.6 0 0 0 3.6 3.6');
  }
  sync();
  return toggle;
 }
 function steps(marks,current){
  const row=el('div','game-steps');
  row.setAttribute('aria-hidden','true');
  marks.forEach((mark,i)=>row.append(el('i',mark==null?(i===current?'now':''):mark?'right':'wrong')));
  return row;
 }
 function resetView(host){
  if(host.hidden)return;
  host.closest('.study-page').scrollTop=0;
  const title=host.querySelector('.game-row,.game-title');
  if(title){title.tabIndex=-1;title.focus({preventScroll:true});}
 }
 function vocabulary(item){
  const word=item.word;
  const actions=el('div','lesson-links');
  const link=button(word,()=>openWord(word),'game-link');
  const ns='http://www.w3.org/2000/svg',icon=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
  icon.setAttribute('viewBox','0 0 16 16');icon.setAttribute('aria-hidden','true');
  path.setAttribute('d','M3 13 13 3 M4 3h9v9');
  icon.append(path);link.append(icon);
  link.setAttribute('aria-label',word+' · Kainatda aç');
  actions.append(link,saveButton(word));
  for(const related of root.SozLessonLinks.companions(item)){
   const other=button(related,()=>openWord(related),'game-link lesson-related');
   other.setAttribute('aria-label',related+' · Kainatda aç');actions.append(other);
  }
  return actions;
 }
 function recap(host,round,again,retry){
  const {cards,marks}=round,missed=[];
  const summary=el('div','game-summary lesson-recap');
  summary.append(el('h2','game-title','İlk cəhddə '+marks.filter(Boolean).length+' / '+marks.length));
  if(round.hints)summary.append(el('p','game-caption','İpucu ilə · '+round.hints));
  cards.forEach((item,i)=>{
   const turns=item.turns||[item],start=i*turns.length;
   const perfect=turns.every((_,j)=>marks[start+j]);
   if(!perfect)missed.push(item);
   const details=el('details','lesson-note');
   const label=el('summary','',item.title||printed(item,item.orders[0]));
   if(!perfect)details.classList.add('needs-practice');
   details.append(label);
   if(item.turns){
    for(const turn of item.turns){
     for(const line of [turn,turn.choices[0]]){
      details.append(el('p','',line.az),el('p','game-english',line.en,'en'));
     }
    }
    details.append(el('p','',item.ending[0]),el('p','game-english',item.ending[1],'en'));
   }else details.append(el('p','game-english',item.en,'en'),el('p','game-reason',item.why,'en'));
   details.append(vocabulary(item));summary.append(details);
  });
  if(missed.length)summary.append(button('Təkrarla · '+missed.length,()=>retry(missed),'lesson-retry'));
  const targeted=host===build?focus:chatKey;
  if(targeted&&!missed.length)summary.append(button('Yenidən məşq et',()=>retry(round.cards),'lesson-retry'));
  const label=host===build?(targeted?'Bütün cümlələr':'Daha 5 cümlə'):(targeted?'Bütün söhbətlər':'Daha 3 söhbət');
  summary.append(button(label,again,'game-next'));
  host.append(summary);
 }

 // The answer is independent of the shuffled tray. Each tile stays in its
 // original slot, so a quick second tap can never hit a tile that just moved.
 function startBuild(cards){
  const previous=rounds.get(roundKey())?.cards||[];
  cards??=deal(sentences.filter(item=>item.level===level),study,previous,5);
  rounds.set(roundKey(),{cards,marks:cards.map(()=>null),hints:0,index:0,task:null});
  renderBuild();
 }
 function openBuild(id){
  const card=id&&sentences.find(row=>row.key==='build:'+id);
  focus=card?card.key:'';
  if(rounds.has(roundKey()))renderBuild();else startBuild(card?[card]:undefined);
 }
 function renderBuild(){
  const round=rounds.get(roundKey());
  const {cards,index,marks}=round,card=cards[index];
  const chooser=focus?button('← Bütün cümlələr',()=>navigate('build'),'game-link'):tabs('Çətinlik',levels,level,key=>{level=key;openBuild();});
  build.replaceChildren(chooser);
  if(!card){recap(build,round,()=>focus?navigate('build'):startBuild(),startBuild);resetView(build);return;}
  const task=round.task??={tray:scramble(card),answer:[],solved:false,hint:false,failed:false};
  const {answer}=task;
  const head=bar('Cümlə',(index+1)+' / '+cards.length);
  const prompt=el('div','builder-prompt g2-surface');
  prompt.id='builderEnglishPrompt';
  prompt.append(el('p','',card.en,'en'));
  head.insertBefore(steps(marks,index),head.lastChild);
  build.dataset.level=card.level;
  head.append(englishButton(prompt));
  build.append(head,prompt);
  if(task.solved){
   const solution=el('div','builder-solved');
   solution.setAttribute('role','status');
   solution.append(el('strong','game-correct','Düzdür!'),el('h2','game-sentence',printed(card,answer)));
   const other=card.orders.find(order=>printed(card,order)!==printed(card,answer));
   if(other)solution.append(el('p','builder-alternate','Başqa variant · '+printed(card,other)));
   solution.append(el('p','game-reason',card.why,'en'));
   const next=button(index+1===cards.length?'Nəticə':'Növbəti',()=>{
    round.index++;round.task=null;renderBuild();
   },'game-next');
   build.append(solution,next,vocabulary(card));
   resetView(build);
   return;
  }
  const output=el('div','builder-answer'),tray=el('div','builder-tray');
  output.setAttribute('role','group');output.setAttribute('aria-label','Cümlən');
  tray.setAttribute('role','group');tray.setAttribute('aria-label','Sözlər');
  const feedback=el('p','builder-feedback');feedback.setAttribute('role','status');
  const tools=el('div','builder-tools');
  const clear=button('Təmizlə',()=>{answer.length=0;paint();},'builder-clear');
  const hint=button('İpucu',()=>{
   const match=prefix(card,answer);
   if(match.solved)return;
   if(!task.hint){round.hints++;task.hint=true;}
   // Move the next tile into place, leaving the rest of the draft intact.
   // Identical tiles, especially two commas, can trade places. Never take
   // a tile away from the already correct prefix when supplying the next one.
   const expected=card.parts[match.order[match.size]];
   const id=match.order.find(i=>card.parts[i]===expected&&!answer.slice(0,match.size).includes(i));
   const at=answer.indexOf(id);
   if(at>=0)answer.splice(at,1);
   answer.splice(match.size,0,id);
   paint('İpucu · '+(expected===','?'vergül':expected),match.size,id,at<0?bank.get(id).getBoundingClientRect():null);
  },'builder-hint');
  const check=button('Yoxla',()=>{
   if(answer.length!==card.parts.length||task.solved)return;
   const match=prefix(card,answer);
   if(!task.failed||match.solved)record(card.key,match.solved,true,task.hint||task.failed);
   if(marks[index]===null)marks[index]=match.solved;
   if(match.solved){task.solved=true;renderBuild();return;}
   task.failed=true;
   const focus=match.order[match.size];
   paint(card.parts[focus]===','?'Vergülü işarələnmiş yerə gətir.':'“'+card.parts[focus]+'” hissəsini işarələnmiş yerə gətir.',match.size);
  },'game-next');
  for(const [control,d] of [
   [clear,'M3 11a9 9 0 1 1 3 8 M3 4v7h7'],
   [hint,'M10 3 8 9 2 11l6 2 2 6 2-6 6-2-6-2z M19 2v5 M16.5 4.5h5 M19 16v5 M16.5 18.5h5'],
   [check,'M4 12l5 5L20 6']
  ]){
   const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
   svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
   path.setAttribute('d',d);svg.append(path);control.prepend(svg);
  }
  tools.append(clear,hint,check);
  const count=el('span','builder-pieces');
  const caption=el('div','builder-caption');
  caption.append(el('span','','Cümlən'),count);
  const panel=el('div','builder-panel g2-surface');
  panel.append(caption,output);
  const bank=new Map();
  function piece(id,activate){
   const tile=button(card.parts[id],activate,'builder-tile');
   tile.dataset.piece=id;
   if(card.parts[id]===','){
    tile.classList.add('builder-comma');tile.setAttribute('aria-label','Vergül');
   }
   return tile;
  }
  for(const id of task.tray){
   const tile=piece(id,e=>{
    if(answer.includes(id))return;
    place(id,answer.length,tile.getBoundingClientRect());
    if(!e.detail)([...bank.values()].find(b=>!b.disabled)||check).focus({preventScroll:true});
   });
   bank.set(id,tile);tray.append(tile);
  }
  function place(id,to,origin){
   const from=answer.indexOf(id);
   if(from===to||to<0||to>=answer.length+Number(from<0))return;
   if(from>=0)answer.splice(from,1);
   answer.splice(to,0,id);paint('',-1,id,origin);
   if(!origin)output.children[to].focus({preventScroll:true});
  }
  function paint(message='',mark=-1,moved,origin){
   const animate=output.animate&&!root.matchMedia('(prefers-reduced-motion: reduce)').matches;
   const before=new Map();
   if(animate){
    for(const tile of output.querySelectorAll('button'))before.set(Number(tile.dataset.piece),tile.getBoundingClientRect());
    if(origin)before.set(moved,origin);
   }
   output.replaceChildren();
   for(const [id,tile] of bank)tile.disabled=answer.includes(id);
   answer.forEach((id,i)=>{
    const tile=piece(id,e=>{
     answer.splice(i,1);paint();
     if(!e.detail)bank.get(id).focus({preventScroll:true});
    });
    tile.setAttribute('aria-label',(card.parts[id]===','?'Vergül':card.parts[id])+' · sil');
    tile.setAttribute('aria-keyshortcuts','ArrowLeft ArrowRight');
    tile.addEventListener('keydown',e=>{
     if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
     e.preventDefault();place(id,i+(e.key==='ArrowLeft'?-1:1));
    });
    if(i===mark)tile.classList.add('guided');
    output.append(tile);
   });
   clear.disabled=!answer.length;
   check.disabled=answer.length!==card.parts.length;
   hint.disabled=prefix(card,answer).solved;
   count.textContent=answer.length+' / '+card.parts.length;
   panel.classList.toggle('filled',!check.disabled);
   if(!answer.length)output.append(el('span','builder-placeholder','Sözə toxun və ya bura sürüklə'));
   feedback.textContent=message||(!answer.length?'':answer.length===1?'Silmək üçün sözə toxun':'Yerini dəyişmək üçün sözü tutub sürüklə');
   if(animate)answer.forEach((id,i)=>{
    const tile=output.children[i],old=before.get(id);
    if(!old)return;
    const rect=tile.getBoundingClientRect(),dx=old.left-rect.left,dy=old.top-rect.top;
    if(!dx&&!dy)return;
    tile.animate([{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'translate(0,0)'}],
     {duration:id===moved?220:160,easing:'cubic-bezier(.2,.8,.25,1)'});
   });
  }
  build.append(panel,tray,feedback,tools);
  bindMove(output,tray,panel,place);
  paint();resetView(build);
 }
 function bindMove(area,tray,panel,place){
  const page=area.closest('.study-page');
  let contact=null,skip=null;
  function lift(c){
   if(contact!==c||c.ghost||!c.tile.isConnected)return;
   // Reordering immediately after a tap should use the settled tile positions.
   for(const tile of area.querySelectorAll('button'))tile.getAnimations?.().forEach(a=>a.finish());
   const rect=c.tile.getBoundingClientRect();
   c.ghost=el('span','builder-tile builder-lift g2-surface',c.tile.textContent);
   c.ghost.setAttribute('aria-hidden','true');
   Object.assign(c.ghost.style,{width:rect.width+'px',height:rect.height+'px',top:rect.top+'px',left:rect.left+'px'});
   build.append(c.ghost);
   c.tile.classList.add('lifting');
   c.targets=Array.from(area.querySelectorAll('button'));
   c.from=c.targets.indexOf(c.tile);
   c.scroll=page.scrollTop;
   c.rects=c.targets.map(t=>t.getBoundingClientRect());
   c.bounds=panel.getBoundingClientRect();
   c.viewport=page.getBoundingClientRect();
   c.reach=page.scrollHeight-page.clientHeight;
   c.y=c.startY;c.x=c.startX;
   track(c);
  }
  function track(c){
   const {x,y,bounds}=c;
   const offset=page.scrollTop-c.scroll;
   c.ghost.style.transform='translate3d('+(x-c.startX)+'px,'+(y-c.startY-(c.touch?30:6))+'px,0)';
   const over=x>=bounds.left-10&&x<=bounds.right+10&&y+offset>=bounds.top-12&&y+offset<=bounds.bottom+12;
   const hit=over?dropAt(c.rects,c.from,x,y+offset):null;
   c.to=hit?.to;
   const mark=hit&&c.to!==c.from?c.targets[hit.index]:null;
   if(mark!==c.mark||hit?.after!==c.after){
    c.mark?.classList.remove('insert-before','insert-after');
    if(mark)mark.classList.add(hit.after?'insert-after':'insert-before');
    c.mark=mark;c.after=hit?.after;
   }
   panel.classList.toggle('receiving',over);
   // A tall exercise can extend beyond a short screen. Scroll the study
   // container at its edges while leaving the lifted word under the finger.
   const up=y<c.viewport.top+90&&page.scrollTop>0&&bounds.top-offset<90;
   const down=y>c.viewport.bottom-44&&page.scrollTop<c.reach&&bounds.bottom-offset>c.viewport.bottom;
   if((up||down)&&!c.frame)c.frame=root.requestAnimationFrame(()=>{
    c.frame=null;
    if(contact!==c||!area.isConnected||build.hidden)return;
    page.scrollTop+=up?-7:7;
    track(c);
   });
  }
  function start(e){
   if(contact||e.isPrimary===false||e.button!==0)return;
   skip=null;
   const tile=e.target.closest('button');
   if(!tile||tile.disabled)return;
   const c=contact={tile,id:e.pointerId,startX:e.clientX,startY:e.clientY,touch:e.pointerType==='touch'};
   tile.setPointerCapture(e.pointerId);
   c.timer=root.setTimeout(()=>lift(c),210);
  }
  function update(e){
   const c=contact;if(!c||c.id!==e.pointerId)return;
   if(!c.ghost&&Math.hypot(e.clientX-c.startX,e.clientY-c.startY)<8)return;
   lift(c);
   if(!c.ghost)return;
   c.x=e.clientX;c.y=e.clientY;track(c);
  }
  function end(e){
   const c=contact;if(!c||c.id!==e.pointerId)return;
   const drop=e.type==='pointerup';
   if(drop)update(e);
   contact=null;root.clearTimeout(c.timer);
   if(!c.ghost)return;
   skip=c.tile;
   const origin=c.ghost.getBoundingClientRect();
   c.ghost.remove();
   c.tile.classList.remove('lifting');
   c.mark?.classList.remove('insert-before','insert-after');
   panel.classList.remove('receiving');
   if(drop&&c.to!=null&&c.to!==c.from){
    const finish=()=>{
     if(c.tile.isConnected&&!c.tile.disabled&&c.targets.every((t,i)=>t===area.children[i])){
      place(Number(c.tile.dataset.piece),c.to,origin);
     }
    };
    // Keep the captured button alive through touchend on iOS.
    if(c.touch)root.requestAnimationFrame(finish);else finish();
   }
  }
  for(const zone of [area,tray]){
   zone.addEventListener('pointerdown',start);
   zone.addEventListener('pointermove',update);
   for(const name of ['pointerup','pointercancel','lostpointercapture'])zone.addEventListener(name,end);
   zone.addEventListener('contextmenu',e=>{if(e.target.closest('button'))e.preventDefault();});
   zone.addEventListener('touchmove',e=>{if(contact?.ghost&&e.cancelable)e.preventDefault();},{passive:false});
   zone.addEventListener('click',e=>{
    if(skip&&e.detail&&skip===e.target.closest('button')){e.preventDefault();e.stopImmediatePropagation();}
    skip=null;
   },true);
   zone.addEventListener('keydown',e=>{
    if(contact&&e.key==='Escape')end({pointerId:contact.id});
   });
  }
 }
 function startChat(cards){
  cards??=deal(dialogues,study,conversation?.cards||[],3);
  conversation={cards,marks:cards.flatMap(scene=>scene.turns.map(()=>null)),hints:0,index:0,task:null};
  conversations.set(chatKey,conversation);
  renderChat();
 }
 function openChat(id){
  const scene=id&&dialogues.find(row=>row.id===id);
  chatKey=scene?scene.id:'';
  conversation=conversations.get(chatKey);
  if(conversation)renderChat();else startChat(scene?[scene]:undefined);
 }
 function bubble(az,en,mine=false){
  const box=el('div','chat-bubble g2-surface'+(mine?' outgoing':''));
  box.append(el('p','',az));
  if(en)box.append(el('p','chat-en',en,'en'));
  return box;
 }
 function renderChat(){
  const {cards,marks,index}=conversation;
  const number=Math.floor(index/2),part=index%2,scene=cards[number];
  chat.replaceChildren();
  if(chatKey)chat.append(button('← Bütün söhbətlər',()=>navigate('chat'),'game-link'));
  if(!scene){recap(chat,conversation,()=>chatKey?navigate('chat'):startChat(),startChat);resetView(chat);return;}
  const turn=scene.turns[part];
  const task=conversation.task??={options:shuffle(turn.choices),tried:new Set(),show:false,solved:false,last:null};
  const header=bar(scene.title,'Cavab '+(index+1)+' / '+marks.length);
  const thread=el('div','chat-thread');
  if(part&&!task.solved)thread.append(bubble(scene.turns[0].choices[0].az,'',true));
  thread.append(el('span','chat-person',scene.person));
  const incoming=bubble(turn.az,task.show||task.solved?turn.en:'');
  thread.append(incoming);
  chat.append(header,steps(marks,index),thread);
  if(task.solved){
   const reply=turn.choices[0];
   thread.append(bubble(reply.az,reply.en,true));
   if(part)thread.append(bubble(...scene.ending));
   const feedback=el('div','chat-feedback');
   feedback.setAttribute('role','status');
   feedback.append(el('strong','game-correct','Düzdür!'),el('p','game-reason',reply.reason,'en'));
   const label=index===marks.length-1?'Nəticə':part?'Növbəti söhbət':'Davam et';
   chat.append(feedback,button(label,()=>{
    conversation.index++;conversation.task=null;renderChat();
   },'game-next'));
   if(part)chat.append(vocabulary(scene));
   resetView(chat);return;
  }
  const help=button(task.show?'Gizlət':'Tərcümə',()=>{
   if(!task.helped){conversation.hints++;task.helped=true;}
   task.show=!task.show;
   renderChat();
  },'chat-translate');
  help.setAttribute('aria-expanded',String(task.show));incoming.append(help);
  const goal=el('p','chat-goal',turn.goal,'en');
  const options=el('div','chat-options');
  const feedback=el('div','chat-feedback');feedback.setAttribute('role','status');
  for(const reply of task.options){
   const tile=button(reply.az,()=>{
    if(task.solved||task.tried.has(reply)||task!==conversation.task)return;
    const correct=reply===turn.choices[0];
    record(turn.key,correct,false,Boolean(task.helped||task.tried.size));
    if(marks[index]===null)marks[index]=correct;
    task.last=reply;task.tried.add(reply);task.solved=correct;
    renderChat();
   },'chat-reply');
   tile.disabled=task.tried.has(reply);options.append(tile);
  }
  if(task.last){
   feedback.append(el('strong','game-incorrect',task.last.en,'en'),el('p','game-reason',task.last.reason,'en'));
  }
  chat.append(goal,options,feedback);
  resetView(chat);
 }
 return {build:openBuild,chat:openChat};
}
root.SozSentenceGames={mount,lessonKeys,printed,prefix,scramble,deal,dropAt};
})(globalThis);
