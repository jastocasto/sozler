/* Flashcards and proficiency banks use the same records as the atlas and library. */
(function (root) {
'use strict';

const number = new Intl.NumberFormat('en');
const words = (total, noun) => number.format(total) + ' ' + noun + (total === 1 ? '' : 's');

function mount({host, study, model, navigate, discover, onChange}) {
 const document = host.ownerDocument, levels = root.SozStudyLibrary.levels;
 const checker = root.SozStudyAnswer;
 const seenKey='soz-toxumasi:vocab-seen',seen=new Set();
 try {
  for (const word of JSON.parse(root.sessionStorage.getItem(seenKey)||'[]')) if (typeof word==='string') seen.add(word);
 } catch {}
 let deck = null, deckDay = null, skipped = new Set(), speaking = null, flight = null, cardKeys = null;

 function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
 }
 function button(text, className, action) {
  const control = element('button', className, text);
  control.type = 'button';
  control.addEventListener('click', action);
  return control;
 }
 function rating(level, label, action, className) {
  const control = button('', className, action);
  control.dataset.rating = String(level);
  const dot = element('span', 'rating-dot');
  dot.setAttribute('aria-hidden', 'true');
  control.append(dot, element('span', '', label));
  return control;
 }
 function status(summary = study.summary(model.nodes.length)) {
  const {newWords,newWordLevel} = study.settings();
  const started = summary.today.newCards, target = Math.max(newWords,started);
  const learnLabel = 'Learn ' + words(target,newWordLevel ? newWordLevel + ' word' : 'word');
  return {target, started, completed:summary.today.newMastered, due:summary.dueCards, newWordLevel, learnLabel};
 }
 function wordMeter(value, maximum, label) {
  const meter = element('progress');
  meter.max = Math.max(1, maximum);
  meter.value = value;
  meter.setAttribute('aria-label', label);
  return meter;
 }
 function coverage(summary) {
  const panel = element('section', 'study-section vocab-coverage');
  const heading = element('div', 'study-section-heading');
  heading.append(element('h2', '', 'Your atlas progress'),
   element('p', '', number.format(summary.assessed) + ' of ' + number.format(summary.totalWords) + ' words rated'));
  panel.append(heading, wordMeter(summary.assessed, summary.totalWords, 'Atlas words rated'));
  const bar = element('div', 'vocab-coverage-ratings');
  levels.forEach((label, level) => {
   const counter = rating(level, label, () => navigate('vocab/bank/' + level), 'vocab-count');
   counter.append(element('strong', '', number.format(summary.ratings[level])));
   bar.append(counter);
  });
  panel.append(bar, button('View progress', 'study-text-link', () => navigate('progress')));
  return panel;
 }
 function levelPicker(id,changed) {
  const filter = element('label', 'vocab-level-filter');
  const select = element('select');select.id = id;
  for (const value of ['',...root.SozStudyModel.newWordLevels]) {
   const option = element('option', '', value || 'Any level');
   option.value = value;option.selected = value === study.settings().newWordLevel;select.append(option);
  }
  select.addEventListener('change', () => {
   study.setSettings({newWordLevel:select.value});
   changed();
   onChange();
  });
  filter.append(element('span', '', 'Level for new words'),select);
  return filter;
 }
 function dailyDecks(summary) {
  const {target, started, completed, due, newWordLevel, learnLabel} = status(summary), grid = element('div', 'vocab-decks');
  const fresh = element('section', 'study-section vocab-deck-tile');
  fresh.append(element('h2', '', 'New words'), element('p', '', completed + ' / ' + target + ' mastered today'),
   wordMeter(completed, target, 'New words mastered today'));
  const start = button(completed >= target ? 'Daily goal complete' : started ? 'Continue new words' : learnLabel,
   'study-cta', () => navigate('vocab/new'));
  start.disabled = completed >= target;
  const filter = levelPicker('vocabNewWordLevel',()=>{if (!started && !start.disabled) start.textContent = status(summary).learnLabel;});
  fresh.append(filter,start);
  const review = element('section', 'study-section vocab-deck-tile');
  review.append(element('h2', '', 'Review'), element('p', '', due ? words(due, 'word') + ' due today' : 'You’re caught up on reviews.'));
  const next = button('Review due words', 'study-button', () => navigate('vocab/review'));
  next.disabled = !due;
  review.append(next);grid.append(fresh, review);
  return grid;
 }
 function landing() {
  const summary = study.summary(model.nodes.length), content = element('div', 'vocab-landing');
  const banks = element('section', 'study-section vocab-banks');
  const heading = element('div', 'vocab-bank-heading');
  heading.append(element('h2', '', 'Word banks'), button('Find a word', 'study-text-link', () => navigate('words/find')));
  const grid = element('div', 'vocab-bank-grid');
  levels.forEach((label, level) => {
   const link = rating(level, label, () => navigate('vocab/bank/' + level), 'vocab-bank');
   link.append(element('strong', '', words(summary.ratings[level], 'word')));grid.append(link);
  });
  banks.append(heading, grid, button('All my words', 'study-text-link', () => navigate('words')));
  content.append(dailyDecks(summary), banks, coverage(summary));host.replaceChildren(content);
 }
 function sessionBanks(summary) {
  const row = element('nav','vocab-session-banks');
  row.setAttribute('aria-label','Vocabulary banks');
  levels.forEach((label,level) => {
   const bank = button('', 'vocab-session-bank', () => navigate('vocab/bank/'+level));
   bank.dataset.rating=String(level);
   bank.append(element('span','vocab-session-label',label),element('strong','vocab-session-amount'));
   row.append(bank);
  });
  updateBanks(row,summary);
  return row;
 }
 function updateBanks(row, summary, current) {
  for (const bank of row.children) {
   const level=Number(bank.dataset.rating), count=summary.ratings[level];
   bank.toggleAttribute('data-current',current===level);
   bank.setAttribute('aria-label',levels[level]+' bank · '+words(count,'word'));
   bank.querySelector('strong').textContent=number.format(count);
  }
 }
 function flyToBank(word, level, from, added) {
  const bank=host.querySelector('.vocab-session-bank[data-rating="'+level+'"]');
  if (!bank?.animate || !from.width || root.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  flight?.cancel();
  const to=bank.getBoundingClientRect(), width=Math.min(from.width,412), height=Math.min(from.height,110);
  const x=from.left+from.width/2, y=Math.max(to.bottom+height*.52,Math.min(from.top+from.height/2,root.innerHeight-height*.6));
  const dx=to.left+to.width*.69-x, dy=to.top+to.height*.63-y;
  const slip=element('div','vocab-flying-card',word);
  slip.dataset.rating=String(level);slip.lang='az';slip.setAttribute('aria-hidden','true');
  Object.assign(slip.style,{left:(x-width/2)+'px',top:(y-height/2)+'px',width:width+'px',height:height+'px'});
  document.body.append(slip);
  const animation=slip.animate([
   {transform:'translate3d(0,0,0) scale(1)',opacity:.94},
   {transform:'translate3d('+dx+'px,'+dy+'px,0) rotate(-7deg) scale(.12)',opacity:.12}
  ],{duration:310,easing:'cubic-bezier(.23,.64,.31,1)'});
  flight=animation;
  const cleanup=()=>{slip.remove();if(flight===animation)flight=null;};
  animation.oncancel=cleanup;
  animation.onfinish=()=>{
   cleanup();
   if (!host.contains(bank)) return;
   bank.animate([{transform:'scale(1)'},{transform:'scale(1.065)'},{transform:'scale(1)'}],{duration:245});
   if (!added) return;
   const count=bank.querySelector('strong'), bump=element('span','vocab-count-increase','+1');
   bump.setAttribute('aria-hidden','true');bank.append(bump);
   count.animate([{transform:'translateY(4px) scale(.88)'},{transform:'translateY(-1px) scale(1.12)'},{transform:'none'}],{duration:280});
   bump.animate([{transform:'translateY(0)',opacity:1},{transform:'translateY(-18px)',opacity:0}],{duration:440}).onfinish=()=>bump.remove();
  };
 }
 function landFromDeck() { navigate('vocab'); }
 function updateDay() {
  const day = study.day();
  if (day !== deckDay) { deckDay = day; skipped = new Set(); }
  return day;
 }
 function nextWord(day, {target, started, newWordLevel}) {
  if (deck.mode === 'new') {
   if (started < target) {
    const fresh = discover(day,skipped,newWordLevel);
    if (fresh) return fresh;
   }
   const word = study.newCardQueue().find(key => !skipped.has(key));
   return model.byWord.get(word) || null;
  }
  const word = study.reviewCards({level:deck.level, dueOnly:deck.level === undefined}).find(key => !skipped.has(key));
  return model.byWord.get(word) || null;
 }
 function finished(body, {target, completed, due, newWordLevel}) {
  const unavailable = newWordLevel ? 'No more ' + newWordLevel + ' cards available' : 'No more available cards';
  const title = deck.mode === 'new' ? (completed >= target ? 'Daily goal complete' : unavailable) : 'Review complete';
  body.append(element('h2', '', title));
  if (deck.mode === 'new') body.append(element('p', '', completed + ' / ' + target + ' new words mastered today.'));
  const controls = element('div', 'vocab-card-actions');
  controls.append(button('Back to vocabulary', 'study-cta', landFromDeck));
  if (deck.mode === 'new' && due) controls.append(button('Review due words', 'study-button', () => navigate('vocab/review')));
  body.append(controls);
 }
 function stopVoice() {
  if (speaking) { root.speechSynthesis?.cancel();speaking = null; }
 }
 function iconButton(name, kind, action) {
  const paths = {
   audio:'M3 9v6h4l5 4V5L7 9H3m12 1a3 3 0 0 1 0 4m2-7a7 7 0 0 1 0 10'
  };
  const control = button('', 'study-button vocab-icon', action);
  control.setAttribute('aria-label',name);control.title=name;
  const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns,'svg'), path = document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  path.setAttribute('d',paths[kind]);svg.append(path);control.append(svg);
  return control;
 }
 function say(text, language, notice) {
  const synth = root.speechSynthesis, voice = synth?.getVoices().find(v => v.lang.toLowerCase().split(/[-_]/)[0] === language);
  if (!voice || !root.SpeechSynthesisUtterance) {
   notice.textContent = (language === 'az' ? 'Azerbaijani' : 'English') + ' audio is unavailable on this device.';return;
  }
  if (speaking) synth.cancel();
  const utterance = new root.SpeechSynthesisUtterance(text.replace(/___/g,'…'));
  utterance.lang = voice.lang;utterance.voice = voice;speaking = utterance;
  utterance.onend = () => { if (speaking === utterance) speaking = null; };
  synth.speak(utterance);
 }
 function loadCardText(node) {
  if (root.navigator?.onLine === false) return model.ensureText();
  return model.ensureCardSenses(node);
 }
 function withCardText(node, ready, fail) {
  const fallback=()=>model.primaryReady(node)?ready():fail();
  try {
   const request = loadCardText(node);
   if (request === true) ready();
   else Promise.resolve(request).then(ready,fallback);
  } catch { fallback(); }
 }
 function definitionsFor(sense) {
  const definitions = element('div','vocab-definitions');
  for (const lang of ['en','az']) {
   if (!sense?.[lang]) continue;
   const line=element('p','vocab-definition',sense[lang]);
   line.lang=lang;definitions.append(line);
  }
  return definitions;
 }
 function resultHeading(value, language) {
  const heading = element('h2','vocab-headword',value);heading.lang=language;heading.tabIndex=-1;
  return heading;
 }
 function wordMetadata(node) {
  const {rank,level} = model.learnerLevel(node);
  const metadata = element('div','vocab-word-meta');
  const badge = element('span','vocab-word-level',level || 'Level unknown');
  badge.title = level ? 'Estimated CEFR level from corpus usage' : 'No level estimate is available without a corpus rank';
  const popularity = element('span','',rank ? 'Usage rank #' + number.format(rank) : 'Usage unranked');
  if (rank) popularity.title = 'Rank 1 is the most frequent word in the corpus';
  metadata.append(badge,popularity);
  return metadata;
 }
 function ratingButtons(rate) {
  const actions=element('div','vocab-drop-targets');
  actions.setAttribute('role','group');actions.setAttribute('aria-label','Choose a word bank');
  levels.forEach((label,level)=>{
   const control=button(label,'vocab-rate',()=>rate(level));
   control.lang='az';control.dataset.rating=String(level);
   control.setAttribute('aria-keyshortcuts',String(level+1));
   // A fast tap after a touch drag can deliver pointerup without a click.
   control.addEventListener('pointerup',event=>{
    if (event.pointerType==='touch' && event.isPrimary && document.elementFromPoint(event.clientX,event.clientY)===control) rate(level);
   });
   actions.append(control);
  });
  return actions;
 }
 function enableCardDrag(flip,scene,targets,rate) {
  let pointer=null, startX, startY, dragging=false, suppressClick=false, over=null;
  function targetAt(event) {
   const hit=document.elementFromPoint(event.clientX,event.clientY)?.closest('.vocab-rate');
   return hit && targets.contains(hit) ? hit : null;
  }
  function highlight(target) {
   if (target===over) return;
   over?.removeAttribute('data-over');over=target;
   over?.setAttribute('data-over','');
  }
  function reset() {
   pointer=null;dragging=false;highlight(null);
   scene.classList.remove('is-dragging');
   scene.style.removeProperty('--drag-x');scene.style.removeProperty('--drag-y');
  }
  flip.addEventListener('pointerdown',event=>{
   if (!event.isPrimary || event.button!==0 || pointer!==null) return;
   pointer=event.pointerId;startX=event.clientX;startY=event.clientY;suppressClick=false;
   flip.setPointerCapture(pointer);
  });
  flip.addEventListener('pointermove',event=>{
   if (event.pointerId!==pointer) return;
   const dx=event.clientX-startX,dy=event.clientY-startY;
   if (!dragging && Math.hypot(dx,dy)<9) return;
   dragging=true;suppressClick=true;scene.classList.add('is-dragging');
   scene.style.setProperty('--drag-x',dx+'px');scene.style.setProperty('--drag-y',dy+'px');
   highlight(targetAt(event));
  });
  flip.addEventListener('pointerup',event=>{
   if (event.pointerId!==pointer) return;
   const target=dragging?targetAt(event):null;
   reset();
   if (target) rate(Number(target.dataset.rating),target.getBoundingClientRect());
  });
  for (const type of ['pointercancel','lostpointercapture']) {
   flip.addEventListener(type,event=>{if(event.pointerId===pointer) reset();});
  }
  flip.addEventListener('click',event=>{
   if (suppressClick && event.detail) { event.stopImmediatePropagation();event.preventDefault(); }
   suppressClick=false;
  },true);
 }
 function promptCard(body, node, prompt, cue) {
  const reverse = prompt.direction === 'headword';
  const scene=element('div','vocab-flip-scene'), rotor=element('div','vocab-flip-rotor');
  const front=element('div','vocab-face vocab-prompt'), back=element('div','vocab-face vocab-answer');
  const top=element('div','vocab-prompt-top');
  top.append(element('span','vocab-question',reverse?'Final check · English':'Azərbaycan dili'));
  if (!reverse && prompt.rating === null && !prompt.previous && !seen.has(node.w)) {
   seen.add(node.w);
   try { root.sessionStorage.setItem(seenKey,JSON.stringify([...seen].slice(-100))); } catch {}
   const badge=element('span','vocab-stage vocab-new','Yeni');badge.lang='az';top.append(badge);
  }
  const title=resultHeading(cue,reverse?'en':'az');
  if (reverse) title.classList.add('vocab-english-cue');
  const heading=element('div','vocab-prompt-heading');heading.append(title);
  front.append(top,heading,element('span','vocab-turn-hint',reverse?'Tap for the word':'Tap for meaning'));
  const meanings=element('div','vocab-back-content');
  const backLabel=element('span','vocab-question',reverse?'Azərbaycan dili':node.w);backLabel.lang='az';
  meanings.id='vocab-card-meaning';
  back.append(backLabel,meanings,element('span','vocab-turn-hint','Tap to flip · Drag to rate'));
  back.setAttribute('aria-hidden','true');
  const flip=button('','vocab-reveal',turn);
  flip.setAttribute('aria-label',cue+' · Flip card');
  flip.setAttribute('aria-pressed','false');
  rotor.append(front,back);scene.append(rotor,flip);
  const tools=element('div','vocab-card-tools'), notice=element('p','vocab-voice-status');
  notice.setAttribute('role','status');
  tools.append(wordMetadata(node),iconButton('Read prompt aloud','audio',()=>say(cue,reverse?'en':'az',notice)));
  const more=element('details','vocab-more-senses');
  more.hidden=true;
  let showing=false, ready=false, waiting=false, requested=false;
  function rate(grade,from=scene.getBoundingClientRect()) {
   if (!host.contains(body)||!deck) return;
   if (!study.checkCard(prompt,deck.mode,reverse?grade===3:null,grade,{selfReported:true,direct:true})) {
    render(true,'This card was already updated.');return;
   }
   onChange();
   const updated=study.cardPrompt(node.w);
   render(true,node.w+' · '+(updated.direction==='headword'?'Final check queued':levels[updated.rating]));
   flyToBank(node.w,grade,from,updated.rating===grade && grade!==prompt.rating);
  }
  function show(answer) {
   showing=answer;
   rotor.classList.toggle('is-flipped',answer);
   front.setAttribute('aria-hidden',String(answer));back.setAttribute('aria-hidden',String(!answer));
   flip.setAttribute('aria-pressed',String(answer));
   flip.setAttribute('aria-label',answer?'Turn card back':cue+' · Flip card');
   if (answer) flip.setAttribute('aria-describedby',meanings.id);
   else flip.removeAttribute('aria-describedby');
   more.hidden=!answer||!more.childElementCount;
  }
  function fillAnswer() {
   const [primary,...extra]=checker.sensePairs(node);
   if (!primary && !reverse) return false;
   meanings.replaceChildren();
   if (reverse) {
    meanings.append(resultHeading(node.w,'az'));
    if (primary?.az) meanings.append(definitionsFor({az:primary.az}));
   } else meanings.append(definitionsFor(primary));
   more.replaceChildren();
   if (extra.length) {
    more.append(element('summary','','Other dictionary senses'));
    for (const pair of extra) more.append(definitionsFor(pair));
   }
   more.hidden=!showing||!extra.length;
   return true;
  }
  function prepare() {
   waiting=true;
   withCardText(node,()=>{
    if (!host.contains(scene)) return;
    waiting=false;ready=fillAnswer();
    if (!requested) return;
    requested=false;
    if (!ready) { unavailable(body,node,'A definition is unavailable for this word.');return; }
    notice.textContent='';show(true);
   },()=>{
    if (!host.contains(scene)) return;
    waiting=false;
    if (requested) { requested=false;notice.textContent='The definition couldn’t load. Tap the card to retry.'; }
   });
  }
  function turn() {
   if (!host.contains(scene)||!deck) return;
   stopVoice();notice.textContent='';
   if (ready) { show(!showing);return; }
   requested=true;
   notice.textContent='Loading the definition…';
   if (!waiting) prepare();
  }
  const targets=ratingButtons(rate);
  body.replaceChildren(scene,targets,tools,more,notice);
  enableCardDrag(flip,scene,targets,rate);
  cardKeys={reveal:turn,rate,step:up=>rate(reverse && up ? 3 : Math.max(0,Math.min(3,(prompt.rating??0)+(up?1:-1))))};
  ready=fillAnswer();
  prepare();
 }
 function unavailable(body, node, message) {
  cardKeys=null;
  const status = element('p','study-note',message);status.setAttribute('role','status');
  body.replaceChildren(status,button('Try another word','study-button',() => { skipped.add(node.w);render(true); }));
 }
 function reversePrompt(body, node, prompt, moveFocus) {
  body.replaceChildren(element('p','study-note','Loading the English meaning…'));
  function load() {
   const show=() => {
    if (!host.contains(body)) return;
    const cue=checker.englishCue(node);
    if (!cue) { unavailable(body,node,'An English cue is unavailable for this word.');return; }
    promptCard(body,node,prompt,cue);
    if (moveFocus) body.querySelector('.vocab-reveal')?.focus?.({preventScroll:true});
   };
   if (checker.englishCue(node)) { show();return; }
   withCardText(node,show,() => {
    if (host.contains(body)) body.replaceChildren(element('p','study-note','The definition couldn’t load.'),button('Try again','study-button',load));
   });
  }
  load();
 }
 function render(moveFocus = false, message = '') {
  stopVoice();flight?.cancel();cardKeys=null;
  const day=updateDay(), summary=study.summary(model.nodes.length),counts=status(summary),node=nextWord(day,counts);
  const content = element('div','vocab-session');
  const toolbar = element('div','vocab-session-tools'), {target, completed, due} = counts;
  toolbar.append(button('Vocabulary','study-text-link',landFromDeck));
  if (deck.mode === 'new') toolbar.append(element('span','vocab-session-count',completed+' / '+target+' mastered'));
  else if (deck.level === undefined) toolbar.append(element('span','vocab-session-count',words(due,'word')+' due'));
  const body = element('section','study-section vocab-card');
  const banks=sessionBanks(summary);
  content.append(toolbar,banks,body);
  const feedback = element('p','vocab-feedback',message);feedback.setAttribute('role','status');
  content.append(feedback);host.replaceChildren(content);
  if (!node) { finished(body,counts);if (moveFocus) body.querySelector('button')?.focus?.({preventScroll:true});return; }
  const prompt = study.cardPrompt(node.w);
  if (prompt.rating !== null) updateBanks(banks,summary,prompt.direction==='headword'?3:prompt.rating);
  const bankBottom=banks.getBoundingClientRect().bottom;
  if (moveFocus && bankBottom && body.getBoundingClientRect().top<bankBottom-1) banks.scrollIntoView?.({block:'start'});
  if (prompt.direction === 'headword') reversePrompt(body,node,prompt,moveFocus);
  else {
   promptCard(body,node,prompt,node.w);
   if (moveFocus) body.querySelector('.vocab-reveal')?.focus?.({preventScroll:true});
  }
 }
 function open(mode, level) {
  deck = {mode, level};skipped = new Set();render();
 }
 document.addEventListener('keydown',event=>{
  if (!cardKeys||!deck||event.defaultPrevented||event.repeat||event.altKey||event.ctrlKey||event.metaKey||
      event.target.closest?.('input,textarea,select,dialog,[contenteditable="true"]')||document.querySelector('dialog[open]')) return;
  const key=event.key.toLowerCase(), yes=key==='arrowright'||key==='y', no=key==='arrowleft'||key==='n';
  if (/^[1-4]$/.test(key)) { event.preventDefault();cardKeys.rate(Number(key)-1); }
  else if (yes||no) { event.preventDefault();cardKeys.step(yes); }
  else if (cardKeys.reveal&&key===' '&&!event.target.closest?.('button,a,summary')) {
   event.preventDefault();cardKeys.reveal();
  }
 });
 return {landing, open, status, coverage, levelPicker, close:() => { stopVoice();flight?.cancel();deck=null;cardKeys=null;host.replaceChildren(); }};
}

root.SozStudyVocab = {mount};
})(typeof window !== 'undefined' ? window : globalThis);
