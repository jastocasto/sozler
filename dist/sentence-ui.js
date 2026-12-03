(function (root) {
'use strict';

const {interpret,maxLength,key} = root.SozSentenceLookup;
// ES module loaders remember failed URLs for the life of a page. Share each
// successful load, and give a failed load a fresh URL on recovery.
const runtimeFiles={context:'./translator/context.js?v=8ea4a9ff98e36a1a',engine:'./translator/engine.js?v=7c781a932e9f4517',register:'./translator/register.js?v=12b96e8d78b64edf'};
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
 const fields={}, variantSlots={}, sheets={};
 const spelling=el('p','interpret-spelling');
 spelling.id='interpret-az-spelling';spelling.lang='az';
 let first='en';
 const swap=button('','interpret-switch',()=>{
  first=first==='en'?'az':'en';
  panels.replaceChildren(sheets[first],swap,sheets[first==='en'?'az':'en']);
  swap.focus();
 });
 swap.setAttribute('aria-label','Dillərin yerini dəyiş');swap.title='Dillərin yerini dəyiş';
 swap.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h16m-4-4 4 4-4 4M21 16H5m4-4-4 4 4 4"/></svg>';
 for (const [lang,name,hint] of [['en','İngiliscə','Type in English…'],['az','Azərbaycanca','Azərbaycanca yazın…']]) {
  const panel=el('div','interpret-panel'), field=el('textarea'), label=el('label','',name);
  field.id='interpret-'+lang;field.lang=lang;field.rows=4;field.maxLength=maxLength;field.placeholder=hint;
  label.setAttribute('for',field.id);label.lang='az';panel.dataset.lang=lang;sheets[lang]=panel;
  fields[lang]=field;
  field.addEventListener('compositionstart',()=>edit(lang,true));
  field.addEventListener('input',event=>edit(lang,event.isComposing || composing===lang));
  field.addEventListener('compositionend',()=>edit(lang,false));
  variantSlots[lang]=el('div','interpret-variants');
  panel.append(label,field,variantSlots[lang]);panels.append(panel);
 }
 fields.az.after(spelling);
 fields.az.setAttribute('aria-describedby',spelling.id);
 panels.replaceChildren(sheets.en,swap,sheets.az);
 const status=el('p','study-note sentence-status');status.setAttribute('role','status');
 const retry=button('Yenidən tərcümə et','study-text-link',()=>edit(source,false,true));
 const extras=el('div','interpret-extras');
 retry.hidden=true;
 pane.append(panels,status,retry,extras);
 let source='en',revision=0,timer,variantTimer,composing=null,visible=false,unfinished=false;
 let busy=false,queued=null;
 function target(){return source==='en'?'az':'en';}
 function showVariants(job,answer,machine,context){
  const lang=target(),slot=variantSlots[lang];
  const list=el('ul','interpret-variant-list');
  list.setAttribute('aria-label','Başqa tərcümələr');
  slot.replaceChildren(list);
  // Compare wording without equating different sentence types or numbers.
  const normalize=text=>text.normalize('NFC').replace(/[’‘]/gu,"'").replace(/\s+/gu,' ').trim();
  const seen=new Set([normalize(answer)]);
  const current=()=>visible && job.id===revision && slot.contains(list);
  function add(label,text){
   if(!current() || !text || seen.has(normalize(text)) || list.childElementCount>=2)return;
   seen.add(normalize(text));
   const labels={'Conversational':'Danışıq dili','More formal':'Daha rəsmi','Alternative':'Başqa variant','More literal':'Sözbəsöz'};
   const item=el('li'),phrase=el('span','',text);phrase.lang=lang;
   item.append(el('span','interpret-variant-label',labels[label]||label),phrase);list.append(item);
  }
  if(job.spellings){
   for(const [word,meaning] of job.spellings.slice(1))add(word,meaning);
   return;
  }
  if(job.community){
   if(job.community.group)add('Qrup mənasında',job.community.group);
   return;
  }
  job.result.alternatives.forEach((text,i)=>add(i?'More formal':'Conversational',text));
  if(list.childElementCount===2)return;
  loadRuntime('register').then(async({readings})=>{
   const wording=(await context?.habitAlternative?.(answer,lang))||(await context?.timeAlternative?.(answer,lang));
   if(wording)add(wording.label,wording.text);
   for(const {label,text} of readings(answer,lang))add(label,text);
  }).catch(()=>{});
  if(machine)variantTimer=setTimeout(async()=>{
   try{
    if(!current() || list.childElementCount===2 || document.hidden)return;
    const engine=await loadRuntime('engine');
    for(const beam of [1,5]){
     if(!current() || list.childElementCount===2 || document.hidden)return;
     const reading=await engine.translate(job.text,job.result.source,()=>{},beam,reviewedSentence,context);
     if(!context?.translationChecks(job.text,reading,job.result.source).length)add('Alternative',reading);
    }
   }catch { /* The main translation and existing variants remain available. */ }
  },1200);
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
 function more(result,original,expression,machine,notes) {
  const disclosure=el('details','interpret-more');
  disclosure.append(el('summary','','İfadəni araşdır'));
  disclosure.addEventListener('toggle',async()=>{
   if(!disclosure.open || disclosure.childElementCount>1)return;
   const content=el('div','interpret-readings');disclosure.append(content);
   for(const note of [...result.notes,...notes])content.append(el('p','study-note',note));
   if(result.route)content.append(button('Explore the grammar','study-text-link',()=>navigate(result.route)));
   if(expression)content.append(button(expression.node.w,'study-text-link',()=>openWord(expression.node.w)));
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
 function fitResult(field){
  if(!field.classList.contains('interpret-result') || !field.clientWidth)return;
  field.style.height='';
  if(!root.CSS?.supports?.('field-sizing','content') || field.scrollHeight>field.clientHeight){
   field.style.height='auto';
   field.style.height=field.scrollHeight+'px';
  }
 }
 // A phone can rewrap the same answer after rotation, zoom or a font change.
 const widths=new WeakMap();
 const resize=root.ResizeObserver && new root.ResizeObserver(entries=>{
  for(const {target,contentRect} of entries){
   if(widths.get(target)===contentRect.width)continue;
   widths.set(target,contentRect.width);
   fitResult(target);
  }
 });
 document.fonts?.ready.then(()=>Object.values(fields).forEach(fitResult));
 function complete(job,answer,expression=null,machine=false,notes=[],context=null) {
  if(job.id!==revision || !visible)return;
  const field=fields[target()];
  field.value=answer;field.rows=1;field.classList.add('interpret-result');
  fitResult(field);
  status.textContent='';unfinished=false;
  showVariants(job,answer,machine,context);
  more(job.result,job.text,expression,machine,notes);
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
   complete(job,answer,null,true,notes,context);
  } catch(error){fail(job,error);}
  finally{
   busy=false;
   const next=queued;queued=null;
   if(next)next();
  }
 }
 async function run(id,detectChat=false){
  if(!visible || id!==revision)return;
  const input=fields[source].value;
  const text=root.SozSentenceLookup.captionText(input).trim(),result=interpret(text,source);
  if(!result){unfinished=false;status.textContent='';return;}
  const job={id,text,result};
  if(result.complete){
   complete(job,result.translation);
   if(source!=='az')return;
   unfinished=true; // Resume the spelling check if the user leaves before it finishes.
  }else status.textContent='Tərcümə edilir…';
  try{
   const context=await loadRuntime('context').catch(()=>null);
   if(id!==revision)return;
   if(source==='en' && (job.community=context?.communityTitle?.(text))){
    complete(job,job.community.answer);return;
   }
   if(detectChat && context?.readChatText){
    const restored=await context.readChatText(text);
    if(id!==revision)return;
    const words=s=>s.toLocaleLowerCase('az').match(/[\p{L}]+/gu)||[];
    const raw=words(text),fixed=words(restored);
    const changed=raw.filter((w,i)=>w!==fixed[i]).length;
    if(context.spellingReadings?.(text)||changed>=2||raw.length===1&&changed===1){
     fields.az.value=text;edit('az',false,true);return;
    }
   }
   if(source==='az'){
    job.spellings=context?.spellingReadings?.(text,{preserveInput:true});
    if(job.spellings){
     const options=job.spellings.map(([word])=>word).join(' / ');
     spelling.replaceChildren(el('span','interpret-variant-label','Mümkün yazılışlar '),options);
     complete(job,job.spellings[0][1]);return;
    }
    const restored=await context?.readChatText?.(input) ?? input;
    if(id!==revision)return;
    if(restored.normalize('NFC')!==input.normalize('NFC')){
     spelling.replaceChildren(el('span','interpret-variant-label','Yazılış təklifi '),restored);
    }
    if(result.complete){unfinished=false;return;}
    job.text=root.SozSentenceLookup.captionText(restored).trim();
    if(job.text!==text){
     job.result=interpret(job.text,source);
     if(job.result?.complete){complete(job,job.result.translation);return;}
    }
    const reply=context?.chatReply?.(job.text);
    if(reply){complete(job,reply);return;}
   }
   if(source==='az' && job.text.includes(' ') && job.text.length<=60){
    try {await model.ensureText();} catch { /* The language pack also works without the dictionary. */ }
    if(id!==revision)return;
    const expression=expressionReading(job.text);
    if(expression){complete(job,expression.text,expression);return;}
   }
   const answer=context?.scheduleReading(job.text,source);
   if(answer)complete(job,answer);
   else await machineReading(job,context);
  }catch(error){fail(job,error);}
 }
 function edit(lang,inComposition=false,immediate=false,detectChat=false){
  clearTimeout(timer);clearTimeout(variantTimer);queued=null;
  const id=++revision;
  source=lang;composing=inComposition?lang:null;
  spelling.replaceChildren();
  for(const lang of ['en','az']){
   variantSlots[lang].replaceChildren();fields[lang].classList.remove('interpret-result');
   fields[lang].rows=4;fields[lang].style.height='';
  }
  fields[target()].value='';extras.replaceChildren();retry.hidden=true;status.textContent='';
  unfinished=Boolean(fields[source].value.trim());
  if(!unfinished || inComposition || !visible)return;
  if(immediate)run(id,detectChat);
  else timer=setTimeout(()=>run(id),350);
 }
 function open(text){
  if(!host.contains(pane))host.replaceChildren(pane);
  visible=true;
  for(const field of Object.values(fields)){resize?.observe(field);fitResult(field);}
  if(text===undefined){
   if(unfinished)edit(source,false,true);
   return;
  }
  const result=interpret(text);
  let lang=result?.source || 'en';
  if(lang==='en' && !result?.complete && !result?.parts.some(part=>part.entry)){
   const tokens=text.toLocaleLowerCase('az').match(/[\p{L}]+/gu)||[];
   const known=tokens.filter(word=>word.length>1 && (model.byWord.has(word)||root.WordWeb?.chatReading(word))).length;
   const typed=text.trim().toLocaleLowerCase('az').replace(/[.!?]+$/u,'');
   const chatPhrase=root.SozUsageEvidence?.phrases.some(p=>p.textings?.includes(typed));
   if(model.byWord.has(text.trim().toLocaleLowerCase('az').replace(/[.!]$/u,'')) ||
      chatPhrase || known>=2 && known/tokens.length>=0.6 && !/\b(the|is|and|would|have|this|from|was|were|you|will|can|your)\b/iu.test(text))lang='az';
  }
  const detectChat=lang==='en'&&!result?.complete&&!result?.parts.some(part=>part.entry)&&
   !/\b(?:the|is|and|would|have|this|from|was|were|you|will|can|your|my|with|please)\b/iu.test(text);
  fields[lang].value=text.slice(0,maxLength);edit(lang,false,true,detectChat);
 }
 function close(){
  resize?.disconnect();
  visible=false;revision++;clearTimeout(timer);clearTimeout(variantTimer);queued=null;composing=null;
 }
 return {open,close};
}

async function translatePassage(text,progress,source='az',span) {
 const engine=await loadRuntime('engine');
 if(span&&source==='az'){
  const aligned=await engine.translateSelection(text,span,progress);
  if(aligned)return aligned;
 }
 const context=await loadRuntime('context').catch(()=>null);
 return engine.translate(text,source,progress,3,undefined,context);
}
root.SozSentenceUI = {mount,translatePassage};
})(window);
