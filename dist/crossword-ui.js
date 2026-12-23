(function(root){
'use strict';
const wheel=root.SozWordWheel,ui=root.SozWheelUI,puzzles=root.SozCrossword;
const upper=word=>word.toLocaleUpperCase('az');
const {duration}=ui;
function mount({host,model,openWord}){
 const find=selector=>host.querySelector(selector);
 const field=find('.cross-grid'),dial=find('.wheel-dial'),space=find('.wheel-space');
 const time=find('#crossTime'),track=find('.wheel-track div'),count=find('#crossCount');
 const hintButton=find('#crossHint'),hintStatus=find('#crossHintStatus');
 const pauseButton=find('#crossPause'),dialog=find('dialog');
 const live=find('#crossLive'),gloss=find('#crossGloss'),results=find('.cross-end');
 const index=ui.indexFor(model),cells=new Map();
 const {sound,paintSound,tone}=ui.soundController();
 let active=false,board,deck=[],finished=false,remaining=duration,deadline=null,timer,feedback;
 const enabled=()=>active&&!finished&&!document.hidden&&!dialog.hasAttribute('open');
 const controls=ui.bindDial(dial,{begin,preview,submit,shuffle,tick:n=>tone(320+n*55),enabled});

 function preview(word){
  root.clearTimeout(feedback);
  live.textContent=upper(word);live.dataset.state='spelling';
  if(word)gloss.replaceChildren();
 }
 function message(text,error=false){
  live.textContent=text;
  live.dataset.state=error?'error':'success';
  if(error)feedback=root.setTimeout(()=>preview(''),1100);
 }
 function shuffle(){
  board.letters=wheel.rearrange(board.letters);
  controls.arrange(board.letters);
  gloss.replaceChildren();tone(480);
 }
 function renderTime(){
  const seconds=Math.ceil(remaining/1000);
  time.textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
  host.classList.toggle('urgent',seconds<=15);
  track.style.transform='scaleX('+remaining/duration+')';
 }
 function updateClock(){
  if(deadline===null)return;
  remaining=Math.max(0,deadline-root.performance.now());
  renderTime();
  if(!remaining)finish();
 }
 function begin(){
  if(!enabled())return false;
  if(deadline===null){
   deadline=root.performance.now()+remaining;
   timer=root.setInterval(updateClock,100);
  }
  updateClock();
  return !finished;
 }
 function stop(){
  root.clearInterval(timer);deadline=null;
  controls.reset();
 }
 function pause(){
  if(finished||dialog.hasAttribute('open'))return;
  updateClock();
  if(finished)return;
  stop();gloss.replaceChildren();dialog.showModal();
 }
 function hide(){if(active&&deadline!==null)pause();}
 function visibility(){if(document.hidden)hide();}
 function dismiss(){dialog.close();}
 dialog.addEventListener('close',()=>{if(remaining<duration&&enabled())begin();});
 pauseButton.onclick=pause;
 find('#crossResume').onclick=dismiss;
 find('.wheel-dialog-top button').onclick=dismiss;
 find('#crossNew').onclick=()=>{dismiss();deal();};
 find('#crossAgain').onclick=deal;

 hintButton.onclick=()=>{
  if(!begin())return;
  const hint=puzzles.reveal(board);
  if(!hint)return;
  const cell=cells.get(hint.pos);
  cell.textContent=upper(hint.letter);
  cell.classList.add('hinted');
  hintStatus.textContent=cell.textContent+' · Sətir '+cell.style.gridRow+', sütun '+cell.style.gridColumn;
  renderCount();tone(560);
 };

 function renderCount(){
  hintButton.disabled=!puzzles.hasHint(board);
  count.textContent=board.found.size+' / '+board.slots.length;
  field.setAttribute('aria-label','Tapılan sözlər: '+count.textContent);
 }
 function renderBoard(){
  hintStatus.textContent='';
  cells.clear();field.replaceChildren();
  field.style.setProperty('--cols',board.width);
  field.style.setProperty('--rows',board.height);
  for(const slot of board.slots)for(const pos of slot.positions){
   if(cells.has(pos))continue;
   const cell=document.createElement('span');
   cell.className='cross-cell g2-surface';
   cell.style.gridColumn=String(1+pos%board.width);
   cell.style.gridRow=String(1+Math.floor(pos/board.width));
   field.append(cell);cells.set(pos,cell);
  }
  renderCount();
 }
 function fill(slot,missed=false){
  slot.positions.forEach((pos,i)=>{
   const cell=cells.get(pos);
   if(cell.textContent&&!cell.classList.contains('hinted'))return;
   cell.classList.remove('hinted');
   cell.textContent=upper(slot.word[i]);
   cell.style.setProperty('--order',i);
   cell.classList.add(missed?'missed':'solved');
  });
 }
 function submit(word){
  updateClock();
  if(!enabled())return;
  const {error,slot,complete}=puzzles.submit(board,word);
  if(error){message(error,true);tone(190);return;}
  fill(slot);renderCount();
  message(upper(word));ui.showGloss(gloss,model,index,word);
  tone(complete?1040:780,true);
  if(complete)finish();
 }
 function deal(){
  stop();
  // Skip wheels with too few familiar intersections. Bound the work even
  // if a future dictionary update leaves too few playable words.
  let next;
  for(let attempt=0;attempt<32&&!next;attempt++){
   if(!deck.length)deck=wheel.makeDeck(model);
   const seed=deck.pop();
   if(!seed)break;
   if(seed!==board?.seed)next=puzzles.puzzle(seed,index,model);
  }
  if(!next){
   finished=true;host.classList.add('ended');
   results.hidden=false;space.hidden=true;pauseButton.disabled=hintButton.disabled=true;
   find('#crossTitle').textContent='Krossvord alınmadı';
   find('#crossWords').replaceChildren();
   return;
  }
  board=next;remaining=duration;finished=false;
  host.classList.remove('ended');results.hidden=true;
  space.hidden=false;pauseButton.disabled=false;
  gloss.replaceChildren();controls.arrange(board.letters);
  renderBoard();renderTime();
 }
 function finish(){
  if(finished)return;
  finished=true;stop();
  const won=board.found.size===board.slots.length;
  host.classList.add('ended');
  results.hidden=false;space.hidden=true;pauseButton.disabled=hintButton.disabled=true;
  const title=find('#crossTitle'),words=find('#crossWords');
  title.textContent=won?'Hamısını tapdın!':'Vaxt bitdi';
  words.replaceChildren();
  for(const slot of board.slots){
   const hit=board.found.has(slot.word);
   if(!hit)fill(slot,true);
   const button=document.createElement('button');
   button.type='button';
   button.className='wheel-answer g2-surface '+(hit?'solved':'missed');
   button.textContent=slot.word;
   button.setAttribute('aria-label',slot.word+' · '+(hit?'Tapdın':'Tapmadın')+' · Kainatda aç');
   button.onclick=()=>openWord(index.headword(slot.word)?.w||index.forms.get(slot.word).base.w);
   words.append(button);
  }
  title.focus({preventScroll:true});
 }
 function open(){
  active=true;sound.hidden=false;paintSound();
  if(!board)deal();
  else if(!finished&&remaining<duration)pause();
  document.addEventListener('keydown',controls.keydown);
  document.addEventListener('visibilitychange',visibility);
  root.addEventListener('pagehide',hide);
  root.addEventListener('resize',controls.cancelStroke);
 }
 function close(){
  active=false;sound.hidden=true;
  document.removeEventListener('keydown',controls.keydown);
  document.removeEventListener('visibilitychange',visibility);
  root.removeEventListener('pagehide',hide);
  root.removeEventListener('resize',controls.cancelStroke);
  updateClock();stop();gloss.replaceChildren();
  if(dialog.hasAttribute('open'))dismiss();
 }
 return {open,close};
}
root.SozCrosswordUI={mount};
})(window);
