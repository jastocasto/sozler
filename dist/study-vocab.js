/* Flashcards and proficiency banks use the same records as the atlas and library. */
(function (root) {
'use strict';

const number = new Intl.NumberFormat('en');
const words = (total, noun) => number.format(total) + ' ' + noun + (total === 1 ? '' : 's');

// These atlas headwords lead with another part of speech. Keep one bank identity
// while teaching the attested verb reading in a verbs-only session.
const verbReadings=new Map([
 ['axmaq',['Bir istiqamətdə hərəkət etmək, cərəyan etmək.','to flow']], // İzahlı lüğət I, 81
 ['oymaq',['Bir şeyin içini qazıb çuxur açmaq.','to hollow out, to carve out']], // III, 539
 ['qarmaq',['Burmaq və ya geriyə əymək.','to twist or bend back']], // III, 64, qanırmaq
 ['qartmaq',['Bərkimək, sərtləşmək.','to harden, to grow stiff']], // III, 69
 ['dövlətləndirmək',['Birini varlandırmaq.','to make someone wealthy']], // I, 690
 ['dürmək',['Şivələrdə bir şeyi bağlamaq.','to tie something up (dialectal)']], // atlas dialectal sense
 ['sindirmək',['Qidanı həzm etmək.','to digest']] // atlas bilingual sense
]);

function catalog(model) {
 const book=root.SozPhraseBook.studyCards();
 const expressionClasses=new Set(['verb','adjective','adverb','interjection','conjunction','conj','particle','postposition','prep_phrase','function','pronoun','determiner','det']);
 const variants=new Set([...book.values()].flatMap(card=>card.phraseEntry.variants||[]));
 function matches(word,kind) {
  if(kind==='all')return true;
  const node=model.byWord.get(word);
  if(kind==='verbs')return node?.pos==='verb'||Boolean(node&&verbReadings.has(word));
  return (book.has(word)&&/[\s-]/u.test(word))||node?.pos==='phrase'||(word.includes(' ')&&expressionClasses.has(node?.pos));
 }
 function get(word,kind) {
  const node=model.byWord.get(word);
  if(kind==='phrases'&&book.has(word))return book.get(word);
  if(kind==='verbs'&&node&&node.pos!=='verb'&&verbReadings.has(word)){
   const [az,en]=verbReadings.get(word);
   return {w:word,id:node.id,pos:'verb',az,en,studyVerbReading:true};
  }
  return node||book.get(word);
 }
 let expressions,verbs;
 const byLevel=new Map();
 function phraseList(track) {
  if(!expressions)expressions=[...book.values()].filter(card=>matches(card.w,'phrases'))
   .concat(model.nodes.filter(node=>!book.has(node.w)&&!variants.has(node.w)&&matches(node.w,'phrases')));
  if(track==='auto')return expressions;
  if(!byLevel.has(track))byLevel.set(track,expressions.filter(node=>(node.phraseEntry?.level||model.learnerLevel(node).level)===track));
  return byLevel.get(track);
 }
 const verbTracks=new Map();
 function verbList(track='auto') {
  if(!verbs){
   const ranked=model.commonWords().filter(node=>matches(node.w,'verbs'));
   const rest=model.nodes.filter(node=>matches(node.w,'verbs')&&!model.frequency(node));
   const observations=node=>model.learnerLevel(node).sample?.[2]||0;
   const alphabet=new Intl.Collator('az');
   rest.sort((a,b)=>observations(b)-observations(a)||alphabet.compare(a.w,b.w));
   verbs=ranked.concat(rest);
  }
  if(track==='auto')return verbs;
  if(!verbTracks.has(track)){
   const band=track.startsWith('rank-')?Number(track.slice(5)):0;
   verbTracks.set(track,verbs.filter(node=>band?Math.ceil((model.frequency(node)?.rank||0)/1000)===band:model.learnerLevel(node).level===track));
  }
  return verbTracks.get(track);
 }
 return {get,matches,phraseList,verbList};
}

function mount({host, study, model, catalog, navigate, discover, openWord, onChange}) {
 const document = host.ownerDocument, levels = root.SozStudyLibrary.levels;
 const checker = root.SozStudyAnswer;
 const seenKey='soz-toxumasi:vocab-seen',seen=new Set();
 try {
  for (const word of JSON.parse(root.sessionStorage.getItem(seenKey)||'[]')) if (typeof word==='string') seen.add(word);
 } catch {}
 // A completed drag can dispatch a compatibility click into the next card.
 let dropHandled=false;
 host.addEventListener('pointerdown',()=>{dropHandled=false;},true);
 host.addEventListener('click',event=>{
  if(dropHandled&&event.detail){dropHandled=false;event.preventDefault();event.stopImmediatePropagation();}
 },true);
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
 const kind=()=>study.settings().vocabKind||'all';
 const included=word=>catalog.matches(word,kind());
 const repeats=()=>study.newCardQueue().filter(included);
 function status(summary = study.summary(model.nodes.length)) {
  const settings=study.settings(),newWordLevel=(kind()==='phrases'?settings.phraseTrack:settings.vocabTrack)||'auto';
  const started = summary.today.newCards, target = summary.today.cardTarget;
  const learnLabel = '10 söz öyrən';
  const due=kind()==='all'?summary.dueCards:study.reviewCards().filter(included).length;
  return {target, started, completed:started, due, newWordLevel, learnLabel};
 }
 function wordMeter(value, maximum, label) {
  const meter = element('progress');
  meter.max = Math.max(1, maximum);
  meter.value = value;
  meter.setAttribute('aria-label', label);
  return meter;
 }
 const bankRoute=level=>level===4?'vocab/list/4':'vocab/bank/'+level;
 function coverage(summary) {
  const panel = element('section', 'study-section vocab-coverage');
  const heading = element('div', 'study-section-heading');
  const assessed=[...study.wordRatings().keys()].filter(word=>model.byWord.has(word)).length;
  heading.append(element('h2', '', 'Your atlas progress'),
   element('p', '', number.format(assessed) + ' of ' + number.format(summary.totalWords) + ' words rated'));
  panel.append(heading, wordMeter(assessed, summary.totalWords, 'Atlas words rated'));
  const bar = element('div', 'vocab-coverage-ratings');
  levels.forEach((label, level) => {
   const counter = rating(level, label, () => navigate(bankRoute(level)), 'vocab-count');
   counter.lang='az';counter.append(element('strong', '', number.format(summary.ratings[level])));
   bar.append(counter);
  });
  panel.append(bar, button('View progress', 'study-text-link', () => navigate('progress')));
  return panel;
 }
 function levelPicker(id,changed) {
  const filter = element('label', 'vocab-level-filter');
  const select = element('select');select.id = id;
  const phrases=kind()==='phrases',setting=phrases?'phraseTrack':'vocabTrack',track=study.settings()[setting]||'auto';
  const next=!phrases&&discover(study.day(),new Set(),'auto',kind()),rank=next&&model.frequency(next)?.rank;
  const bandName=band=>((band-1)*1000+1)+'–'+(band*1000);
  const rankedLabel=kind()==='verbs'?'Tezliyə görə':'Sıra ilə';
  const modes=[['auto',phrases?'Bütün səviyyələr':rankedLabel+(rank?' · '+bandName(Math.ceil(rank/1000)):'')]];
  if(!phrases)for(const [index,value] of root.SozStudyModel.rankTracks.entries())modes.push([value,bandName(index+1)]);
  for(const value of root.SozStudyModel.newWordLevels)modes.push([value,value]);
  for(const [value,label] of modes){
   const option=element('option','',label);option.value=value;option.selected=value===track;select.append(option);
  }
  select.setAttribute('aria-label','Yeni sözlərin seçimi');
  select.addEventListener('change',()=>{
   study.setSettings({[setting]:select.value});changed();onChange();
  });
  filter.append(element('span','','Söz seçimi'),select);
  return filter;
 }
 function kindPicker(id,changed) {
  const filter=element('label','vocab-level-filter vocab-kind-filter'),select=element('select');
  select.id=id;select.setAttribute('aria-label','Kart növü');
  for(const [value,label] of [['all','Bütün sözlər'],['verbs','Yalnız fellər'],['phrases','Yalnız ifadələr']]){
   const option=element('option','',label);option.value=value;option.selected=value===kind();select.append(option);
  }
  select.addEventListener('change',()=>{study.setSettings({vocabKind:select.value});skipped.clear();changed();onChange();});
  filter.append(element('span','','Kart növü'),select);return filter;
 }
 function moreWords(){
  study.extendNewCards();
  navigate('vocab/new');
 }
 function deckTile(name, title, detail, action) {
  const tile=button('','vocab-deck-tile',action);
  tile.dataset.deck=name;tile.lang='az';
  tile.append(element('span','vocab-deck-title',title),element('span','vocab-deck-detail',detail));
  return tile;
 }
 function dailyDecks(summary) {
  const {target, completed, due} = status(summary), grid = element('div', 'vocab-decks');
  const more=completed>=target;
  const fresh=deckTile('new','Yeni sözlər',completed+' / '+target+' söz'+(more?' · daha 10':''),more?moreWords:() => navigate('vocab/new'));
  fresh.append(wordMeter(completed, target, 'Bu gün məşq etdiyin yeni sözlər'));
  const review=deckTile('review','Təkrar',due?number.format(due)+' söz hazırdır':'Hamısı təkrarlanıb',() => navigate('vocab/review'));
  review.disabled=!due;
  grid.append(fresh, review);
  return grid;
 }
 function landing() {
  const summary = study.summary(model.nodes.length), content = element('div', 'vocab-landing');
  content.append(dailyDecks(summary));
  if(repeats().length){
   const again=button('Bugünkü sözləri təkrarla','study-text-link vocab-repeat',()=>navigate('vocab/repeat'));again.lang='az';content.append(again);
  }
  const banks = element('section', 'study-section vocab-banks');
  const heading = element('div', 'vocab-bank-heading');
  heading.append(element('h2', '', 'Söz bankları'),element('p','study-note','Bankı seç, kartlarla məşq et.'));
  heading.lang='az';
  const grid = element('div', 'vocab-bank-grid');
  levels.forEach((label, level) => {
   const link = rating(level, label, () => navigate(bankRoute(level)), 'vocab-bank');
   link.lang='az';link.append(element('strong', '', number.format(summary.ratings[level])));
   link.setAttribute('aria-label',label+' · '+words(summary.ratings[level],'word')+(level===4?' · söz siyahısı':' · kartlarla məşq'));
   grid.append(link);
  });
  const links=element('div','vocab-bank-links');links.lang='az';
  links.append(button('Bütün sözlərim','study-text-link',() => navigate('words')),button('Söz tap','study-text-link',() => navigate('words/find')));
  banks.append(heading, grid, links);
  content.append(banks, coverage(summary));host.replaceChildren(content);
 }
 function flyToBank(word, level, from, added) {
  const bank=host.querySelector('.vocab-drop-targets [data-rating="'+level+'"]');
  if (!bank?.animate || !from.width || root.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  flight?.cancel();
  const to=bank.getBoundingClientRect(), width=Math.min(from.width,412), height=Math.min(from.height,110);
  const x=from.left+from.width/2, y=Math.max(height/2,Math.min(from.top+from.height/2,root.innerHeight-height/2));
  const dx=to.left+to.width/2-x, dy=to.top+to.height/2-y;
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
 // A bank deck is fixed when it opens, so a group of ten stays the same ten words.
 function bankList() { return study.bankWords(deck.level).filter(included); }
 function snapshotBank() {
  const all=bankList(),groups=Math.ceil(all.length/10);
  if(deck.group!=='all'&&deck.group>=groups)deck.group=groups?groups-1:'all';
  deck.keys=deck.group==='all'?all:all.slice(deck.group*10,deck.group*10+10);deck.done=new Set();
 }
 function bankLeft() {
  return deck.keys.filter(key=>!deck.done.has(key)&&!skipped.has(key)&&included(key)&&(study.word(key)?.rating??4)<4);
 }
 function nextWord(day, {target, started, newWordLevel}) {
  if(deck.mode==='phrase')return catalog.get(deck.word,'phrases');
  if(deck.mode==='bank')return catalog.get(bankLeft()[0],kind())||null;
  if (deck.mode === 'new') {
   return started < target ? discover(day,skipped,newWordLevel,kind()) : null;
  }
  if(deck.mode==='repeat'){
   const word = repeats().find(key => !skipped.has(key));
   return catalog.get(word,kind()) || null;
  }
  const word = study.reviewCards({level:deck.level, dueOnly:deck.level === undefined}).find(key => included(key)&&!skipped.has(key));
  return catalog.get(word,kind()) || null;
 }
 function celebrate(){
  if(root.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
  const sky=element('div','vocab-fireworks');sky.setAttribute('aria-hidden','true');
  for(let burst=0;burst<3;burst++){
   for(let ray=0;ray<12;ray++){
    const spark=element('i');spark.style.setProperty('--burst',burst);spark.style.setProperty('--ray',ray);
    spark.style.setProperty('--spark',['var(--mastery-az)','#49a981','#8f82d4','#e1b740'][ray%4]);
    sky.append(spark);
   }
  }
  host.append(sky);setTimeout(()=>sky.remove(),1500);
 }
 function finishedBank(body){
  const all=bankList(),groups=Math.ceil(all.length/10),next=deck.group==='all'?null:deck.group+1;
  body.append(element('h2','vocab-finish-title',deck.keys.length?'Afərin! Bu kartlar bitdi':'Bu bankda söz yoxdur'));
  if(deck.keys.length)body.append(element('p','',deck.keys.length+' kartı keçdin.'));
  const controls=element('div','vocab-card-actions');
  if(next!==null&&next<groups)controls.append(button('Növbəti 10 söz','study-cta',()=>{deck.group=next;snapshotBank();skipped=new Set();render(true);}));
  if(deck.keys.length)controls.append(button('Yenidən','study-button',()=>{snapshotBank();skipped=new Set();render(true);}));
  controls.append(button('Söz ehtiyatı','study-text-link',landFromDeck));
  body.append(controls);
 }
 function finished(body,{target,completed,due},justFinished){
  if(deck.mode==='bank'){finishedBank(body);return;}
  const fresh=deck.mode==='new',goal=fresh&&completed>=target;
  const title=goal?'Afərin!':fresh?'Bu seçimdə yeni söz qalmayıb':'Təkrar bitdi';
  body.append(element('h2','vocab-finish-title',title));
  if(goal){
   body.append(element('p','',completed+' yeni sözlə məşq etdin. Daha 10 sözlə davam etmək istəyirsən?'));
   if(justFinished)celebrate();
  }else if(fresh){
   body.append(element('p','study-note','Yuxarıda başqa söz qrupu və ya kart növü seç.'));
  }
  const controls=element('div','vocab-card-actions');
  if(goal)controls.append(button('Daha 10 söz','study-cta',()=>{
   study.extendNewCards();skipped=new Set();render(true);
  }));
  controls.append(button(goal?'Bu günlük kifayətdir':'Söz ehtiyatına qayıt','study-button',goal?()=>navigate('today'):landFromDeck));
  if(goal&&repeats().length)controls.append(button('Bugünkü sözləri təkrarla','study-text-link vocab-repeat',()=>navigate('vocab/repeat')));
  if(fresh&&due)controls.append(button('Sözləri təkrarla','study-text-link',()=>navigate('vocab/review')));
  body.append(controls);
 }
 function stopVoice() {
  if (speaking) { root.speechSynthesis?.cancel();speaking = null; }
 }
 function iconButton(name, kind, action) {
  const paths = {
   atlas:'M3 16c-2-3 2-8 7-11s10-3 11 0-2 8-7 11S4 19 3 16Zm12-5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
   audio:'M3 9v6h4l5 4V5L7 9H3m12 1a3 3 0 0 1 0 4m2-7a7 7 0 0 1 0 10',
   book:'M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1Zm0 0v14',
   edit:'M4 20h4L19 9l-4-4L4 16v4Zm9-13 4 4M14 20h6'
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
  if(node.phraseEntry||node.studyVerbReading)return true;
  if (root.navigator?.onLine === false) return model.ensureText();
  return model.ensureCardSenses(node);
 }
 function saveRating(prompt,grade) {
  let mode=deck.mode;
  const recall=prompt.direction==='headword'?grade===4:null,options={selfReported:true,direct:true};
  if(mode==='phrase'||mode==='bank'){
   study.refresh();
   const current=study.cardPrompt(prompt.key);
   if(current.day!==prompt.day||current.rating!==prompt.rating||current.previous!==prompt.previous||current.direction!==prompt.direction)return false;
   const today=study.summary().today;
   if(mode==='phrase'&&(prompt.rating===null&&today.newCards<today.cardTarget||study.newCardQueue().includes(prompt.key)))mode='new';
   else if(mode==='bank'){
    // A bank card counts as today's review when one is open; otherwise it moves the word directly.
    if(!study.checkCard(prompt,'review',recall,grade,options))study.rateWord(prompt.key,grade);
    return true;
   }
   else if(study.reviewCards({dueOnly:false}).includes(prompt.key))mode='review';
   else{
    // Outside a scheduled turn this is a direct bank rating, like the word sheet.
    study.rateWord(prompt.key,grade);return true;
   }
  }
  return study.checkCard(prompt,mode==='repeat'?'new':mode,recall,grade,options);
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
  const info=model.learnerLevel(model.byWord.get(node.w)||node),{rank,band,sample}=info;
  const level=node.phraseEntry?.level||info.level,reviewed=node.phraseEntry||info.reviewed;
  const metadata = element('div','vocab-word-meta');
  const badge = element('span','vocab-word-level',level || 'Level unknown');
  badge.title = reviewed ? 'Estimated study level for this usage' : level ? 'Estimated CEFR level from corpus usage' : 'No level estimate is available without a corpus rank';
  const sources=Object.values(node.phraseEntry?.sources||{});
  let usage='Usage unranked';
  if(rank)usage='Usage rank #'+number.format(rank);
  else if(sample)usage='Sample frequency '+band+'/5';
  else if(sources.length)usage=sources.length+' mənbədə '+sources.reduce((total,n)=>total+n,0)+' işlənmə';
  else if(node.phraseEntry?.register)usage=node.phraseEntry.register;
  const popularity = element('span','',usage);
  if(sample)popularity.title=sample[2]+' occurrences across '+Object.keys(sample[3]).length+' texts';
  if (rank) popularity.title = 'Rank 1 is the most frequent word in the corpus';
  metadata.append(badge,popularity);
  return metadata;
 }
 function ratingButtons(counts,choose,finished) {
  const actions=element('div','vocab-drop-targets');
  actions.setAttribute('role','group');actions.setAttribute('aria-label',finished?'Word banks':'Rate this card');
  levels.forEach((label,level)=>{
   const count=counts[level], control=button('','vocab-rate',activate);
   function activate() { if (host.contains(control)) choose(level); }
   const name=element('span','vocab-session-label',label);name.lang='az';
   control.append(name,element('strong','vocab-session-amount',number.format(count)));
   control.dataset.rating=String(level);
   control.setAttribute('aria-label',label+' · '+words(count,'word'));
   control.disabled=!finished;
   if (!finished) control.setAttribute('aria-keyshortcuts',String(level+1));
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
   if (target&&!target.disabled) {dropHandled=true;rate(Number(target.dataset.rating),target.getBoundingClientRect());}
  });
  for (const type of ['pointercancel','lostpointercapture']) {
   flip.addEventListener(type,event=>{if(event.pointerId===pointer) reset();});
  }
  flip.addEventListener('click',event=>{
   if (suppressClick && event.detail) { event.stopImmediatePropagation();event.preventDefault(); }
   suppressClick=false;
  },true);
 }
 function promptCard(body, node, prompt, cue, targets) {
  const reverse = prompt.direction === 'headword';
  const scene=element('div','vocab-flip-scene'), rotor=element('div','vocab-flip-rotor');
  const front=element('div','vocab-face vocab-prompt'), back=element('div','vocab-face vocab-answer');
  if (!reverse && prompt.rating === null && !prompt.previous && !seen.has(node.w)) {
   seen.add(node.w);
   try { root.sessionStorage.setItem(seenKey,JSON.stringify([...seen].slice(-100))); } catch {}
   const badge=element('span','vocab-new','Yeni');badge.lang='az';front.append(badge);
  }
  if (reverse) {
   const badge=element('span','vocab-new vocab-recall','İngiliscədən azərbaycancaya');badge.lang='az';
   badge.title='Azərbaycanca sözü tapsan, «Tam» seç.';front.append(badge);
  }
  front.append(resultHeading(cue,reverse?'en':'az'));
  const answerTitle=resultHeading('',reverse?'az':'en');answerTitle.id='vocab-card-answer';
  const answerDetail=element('div','vocab-answer-detail');answerDetail.id='vocab-card-meaning';
  const definition=element('p','vocab-definition');definition.lang='az';answerDetail.append(definition);
  back.append(answerTitle,answerDetail);
  back.setAttribute('aria-hidden','true');
  const flip=button('','vocab-reveal',turn);
  flip.setAttribute('aria-label',cue+' · Flip card');
  flip.setAttribute('aria-pressed','false');
  const details=element('dialog','learning-dialog vocab-sense-dialog');
  details.id='vocab-word-details';details.setAttribute('aria-labelledby','vocab-details-title');
  const detailTitle=element('h2','',node.w);detailTitle.id='vocab-details-title';detailTitle.lang='az';
  const closeDetails=button('×','close-button',()=>details.close());
  closeDetails.setAttribute('aria-label','Bağla');
  const detailHeader=element('div','dialog-header');detailHeader.append(detailTitle,closeDetails);
  const detailBody=element('div','vocab-sense-body');details.append(detailHeader,detailBody);
  const menu=button('⋯','vocab-details-button',()=>{
   if(!ready&&!waiting)prepare();
   if(!details.open)details.showModal();
  });
  menu.setAttribute('aria-label','Sözün mənaları və işlənməsi');
  menu.setAttribute('aria-haspopup','dialog');menu.setAttribute('aria-controls',details.id);
  details.addEventListener('close',()=>menu.focus({preventScroll:true}));
  details.addEventListener('click',event=>{
   if(event.target!==details)return;
   const r=details.getBoundingClientRect();
   if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)details.close();
  });
  rotor.append(front,back);scene.append(rotor,flip,menu);
  const tools=element('div','vocab-card-tools'), notice=element('p','vocab-voice-status');
  notice.setAttribute('role','status');
  tools.append(wordMetadata(node));
  if(!node.phraseEntry)tools.append(iconButton('Explore '+node.w+' in Kainat','atlas',()=>openWord(node.w)));
  else if(deck.mode!=='phrase')tools.append(iconButton('İfadə kitabında aç','book',()=>navigate('phrases/'+encodeURIComponent(node.w))));
  tools.append(iconButton('Read prompt aloud','audio',()=>say(cue,reverse?'en':'az',notice)));
  if(!node.phraseEntry&&root.SozWordEdits?.active){
   const edit=iconButton('İzahı redaktə et · Edit meanings','edit',()=>root.SozWordEdits.active.open(node.w,{from:edit,onSaved:()=>{if(ready)fillAnswer(true);}}));
   edit.setAttribute('aria-haspopup','dialog');tools.append(edit);
  }
  const patterns=root.SozVerbCases?.forWord(node);
  if(patterns){
   const hint=element('p','vocab-case-cue',root.SozVerbCases.cue(patterns));
   hint.lang='az';answerDetail.append(hint);
  }
  let showing=false, ready=false, waiting=false, requested=false;
  function rate(grade,from=scene.getBoundingClientRect()) {
   if (!host.contains(body)||!deck||!Number.isInteger(grade)||grade<0||grade>4) return;
   // Blue comes only from the English-to-Azerbaijani side.
   if (grade===4&&!reverse) return;
   if (!saveRating(prompt,grade)) {
    render(true,'This card was already updated.');return;
   }
   onChange();
   if(deck.mode==='phrase'){navigate('phrases/'+encodeURIComponent(node.w));return;}
   if(deck.mode==='bank')deck.done.add(node.w);
   const updated=study.cardPrompt(node.w),level=updated.rating??grade;
   const message=level===3&&!reverse?' · sonra ingiliscədən yoxlanacaq':level===4?' · bir daha təkrar olunmayacaq':'';
   render(true,node.w+' · '+levels[level]+message,true);
   flyToBank(node.w,grade,from,updated.rating===grade && grade!==prompt.rating);
  }
  function show(answer) {
   showing=answer;
   rotor.classList.toggle('is-flipped',answer);
   front.setAttribute('aria-hidden',String(answer));back.setAttribute('aria-hidden',String(!answer));
   flip.setAttribute('aria-pressed',String(answer));
   flip.setAttribute('aria-label',answer?'Turn card back':cue+' · Flip card');
   if (answer) flip.setAttribute('aria-describedby',answerTitle.id+' '+answerDetail.id);
   else flip.removeAttribute('aria-describedby');
  }
  function fillAnswer(finished=false) {
   const [primary,...extra]=checker.sensePairs(node);
   detailBody.replaceChildren();
   for(const pair of [primary,...extra])if(pair)detailBody.append(definitionsFor(pair));
   if(node.phraseEntry)detailBody.append(definitionsFor({az:node.phraseEntry.example,en:node.phraseEntry.translation}));
   if(patterns)root.SozVerbCases.render(detailBody,patterns);
   answerTitle.lang=!reverse&&primary?.en?'en':'az';
   definition.textContent=reverse||primary?.en?primary?.az||node.phraseEntry?.example||'':'';
   definition.hidden=!definition.textContent;
   if(!primary&&!reverse){
    const message=finished?'Bu sözün izahı hələ yoxdur.':'Mənalar yüklənir…';
    detailBody.append(element('p','study-note',message));
    answerTitle.textContent=message;
    answerTitle.classList.add('study-note');
    return finished;
   }
   answerTitle.classList.remove('study-note');
   answerTitle.textContent=reverse?node.w:primary.en||primary.az;
   return true;
  }
  function prepare() {
   waiting=true;
   withCardText(node,()=>{
    if (!host.contains(scene)) return;
    waiting=false;ready=fillAnswer(true);
    if (!requested) return;
    requested=false;
    notice.textContent='';show(true);
   },()=>{
    if (!host.contains(scene)) return;
    waiting=false;
    if(!ready)detailBody.replaceChildren(element('p','study-note','İzah yüklənmədi. Yenidən sınamaq üçün menyunu açın.'));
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
  scene.append(notice);body.replaceChildren(scene,tools,details);
  for (const control of targets.children) control.disabled=!reverse&&control.dataset.rating==='4';
  if (!reverse) targets.children[4].title='Tam: ingiliscə tərəfdə yoxlanandan sonra';
  enableCardDrag(flip,scene,targets,rate);
  cardKeys={reveal:turn,rate,step:up=>rate(reverse && up ? 4 : Math.max(0,Math.min(3,(prompt.rating??0)+(up?1:-1))))};
  ready=fillAnswer();
  prepare();
 }
 function unavailable(body, targets, node, message) {
  cardKeys=null;
  for (const control of targets.children) control.disabled=true;
  const status = element('p','study-note',message);status.setAttribute('role','status');
  body.replaceChildren(status,button('Try another word','study-button',() => { skipped.add(node.w);render(true); }));
 }
 function reversePrompt(body, node, prompt, moveFocus, targets) {
  body.replaceChildren(element('p','study-note','Loading the English meaning…'));
  function load() {
   const show=() => {
    if (!host.contains(body)) return;
    const cue=checker.englishCue(node);
    if (!cue) { unavailable(body,targets,node,'An English cue is unavailable for this word.');return; }
    promptCard(body,node,prompt,cue,targets);
    if (moveFocus) body.querySelector('.vocab-reveal')?.focus?.({preventScroll:true});
   };
   if (checker.englishCue(node)) { show();return; }
   withCardText(node,show,() => {
    if (host.contains(body)) body.replaceChildren(element('p','study-note','The definition couldn’t load.'),button('Try again','study-button',load));
   });
  }
  load();
 }
 function render(moveFocus = false, message = '', afterRating = false) {
  stopVoice();flight?.cancel();cardKeys=null;
  const day=updateDay(), summary=study.summary(model.nodes.length),counts=status(summary),node=nextWord(day,counts);
  const content = element('div','vocab-session');
  content.append(sessionTools(counts));
  const card=element('section','study-section vocab-card'), body=element('div','vocab-card-content');
  const targets=ratingButtons(summary.ratings,level=>{
   if (node) cardKeys?.rate(level);
   else navigate(bankRoute(level));
  },!node);
  card.append(body);if(node)card.append(targets);content.append(card);
  const feedback = element('p','vocab-feedback',message);feedback.setAttribute('role','status');
  content.append(feedback);host.replaceChildren(content);
  if (!node) { finished(body,counts,afterRating);if (moveFocus) body.querySelector('button')?.focus?.({preventScroll:true});return; }
  const prompt = study.cardPrompt(node.w);
  if (prompt.rating!==null) {
   const current=targets.children[prompt.rating];
   current.setAttribute('data-current','');
   current.setAttribute('aria-current','true');
  }
  if (prompt.direction === 'headword') reversePrompt(body,node,prompt,moveFocus,targets);
  else {
   promptCard(body,node,prompt,node.w,targets);
   if (moveFocus) body.querySelector('.vocab-reveal')?.focus?.({preventScroll:true});
  }
 }
 function sessionTools({target, completed, due}) {
  const tools=element('div','vocab-session-tools'),bar=element('div','vocab-session-bar');
  tools.append(bar);
  if(deck.mode==='phrase'){
   const back=button('← İfadə kitabı','study-text-link vocab-back',()=>navigate('phrases/'+encodeURIComponent(deck.word)));back.lang='az';
   bar.append(back);return tools;
  }
  const back=button('← Söz ehtiyatı','study-text-link vocab-back',landFromDeck);back.lang='az';bar.append(back);
  let count='';
  if (deck.mode === 'new') count=completed+' / '+target+' yeni söz';
  else if (deck.mode === 'repeat') count=repeats().length+' söz';
  else if (deck.mode === 'review') count=number.format(due)+' söz hazırdır';
  else if (deck.mode === 'bank') count=deck.done.size+' / '+deck.keys.length;
  const amount=element('span','vocab-session-count',count);amount.lang='az';bar.append(amount);
  const filters=element('div','vocab-session-filters');
  filters.append(kindPicker('deckVocabKind',()=>{
   if(deck.mode==='bank')snapshotBank();
   render();host.querySelector('#deckVocabKind')?.focus();
  }));
  if(deck.mode==='new')filters.append(levelPicker('deckWordLevel',()=>{skipped=new Set();render();host.querySelector('#deckWordLevel')?.focus();}));
  if(deck.mode==='bank')filters.append(groupPicker());
  tools.append(filters);
  return tools;
 }
 function groupPicker() {
  const all=bankList(),filter=element('label','vocab-level-filter vocab-group-filter'),select=element('select');
  select.id='deckGroup';select.setAttribute('aria-label','Hansı sözlər');
  const add=(value,label)=>{const option=element('option','',label);option.value=value;option.selected=value===String(deck.group);select.append(option);};
  add('all','Hamısı · '+number.format(all.length)+' söz');
  for(let group=0;group*10<all.length;group++)add(String(group),group===0?'Son əlavə olunan 10':'Son '+(group*10+1)+'–'+Math.min(all.length,group*10+10));
  select.addEventListener('change',()=>{
   deck.group=select.value==='all'?'all':Number(select.value);snapshotBank();skipped=new Set();
   render();host.querySelector('#deckGroup')?.focus();
  });
  filter.append(element('span','','Hansı sözlər'),select);
  return filter;
 }
 function open(mode, level, word) {
  deck = {mode, level, word};skipped = new Set();
  if (mode==='bank') { deck.group='all';snapshotBank(); }
  render();
 }
 document.addEventListener('keydown',event=>{
  if (!cardKeys||!deck||event.defaultPrevented||event.repeat||event.altKey||event.ctrlKey||event.metaKey||
      event.target.closest?.('input,textarea,select,dialog,[contenteditable="true"]')||document.querySelector('dialog[open]')) return;
  const key=event.key.toLowerCase(), yes=key==='arrowright'||key==='y', no=key==='arrowleft'||key==='n';
  if (/^[1-5]$/.test(key)) { event.preventDefault();cardKeys.rate(Number(key)-1); }
  else if (yes||no) { event.preventDefault();cardKeys.step(yes); }
  else if (cardKeys.reveal&&key===' '&&!event.target.closest?.('button,a,summary')) {
   event.preventDefault();cardKeys.reveal();
  }
 });
 return {landing, open, status, moreWords, coverage, levelPicker, kindPicker, close:() => { stopVoice();flight?.cancel();deck=null;cardKeys=null;host.replaceChildren(); }};
}

root.SozStudyVocab = {mount,catalog};
})(typeof window !== 'undefined' ? window : globalThis);
