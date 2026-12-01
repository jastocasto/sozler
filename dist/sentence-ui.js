(function (root) {
'use strict';

const {interpret,examples,maxLength,key} = root.SozSentenceLookup;
const commonWords = new Set('a an the i you he she it we they me my our this that there to at of in for is are be was were have has with and or if but as on do does did can could may might will would mən sən o biz siz onlar bir bu və ya ilə üçün ki nə'.split(' '));

function dictionaryMatches(model, analyze, result) {
 const text = result.parts.filter(part=>!part.entry).map(part=>part.text).join(' ');
 const tokens = Array.from(new Set(text.toLocaleLowerCase(result.source).match(/[\p{L}\p{M}]+(?:[-'’][\p{L}\p{M}]+)*/gu)||[]))
  .filter(word=>word.length>2 && !commonWords.has(word)).slice(0,24);
 if (result.source === 'az') {
  return tokens.map(text=>{
   const node = model.resolveWord(text) || analyze?.(text).find(item=>item.node)?.node;
   return node?.en ? {text,node,gloss:node.en} : null;
  }).filter(Boolean).slice(0,8);
 }
 const candidates = new Map(), wanted = new Set(tokens);
 for (const node of model.nodes) {
  if (!node.en) continue;
  for (const part of node.en.split(/[,;]|\s+\/\s+/u)) {
   const term = key(part).replace(/^(?:to|an?|the) /u,'');
   if (!wanted.has(term)) continue;
   const rank = model.frequency(node)?.rank ?? Infinity;
   if (!candidates.has(term) || candidates.get(term).rank > rank) candidates.set(term,{text:term,node,gloss:node.az,rank});
  }
 }
 return tokens.map(text=>candidates.get(text)).filter(Boolean).slice(0,8);
}

function mount({host,model,analyze,navigate,openWord}) {
 const document = host.ownerDocument;
 function el(tag,cls,text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
 }
 function button(label,cls,action) {
  const node = el('button',cls,label);node.type = 'button';
  if (action) node.addEventListener('click',action);
  return node;
 }

 const pane = el('div','sentence-pane');
 const form = el('form','study-section sentence-form');
 const input = el('textarea','', '');
 input.id = 'sentenceText';input.rows = 3;input.maxLength = maxLength;
 input.placeholder = 'Type or paste an English or Azerbaijani sentence…';
 const caption = el('label','sentence-label','Sentence or phrase');caption.htmlFor = input.id;
 const language = el('select');
 language.id = 'sentenceLanguage';
 const direction = el('label','sentence-label','Source language');direction.htmlFor = language.id;
 for (const [value,label] of [['auto','Auto detect'],['en','English'],['az','Azerbaijani']]) {
  const option = el('option','',label);option.value = value;option.selected = value === 'auto';language.append(option);
 }
 const langControl = el('div','sentence-direction');langControl.append(direction,language);
 const controls = el('div','sentence-controls');
 const submit = button('Interpret','study-cta');submit.type = 'submit';
 controls.append(langControl,submit);
 const examplesRow = el('div','sentence-examples');
 examples.forEach((text,i)=>examplesRow.append(button(i?'Try the full sentence':'Try “a more traditional approach”','study-text-link',()=>open(text))));
 form.append(caption,input,controls,examplesRow);

 const output = el('div','sentence-output');
 const status = el('p','study-note sentence-status');status.setAttribute('role','status');
 pane.append(form,status,output);
 let requestId = 0;

 function textSection(title, text, lang) {
  const section = el('section','study-section sentence-answer');
  const content = el('p','sentence-answer-text',text);content.lang = lang;
  section.append(el('h2','',title),content);return section;
 }

 function renderFull(result) {
  const translation = textSection(result.source === 'en' ? 'Azerbaijani' : 'English',result.translation,result.source === 'en'?'az':'en');
  for (const note of result.notes) translation.append(el('p','study-note',note));
  output.append(translation);
  if (result.alternatives.length) {
   const ways = el('section','study-section sentence-variants');
   ways.append(el('h2','','Two other ways to say it'));
   result.alternatives.forEach((text,index)=>{
    const row = el('div','sentence-variant'),content = el('p','sentence-answer-text',text);
    content.lang = 'az';
    if (result.source === 'en') row.append(el('h3','',index===0?'Conversational':'More formal'));
    row.append(content);ways.append(row);
   });
   output.append(ways);
  }
  if (result.route) output.append(button('Explore the grammar','study-text-link',()=>navigate(result.route)));
 }

 function renderPartial(result,id) {
  const matches = result.parts.filter(part=>part.entry);
  status.textContent = matches.length ? 'Sozler recognized part of this sentence.' : 'This sentence is outside the patterns covered so far.';
  if (matches.length) {
   const section = el('section','study-section sentence-matches');
   section.append(el('h2','','Recognized parts'));
   for (const {text,entry} of matches) {
    const original = el('p','study-note',text);original.lang = result.source;
    const meaning = el('p','sentence-answer-text',result.source==='en'?entry.az[0]:entry.en);
    meaning.lang = result.source==='en'?'az':'en';section.append(original,meaning);
   }
   output.append(section);
   if (result.route) output.append(button('Explore the grammar','study-text-link',()=>navigate(result.route)));
  }
  const ready = ()=> {
   if (id !== requestId || !host.contains(output)) return;
   const words = dictionaryMatches(model,analyze,result);
   if (!words.length) return;
   const section = el('section','study-section sentence-matches');
   const list = el('ul','sentence-word-list');
   section.append(el('h2','','Dictionary matches'),list);
   for (const {text,node,gloss} of words) {
    const row = el('li');
    const openEntry = button(text===node.w?text:text+' → '+node.w,'study-text-link',()=>openWord(node.w));
    if (gloss) row.append(openEntry,el('span','study-note',gloss));
    else row.append(openEntry);
    list.append(row);
   }
   output.append(section);
  };
  try {
   const pending = model.ensureText();
   if (pending === true) ready();
   else Promise.resolve(pending).then(ready,ready);
  } catch { ready(); }
 }

 function clear() {
  requestId++;output.replaceChildren();status.textContent = '';
 }
 function run() {
  clear();
  const result = interpret(input.value,language.value);
  if (!result) {
   status.textContent = 'Enter a sentence or phrase.';
   input.focus();return;
  }
  if (result.complete) {
   renderFull(result);
   status.textContent = 'Interpretation ready.';
  } else renderPartial(result,requestId);
 }
 function open(text) {
  if (!host.contains(pane)) host.replaceChildren(pane);
  if (text === undefined) return;
  input.value = text.slice(0,maxLength);language.value = 'auto';run();
 }
 form.addEventListener('submit',event=>{event.preventDefault();run();});
 input.addEventListener('input',clear);language.addEventListener('change',clear);
 return {open};
}

root.SozSentenceUI = {mount};
})(window);
