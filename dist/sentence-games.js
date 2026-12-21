/* Both games use the same device-local lesson journal as the rest of study.
   Store the result of each attempt, never the learner's draft or a word rating. */
(function(root){
'use strict';
const {sentences,dialogues}=root.SozSentenceGamesData;
const shuffle=root.SozWordWheel.shuffle;
const lessonKeys=[...sentences,...dialogues.flatMap(s=>s.turns)].map(t=>t.key);
const levels=[['short','Qısa'],['daily','Gündəlik'],['long','Uzun']];
const capitalize=s=>s[0].toLocaleUpperCase('az')+s.slice(1);
const printed=(card,order)=>capitalize(order.map(i=>card.parts[i]).join(' '))+card.end;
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
function mount({boxes,study,openWord,record,saveButton,el,button,bar,tabs}){
 const build=boxes.build,chat=boxes.chat;
 const rounds=new Map();
 let level='short',conversation;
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
 function vocabulary(word){
  const actions=el('div','lesson-links');
  const link=button(word,()=>openWord(word),'game-link');
  const ns='http://www.w3.org/2000/svg',icon=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
  icon.setAttribute('viewBox','0 0 16 16');icon.setAttribute('aria-hidden','true');
  path.setAttribute('d','M3 13 13 3 M4 3h9v9');
  icon.append(path);link.append(icon);
  link.setAttribute('aria-label',word+' · Kainatda aç');
  actions.append(link,saveButton(word));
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
   details.append(vocabulary(item.word));summary.append(details);
  });
  if(missed.length)summary.append(button('Təkrarla · '+missed.length,()=>retry(missed),'lesson-retry'));
  summary.append(button(host===build?'Daha 5 cümlə':'Daha 3 söhbət',again,'game-next'));
  host.append(summary);
 }

 // The answer is independent of the shuffled tray. Each tile stays in its
 // original slot, so a quick second tap can never hit a tile that just moved.
 function startBuild(cards){
  const previous=rounds.get(level)?.cards||[];
  cards??=deal(sentences.filter(item=>item.level===level),study,previous,5);
  rounds.set(level,{cards,marks:cards.map(()=>null),hints:0,index:0,task:null});
  renderBuild();
 }
 function openBuild(){
  if(rounds.has(level))renderBuild();else startBuild();
 }
 function renderBuild(){
  const round=rounds.get(level);
  const {cards,index,marks}=round,card=cards[index];
  const chooser=tabs('Çətinlik',levels,level,key=>{level=key;openBuild();});
  build.replaceChildren(chooser);
  if(!card){recap(build,round,()=>startBuild(),startBuild);resetView(build);return;}
  const task=round.task??={tray:scramble(card),answer:[],solved:false,hint:false,failed:false};
  const {answer}=task;
  const head=bar('Cümlə',(index+1)+' / '+cards.length);
  const prompt=el('div','builder-prompt g2-surface');
  prompt.append(el('p','',card.en,'en'));
  build.append(head,steps(marks,index),prompt);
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
   build.append(solution,next,vocabulary(card.word));
   resetView(build);
   return;
  }
  const output=el('div','builder-answer g2-surface'),tray=el('div','builder-tray');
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
   const id=match.order[match.size],at=answer.indexOf(id);
   if(at>=0)answer.splice(at,1);
   answer.splice(match.size,0,id);
   paint('İpucu · '+card.parts[id],match.size);
  },'builder-hint');
  const check=button('Yoxla',()=>{
   if(answer.length!==card.parts.length||task.solved)return;
   const match=prefix(card,answer);
   if(!task.failed||match.solved)record(card.key,match.solved,true,task.hint||task.failed);
   if(marks[index]===null)marks[index]=match.solved;
   if(match.solved){task.solved=true;renderBuild();return;}
   task.failed=true;
   const focus=match.order[match.size];
   paint('“'+card.parts[focus]+'” hissəsini işarələnmiş yerə gətir.',match.size);
  },'game-next');
  tools.append(clear,hint,check);
  const bank=new Map();
  for(const id of task.tray){
   const tile=button(card.parts[id],()=>{
    if(answer.includes(id))return;
    answer.push(id);paint();
    const next=[...bank.values()].find(b=>!b.disabled)||check;
    next.focus({preventScroll:true});
   },'builder-tile');
   bank.set(id,tile);tray.append(tile);
  }
  function move(from,to){
   if(from===to||from<0||to<0||to>=answer.length)return;
   answer.splice(to,0,answer.splice(from,1)[0]);paint();
   output.children[to].focus({preventScroll:true});
  }
  function paint(message='',mark=-1){
   output.replaceChildren();
   for(const [id,tile] of bank)tile.disabled=answer.includes(id);
   answer.forEach((id,i)=>{
    const tile=button(card.parts[id],()=>{
     answer.splice(i,1);paint();bank.get(id).focus({preventScroll:true});
    },'builder-tile');
    tile.setAttribute('aria-label',card.parts[id]+' · sil');
    tile.addEventListener('keydown',e=>{
     if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
     e.preventDefault();move(i,i+(e.key==='ArrowLeft'?-1:1));
    });
    if(i===mark)tile.classList.add('guided');
    output.append(tile);
   });
   clear.disabled=!answer.length;
   check.disabled=answer.length!==card.parts.length;
   hint.disabled=prefix(card,answer).solved;
   if(!answer.length)output.append(el('span','builder-placeholder','Sözlərə toxunaraq cümləni qur'));
   feedback.textContent=message||(!answer.length?'':answer.length===1?'Silmək üçün sözə toxun':'Sıranı dəyişmək üçün sözü sürüşdür');
  }
  bindMove(output,move);
  build.append(output,tray,feedback,tools);
  paint();resetView(build);
 }
 function bindMove(area,move){
  let contact=null,skip=false;
  area.addEventListener('pointerdown',e=>{
   if(contact||e.isPrimary===false||e.button!==0)return;
   skip=false;
   const tile=e.target.closest('button');if(!tile)return;
   const tiles=Array.from(area.children),from=tiles.indexOf(tile);
   contact={tile,tiles,from,to:from,id:e.pointerId,x:e.clientX,y:e.clientY,
    rects:tiles.map(t=>t.getBoundingClientRect())};
   tile.setPointerCapture(e.pointerId);
  });
  function locate(e){
   const c=contact,dx=e.clientX-c.x,dy=e.clientY-c.y;
   if(!c.drag&&Math.hypot(dx,dy)<7)return;
   c.drag=true;
   c.tile.classList.add('dragging');
   c.tile.style.transform='translate('+dx+'px,'+dy+'px)';
   let best=Infinity;
   c.rects.forEach((rect,i)=>{
    const distance=Math.hypot(e.clientX-rect.left-rect.width/2,e.clientY-rect.top-rect.height/2);
    if(distance<best){best=distance;c.to=i;}
   });
   c.tiles.forEach((t,i)=>t.classList.toggle('drop-here',i===c.to&&i!==c.from));
  }
  area.addEventListener('pointermove',e=>{if(contact?.id===e.pointerId)locate(e);});
  // Consume tile drags so a fast swipe isn't treated as a page fling
  // whose momentum has to be stopped by the next tap.
  area.addEventListener('touchmove',e=>{
   if(contact?.drag&&e.cancelable)e.preventDefault();
  },{passive:false});
  function end(e){
   const c=contact;if(!c||c.id!==e.pointerId)return;
   if(e.type==='pointerup')locate(e);
   contact=null;
   c.tile.style.transform='';
   c.tiles.forEach(t=>t.classList.remove('dragging','drop-here'));
   if(c.drag){
    skip=true;
    if(e.type==='pointerup'&&c.from!==c.to){
     // Keep the touched element alive through touchend. Removing it in
     // pointerup can swallow the next tap on a different control.
     const finish=()=>{if(c.tile.parentNode===area&&area.isConnected)move(c.from,c.to);};
     if(e.pointerType==='touch')root.requestAnimationFrame(finish);else finish();
    }
   }
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])area.addEventListener(event,end);
  area.addEventListener('click',e=>{
   if(skip&&e.detail){e.preventDefault();e.stopImmediatePropagation();}
   skip=false;
  },true);
 }

 function startChat(cards){
  cards??=deal(dialogues,study,conversation?.cards||[],3);
  conversation={cards,marks:cards.flatMap(scene=>scene.turns.map(()=>null)),hints:0,index:0,task:null};
  renderChat();
 }
 function openChat(){
  if(conversation)renderChat();else startChat();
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
  if(!scene){recap(chat,conversation,()=>startChat(),startChat);resetView(chat);return;}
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
   if(part)chat.append(vocabulary(scene.word));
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
root.SozSentenceGames={mount,lessonKeys,printed,prefix,scramble,deal};
})(globalThis);
