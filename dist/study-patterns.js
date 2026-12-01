/* A two-axis sentence wheel uses the same verb forms as Fel təsrifləri. */
(function (root) {
'use strict';

const patterns = root.SozStudyPatternData || require('./study-pattern-data.js');
const persons = ['mən','sən','o','biz','siz','onlar'];
const genitives = ['mənim','sənin','onun','bizim','sizin','onların'];
const englishPersons = ['I','you','he','we','you','they'];
const bePresent = ['am','are','is','are','are','are'];
const tenses = [
 {id:'past',label:'Past',az:'Keçmiş'},
 {id:'present',label:'Present',az:'İndiki'},
 {id:'future',label:'Future',az:'Gələcək'}
];
const lessonKey = id => 'pattern-' + id;
const capitalize = text => text[0].toLocaleUpperCase('az') + text.slice(1);
const join = (...words) => words.filter(Boolean).join(' ');
const bounds = (value, size) => Math.max(0, Math.min(size - 1, value));
const partsOf = form => [form.prefix,form.stem,form.suffix].filter(Boolean);

function ownedParts(form, person, negative = false) {
 const endingLength = [2,2,1,4,4,4][person];
 const middle = form.suffix.slice(0,-endingLength);
 return [form.stem,negative && middle.slice(0,2),middle.slice(negative ? 2 : 0),form.suffix.slice(-endingLength)].filter(Boolean);
}

function englishClause(english, phrase, person, tense, ongoing = false) {
 const verb = english.principal(phrase);
 const who = englishPersons[person];
 if (tense === 'future') return join(who,'will',verb.base);
 if (tense === 'past') return join(who,verb.head === 'be' && person !== 0 && person !== 2 ? 'were' + verb.tail : verb.past);
 if (ongoing) return join(who,bePresent[person],verb.ing);
 if (verb.head === 'be') return join(who,bePresent[person] + verb.tail);
 return join(who,person === 2 ? verb.third : verb.base);
}

function compose({engine, english, harmony}, pattern, example, person, tense) {
 const form = (word, id, p = person, negative = false) => engine.form(word, engine.rows.findIndex(row => row.id === id), p, negative);
 const main = example.main && form(example.main, tense, pattern.row ? person : 2);
 const subject = capitalize(persons[person]), possessor = genitives[person];
 const mainDetail = {label:'Main verb',parts:main ? partsOf(main) : [], note:'This part carries the sentence tense.'};

 if (pattern.row) {
  const side = form(example.side,pattern.row,2);
  const repeat = pattern.id === 'while-doing';
  const phrase = repeat ? side.full + '-' + side.full : side.full;
  const lead = englishClause(english,example.mainEn,person,tense,repeat);
  const dependent = englishClause(english,example.sideEn,person,tense === 'future' ? 'present' : tense);
  const ing = english.principal(example.sideEn).ing;
  const connectors = {when:'when','as-more':'as','as-soon-as':'as soon as',until:'until'};
  const tail = repeat ? join('while',ing) : connectors[pattern.id] ? join(connectors[pattern.id],dependent)
   : join(pattern.id === 'without' ? 'without' : example.manner ? '' : 'by',ing);
  return {
   before:join(subject,example.sideAz), phrase, after:join(example.mainAz,main.full),
   translation:capitalize(join(lead,tail)) + '.',
   details:[
    {label:'Pattern',parts:repeat ? [...partsOf(side),'→',phrase] : partsOf(side),
     note:repeat ? 'Repeat the same form. The person and time are shown on the main verb.' : 'The side action stays in this form as the main verb changes.'},
    mainDetail
   ]
  };
 }

 if (pattern.id === 'whether') {
  const positive = form(example.side,'converb_ip',2);
  const negative = form(example.side,example.future ? 'possessive_future' : 'possessive_past',person,true);
  const ending = example.subject ? '' : ((person === 2 || person === 5) ? 'n' : '') + harmony(negative.full).I;
  const phrase = positive.full + '-' + negative.full + ending;
  const caseNote = example.subject
   ? 'The whole phrase is the subject. It stays in the nominative.'
   : 'The whole phrase is the object. The accusative ending here is -' + ending + '.';
  const sideTense = example.future ? 'future' : example.past || tense === 'past' ? 'past' : 'present';
  let dependent = englishClause(english,example.sideEn,person,sideTense);
  if (example.future && tense === 'past') dependent = dependent.replace(' will ',' would ');
  const comment = {past:'məlum deyildi',present:'məlum deyil',future:'məlum olmayacaq'}[tense];
  const englishComment = {past:'It was unclear',present:'It is unclear',future:'It will be unclear'}[tense];
  if (example.subject) mainDetail.parts = [comment];
  return {
   before:join(example.subject ? capitalize(possessor) : 'Aysel ' + possessor, example.sideAz), phrase,
   after:example.subject ? comment : main.full,
   translation:join(example.subject ? englishComment : englishClause(english,example.mainEn,2,tense).replace(/^he /u,'Aysel '),'whether',dependent) + '.',
   details:[
    {label:'Affirmative half',parts:partsOf(positive),note:'This half keeps the same -ıb / -ib / -ub / -üb form.'},
    {label:'Negative half',parts:[...ownedParts(negative,person,true),ending].filter(Boolean),
     note:'The possessive ending agrees with ' + possessor + '. ' + caseNote},
    mainDetail
   ]
  };
 }

 const owned = form(example.side,'possessive_past');
 return {
  before:'Aysel ' + possessor, phrase:owned.full, after:join(example.noun,main.full),
  translation:join(englishClause(english,example.mainEn,2,tense).replace(/^he /u,'Aysel '),'the',example.nounEn,englishClause(english,example.sideEn,person,'past')) + '.',
  details:[
   {label:'Before the noun',parts:ownedParts(owned,person),note:possessor + ' identifies who did the action. The pattern describes ' + example.nounEn + '.'},
   mainDetail
  ]
 };
}

function mount({host, engine, study, navigate, onChange}) {
 const document = host.ownerDocument;
 const rules = {engine,english:root.ConjugationEnglish,harmony:root.ConjugationEngine.harmony};
 const states = new Map();
 const reduced = root.matchMedia('(prefers-reduced-motion: reduce)');
 function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
 }
 function button(label, cls, action) {
  const node = el('button',cls,label);node.type = 'button';node.addEventListener('click',action);return node;
 }
 function wheelButton(label, action) {
  // A touch can finish just after a swipe, when the browser may omit the click.
  let touch = null, handled = false;
  const node = button(label,'',event=>{
   if (!handled || event.detail === 0) action();
   handled = false;
  });
  node.addEventListener('pointerdown',event=>{
   handled = false;
   if (event.pointerType === 'touch') touch = {id:event.pointerId,x:event.clientX,y:event.clientY};
  });
  node.addEventListener('pointercancel',()=>{touch = null;});
  node.addEventListener('pointerup',event=>{
   if (touch?.id !== event.pointerId) return;
   const distance = Math.hypot(event.clientX-touch.x,event.clientY-touch.y);touch = null;
   if (distance > 10 || node.disabled) return;
   handled = true;action();
  });
  return node;
 }
 function select(label, options, chosen, action) {
  const field = el('div','pattern-field');
  const control = el('select'), caption = el('label','',label);
  control.id = 'pattern-' + label.toLowerCase();caption.htmlFor = control.id;
  for (const [value,text] of options) {
   const option = el('option','',text);
   option.value = value;option.selected = value === chosen;control.append(option);
  }
  control.addEventListener('change',()=>action(control.value));
  field.append(caption,control);return field;
 }
 function quiz(pattern) {
  const data = pattern.check;
  const section = el('section','study-section pattern-quiz');
  const example = el('p','pattern-quiz-example',data.az);example.lang = 'az';
  const answers = el('div','pattern-quiz-options'),feedback = el('p','pattern-quiz-feedback');
  feedback.setAttribute('role','status');
  for (const [index,choice] of data.choices.entries()) {
   const answer = button(choice,'study-button',()=>{
    const correct = index === data.answer;
    study.record({id:'pattern:' + pattern.id + ':' + study.day(),kind:'lesson',key:lessonKey(pattern.id),channel:'recognize',correct,condition:'independent',selfReported:false});
    for (const [i,option] of Array.from(answers.children).entries()) {
     option.disabled = true;
     if (i === data.answer || i === index) option.dataset.result = i === data.answer ? 'correct' : 'incorrect';
    }
    feedback.textContent = (correct ? 'Correct. ' : '') + data.explanation;
    onChange();
   });
   answers.append(answer);
  }
  section.append(el('h2','','Quick check'),example,answers,feedback);
  return section;
 }
 function open(id) {
  const pattern = patterns.find(item=>item.id === id) || patterns[0];
  if (!states.has(pattern.id)) states.set(pattern.id,{person:pattern.person ?? 0,tense:1,example:0});
  const state = states.get(pattern.id);
  const view = el('div','pattern-page'),builder = el('section','study-section pattern-builder');
  const selectors = el('div','pattern-selectors');
  selectors.append(
   select('Pattern',patterns.map(item=>[item.id,item.form+' · '+item.title]),pattern.id,value=>navigate('patterns/'+value,true)),
   select('Verbs',pattern.examples.map((item,index)=>[String(index),item.label || item.side + ' + ' + item.main]),String(state.example),value=>{
    state.example = Number(value);render();
   })
  );

  const people = el('div','pattern-people'),usesEmbeddedPerson = !pattern.row;
  people.setAttribute('role','group');
  people.setAttribute('aria-label',usesEmbeddedPerson?'Person inside the clause':'Person');
  for (const [index,name] of (usesEmbeddedPerson ? genitives : persons).entries()) {
   const control = wheelButton(name,()=>step('person',index - state.person));
   control.lang = 'az';
   people.append(control);
  }

  const time = el('div','pattern-time'),timeLabel = el('span','pattern-time-label');
  const earlier = wheelButton('↑',()=>step('tense',-1)),later = wheelButton('↓',()=>step('tense',1));
  earlier.setAttribute('aria-label','Earlier tense');later.setAttribute('aria-label','Later tense');
  time.append(earlier,timeLabel,later);

  const stage = el('div','pattern-wheel');
  stage.tabIndex = 0;
  stage.setAttribute('role','group');
  stage.setAttribute('aria-label','Sentence wheel');
  stage.setAttribute('aria-describedby','pattern-wheel-help');
  const output = el('div','pattern-wheel-output');
  output.setAttribute('aria-live','polite');output.setAttribute('aria-atomic','true');
  const sentence = el('p','pattern-sentence'),translation = el('p','pattern-translation');
  sentence.lang = 'az';output.append(sentence,translation);stage.append(output);

  const hint = el('p','study-note pattern-hint','Swipe ↑ ↓ for tense and ← → for person.');hint.id = 'pattern-wheel-help';
  const lesson = el('section','study-section pattern-lesson');
  const details = el('dl','pattern-breakdown');
  const source = el('a','pattern-source',pattern.source.title);
  source.href = pattern.source.url;source.target = '_blank';source.rel = 'noopener';
  lesson.append(el('h2','','How it works'),el('p','',pattern.explanation),details,source);
  builder.append(selectors,people,time,stage,hint);
  view.append(builder,lesson,quiz(pattern));host.replaceChildren(view);

  let drag = null, motion = null;
  function render() {
   const result = compose(rules,pattern,pattern.examples[state.example],state.person,tenses[state.tense].id);
   const marker = el('mark','pattern-highlight',result.phrase);
   sentence.replaceChildren(document.createTextNode(result.before+' '),marker,document.createTextNode(' '+result.after+'.'));
   translation.textContent = result.translation;
   timeLabel.textContent = tenses[state.tense].label + ' · ' + tenses[state.tense].az;
   earlier.disabled = state.tense === 0;later.disabled = state.tense === tenses.length - 1;
   Array.from(people.children).forEach((control,index)=>control.setAttribute('aria-pressed',String(index === state.person)));
   details.replaceChildren();
   for (const detail of result.details) {
    const row = el('div','pattern-breakdown-row'),description = el('dd');
    const tokens = el('div','pattern-parts');tokens.lang = 'az';
    for (const part of detail.parts) tokens.append(el('span','',part));
    description.append(tokens,el('p','',detail.note));row.append(el('dt','',detail.label),description);details.append(row);
   }
  }
  function step(axis, amount) {
   const next = bounds(state[axis] + amount,axis === 'person' ? persons.length : tenses.length);
   if (next === state[axis]) return;
   state[axis] = next;render();motion?.cancel();
   if (reduced.matches || !output.animate) return;
   const value = 16 * Math.sign(amount), offset = axis === 'person' ? 'translateX('+value+'px)' : 'translateY('+value+'px)';
   motion = output.animate([{transform:offset,opacity:.5},{transform:'none',opacity:1}],{duration:180,easing:'ease-out'});
  }
  stage.addEventListener('pointerdown',event=>{
   if (drag || event.button !== 0) return;
   drag = {id:event.pointerId,x:event.clientX,y:event.clientY};
   stage.setPointerCapture?.(event.pointerId);
  });
  stage.addEventListener('pointerup',event=>{
   if (drag?.id !== event.pointerId) return;
   const dx = event.clientX - drag.x,dy = event.clientY - drag.y;
   drag = null;
   const horizontal = Math.abs(dx) > Math.abs(dy);
   const travel = horizontal ? dx : dy;
   if (Math.abs(travel) >= 30) step(horizontal?'person':'tense',travel < 0 ? 1 : -1);
  });
  for (const type of ['pointercancel','lostpointercapture']) stage.addEventListener(type,event=>{
   if (drag?.id === event.pointerId) drag = null;
  });
  stage.addEventListener('keydown',event=>{
   const directions = {ArrowLeft:['person',-1],ArrowRight:['person',1],ArrowUp:['tense',-1],ArrowDown:['tense',1]};
   const direction = directions[event.key];
   if (!direction) return;
   event.preventDefault();step(...direction);
  });
  render();
 }
 return {open};
}

const api = {patterns,lessonKey,compose,mount};
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else root.SozStudyPatterns = api;
})(typeof window === 'undefined' ? globalThis : window);
