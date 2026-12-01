(function (root) {
'use strict';

const {interpret,maxLength,key} = root.SozSentenceLookup;
// ES module loaders remember failed URLs for the life of a page. Share each
// successful load, and give a failed load a fresh URL on recovery.
const runtimeFiles={context:'./translator/context.js?v=8880694ce68872d9',engine:'./translator/engine.js?v=5f46c52bfe584c8f',register:'./translator/register.js?v=b35698862593382e'};
const modules=new Map(),attempts=new Map();
function loadRuntime(name){
 if(modules.has(name))return modules.get(name);
 const attempt=attempts.get(name)||0;
 const path=runtimeFiles[name]+(attempt?'&retry='+attempt:'');
 const pending=import(path).catch(cause=>{
  modules.delete(name);attempts.set(name,attempt+1);
  if(attempt===0)return loadRuntime(name);
  const error=new Error('Translator module unavailable',{cause});
  error.userMessage='The translator software could not load. Check your connection and tap Retry translation.';
  throw error;
 });
 modules.set(name,pending);return pending;
}
const commonWords = new Set('a an the i you he she it we they me my our this that there to at of in for is are be was were have has with and or if but as on do does did can could may might will would mən sən o biz siz onlar bir bu və ya ilə üçün ki nə'.split(' '));

// Search continuous spans so punctuation cannot join words from different clauses.
// Use inflection analysis only when the span begins like a dictionary expression.
const phraseHeads = new WeakMap();
function dictionaryPhrases(model,analyze,text) {
 let heads=phraseHeads.get(model);
 if (!heads) {
  heads=new Set();
  for (const node of model.nodes) if (node.w.includes(' ')) heads.add(node.w.split(' ')[0].toLocaleLowerCase('az'));
  phraseHeads.set(model,heads);
 }
 const matches=[],seen=new Set();
 let remaining=72;
 for (const part of text.toLocaleLowerCase('az').match(/[\p{L}\p{M}-]+(?:[^\S\r\n]+[\p{L}\p{M}-]+)+/gu)||[]) {
  const tokens=part.trim().split(/\s+/u).slice(0,remaining);
  remaining-=tokens.length;
  for (let i=0;i<tokens.length-1;i++) {
   if (!heads.has(tokens[i])) continue;
   for (let end=Math.min(i+5,tokens.length);end>i+1;end--) {
    const span=tokens.slice(i,end).join(' ');
    const exact=model.byWord.get(span);
    const form=exact?null:analyze?.(span)?.find(item=>!item.loose && item.node?.w.includes(' '));
    const entry=exact || form?.node;
    if (!entry?.en) continue;
    if (!seen.has(entry.w)) matches.push({text:span,node:entry,gloss:entry.en});
    seen.add(entry.w);i=end-1;break;
   }
   if (matches.length>=8) return matches;
  }
  if (!remaining) break;
 }
 return matches;
}
function dictionaryMatches(model, analyze, result) {
 const text = result.parts.filter(part=>!part.entry).map(part=>part.text).join(' ');
 const tokens = Array.from(new Set(text.toLocaleLowerCase(result.source).match(/[\p{L}\p{M}]+(?:[-'’][\p{L}\p{M}]+)*/gu)||[]))
  .filter(word=>word.length>2 && !commonWords.has(word)).slice(0,24);
 if (result.source === 'az') {
  const phrases=dictionaryPhrases(model,analyze,result.parts.filter(part=>!part.entry).map(part=>part.text).join(' · '));
  const singles=tokens.map(text=>{
   const node = model.resolveWord(text) || analyze?.(text).find(item=>item.node)?.node;
   return node?.en ? {text,node,gloss:node.en} : null;
  }).filter(Boolean);
  return [...phrases,...singles].slice(0,8);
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

 const pane=el('div','interpret');
 const panels=el('div','interpret-panels');
 const fields={};
 for (const [lang,name,hint] of [['en','English','Type in English…'],['az','Azərbaycan dili','Azərbaycanca yazın…']]) {
  const panel=el('div','interpret-panel'), field=el('textarea'), label=el('label','',name);
  field.id='interpret-'+lang;field.lang=lang;field.rows=4;field.maxLength=maxLength;field.placeholder=hint;
  label.setAttribute('for',field.id);label.lang=lang;
  fields[lang]=field;
  field.addEventListener('compositionstart',()=>edit(lang,true));
  field.addEventListener('input',event=>edit(lang,event.isComposing || composing===lang));
  field.addEventListener('compositionend',()=>edit(lang,false));
  panel.append(label,field);panels.append(panel);
 }
 const status=el('p','study-note sentence-status');status.setAttribute('role','status');
 const retry=button('Retry translation','study-text-link',()=>edit(source,false,true));
 const extras=el('div','interpret-extras');
 retry.hidden=true;
 pane.append(panels,status,retry,extras);
 let source='en',revision=0,timer,composing=null,visible=false,unfinished=false;
 let busy=false,queued=null;
 function target(){return source==='en'?'az':'en';}
 function textSection(title, text, lang) {
  const section = el('section','study-section sentence-answer');
  const content = el('p','sentence-answer-text',text);content.lang = lang;
  section.append(el('h2','',title),content);return section;
 }

 function literalReading(original,source,installed) {
  const section=el('details','study-section sentence-literal');
  const label=el('summary','','Literal · word by word');
  section.append(label,el('p','study-note','Words in their original order. An idiom or verb ending can change their meaning in the sentence.'));
  const list=el('ol','sentence-literal-words');
  const go=button(installed?'Show word meanings':'Show word meanings · language pack may download','study-button',async()=>{
   go.disabled=true;
   try {
    const engine=await loadRuntime('engine');
    const words=original.match(/[\p{L}\p{M}\d]+(?:[-’'][\p{L}\p{M}]+)*/gu)||[];
    const unique=[...new Set(words.map(w=>w.toLocaleLowerCase(source)))];
    const meanings=await engine.translateParts(unique,source);
    const byWord=new Map(unique.map((w,i)=>[w,meanings[i]]));
    if (source==='en' && byWord.has('the')) byWord.set('the','definite article · usually no separate word');
    list.replaceChildren();
    for(const w of words){
     const row=el('li'),head=el('strong','',w);
     row.append(head,el('span','',byWord.get(w.toLocaleLowerCase(source))||'—'));list.append(row);
    }
    go.remove();
   } catch {go.disabled=false;go.textContent='Retry word meanings';}
  });
  section.append(go,list);return section;
 }
 function expressionReading(text) {
  const phrase=text.trim().toLocaleLowerCase('az').replace(/[.!]$/u,'').replace(/\s+/gu,' ');
  if (!phrase.includes(' ') || phrase.length>60 || /[^\p{L} -]/u.test(phrase)) return null;
  const node=model.byWord.get(phrase);
  if (node?.en) return {node,text:node.en,label:'dictionary meaning'};
  const forms=(analyze?.(phrase)||[]).filter(f=>!f.loose && f.kind==='verb' && f.node?.w.includes(' '));
  if (!forms.length || !forms[0].english || forms.some(f=>f.english!==forms[0].english)) return null;
  return {node:forms[0].node,text:forms[0].english,label:'grammatical reading'};
 }
 function reviewedSentence(text,source) {
  const result=interpret(text,source);
  if (!result?.complete && source==='az') {
   const form=expressionReading(text);
   if (form?.label==='grammatical reading') return /[.!]$/u.test(text)?form.text.replace(/[.!]$/u,'')+text.at(-1):form.text;
  }
  if (!result?.complete || (text.endsWith('?') && !result.translation.endsWith('?'))) return '';
  const ending=text.match(/[.!?]$/u);
  return ending && !/[.!?]$/u.test(result.translation)?result.translation+ending[0]:result.translation;
 }
 function more(result,original,answer,expression,machine,notes) {
  const disclosure=el('details','interpret-more');
  disclosure.append(el('summary','','Explore wording'));
  const lang=target();
  disclosure.addEventListener('toggle',async()=>{
   if(!disclosure.open || disclosure.childElementCount>1)return;
   const content=el('div','interpret-readings');disclosure.append(content);
   for(const note of [...result.notes,...notes])content.append(el('p','study-note',note));
   if(result.route)content.append(button('Explore the grammar','study-text-link',()=>navigate(result.route)));
   if(expression)content.append(button(expression.node.w,'study-text-link',()=>openWord(expression.node.w)));
   const variants=el('div','interpret-variants');content.append(variants);
   if(result.source==='en' && result.alternatives.length) {
    result.alternatives.forEach((text,i)=>variants.append(textSection(i?'More formal':'Conversational',text,lang)));
   } else {
    loadRuntime('register').then(({readings})=>{
     for(const row of readings(answer,lang))variants.append(textSection(row.label,row.text,lang));
    }).catch(()=>{});
   }
   if(machine){
    const compare=button('Compare phrasings','study-text-link',async()=>{
     compare.disabled=true;
     try {
      const engine=await loadRuntime('engine');
      const seen=new Set([answer,...Array.from(variants.querySelectorAll('p'),p=>p.textContent)]);
      let added=0;
      for(const beam of [1,5]){
       if(!visible || !extras.contains(disclosure))return;
       const reading=await engine.translate(original,result.source,()=>{},beam,reviewedSentence);
       if(reading && !seen.has(reading)){seen.add(reading);added++;variants.append(textSection('Alternative reading',reading,lang));}
      }
      compare.replaceWith(el('p','study-note',added?'Alternative readings are machine translations.':'The model returned the same wording.'));
     } catch {compare.disabled=false;compare.textContent='Retry comparison';}
    });
    content.append(compare);
   }
   content.append(literalReading(original,result.source,machine));
   if(!result.complete){
    try {
     await model.ensureText();
     if(!extras.contains(disclosure))return;
     const words=dictionaryMatches(model,analyze,result);
     if(words.length){
      const list=el('ul','sentence-word-list');
      for(const {text,node} of words){
       const item=el('li');item.append(button(text===node.w?text:text+' → '+node.w,'study-text-link',()=>openWord(node.w)));list.append(item);
      }
      content.append(list);
     }
    } catch {}
   }
  });
  extras.replaceChildren(disclosure);
 }
 function complete(job,answer,expression=null,machine=false,notes=[]) {
  if(job.id!==revision || !visible)return;
  fields[target()].value=answer;
  status.textContent='';unfinished=false;
  more(job.result,job.text,answer,expression,machine,notes);
 }
 function fail(job,error){
  if(job.id!==revision || !visible)return;
  status.textContent=error?.userMessage || 'Translation could not finish on this device.';
  retry.hidden=false;
 }
 async function machineReading(job,context){
  if(busy){queued=()=>machineReading(job,context);return;}
  busy=true;
  try{
   const engine=await loadRuntime('engine');
   if(job.id!==revision || !visible)return;
   const answer=await engine.translate(job.text,job.result.source,message=>{
    if(job.id===revision && visible)status.textContent=message;
   },3,reviewedSentence,context);
   let notes=[];
   try {notes=context?.translationChecks(job.text,answer,job.result.source)||[];} catch {}
   complete(job,answer,null,true,notes);
  } catch(error){fail(job,error);}
  finally{
   busy=false;
   const next=queued;queued=null;
   if(next)next();
  }
 }
 async function run(id){
  if(!visible || id!==revision)return;
  const text=fields[source].value.trim(),result=interpret(text,source);
  if(!result){unfinished=false;status.textContent='';return;}
  const job={id,text,result};
  if(result.complete){complete(job,result.translation);return;}
  status.textContent='Interpreting…';
  try{
   if(source==='az' && text.includes(' ') && text.length<=60){
    try {await model.ensureText();} catch { /* The language pack also works without the dictionary. */ }
    if(id!==revision)return;
    const expression=expressionReading(text);
    if(expression){complete(job,expression.text,expression);return;}
   }
   const context=await loadRuntime('context').catch(()=>null);
   if(id!==revision)return;
   const answer=context?.scheduleReading(text,source);
   if(answer)complete(job,answer);
   else await machineReading(job,context);
  }catch(error){fail(job,error);}
 }
 function edit(lang,inComposition=false,immediate=false){
  clearTimeout(timer);queued=null;
  const id=++revision;
  source=lang;composing=inComposition?lang:null;
  fields[target()].value='';extras.replaceChildren();retry.hidden=true;status.textContent='';
  unfinished=Boolean(fields[source].value.trim());
  if(!unfinished || inComposition || !visible)return;
  if(immediate)run(id);
  else timer=setTimeout(()=>run(id),350);
 }
 function open(text){
  if(!host.contains(pane))host.replaceChildren(pane);
  visible=true;
  if(text===undefined){
   if(unfinished)edit(source,false,true);
   return;
  }
  const result=interpret(text);
  let lang=result?.source || 'en';
  if(lang==='en' && !result?.complete && !result?.parts.some(part=>part.entry)){
   const tokens=text.toLocaleLowerCase('az').match(/[\p{L}]+/gu)||[];
   const known=tokens.filter(word=>word.length>1 && model.byWord.has(word)).length;
   if(model.byWord.has(text.trim().toLocaleLowerCase('az').replace(/[.!]$/u,'')) ||
      known>=2 && known/tokens.length>=0.6 && !/\b(the|is|and|would|have|this|from|was|were|you|will|can|your)\b/iu.test(text))lang='az';
  }
  fields[lang].value=text.slice(0,maxLength);edit(lang,false,true);
 }
 function close(){
  visible=false;revision++;clearTimeout(timer);queued=null;composing=null;
 }
 return {open,close};
}

root.SozSentenceUI = {mount};
})(window);
