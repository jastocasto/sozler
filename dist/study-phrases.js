/* An offline phrasebook. Counts are observations; example sentences are teaching material. */
(function(root){
'use strict';
function mount({host,model,openWord}){
 const doc=host.ownerDocument,{phrases,sources}=root.SozUsageEvidence;
 const folded=text=>root.WordWeb.normalize(text);
 const genres={spoken:'Danışıq və podkast',interview:'Yazılı müsahibə',book:'Kitab',chat:'Yazışma'};
 function el(tag,cls,text){
  const node=doc.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;
 }
 function button(text,cls,action){
  const b=el('button',cls,text);b.type='button';b.addEventListener('click',action);return b;
 }
 const query=el('input','study-input');query.type='search';query.placeholder='İfadə və ya məna axtar…';
 query.setAttribute('aria-label','İfadə və ya məna axtar');
 const genre=el('select','study-input');genre.setAttribute('aria-label','Mənbə növü');
 for(const [value,title] of Object.entries({'':'Bütün mənbələr',...genres})){
  const option=el('option','',title);option.value=value;genre.append(option);
 }
 const results=el('div','phrase-results'),controls=el('div','phrase-controls');
 const status=el('small','phrase-count');status.setAttribute('role','status');
 const practice=button('Özünü yoxla','study-button',startPractice);
 controls.append(query,genre,practice);
 let rows=[],index=0;
 const hits=(p,g)=>Object.entries(p.sources).filter(([id])=>!g||sources[id].genre===g);
 function card(p,expand){
  const details=el('details','phrase-entry'),summary=el('summary','');
  const title=el('strong','',p.phrase),en=el('span','phrase-gloss',p.english);en.lang='en';
  summary.append(title,en);details.append(summary);
  const body=el('div','phrase-body'),meta=el('small','study-note',p.level+' · '+p.function);
  const example=el('p','phrase-example',p.example),translation=el('p','phrase-gloss',p.translation);translation.lang='en';
  body.append(meta,el('h3','phrase-source-label','Məşq nümunəsi'),example,translation);
  if(p.textings?.length && (!genre.value||genre.value==='chat'))
   body.append(el('h3','phrase-source-label','Yazışmada rast gəlinən formalar'),el('p','phrase-gloss',p.textings.slice(0,4).join(' · ')));
  if(p.quote && (!genre.value||sources[p.quote[0]].genre===genre.value)){
   const [id,time,text,reading]=p.quote,quote=el('blockquote','phrase-caption');
   quote.append(el('p','',text),el('cite','',sources[id].title+' · '+time));
   const en=el('p','phrase-gloss',reading);en.lang='en';
   body.append(el('h3','phrase-source-label','Danışıqdan'),quote,en);
  }
  const word=model.byWord.get(p.anchor);
  if(word)body.append(button(p.anchor===p.phrase?'Kainatda aç':'Kainatda '+p.anchor,'study-text-link',()=>openWord(word.w)));
  const evidence=el('details','phrase-evidence'),observed=hits(p,genre.value).sort((a,b)=>b[1]-a[1]);
  const total=observed.reduce((n,[,count])=>n+count,0);
  evidence.append(el('summary','',observed.length+' mənbədə '+total+' işlənmə'));
  const list=el('ul','');
  for(const [id,count] of observed){
   const s=sources[id],li=el('li',''),link=el(s.url||s.video?'a':'span','',s.title);
   if(s.url||s.video){link.href=s.url||s.video;link.target='_blank';link.rel='noopener noreferrer';}
   li.append(link,doc.createTextNode(' · '+count));list.append(li);
  }
  evidence.append(list);body.append(evidence);details.append(body);details.open=expand;return details;
 }
 function browse(selected=''){
  if(!host.contains(controls))host.replaceChildren(controls,status,results);
  const q=folded(query.value.trim());
  rows=phrases.filter(p=>hits(p,genre.value).length && (!q||[p.phrase,p.english,p.function,...(p.textings||[])].some(t=>folded(t).includes(q))));
  const score=p=>hits(p,genre.value||'spoken').length;
  rows.sort((a,b)=>Number(b.phrase===selected)-Number(a.phrase===selected)||score(b)-score(a)||hits(b,genre.value).length-hits(a,genre.value).length||a.phrase.localeCompare(b.phrase,'az'));
  results.replaceChildren(...rows.map(p=>card(p,p.phrase===selected)));
  status.textContent=rows.length?rows.length+' ifadə':'Uyğun ifadə tapılmadı.';
  practice.disabled=!rows.length;
 }
 function startPractice(){
  rows=rows.slice();
  for(let i=rows.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[rows[i],rows[j]]=[rows[j],rows[i]];}
  index=0;showPrompt();
 }
 function showPrompt(){
  const box=el('section','weekly-work phrase-drill'),back=button('İfadələrə qayıt','study-text-link',()=>browse());
  host.replaceChildren(box);
  if(index===rows.length){box.append(el('h2','','Afərin!'),el('p','',index+' ifadəni təkrar etdin.'),back);back.focus();return;}
  const p=rows[index],start=p.example.toLocaleLowerCase('az').indexOf(p.phrase);
  const prompt=p.example.slice(0,start)+'_____'+p.example.slice(start+p.phrase.length);
  const input=el('input','study-input'),label=el('label','weekly-line',prompt);input.id='phrase-answer';label.htmlFor=input.id;input.autocomplete='off';input.placeholder='İfadəni yaz…';
  const clue=el('p','phrase-gloss',p.translation);clue.lang='en';
  const feedback=el('div','weekly-feedback');feedback.setAttribute('aria-live','polite');
  const check=button('Cavabı göstər','study-button',reveal);
  function reveal(){
   if(check.disabled)return;
   const normalize=s=>s.trim().toLocaleLowerCase('az').normalize('NFC').replace(/\s+/gu,' ');
   check.disabled=true;input.disabled=true;
   const answer=normalize(input.value);
   let response='Nümunədəki ifadə: '+p.phrase;
   if(answer===normalize(p.phrase))response='Düzdür!';
   else if(p.textings?.includes(answer))response='Yazışmada belə də yazılır. Standart yazılış: '+p.phrase;
   feedback.append(el('strong','',response),el('p','phrase-example',p.example));
   const next=button('Davam et','study-cta',()=>{index++;showPrompt();});feedback.append(next);next.focus();
  }
  input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();reveal();}});
  box.append(el('small','weekly-kicker',(index+1)+' / '+rows.length),label,clue,input,check,feedback,back);input.focus();
 }
 query.addEventListener('input',()=>browse());genre.addEventListener('change',()=>browse());
 return {open(selected=''){query.value=selected;genre.value='';browse(selected);}};
}
root.SozStudyPhrases={mount};
})(window);
