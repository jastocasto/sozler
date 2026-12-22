/* Change one participant at a time, or try a different verb with the same pair. */
(function(root){
'use strict';
const cases=root.SozCaseSentences,shuffle=root.SozWordWheel.shuffle;
const lesson=verb=>'case-change:'+verb;
const cap=s=>s[0].toLocaleUpperCase('az')+s.slice(1);
function mount({host,navigate,openWord,record,el,button,study,tabs,typedAnswer,accepts,reviewPriority}){
 let state,route,utterance,mode='pick';
 const seen=new Set();
 const stop=()=>{
  if(utterance){root.speechSynthesis.cancel();utterance=null;}
 };
 function voice(){
  if(!root.SpeechSynthesisUtterance)return;
  return root.speechSynthesis?.getVoices().find(v=>v.localService&&/^az(?:[-_]|$)/i.test(v.lang));
 }
 function listen(sentence){
  stop();
  const az=voice();
  if(!az)return;
  const sound=new root.SpeechSynthesisUtterance(sentence);
  sound.voice=az;sound.lang=az.lang;sound.rate=.9;
  utterance=sound;
  sound.onend=sound.onerror=()=>{if(utterance===sound)utterance=null;};
  root.speechSynthesis.speak(sound);
 }
 const draw=()=>{
  stop();
  const {subject,object,verb,action,quiz,tried}=state;
  const item=cases.build(verb,subject,object,action);
  const testing=quiz&&!tried;
  const bar=el('div','game-row');
  const back=button('← Formanı seç',()=>navigate('forms'),'case-link');
  const check=button(quiz?'Öyrən':'Özünü yoxla',()=>{
   state.quiz=!quiz;
   if(state.quiz)next();else update();
  },'case-toggle');
  check.setAttribute('aria-pressed',String(quiz));
  bar.append(back,check);
  const card=el('section','case-example g2-surface');
  const sentence=el('h2','game-sentence');
  sentence.append(item.name+' '+item.owner);
  if(testing)sentence.append(el('span','blank','___'));
  else{
   const word=el('span','case-focus');
   word.append(item.parts[0],el('strong','',item.parts.slice(1).join('')));
   sentence.append(word);
  }
  sentence.append(' '+item.stem,el('strong','case-ending',item.endingAz),'.');
  card.setAttribute('aria-live','polite');
  card.append(sentence,el('p','game-english',item.en+'.','en'));
  const fields=el('div','case-fields');
  function field(key,label,options){
   const wrap=el('label','case-field g2-surface');
   const select=el('select');
   select.name=key;select.setAttribute('aria-label',label);
   for(const word of options){
    const option=el('option','',key==='subject'?cap(word):word);
    option.value=word;
    if(word===state[key])option.selected=true;
    select.append(option);
   }
   select.addEventListener('change',()=>{
    const before=state[key];
    state[key]=select.value;
    // Avoid accidental reflexives. Swapping "I" to "you" in "I see you"
    // makes "you see me", keeping both roles available.
    if(!cases.allowed(state.subject,state.object)){
     if(key==='object')state.subject=cases.subjects.includes(before)?before:cases.subjects.find(s=>cases.allowed(s,state.object));
     else state.object=before;
    }
    update(key);
   });
   wrap.append(el('span','',label),select);fields.append(wrap);
  }
  field('subject','Kim?',cases.subjects);
  field('object',testing?'Söz':item.slot==='action'?'Kimin?':item.question,cases.objects);
  if(item.slot==='action')field('action','Hərəkət',cases.actions);
  field('verb','Fel',cases.verbs);
  const note=el('div','case-note');
  note.setAttribute('role','status');
  const bottom=el('div','game-row');
  if(testing){
   const submit=choice=>{
    if(state.tried||!host.contains(note)||!choice.trim())return;
    state.tried=choice.trim();
    const typed=mode==='type';
    record(lesson(verb),accepts(item,choice),typed,!typed||seen.has(item.answer));
    draw();
    host.querySelector('.case-next').focus({preventScroll:true});
   };
   const toggle=tabs('Cavab üsulu',[['pick','Seç'],['type','Özün yaz']],mode,value=>{
    mode=value;
    draw();
    host.querySelector(mode==='type'?'input':'.game-option').focus({preventScroll:true});
   });
   note.append(toggle);
   if(mode==='type')typedAnswer(note,submit,false);
   else{
    seen.add(item.answer);
    const options=el('div','game-options');
    for(const choice of shuffle(item.choices))options.append(button(choice,()=>submit(choice),'game-option'));
    note.append(options);
   }
  }else{
   seen.add(item.answer);
   const kind=el('div','case-kind');
   kind.append(el('span','game-label',item.question+' · '+root.SozVerbCases.slotName(item.slot==='action'?'dat':item.slot)));
   if(tried){
    const correct=accepts(item,tried);
    kind.append(el('strong',correct?'game-correct':'game-incorrect',correct?'Düzdür!':tried+' → '+item.answer));
   }
   const split=el('p','game-split');
   split.append(item.parts[0],el('strong','', ' + '+item.parts.slice(1).join(' + ')));
   note.append(kind,split,el('p','game-reason',item.why,'en'));
   if(item.slot==='action'){
    const detail=el('p','case-action-parts');
    detail.append(el('b','',item.parts[1]),' · hərəkət adı   ',el('b','',item.parts[2]),' · mənsubiyyət   ',el('b','',item.parts[3]),' · yönlük hal');
    note.append(detail);
   }
   if(tried)note.append(button('Növbəti',next,'case-next game-next'));
   bottom.append(button('Kainatda aç',()=>openWord(verb),'case-link'));
   if(voice())bottom.append(button('Dinlə',()=>listen(item.az+'.'),'case-link'));
  }
  host.classList.add('case-practice');
  host.replaceChildren(bar,card,fields,note);
  if(!testing)host.append(bottom);
 };
 function update(focus){
  state.tried=null;draw();
  if(focus)host.querySelector('select[name="'+focus+'"]')?.focus({preventScroll:true});
 }
 function next(){
  // Mix the endings while keeping the participants constant for comparison.
  const current=cases.build(state.verb,state.subject,state.object,state.action);
  const day=study.day();
  const pool=shuffle(cases.verbs.filter(v=>cases.build(v,state.subject,state.object,state.action).slot!==current.slot));
  // Prefer yesterday's mistakes and scheduled reviews over random repetition.
  const candidates=pool.map(verb=>({verb,rank:reviewPriority(study.lesson(lesson(verb)),day)}));
  state.verb=candidates.sort((a,b)=>a.rank-b.rank)[0].verb;
  update();
  host.querySelector('.game-option, input')?.focus({preventScroll:true});
 }
 function open(key){
  if(!state||key!==route){
   route=key;
   const [,v,s,o,a]=key.split('/');
   const verb=cases.verbs.includes(v)?v:cases.verbs[0];
   const action=cases.actions.includes(a)?a:cases.actions[0];
   const subject=cases.allowed(s,o)?s:'mən',object=cases.allowed(s,o)?o:verb==='imkan vermək'||verb==='icazə vermək'?'o':'sən';
   state={verb,subject,object,action,quiz:false,tried:null};
  }
  draw();
 }
 function close(){stop();host.classList.remove('case-practice');}
 return {open,close};
}
root.SozCasePractice={mount,lessonKeys:cases.verbs.map(lesson)};
})(globalThis);
