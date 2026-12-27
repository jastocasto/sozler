/* An offline phrasebook. Counts are observations; example sentences are teaching material. */
(function(root){
'use strict';
function mount({host,model,openWord,openCard,openCards}){
 const doc=host.ownerDocument,{sources}=root.SozUsageEvidence,book=root.SozPhraseBook,phrases=book.entries();
 const genres={spoken:'Danışıq və podkast',interview:'Yazılı müsahibə',book:'Kitab',chat:'Yazışma'};
 const purposes=Object.fromEntries(book.intentions.map(([id,az])=>[id,az]));
 const topics={greetings:'Salam və nəzakət',conversation:'Söhbət və reaksiya',plans:'Vaxt və plan',opinions:'Fikir və əlaqə'};
 const sourceLabels={...genres,dictionary:'Lüğət və nəşrlər'};
 const teachingOrder=new Map(phrases.filter(p=>!p.sources).map((p,i)=>[p.phrase,i]));
 function topic(p){
  if(p.topic)return p.topic;
  if(/Ünsiyyət|Təşəkkür|Sağollaşmaq|Nəzakət|salamlaşmaq|Qarşılamaq|Minnətdarlıq/.test(p.function))return 'greetings';
  if(/Vaxtı soruşmaq|gələcəyini soruşmaq|plan|Plana|Ardıcıllıq|Miqdar|Təklif/.test(p.function))return 'plans';
  if(/Söhbətə|Başa düş|Aydınlıq|Arxayın|arxayın|Seçimi|xatırlamaq/.test(p.function))return 'conversation';
  return 'opinions';
 }
 function el(tag,cls,text){
  const node=doc.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;
 }
 function button(text,cls,action){
  const b=el('button',cls,text);b.type='button';b.addEventListener('click',action);return b;
 }
 const query=el('input','study-input');query.type='search';query.placeholder='İfadə və ya məna axtar…';
 query.setAttribute('aria-label','İfadə və ya məna axtar');
 const filter=el('select','study-input');filter.setAttribute('aria-label','Mövzu və ya mənbə');
 const all=el('option','','Bütün ifadələr');all.value='';filter.append(all);
 for(const [label,items,prefix] of [['Nə etmək istəyirsən?',purposes,'use:'],['Mövzu',topics,'topic:'],['Mənbə',sourceLabels,'']]){
  const group=el('optgroup');group.label=label;
  for(const [value,title] of Object.entries(items)){
   const option=el('option','',title);option.value=prefix+value;group.append(option);
  }
  filter.append(group);
 }
 const results=el('div','phrase-results'),controls=el('div','phrase-controls');
 const status=el('small','phrase-count');status.setAttribute('role','status');
 const practice=button('Özünü yoxla','study-button',startPractice);
 controls.append(query,filter,practice,button('Gündəlik ifadə kartları','study-text-link',openCards));
 let rows=[],index=0;
 const hits=(p,g)=>Object.entries(p.sources||{}).filter(([id])=>!g||sources[id].genre===g);
 // Dialogue punctuation can be inside a phrase, as in “Can, nənə?”.
 function exampleSpan(p){
  const line=p.example.toLocaleLowerCase('az');
  for(const form of [p.phrase,...(p.variants||[])]){
   const token=form.toLocaleLowerCase('az').replace(/[.!?…]+$/u,'');
   const start=line.indexOf(token);
   if(token&&start>=0)return [start,start+token.length];
  }
  return [-1,-1];
 }
 function exampleLine(p){
  const example=el('p','phrase-example'),[start,end]=exampleSpan(p);
  if(start<0){example.textContent=p.example;return example;}
  example.append(doc.createTextNode(p.example.slice(0,start)),el('mark','',p.example.slice(start,end)),doc.createTextNode(p.example.slice(end)));
  return example;
 }
 function reply(p){
  const box=el('details','phrase-reply'),summary=el('summary','','Sən nə deyərdin?');
  const line=el('p','phrase-example',p.reply[0]),en=el('p','phrase-gloss',p.reply[1]);
  line.lang='az';en.lang='en';
  box.append(summary,el('small','study-note','Mümkün cavab'),line,en);
  return box;
 }
 function card(p,expand){
  const details=el('details','phrase-entry'),summary=el('summary','');
  const title=el('strong','',p.phrase),en=el('span','phrase-gloss',p.english);en.lang='en';
  summary.append(title,en);details.append(summary);
  const body=el('div','phrase-body'),meta=el('small','study-note',[...new Set([p.level,p.register,p.function])].filter(Boolean).join(' · '));
  const translation=el('p','phrase-gloss',p.translation);translation.lang='en';
  body.append(meta);
  if(p.az)body.append(el('p','phrase-meaning',p.az));
  body.append(el('h3','phrase-source-label','Məşq nümunəsi'),exampleLine(p),translation);
  if(p.reply)body.append(reply(p));
  if(p.variants?.length)body.append(el('h3','phrase-source-label','Digər variantlar'),el('p','phrase-gloss',p.variants.join(' · ')));
  for(const sense of p.senses||[]){
   const extra=el('p','phrase-gloss',sense.en);extra.lang='en';
   const line=el('p','phrase-gloss',sense.translation);line.lang='en';
   body.append(el('p','phrase-meaning',sense.az),extra,el('p','phrase-example',sense.example),line);
  }
  const genre=Object.hasOwn(genres,filter.value)?filter.value:'';
  if(p.textings?.length && (!genre||genre==='chat'))
   body.append(el('h3','phrase-source-label','Yazışmada rast gəlinən formalar'),el('p','phrase-gloss',p.textings.slice(0,4).join(' · ')));
  if(p.quote && (!genre||sources[p.quote[0]].genre===genre)){
   const [id,time,text,reading]=p.quote,quote=el('blockquote','phrase-caption');
   quote.append(el('p','',text),el('cite','',sources[id].title+' · '+time));
   const en=el('p','phrase-gloss',reading);en.lang='en';
   body.append(el('h3','phrase-source-label','Danışıqdan'),quote,en);
  }
  const word=model.byWord.get(p.anchor),actions=el('div','phrase-actions');
  actions.append(button('Kartla məşq et','study-button phrase-flashcard',()=>openCard(p.phrase)));
  if(word)actions.append(button(p.anchor===p.phrase?'Kainatda aç':'Kainatda '+p.anchor,'study-text-link',()=>openWord(word.w,null,p.sense)));
  body.append(actions);
  const observed=hits(p,genre).sort((a,b)=>b[1]-a[1]);
  if(observed.length){
   const evidence=el('details','phrase-evidence'),list=el('ul');
   const total=observed.reduce((n,[,count])=>n+count,0);
   evidence.append(el('summary','',observed.length+' mənbədə '+total+' işlənmə'));
   for(const [id,count] of observed){
    const s=sources[id],li=el('li'),link=el(s.url||s.video?'a':'span','',s.title);
    if(s.url||s.video){link.href=s.url||s.video;link.target='_blank';link.rel='noopener noreferrer';}
    li.append(link,doc.createTextNode(' · '+count));list.append(li);
   }
   evidence.append(list);body.append(evidence);
  }
  if(p.sourcesToRead?.length){
   const references=el('div','phrase-references');
   for(const [label,url] of p.sourcesToRead){
    const link=el('a','',label);link.href=url;link.target='_blank';link.rel='noopener noreferrer';references.append(link);
   }
   body.append(references);
  }
  details.append(body);details.open=expand;return details;
 }
 function browse(selected=''){
  if(!host.contains(controls))host.replaceChildren(controls,status,results);
  const q=book.key(query.value),value=filter.value,genre=Object.hasOwn(genres,value)?value:'';
  // If a phrase or chat spelling matches exactly, practise that phrase alone.
  // A reply containing the same words should not change the drill.
  const exact=book.find(q);
  rows=phrases.filter(p=>{
   if(selected)return p.phrase===selected;
   if(exact&&p.phrase!==exact.phrase)return false;
   if(value.startsWith('use:')&&!p.uses.some(([id])=>id===value.slice(4)))return false;
   if(value.startsWith('topic:')&&topic(p)!==value.slice(6))return false;
   if(genre&&!hits(p,genre).length)return false;
   if(value==='dictionary'&&!p.sourcesToRead?.length)return false;
   return !q||[p.phrase,p.english,p.az,p.function,p.register,p.example,p.translation,...p.uses.flatMap(([,az,en])=>[az,en]),...(p.reply||[]),...(p.variants||[]),...(p.textings||[]),...(p.senses||[]).flatMap(s=>[s.az,s.en])].some(text=>book.key(text).includes(q));
  });
  const score=p=>hits(p,genre||'spoken').length;
  const order=p=>teachingOrder.get(p.phrase)??phrases.length;
  rows.sort((a,b)=>Number(b.phrase===selected)-Number(a.phrase===selected)||order(a)-order(b)||score(b)-score(a)||hits(b,genre).length-hits(a,genre).length||a.phrase.localeCompare(b.phrase,'az'));
  results.replaceChildren(...rows.map(p=>card(p,p.phrase===selected)));
  status.textContent=rows.length?rows.length+' ifadə':'Uyğun ifadə tapılmadı.';
  practice.disabled=!rows.length;
 }
 function startPractice(){
  rows=rows.filter(p=>exampleSpan(p)[0]>=0);
  for(let i=rows.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[rows[i],rows[j]]=[rows[j],rows[i]];}
  index=0;showPrompt();
 }
 function showPrompt(){
  const box=el('section','weekly-work phrase-drill'),back=button('İfadələrə qayıt','study-text-link',()=>browse());
  host.replaceChildren(box);
  if(index===rows.length){box.append(el('h2','','Afərin!'),el('p','',index+' ifadəni təkrar etdin.'),back);back.focus();return;}
  const p=rows[index],[start,end]=exampleSpan(p);
  const prompt=p.example.slice(0,start)+'_____'+p.example.slice(end);
  const input=el('input','study-input'),label=el('label','weekly-line',prompt);input.id='phrase-answer';label.htmlFor=input.id;input.autocomplete='off';input.placeholder='İfadəni yaz…';
  const clue=el('p','phrase-gloss',p.translation);clue.lang='en';
  const feedback=el('div','weekly-feedback');feedback.setAttribute('aria-live','polite');
  const check=button('Cavabı göstər','study-button',reveal);
  function reveal(){
   if(check.disabled)return;
   const normalize=s=>s.trim().toLocaleLowerCase('az').normalize('NFC').replace(/[.,!?…]+$/u,'').trim().replace(/\s+/gu,' ');
   check.disabled=true;input.disabled=true;
   const answer=normalize(input.value);
   let response='Nümunədə «'+p.phrase+'» işlənir.';
   const readings=[p.phrase,...(p.variants||[])],equivalent=readings.find(form=>book.key(form)===book.key(answer));
   if(readings.some(form=>normalize(form)===answer))response='Düzdür!';
   else if(equivalent||p.textings?.some(form=>book.key(form)===book.key(answer)))response='Standart yazılış «'+(equivalent||p.phrase)+'» şəklindədir.';
   feedback.append(el('strong','',response),el('p','phrase-example',p.example));
   if(p.reply)feedback.append(reply(p));
   const next=button('Davam et','study-cta',()=>{index++;showPrompt();});feedback.append(next);next.focus();
  }
  input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();reveal();}});
  box.append(el('small','weekly-kicker',(index+1)+' / '+rows.length),label,clue,input,check,feedback,back);input.focus();
 }
 query.addEventListener('input',()=>browse());filter.addEventListener('change',()=>browse());
 return {open(selected=''){const phrase=book.find(selected)?.phrase||selected;query.value=phrase;filter.value='';browse(phrase);}};
}
root.SozStudyPhrases={mount};
})(window);
