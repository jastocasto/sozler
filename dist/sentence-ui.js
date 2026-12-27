(function (root) {
'use strict';

const {interpret,maxLength,characterCount,key} = root.SozSentenceLookup;
// ES module loaders remember failed URLs for the life of a page. Share each
// successful load, and give a failed load a fresh URL on recovery.
const runtimeFiles={normalization:'./translator/text-normalization.js?v=da7102cae0a45356',context:'./translator/context.js?v=e3e1bd3c2b63dc7a',engine:'./translator/engine.js?v=e91cab12aad7c0c0',register:'./translator/register.js?v=c65a441649518f69'};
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
 const fields={}, variantSlots={}, sheets={}, counts={};
 const spelling=el('p','interpret-spelling');
 spelling.id='interpret-spelling';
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
  field.id='interpret-'+lang;field.lang=lang;field.rows=4;field.placeholder=hint;
  label.setAttribute('for',field.id);label.lang='az';panel.dataset.lang=lang;sheets[lang]=panel;
  fields[lang]=field;
  field.addEventListener('compositionstart',()=>edit(lang,true));
  field.addEventListener('input',event=>edit(lang,event.isComposing || composing===lang));
  field.addEventListener('compositionend',()=>edit(lang,false));
  variantSlots[lang]=el('div','interpret-variants');
  const counter=counts[lang]=el('small','interpret-count','0 / 3 000');
  counter.id='interpret-count-'+lang;counter.hidden=lang!=='en';
  field.setAttribute('aria-describedby',counter.id+' interpret-status');
  const heading=el('div','interpret-heading');heading.append(label,counter);
  panel.append(heading,field,variantSlots[lang]);panels.append(panel);
 }
 fields.az.after(spelling);

 panels.replaceChildren(sheets.en,swap,sheets.az);
 const status=el('p','study-note sentence-status');status.id='interpret-status';status.setAttribute('role','status');
 const retry=button('Yenidən tərcümə et','study-text-link',()=>edit(source,false,true));
 const extras=el('div','interpret-extras');
 retry.hidden=true;
 pane.append(panels,status,retry,extras);
 let source='en',revision=0,timer,composing=null,visible=false,unfinished=false;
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
  // Show the less usual form beside the everyday greeting only for a
  // standalone salutation. A sentence about health is a different reading.
  if(lang==='az' && /^(?:hello|hi|hi there|greetings)[!.]*$/iu.test(job.text)){
   add('Az işlənən salamlaşma','Əsənliklər'+(job.text.match(/[!.]+$/u)?.[0]||'!'));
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

 }

 function literalReading(original,source) {
  const section=el('details','study-section sentence-literal');
  const label=el('summary','','Literal · word by word');
  section.append(label,el('p','study-note','Words in their original order. An idiom or verb ending can change their meaning in the sentence.'));
  const list=el('ol','sentence-literal-words');
  const go=button('Show word meanings','study-button',async()=>{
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
   const context=await loadRuntime('context').catch(()=>null);
   if(!extras.contains(disclosure))return;
   const match=context?.readMessage?.(original,result.source);
   const lesson=root.SozLessonLinks.match(original,result.source);
   if(lesson){
    const label=lesson.route.startsWith('build/')?'Cümləni qur · bu cümlə':'Söhbəti davam etdir';
    content.append(button(label,'study-text-link',()=>navigate(lesson.route)));
    for(const word of [lesson.word,...lesson.others]){
     if(word!==match?.word&&word!==expression?.node.w&&model.byWord.has(word))
      content.append(button(word,'study-text-link',()=>openWord(word)));
    }
   }
   if(match?.sentences){
    const seen=new Set();
    for(const {word,sense} of match.sentences){
     if(!word||seen.has(word)||!model.byWord.has(word))continue;
     seen.add(word);
     content.append(button(word,'study-text-link',()=>openWord(word,null,sense)));
    }
   }
   if(expression&&expression.node.w!==match?.word)content.append(button(expression.node.w,'study-text-link',()=>openWord(expression.node.w)));
   const entry=root.SozPhraseBook?.find(match?.phrase||(result.source==='az'?original:fields.az.value));
   if(entry)content.append(button('İfadə kitabı · '+entry.phrase,'study-text-link',()=>navigate('phrases/'+encodeURIComponent(entry.phrase))));
   // Open the exact blank, including its base word, rather than a random
   // question for this verb. Reuse the stable lesson key from Formanı seç.
   if(match?.word&&match.az&&root.SozFormPractice){
    const key=s=>s.toLocaleLowerCase('az').replace(/[.!?…]+$/u,'');
    const drill=root.SozFormPractice.items.find(row=>row.verb===match.word&&key(row.az)===key(match.az));
    if(drill)content.append(button('Formanı seç · bu cümlə','study-text-link',()=>navigate('forms/'+encodeURIComponent(drill.key))));
   }
   if(match?.exercise){
    const route='forms/change/'+match.exercise.map(encodeURIComponent).join('/');
    content.append(button('Cümləni dəyiş','study-text-link',()=>navigate(route)));
   }
   if(match?.word && model.byWord.has(match.word)){
    if(!match.sense)content.append(button(match.word,'study-text-link',()=>openWord(match.word)));
    const node=model.byWord.get(match.word);
    try {await model.ensureCardSenses(node);} catch { /* The dictionary link also works during a retry. */ }
    if(!extras.contains(disclosure))return;
    for(const id of [match.sense,match.also].filter(Boolean)){
     const sense=node.bilingualSenses?.find(s=>s.id===id);
     const title=match.also?(id==='market'?'bazara':'bazar günü'):match.word;
     content.append(button(title,'study-text-link',()=>openWord(match.word,null,id)));
     if(!sense)continue;
     const gloss=el('p','study-note',sense.en);gloss.lang='en';
     content.append(el('p','',sense.az),gloss);
    }
   }
   if(match?.reply){
    const reveal=el('details','phrase-reply'),en=el('p','phrase-gloss',match.reply[1]);en.lang='en';
    reveal.append(el('summary','','Sən nə deyərdin?'),el('p','phrase-example',match.reply[0]),en);
    content.append(reveal);
   }
   for(const phrase of context?.idiomsIn?.(original,result.source)||[])
    if(phrase!==expression?.node.w&&model.byWord.has(phrase))content.append(button(phrase,'study-text-link',()=>openWord(phrase)));
   content.append(literalReading(original,result.source));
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
   const progress=message=>{if(job.id===revision&&visible)status.textContent=message;};
   const reading=await engine.translateDetailed(job.original,job.result.source,progress,reviewedSentence);
   if(job.id!==revision||!visible)return;
   if(reading.complete)complete(job,reading.text,null,true,[],context);
   else {
    const field=fields[target()];
    field.value=reading.text;field.rows=1;field.classList.add('interpret-result');fitResult(field);
    status.textContent='⟦ ⟧ içindəki hissələr üçün tərcümə tapılmadı.';
    unfinished=false;more(job.result,job.text,null,false,[]);
   }
   if(reading.fallbackReason){
    const notes={
     'unsupported-device':'Bu brauzerdə lüğət və qrammatika ilə tərcümə edildi.',
     'model-unavailable':'Dil paketi açıla bilmədi. Tərcümə üçün lüğət və qrammatikadan istifadə edildi.',
     'incomplete-output':'Bəzi hissələr üçün lüğət və qrammatikadan istifadə edildi.'
    };
    const note=notes[reading.fallbackReason];
    status.textContent=[note,status.textContent].filter(Boolean).join(' ');
    retry.hidden=reading.fallbackReason==='unsupported-device';
   }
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
  const job={id,text,result,original:root.SozSentenceLookup.captionText(input)};
  // A recognized form label does not need the large dictionary, a
  // language pack or a second guess from the chat spelling pass.
  const acronym=root.SozAcronyms?.translate(text,source);
  if(acronym){
   const fixed=source==='az'?root.SozAcronyms.canonical(text):text;
   if(fixed!==text)spelling.replaceChildren(el('span','interpret-variant-label','Yazılış təklifi '),fixed);
   complete(job,acronym);return;
  }
  const reviewedWhole=result.complete&&!/[\r\n]/u.test(text);
  if(reviewedWhole){
   complete(job,result.translation);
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
    const normalization=await loadRuntime('normalization').catch(()=>null);
    if(id!==revision)return;
    const mixed=normalization&&normalization.nativeCodeSwitch(text)!==text;
    if(mixed||context.everyday?.(text,'az')||context.spellingReadings?.(text)||changed>=2||raw.length===1&&changed===1){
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
    const suggestion=!reviewedWhole&&context?.readMessage?.(text,'az');
    if(suggestion?.caseSuggestion){
     spelling.replaceChildren(el('span','interpret-variant-label','Hal təklifi '),suggestion.az);
     job.text=suggestion.az;
     job.result=interpret(job.text,source);
     complete(job,suggestion.en);return;
    }
    const normalize=await loadRuntime('normalization').catch(()=>null);
    const restored=await normalize?.spelling(input,'az') ?? input;
    if(id!==revision)return;
    if(restored.normalize('NFC')!==input.normalize('NFC')){
     spelling.replaceChildren(el('span','interpret-variant-label','Yazılış təklifi '),restored);
    }
    if(reviewedWhole){unfinished=false;return;}
    job.text=root.SozSentenceLookup.captionText(restored).trim();
    if(job.text!==text){
     job.result=interpret(job.text,source);
     if(job.result?.complete&&!/[\r\n]/u.test(job.text)){complete(job,job.result.translation);return;}
    }
    const reply=context?.chatReply?.(job.text);
    if(reply){complete(job,reply);return;}
   }
   if(source==='en'){
    const normalize=await loadRuntime('normalization').catch(()=>null);
    const fixed=await normalize?.spelling(input,'en')??input;
    if(id!==revision)return;
    if(fixed!==input)spelling.replaceChildren(el('span','interpret-variant-label','Yazılış təklifi '),fixed);
    if(reviewedWhole){unfinished=false;return;}
   }
   const pattern=context?.readMessage?.(job.text,source);
   if(pattern){complete(job,source==='az'?pattern.en:pattern.az);return;}
   if(source==='az' && job.text.includes(' ') && job.text.length<=60){
    try {await model.ensureText();} catch { /* Continue with the sentence translator. */ }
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
  clearTimeout(timer);queued=null;
  const id=++revision;
  source=lang;composing=inComposition?lang:null;
  spelling.replaceChildren();fields[lang].after(spelling);spelling.lang=lang;
  for(const lang of ['en','az']){
   variantSlots[lang].replaceChildren();fields[lang].classList.remove('interpret-result');
   fields[lang].rows=4;fields[lang].style.height='';
  }
  fields[target()].value='';extras.replaceChildren();retry.hidden=true;status.textContent='';
  unfinished=Boolean(fields[source].value.trim());
  const count=characterCount(fields[source].value);
  counts[source].hidden=false;counts[target()].hidden=true;
  counts[source].textContent=count.toLocaleString('en-US')+' / 3,000';
  fields[source].setAttribute('aria-describedby',counts[source].id+' '+spelling.id+' '+status.id);
  fields[target()].setAttribute('aria-describedby',status.id);
  fields[target()].removeAttribute('aria-invalid');
  fields[source].setAttribute('aria-invalid',String(count>maxLength));
  if(count>maxLength){unfinished=false;status.textContent='Mətn 3 000 işarədən uzun ola bilməz.';return;}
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
  if(root.SozAcronyms?.translate(text,'az'))lang='az';
  else if(root.SozAcronyms?.translate(text,'en'))lang='en';
  if(result?.overLimit){lang=/[əğıöüşç]/iu.test(text)?'az':'en';fields[lang].value=text;edit(lang,false,true);return;}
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
  fields[lang].value=text;edit(lang,false,true,detectChat);
 }
 function close(){
  resize?.disconnect();
  visible=false;revision++;clearTimeout(timer);queued=null;composing=null;
 }
 return {open,close};
}

async function translatePassage(text,progress,source='az',span) {
 const engine=await loadRuntime('engine');
 if(span&&source==='az'){
  const aligned=await engine.translateSelection(text,span,progress);
  if(aligned)return aligned;
 }
 const reading=await engine.translateDetailed(text,source,progress);
 if(!reading.complete){
  const error=new Error('A full reading is unavailable for the marked text.');
  error.userMessage=reading.unresolved.length&&reading.text!=='⟦'+text.trim()+'⟧'?reading.text+' · Bracketed text is unresolved.':'No complete reading for this selection.';
  throw error;
 }
 return reading.text;
}
root.SozSentenceUI = {mount,translatePassage};
})(window);
