(function(root){
'use strict';
const game=root.SozWordWheel;
const upper=word=>word.toLocaleUpperCase('az');
const duration=120000;
const scoresKey='soz-toxumasi:wheel-scores';
const muteKey='soz-toxumasi:wheel-muted';

function make(tag,cls,text){
 const item=document.createElement(tag);
 if(cls)item.className=cls;
 if(text!==undefined)item.textContent=text;
 return item;
}

function button(label,action,cls=''){
 const control=make('button',cls,label);
 control.type='button';
 control.addEventListener('click',action);
 return control;
}

// The same normalized coordinates drive hit testing, the trail, and the
// letter centres. The dial is square and its bounds are read once per stroke.
function bindDial(dial,{begin,preview,submit,shuffle,tick,enabled}){
 const carving=dial.querySelector('.wheel-carving');
 for(let i=0;i<8;i++){
  const petal=document.createElementNS('http://www.w3.org/2000/svg','use');
  petal.setAttribute('href','#'+dial.querySelector('defs g').id);
  petal.setAttribute('transform','rotate('+(i*45+22.5)+' 200 200)');
  carving.append(petal);
 }
 const middle=dial.querySelector('.wheel-middle');
 const trail=dial.querySelector('polyline'),tip=dial.querySelector('line');
 const path=[];
 let letters=[],contact=null,typing=false;
 const keys=game.centers.map(({x,y},index)=>{
  const key=button('',event=>{
   // Assistive technology and keyboard activation have no pointer sequence.
   if(event.detail===0&&!contact&&enabled())tap(index);
  },'wheel-letter is-circle');
  key.style.left=x/4+'%';key.style.top=y/4+'%';
  dial.append(key);
  return key;
 });

 function paint(point){
  const last=path.at(-1),confirm=path.length>0&&!contact;
  keys.forEach((key,i)=>{
   key.classList.toggle('selected',path.includes(i));
   key.classList.toggle('current',i===last);
   key.setAttribute('aria-pressed',String(path.includes(i)));
  });
  trail.setAttribute('points',path.map(i=>game.centers[i].x+','+game.centers[i].y).join(' '));
  middle.firstElementChild.toggleAttribute('hidden',confirm);
  middle.lastElementChild.toggleAttribute('hidden',!confirm);
  middle.setAttribute('aria-label',confirm?'Sözü yoxla':'Hərfləri qarışdır');
  middle.classList.toggle('confirm',confirm);
  middle.classList.toggle('tracing',Boolean(contact)&&path.length>1);
  tip.toggleAttribute('hidden',!point);
  if(point){
   tip.setAttribute('x1',game.centers[last].x);tip.setAttribute('y1',game.centers[last].y);
   moveTip(point);
  }
  preview(game.spelling(letters,path));
 }
 function moveTip(point){
  tip.setAttribute('x2',point.x);tip.setAttribute('y2',point.y);
 }
 function release(){
  const id=contact?.id;
  contact=null;
  if(id!==undefined&&dial.hasPointerCapture?.(id))dial.releasePointerCapture(id);
 }
 function reset(){
  release();path.length=0;typing=false;paint();
 }
 function commit(){
  if(!path.length)return;
  const word=game.spelling(letters,path);
  reset();submit(word);
 }
 function tap(index){
  if(!begin())return;
  if(index===path.at(-1))path.pop();
  else game.step(path,index);
  paint();tick(path.length);
 }
 function position(event,rect){
  return {x:400*(event.clientX-rect.left)/rect.width,y:400*(event.clientY-rect.top)/rect.height};
 }
 dial.addEventListener('pointerdown',event=>{
  if(contact||event.isPrimary===false||event.button!==0||!enabled())return;
  const rect=dial.getBoundingClientRect(),point=position(event,rect),index=game.hit(point);
  if(index<0)return;
  event.preventDefault();
  if(!begin())return;
  typing=false;
  if(path.includes(index)&&index!==path.at(-1)&&index!==path.at(-2))return;
  contact={id:event.pointerId,rect,point,start:index,same:path.at(-1)===index,drag:false};
  dial.setPointerCapture(event.pointerId);
  game.step(path,index);
  paint(point);tick(path.length);
 });
 function move(event){
  if(event.pointerId!==contact?.id)return;
  const previous=path.join();
  function follow(sample){
   const point=position(sample,contact.rect);
   game.trace(path,contact.point,point);
   if(path.at(-1)!==contact.start)contact.drag=true;
   contact.point=point;
  }
  for(const sample of event.getCoalescedEvents?.()||[])follow(sample);
  follow(event);
  if(previous!==path.join()){paint(contact.point);tick(path.length);}
  else moveTip(contact.point);
 }
 dial.addEventListener('pointermove',move);
 dial.addEventListener('pointerup',event=>{
  if(event.pointerId!==contact?.id)return;
  move(event);
  const {point,start,same,drag}=contact;
  const end=game.hit(point,46);
  release();
  // Allow a slightly off-centre lift on a new tile, but never undo on a
  // glancing lift. Undo has its own smaller hit area in trace().
  if(end>=0&&!path.includes(end))game.step(path,end);
  if(drag||end!==start){commit();return;}
  if(same)path.pop();
  paint();
 });
 for(const name of ['pointercancel','lostpointercapture']){
  dial.addEventListener(name,event=>{if(event.pointerId===contact?.id)reset();});
 }
 dial.addEventListener('contextmenu',event=>event.preventDefault());
 middle.addEventListener('click',()=>{
  if(contact||!enabled())return;
  if(path.length)commit();
  else shuffle();
 });
 function keydown(event){
  if(contact||!enabled()||event.ctrlKey||event.metaKey||event.altKey||event.isComposing)return;
  if(event.key==='Tab')typing=false;
  if(event.key==='Enter'&&!typing&&event.target.closest?.('button'))return;
  if(event.key==='Enter'&&path.length)commit();
  else if(event.key==='Backspace'&&path.length){path.pop();paint();}
  else if(event.key==='Escape'&&path.length)reset();
  else if(event.key.length===1&&event.key!==' '){
   const index=letters.findIndex((letter,i)=>letter===event.key.toLocaleLowerCase('az')&&!path.includes(i));
   if(index<0||event.repeat)return;
   typing=true;tap(index);
  }else return;
  event.preventDefault();
 }
 function arrange(next){
  letters=next;
  keys.forEach((key,index)=>{
   key.textContent=upper(next[index]);
   key.setAttribute('aria-label',key.textContent+' · '+(index+1));
  });
  reset();
 }
 return {reset,arrange,keydown,cancelStroke(){if(contact)reset();}};
}

// Both games use one dictionary index and the same dial geometry. Clone the
// empty dial before app.js registers its stationary touch controls.
const otherDial=document.querySelector('#studyWheel .wheel-dial').cloneNode(true);
otherDial.querySelector('defs g').id='crosswordPetal';
document.querySelector('#studyCrossword .wheel-space').append(otherDial);
const indices=new WeakMap();
function indexFor(model){
 if(!indices.has(model))indices.set(model,game.answerIndex(model));
 return indices.get(model);
}

function soundController(){
 const sound=button('',toggleSound,'page-bar-button wheel-sound');
 document.getElementById('studyHeaderActions').prepend(sound);
 let muted=false,audio=null;
 function paintSound(){
  try{muted=root.localStorage.getItem(muteKey)==='1';}catch{}
  sound.setAttribute('aria-label',muted?'Səsi aç':'Səsi söndür');
  sound.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 4 5 9H2v6h3l6 5z"/><path d="'+
   (muted?'M16 9l6 6m0-6-6 6':'M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14')+'"/></svg>';
 }
 function tone(hz,long=false){
  const Context=root.AudioContext||root.webkitAudioContext;
  if(muted||!Context)return;
  try {
   audio??=new Context();
   if(audio.state==='suspended')audio.resume().catch(()=>{});
   const source=audio.createOscillator(),volume=audio.createGain(),now=audio.currentTime;
   const end=now+(long ? 0.24 : 0.08);
   source.frequency.value=hz;
   volume.gain.setValueAtTime(0,now);
   volume.gain.linearRampToValueAtTime(.055,now+.008);
   volume.gain.exponentialRampToValueAtTime(.0001,end);
   source.connect(volume);volume.connect(audio.destination);source.start();source.stop(end);
  }catch{ /* Audio is optional on mobile browsers. */ }
 }
 function toggleSound(){
  muted=!muted;tone(660);
  try{root.localStorage.setItem(muteKey,muted?'1':'0');}catch{}
  paintSound();
 }
 return {sound,paintSound,tone};
}

function showGloss(gloss,model,answers,word){
  const node=answers.headword(word),form=answers.forms.get(word);
  const line=make('p'),translation=make('span');
  const name=make('strong','',word);
  translation.lang='en';
  line.append(name,' · ',translation);
  gloss.replaceChildren(line);
  function render(){
   const headword=node?game.shortMeaning(node):'';
   const inflection=form?.en.replace(/ \(as object\)$/u,'')||'';
   const english=inflection&&headword
    ? [...new Set([...inflection.split(', '),...headword.split(', ')])].slice(0,3).join(', ')
    : inflection||headword;
   translation.textContent=english||'…';
   return Boolean(english);
  }
  render();
  if(!node||model.textLoaded())return;
  // A word may be found before the dictionary finishes its initial load.
  // Update only the line created for this word, even if another one scores first.
  const request=root.navigator.onLine===false?model.ensureText():model.ensureCardSenses(node);
  if(request===true){render();return;}
  function complete(){
   if(line.parentNode!==gloss||render())return;
   translation.lang='az';
   translation.textContent='İzah yüklənmədi';
  }
  Promise.resolve(request).catch(()=>{
   if(line.parentNode===gloss)return model.ensureText();
  }).then(complete,complete);
 }

function mount({host,model,openWord,navigate,games}){
 const find=selector=>host.querySelector(selector);
 const answers=indexFor(model);
 const dial=find('.wheel-dial'),play=find('.wheel-play'),results=find('.wheel-results');
 const time=find('#wheelTime'),track=find('.wheel-track div'),live=find('#wheelLive');
 const found=find('#wheelFound'),bonus=find('.wheel-bonus');
 const gloss=find('#wheelGloss'),scoreEffects=find('#wheelScoreEffects');
 const dialog=find('dialog'),body=find('.wheel-dialog-body');
 const {sound,paintSound,tone}=soundController();
 let active=false,round,deck=[],started=false,finished=false,remaining=duration,deadline=null,timer=0,feedback=0;
 let scores=[],entry=null;
 try {
  const saved=JSON.parse(root.localStorage.getItem(scoresKey)||'[]');
  if(Array.isArray(saved))scores=saved.filter(row=>Number.isFinite(row?.score)&&typeof row.name==='string').slice(0,10);
 }catch{}
 const controls=bindDial(dial,{begin,preview,submit,shuffle,tick:count=>tone(320+count*55),
  enabled:()=>active&&!finished&&!dialog.hasAttribute('open')});
 function preview(word){
  root.clearTimeout(feedback);
  live.dataset.state=word?'spelling':'ready';
  live.textContent=word?upper(word):'Hərfləri birləşdir';
 }
 function message(text,state,announcement){
  root.clearTimeout(feedback);
  live.dataset.state=state;live.textContent=text;
  if(announcement)live.append(make('span','sr-only',announcement));
  feedback=root.setTimeout(()=>preview(''),1200);
 }
 function popPoints(points){
  const effect=make('div','wheel-score-effect');
  effect.classList.toggle('wheel-score-bonus',points===16);
  const badge=make('div','wheel-score-badge g2-surface');
  badge.append(make('strong','','+'+points),make('span','','xal'));
  effect.append(badge);
  scoreEffects.replaceChildren(effect);
  const timeout=root.setTimeout(()=>effect.remove(),1350);
  effect.addEventListener('animationend',()=>{
   root.clearTimeout(timeout);
   effect.remove();
  },{once:true});
 }
 function renderTime(){
  const seconds=Math.ceil(remaining/1000);
  time.textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
  play.classList.toggle('urgent',seconds<=15);
  track.style.transform='scaleX('+remaining/duration+')';
 }
 function updateClock(){
  if(deadline===null)return;
  remaining=Math.max(0,deadline-root.performance.now());
  renderTime();
  if(remaining===0)finish();
 }
 function begin(){
  if(finished)return false;
  if(deadline===null){
   started=true;
   deadline=root.performance.now()+remaining;
   timer=root.setInterval(updateClock,100);
   find('#wheelPause').disabled=false;
   if(!round.found.size)found.textContent='Ən azı '+game.minWordLength+' hərfdən söz düzəlt.';
  }
  updateClock();
  return !finished;
 }
 function stopClock(){
  root.clearInterval(timer);deadline=null;
 }
 function pause(){
  updateClock();
  stopClock();controls.reset();
 }
 function renderScore(){
  const total=round.found.size,target=round.clue;
  find('#wheelPoints').textContent=round.score;
  find('#wheelRecord').textContent=Math.max(scores[0]?.score||0,round.score);
  find('#wheelCount').textContent=total+' / '+round.words.size;
  bonus.classList.toggle('unlocked',!target||total>=5);
  [...bonus.querySelectorAll('i')].forEach((dot,i)=>dot.classList.toggle('filled',i<total));
  find('#wheelHint').textContent=!target?'Bonus · '+round.bonus+' xal':total>=5?
   upper(target[0])+' _ _ _ _ _ _ '+upper(target.at(-1)):(5-total)+' söz tap, ipucu al';
 }
 function submit(word){
  updateClock();if(finished)return;
  const {points,error}=game.scoreWord(round,word);
  if(error){message(error,'error');tone(190);return;}
  if(round.found.size===1)found.replaceChildren();
  found.prepend(make('span','wheel-chip g2-surface',upper(word)));
  found.scrollTop=0;
  renderScore();
  message(upper(word),'success',' · '+points+' xal');
  popPoints(points);
  showGloss(gloss,model,answers,word);
  tone(points===16?1050:780,true);
  if(round.found.size===round.words.size)finish();
 }
 function shuffle(){
  round.letters=game.rearrange(round.letters);
  controls.arrange(round.letters);tone(480);
  if(!root.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
   dial.querySelector('.wheel-middle svg').animate?.([{transform:'rotate(-180deg)'},{transform:'rotate(0)'}],{duration:230});
  }
 }
 function deal(){
  if(!deck.length){
   deck=game.makeDeck(model);
   if(deck.at(-1)===round?.seed)deck.unshift(deck.pop());
  }
  round=game.deal(deck.pop(),answers);
  remaining=duration;started=false;finished=false;entry=null;
  play.hidden=false;results.hidden=true;find('#wheelPause').disabled=true;
  gloss.replaceChildren();scoreEffects.replaceChildren();
  found.textContent='İlk hərfi seçəndə vaxt başlayır.';
  controls.arrange(round.letters);renderScore();renderTime();
  host.closest('.study-page').scrollTop=0;
 }
 function showPanel(title,...elements){
  if(!finished){
   pause();
   if(finished)return;
  }
  find('#wheelDialogTitle').textContent=title;
  body.replaceChildren(...elements);
  dialog.showModal();
 }
 function dismiss(){
  dialog.close();
 }
 function resume(){
  if(active&&!finished&&started&&!document.hidden&&!dialog.hasAttribute('open'))begin();
 }
 dialog.addEventListener('close',resume);
 find('.wheel-dialog-top button').onclick=dismiss;
 function showPause(){
  if(finished||dialog.hasAttribute('open'))return;
  showPanel('Fasilə',make('p','',time.textContent+' · '+round.score+' xal'),
   button('Davam et',dismiss,'wheel-main g2-surface'),button('Oyunu bitir',finish,'g2-surface'));
 }
 find('#wheelPause').onclick=showPause;
 find('#wheelRules').onclick=()=>{
  const rules=make('ul','wheel-rules'),data=root.SozWheelData;
  const totals=make('p','',(data.familiar.length+data.extended.length).toLocaleString('az')+
   ' hərf dəsti · '+data.wordCount.toLocaleString('az')+' söz');
  for(const line of [
   '2 dəqiqəyə mümkün qədər çox söz tap. Hər söz ən azı '+game.minWordLength+' hərfdən ibarət olmalıdır.',
   'Lüğət sözləri və “kimin”, “kimə” kimi əvəzlik formaları sayılır.',
   'İsimlərin hal formaları, qısaltmalar və işarələr xal vermir.',
   'Barmağını hərflərin üzərində sürüşdür. Sözü yoxlamaq üçün barmağını qaldır.',
   'Hər dairədən bir dəfə keç. Səhv etsən, əvvəlki hərfə qayıt.',
   'Hərflərə bir-bir toxunub ortadakı işarə ilə sözü yoxlaya bilərsən.',
   'Hər hərfə 1 xal verilir. Hər 8 hərfli söz 16 xal qazandırır. 5 söz tapanda ipucu açılır.'
  ])rules.append(make('li','',line));
  showPanel('Qaydalar',totals,rules,button('Bağla',dismiss,'wheel-main g2-surface'));
 };
 find('#wheelFinish').onclick=()=>showPanel('Oyunu bitirək?',
  button('Davam et',dismiss,'wheel-main g2-surface'),button('Nəticəni göstər',finish,'g2-surface'));

 function storeScores(){
  try{root.localStorage.setItem(scoresKey,JSON.stringify(scores));return true;}catch{return false;}
 }
 function ranking(){
  const list=make('ol','wheel-scores');
  scores.forEach(row=>{
   const li=make('li',row===entry?'wheel-latest':'');
   li.append(make('span','',row.name||'Mən'),make('strong','',row.score+' xal'));
   list.append(li);
  });
  const items=[make('p','',scores.length?'Bu cihazdakı ən yaxşı nəticələr':'Hələ nəticə yoxdur.')];
  if(entry&&scores.includes(entry)){
   const form=make('form','wheel-name'),field=make('input','g2-surface');
   field.type='text';field.maxLength=20;field.value=entry.name;
   field.placeholder='Adın';field.setAttribute('aria-label','Adın');
   const save=make('button','wheel-main g2-surface','Yadda saxla');save.type='submit';
   form.append(field,save);items.push(form);
   form.addEventListener('submit',event=>{
    event.preventDefault();
    entry.name=field.value.trim().slice(0,20);
    list.querySelector('.wheel-latest span').textContent=entry.name||'Mən';
    save.textContent=storeScores()?'Saxlanıldı':'Yalnız bu dəfə';
   });
  }
  items.push(list);
  showPanel('Reytinq',...items);
 }
 find('#wheelBest').onclick=ranking;
 find('#wheelRanking').onclick=ranking;

 function showMeaning(word){
  const form=answers.forms.get(word),node=answers.headword(word);
  const meaning=make('div','wheel-meaning');
  function addPair(az,en){
   const english=make('p','',en);english.lang='en';
   meaning.append(make('p','',az),english);
  }
  function render(){
   meaning.replaceChildren();
   if(form)addPair(form.az,form.en);
   if(node&&model.primaryReady(node)){
    const details=root.WordInfo.describeWord(node,model.byWord);
    addPair(details.definition,details.definitionEnglish);
   }
  }
  function load(){
   render();
   if(!node||model.primaryReady(node))return;
   if(!form)meaning.textContent='İzah yüklənir…';
   Promise.resolve(model.ensurePrimary(node)).catch(()=>model.ensureText()).then(render,()=>{
    render();
    meaning.append(button('Yenidən cəhd et',load,'g2-surface'));
   });
  }
  const base=node?.w||form.base.w;
  const label=base===word?'Kainatda aç':'«'+base+'» sözünü Kainatda aç';
  showPanel(word,meaning,games.saveButton(base),button(label,()=>{dismiss();openWord(base);},'wheel-main g2-surface'));
  load();
 }
 function showAnswers(missed){
  find('#wheelHits').setAttribute('aria-pressed',String(!missed));
  find('#wheelMisses').setAttribute('aria-pressed',String(missed));
  const list=find('#wheelAnswers');
  const words=missed?[...round.words].filter(w=>!round.found.has(w)).sort((a,b)=>b.length-a.length||a.localeCompare(b,'az')):[...round.found];
  list.replaceChildren();
  for(const word of words)list.append(button(upper(word),()=>showMeaning(word),'wheel-answer g2-surface'));
  if(!words.length)list.textContent=missed?'Bütün sözləri tapdın!':'Söz tapmadın.';
  list.scrollTop=0;
 }
 find('#wheelHits').onclick=()=>showAnswers(false);
 find('#wheelMisses').onclick=()=>showAnswers(true);

 function finish(){
  if(finished)return;
  finished=true;stopClock();controls.reset();
  if(dialog.hasAttribute('open'))dismiss();
  const previous=scores[0]?.score||0;
  if(round.score){
   entry={score:round.score,name:''};
   scores=[entry,...scores].sort((a,b)=>b.score-a.score).slice(0,10);
   storeScores();
  }
  play.hidden=true;results.hidden=false;
  const heading=find('#wheelResultTitle'),total=round.found.size;
  heading.textContent=round.score>previous?'Yeni rekord!':remaining?'Nəticə':'Vaxt bitdi';
  find('.wheel-total').textContent=round.score+' xal';
  find('.wheel-summary').replaceChildren();
  for(const [label,value] of [['Söz',total],['Ən uzun',upper(round.longest)||'—'],['Bonus',round.bonus?round.bonus+' xal':'—']]){
   const field=make('div');
   field.append(make('span','',label),make('strong','',value));
   find('.wheel-summary').append(field);
  }
  find('#wheelHits').textContent='Tapdıqların ('+total+')';
  find('#wheelMisses').textContent='Qaçırdıqların ('+(round.words.size-total)+')';
  find('#wheelShared').textContent='';
  const missed=[...round.words].filter(w=>!round.found.has(w)&&answers.headword(w));
  const practice=find('#wheelPractice');
  practice.hidden=missed.length<2;
  practice.onclick=()=>games.fromWheel(missed);
  showAnswers(!total);
  host.closest('.study-page').scrollTop=0;
  heading.focus({preventScroll:true});
 }
 find('#wheelShare').onclick=async()=>{
  const url=root.location.origin+root.location.pathname+'#study/wheel';
  const text='Söz halqası · '+round.score+' xal · '+round.found.size+' söz';
  const status=find('#wheelShared');
  try{
   if(root.navigator.share){await root.navigator.share({title:'Söz halqası',text,url});return;}
  }catch(error){if(error.name==='AbortError')return;}
  try{await root.navigator.clipboard.writeText(text+' '+url);status.textContent='Nəticə kopyalandı.';}
  catch{status.textContent=text+' '+url;}
 };
 find('#wheelReplay').onclick=deal;
 find('#wheelHome').onclick=()=>navigate('today');

 function hide(){
  if(active&&deadline!==null)showPause();
 }
 function visibility(){if(document.hidden)hide();}
 function open(){
  active=true;sound.hidden=false;paintSound();
  if(!round)deal();
  else if(!finished&&started)showPause();
  document.addEventListener('keydown',controls.keydown);
  document.addEventListener('visibilitychange',visibility);
  root.addEventListener('pagehide',hide);
  root.addEventListener('resize',controls.cancelStroke);
 }
 function close(){
  active=false;sound.hidden=true;
  scoreEffects.replaceChildren();
  document.removeEventListener('keydown',controls.keydown);
  document.removeEventListener('visibilitychange',visibility);
  root.removeEventListener('pagehide',hide);
  root.removeEventListener('resize',controls.cancelStroke);
  if(dialog.hasAttribute('open'))dismiss();
  if(!finished)pause();
 }
 return {open,close};
}

root.SozWheelUI={mount,bindDial,indexFor,soundController,showGloss,duration};
})(window);
