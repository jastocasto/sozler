/* One stationary stem, two continuous suffix axes, dictionary-only verb search. */
(function(root){'use strict';
function mount({model,onChange,onMap,analyze}){
 const D=root.ConjugationEngine.withDictionary(root.WORD_CONJUGATIONS,model),E=root.ConjugationEngine.create(D),$=id=>document.getElementById(id),wheel=$('tenseWheel'),track=$('suffixTrack'),input=$('conjugationVerb'),reduced=matchMedia('(prefers-reduced-motion: reduce)'),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mod=x=>(x%6+6)%6,normalize=root.WordWeb.normalize;
 const measure=document.createElement('canvas').getContext('2d'),fontWidths=new Map(),entries=D.order.map(w=>({w,key:normalize(w),stemKey:normalize(w.slice(0,-3)),node:model.byWord.get(w)})).filter(e=>e.node);
 let verb='qaçmaq',tense=0,person=0,negative=false,question=false,position=0,personPosition=0,personTarget=0,velocity=0,personVelocity=0,raf=0,drag=null,active=false,pending=false,suppressUntil=0,wheelTimer=0,results=[],resultIndex=0,fontSize=48,split=120,lane=190,englishKey='';
 const step=()=>Math.min(innerWidth<600?60:74,Math.max(42,(wheel.clientHeight||240)/3.4)),now=()=>root.performance.now(),valid=()=>active&&!pending&&!!E.get(verb)&&!E.get(verb).blocked;
 const options=E.rows.map((t,i)=>{const b=document.createElement('button');b.className='tense-option';b.id='tense-option-'+i;b.dataset.tenseIndex=i;b.setAttribute('role','option');b.tabIndex=-1;const lanes=Array.from({length:5},()=>{const e=document.createElement('span');e.className='suffix-lane';e.setAttribute('aria-hidden','true');b.append(e);return e;});b.onclick=e=>{if(valid()&&(!e.detail||now()>suppressUntil))choose(i);};track.append(b);return {b,lanes};});
 D.persons.forEach((p,i)=>{const b=document.createElement('button');b.textContent=p.az;b.setAttribute('aria-label',p.az+' — '+(i%3+1)+'. şəxs, '+(i<3?'tək':'cəm'));b.onclick=()=>{if(valid())changePerson(i);};$('conjugationPersons').append(b);});
 for(const[id,label]of [['tense','zaman'],['mood','şəkil'],['form','feli forma'],['case','hal']]){const b=document.createElement('button');b.textContent=label;b.dataset.group=id;b.onclick=()=>{if(valid())choose(E.rows.findIndex(t=>id==='case'?t.possessed:t.group===id));};$('conjugationCategories').append(b);}
 function getForm(t=tense,p=person){return E.form(verb,t,p,negative,question);}
 function bareCase(row){return row.id.startsWith('inf_');}
 function metrics(){
  fontWidths.clear();
  const width=wheel.clientWidth||Math.min(innerWidth-40,700),entry=E.get(verb),phrase=entry?.phrase;
  const stem=entry?.stem.split(' ').pop()||'yaz';
  const bases=phrase?phrase.prefixes.map(prefix=>prefix+' '+stem):[stem];
  fontSize=Math.min(innerWidth<600?44:56,Math.max(24,width*.115));
  measure.font=fontSize+'px Georgia';
  const longest=Math.max(...bases.map(base=>measure.measureText(base).width));
  const available=width*(phrase ? .61 : .49);
  if(longest>available)fontSize*=available/longest;
  split=Math.max(width*.34,Math.min(longest,available)+14);
  lane=Math.max(80,width-split-44);
  wheel.style.setProperty('--stem-split',split+'px');wheel.style.setProperty('--stem-size',fontSize+'px');wheel.style.setProperty('--suffix-width',lane+'px');
  const prefix=(entry?.stem||'').split(' ').slice(0,-1).join(' ');
  measure.font='12px Georgia';
  $('fixedVerbPrefix').style.fontSize=Math.min(12,12*Math.max(20,split-10)/Math.max(1,measure.measureText(prefix).width))+'px';
 }
 function fitted(text){if(!fontWidths.has(text)){measure.font=fontSize+'px Georgia';fontWidths.set(text,Math.max(15,Math.min(fontSize,fontSize*(lane-6)/Math.max(1,measure.measureText(text).width))));}return fontWidths.get(text);}
 function english(index,p){
  const t=E.rows[index],node=model.byWord.get(verb),phrase=E.get(verb)?.phrase;
  const profile=phrase?.english||(node?.definitionMethod!=='verb-family'&&root.CONJUGATION_ENGLISH_DATA[verb])||{gloss:node?.en};
  const value=root.ConjugationEnglish.describe({...profile,formLabel:t.en},t.id,p,getForm(index,p).negative,question&&t.personal&&!t.possessed);
  if(value.pattern&&node?.special)return {...value,text:root.WordInfo.specialMeaning.en};
  return value;
 }
 function meaning(index,p){const key=[verb,index,p,negative,question].join('|');if(key===englishKey)return;englishKey=key;const value=english(index,p);$('conjugationEnglish').textContent=value.text;$('conjugationEnglish').classList.toggle('long-meaning',value.text.length>65);$('conjugationEnglishNote').textContent=value.note;$('conjugationMeaningPerson').textContent=E.rows[index].personal?D.persons[p].en:'';$('conjugationEnglish').dataset.pattern=String(value.pattern);}
 function heading(index,p){const t=E.rows[index],f=getForm(index,p),phrase=E.get(verb)?.phrase,n=f?.negative;if(!f)return;meaning(index,p);$('conjugationTense').textContent=t.az;$('conjugationTenseEnglish').textContent=t.en;$('conjugationPersonEnglish').textContent=D.persons[p].en;$('conjugationPositive').setAttribute('aria-pressed',String(!n));$('conjugationPositive').disabled=t.negativeOnly||Boolean(phrase?.negativeOnly);$('conjugationNegative').setAttribute('aria-pressed',String(n));$('conjugationQuestion').disabled=!t.personal||t.possessed;$('conjugationQuestion').setAttribute('aria-pressed',String(question&&t.personal&&!t.possessed));wheel.classList.toggle('is-negative',n);[...$('conjugationPersons').children].forEach((b,i)=>{const owner=phrase?.possessor||t.possessed||bareCase(t)?root.SozMorphology.POSSESSORS[i+1]:null;
  b.textContent=owner?.az||D.persons[i].az;
  b.setAttribute('aria-label',b.textContent+' — '+(i%3+1)+'. şəxs, '+(i<3?'tək':'cəm'));
  b.setAttribute('aria-pressed',String(i===p&&(!bareCase(t)||phrase?.possessor)));b.disabled=false;});for(const b of $('conjugationCategories').children)b.setAttribute('aria-pressed',b.dataset.group===t.group);$('infinitiveNote').textContent=phrase?.possessor||t.possessed?'Şəxs mənsubiyyət şəkilçisini dəyişir.':phrase?'Fel və mənsubiyyət eyni şəxsə uyğunlaşır.':!t.personal?'Bu forma şəxsə görə dəyişmir.':f.altered?'Kök dəyişməsi: '+E.get(verb).stem.split(' ').pop()+' → '+f.stem:t.id.startsWith('possessive')?'Şəxs bu formada mənsubiyyət bildirir.':f.suffix===''?'Bu formada şəxs şəkilçisi yoxdur.':'Sözün kökü yerində qalır, şəkilçi dəyişir.';$('infinitiveNote').style.visibility='visible';$('conjugationSource').textContent=f.documented?'mənbədə göstərilib ↗':'qayda ilə qurulub ↗';$('conjugationSource').href=f.documented?f.source:f.altered&&f.stemSource?f.stemSource:'conjugation-attribution.json';$('conjugationSource').title=f.documented?'Bu forma mənbə cədvəlində var.':'Lüğətdəki fel üçün ahəng qanunu və təsrif qaydaları ilə qurulub.';$('tensePrevious').disabled=index===0;$('tenseNext').disabled=index===E.rows.length-1;}
 function render(){if(!valid()){track.style.visibility='hidden';$('fixedVerbStem').textContent='—';$('fixedVerbPrefix').textContent='';wheel.setAttribute('aria-disabled','true');englishKey='';$('conjugationEnglish').textContent='Choose a verb from the dictionary.';$('conjugationEnglishNote').textContent='';$('conjugationMeaningPerson').textContent='';return;}track.style.visibility='';wheel.setAttribute('aria-disabled','false');const index=clamp(Math.round(position),0,E.rows.length-1),p=mod(Math.round(personPosition)),current=getForm(index,p),stride=step(),first=Math.floor(personPosition)-2;const phrase=E.get(verb).phrase;
  $('fixedVerbStem').textContent=phrase?current.prefix+' '+current.stem:current.stem;
  $('fixedVerbPrefix').textContent=phrase?'':current.prefix;heading(index,p);
  for(const [i,{b,lanes}]of options.entries()){const delta=i-position,abs=Math.abs(delta);b.style.transform=`translateY(${delta*stride}px) rotateX(${clamp(-delta*17,-85,85)}deg)`;b.style.opacity=Math.max(0,1-abs*.29);b.style.visibility=abs>3.5?'hidden':'visible';b.setAttribute('aria-selected',String(i===index));b.setAttribute('aria-label',getForm(i,p).full+' · '+E.rows[i].az);if(abs>3.5)continue;for(let j=0;j<5;j++){const column=first+j,dx=column-personPosition,f=getForm(i,mod(column)),text=f.suffix||'∅',e=lanes[j];e.textContent=text;e.style.fontSize=fitted(text)+'px';e.style.transform=`translateX(${dx*lane}px)`;e.style.opacity=Math.max(0,1-Math.abs(dx)*.55);e.classList.toggle('zero-suffix',!f.suffix);}}
  wheel.setAttribute('aria-activedescendant',options[index].b.id);
 }
 function update(){if(!valid())return;const f=getForm();$('conjugationGloss').textContent=model.byWord.get(verb)?.en||'';$('conjugationAnnouncement').textContent=`${f.full} · ${E.rows[tense].az} · ${D.persons[person].az} · ${f.negative?'inkar':'təsdiq'} · ${english(tense,person).text}`;onChange?.({verb,tense,person,negative,question,pending});}
 function cancel(){cancelAnimationFrame(raf);raf=0;clearTimeout(wheelTimer);const d=drag;drag=null;if(d&&wheel.hasPointerCapture?.(d.id))wheel.releasePointerCapture(d.id);}
 function animate(){raf=0;if(!valid())return;velocity=(velocity+(tense-position)*.22)*.72;personVelocity=(personVelocity+(personTarget-personPosition)*.19)*.73;position+=velocity;personPosition+=personVelocity;render();if(Math.abs(position-tense)+Math.abs(personPosition-personTarget)+Math.abs(velocity)+Math.abs(personVelocity)>.003)raf=requestAnimationFrame(animate);else{position=tense;personPosition=personTarget;velocity=personVelocity=0;render();}}
 function settle(instant=false){cancelAnimationFrame(raf);if(instant||reduced.matches){position=tense;personPosition=personTarget;velocity=personVelocity=0;render();}else raf=requestAnimationFrame(animate);}
 function choose(i,instant=false){if(!valid())return;tense=clamp(Math.round(i),0,E.rows.length-1);if(E.rows[tense].negativeOnly)negative=true;velocity=0;update();settle(instant);}
 function changePerson(i,absolute=false){
  if(!valid())return;
  const row=E.rows[tense];
  if(bareCase(row)&&!E.get(verb).phrase?.possessor){
   tense=position=E.rows.findIndex(t=>t.bareId===row.id);
   question=false;velocity=0;
  }
  person=mod(Math.round(i));
  if(absolute)personTarget=Math.round(i);else{const start=Math.round(personPosition),delta=mod(person-mod(start)+3)-3;personTarget=start+delta;}
  personVelocity=0;update();settle();
 }
 function polarity(n){if(!valid()||!n&&(E.rows[tense].negativeOnly||E.get(verb).phrase?.negativeOnly))return;negative=n;update();render();}
 function closeSearch(){results=[];$('conjugationResults').hidden=true;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');}
 function enableControls(enabled){if(!enabled)root.SozVerbCases.showPanel($('conjugationVerbCases'),null);for(const id of ['conjugationPositive','conjugationNegative','conjugationQuestion','tensePrevious','tenseNext','conjugationMap'])$(id).disabled=!enabled;for(const b of [...$('conjugationPersons').children,...$('conjugationCategories').children])b.disabled=!enabled;}
 function loadMeaning(word,entry){
  const node=model.byWord.get(word);
  if(!node||entry.phrase?.english||(node.definitionMethod!=='verb-family'&&root.CONJUGATION_ENGLISH_DATA[word]?.base)||model.primaryReady(node))return;
  const request=model.ensurePrimary(node);
  if(request!==true)request.then(()=>{
   if(valid()&&verb===word){englishKey='';update();render();}
  },()=>{});
 }
 function selectVerb(word,{preserve=true,form}={}){const selected=E.get(word);if(!selected)return false;root.SozVerbCases.showPanel($('conjugationVerbCases'),model.byWord.get(word));if(selected.blocked){cancel();verb=word;pending=true;input.value=word;closeSearch();enableControls(false);$('conjugationNotice').hidden=false;$('conjugationNotice').textContent=selected.blocked;render();return false;}const changed=verb!==word;cancel();verb=word;pending=false;input.value=word;input.setAttribute('aria-invalid','false');$('conjugationNotice').hidden=true;enableControls(true);if(!preserve){tense=0;person=0;negative=question=false;}
  if(form){({tense,person,negative}=form);question=false;}
  else if(changed&&selected.phrase?.negative)negative=true;
  if(selected.phrase?.negativeOnly)negative=true;
  position=tense;personPosition=personTarget=person;closeSearch();input.blur?.();metrics();loadMeaning(word,selected);update();render();return true;}
 function analyzedVerb(value){
  if(E.get(value))return null;
  return analyze?.(value)?.find(a=>a.kind==='verb'&&
   (E.rows[a.grammar.tense]?.possessed||E.rows[a.grammar.tense]?.temporalPhrase||D.verbs[a.word]?.phrase))||null;
 }
 function search(){const exact=input.value.trim().toLocaleLowerCase('az'),query=normalize(exact);cancel();pending=input.value.trim()!==verb||!!E.get(verb)?.blocked;input.setAttribute('aria-invalid',String(pending));enableControls(!pending);const box=$('conjugationResults');box.replaceChildren();resultIndex=0;results=entries.map(e=>({...e,rank:e.w.toLocaleLowerCase('az')===exact?0:e.key===query?1:e.stemKey===query?2:e.key.startsWith(query)?3:e.key.includes(query)?4:query&&normalize(e.node.en).includes(query)?5:99})).filter(e=>e.rank<99).sort((a,b)=>a.rank-b.rank||a.w.localeCompare(b.w,'az')).slice(0,9);
  const read=analyzedVerb(exact);
  if(read)results=[{w:read.word,node:read.node,form:read.grammar,display:read.form},...results.filter(r=>r.w!==read.word)].slice(0,9);
  box.hidden=false;input.setAttribute('aria-expanded','true');for(const [i,e]of results.entries()){const b=document.createElement('button');b.id='verb-result-'+i;b.setAttribute('role','option');b.setAttribute('aria-selected',String(i===0));const title=document.createElement('strong'),gloss=document.createElement('small');title.textContent=e.display||e.w;gloss.textContent=e.node.en||(e.node.special?'Special':'');gloss.lang='en';b.append(title,gloss);b.onpointerdown=event=>event.preventDefault();b.onclick=()=>selectVerb(e.w,{form:e.form});box.append(b);}if(!results.length){const p=document.createElement('p');p.textContent='Bu adda fel lüğətdə yoxdur. Başqa fel yazın.';box.append(p);}else input.setAttribute('aria-activedescendant','verb-result-0');$('conjugationNotice').hidden=!pending;$('conjugationNotice').textContent=E.get(input.value.trim())?.blocked||(results.length?'Davam etmək üçün lüğətdən bir fel seçin.':'Bu adda fel lüğətdə yoxdur; təsrif yaradılmadı.');render();}
 input.addEventListener('input',search);input.addEventListener('focus',()=>{if(active)search();});input.addEventListener('change',()=>{if(E.get(input.value.trim()))selectVerb(input.value.trim());});input.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();if(verb)selectVerb(verb);else closeSearch();return;}if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!results.length)search();if(!results.length)return;resultIndex=(resultIndex+(e.key==='ArrowDown'?1:-1)+results.length)%results.length;[...$('conjugationResults').children].forEach((b,i)=>b.setAttribute('aria-selected',String(i===resultIndex)));input.setAttribute('aria-activedescendant','verb-result-'+resultIndex);$('verb-result-'+resultIndex).scrollIntoView?.({block:'nearest'});}if(e.key==='Enter'){e.preventDefault();if(E.get(input.value.trim()))selectVerb(input.value.trim());else if(results[resultIndex])selectVerb(results[resultIndex].w,{form:results[resultIndex].form});else search();}});
 $('conjugationArchiveClose').onclick=()=>{$('conjugationArchive').open=false;$('conjugationArchive').querySelector('summary').focus?.();};
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('.verb-search-wrap'))closeSearch();});
 $('conjugationPositive').onclick=()=>polarity(false);$('conjugationNegative').onclick=()=>polarity(true);$('conjugationQuestion').onclick=()=>{if(valid()&&E.rows[tense].personal&&!E.rows[tense].possessed){question=!question;update();render();}};$('tensePrevious').onclick=()=>choose(tense-1);$('tenseNext').onclick=()=>choose(tense+1);$('conjugationMap').onclick=()=>{if(valid())onMap(verb);};
 wheel.addEventListener('pointerdown',e=>{if(!valid()||drag||e.button&&e.pointerType==='mouse')return;e.preventDefault();cancelAnimationFrame(raf);clearTimeout(wheelTimer);drag={id:e.pointerId,x:e.clientX,y:e.clientY,lastY:e.clientY,lastTime:now(),start:position,startPerson:personPosition,axis:null,speed:0,target:e.target.closest('[data-tense-index]')?.dataset.tenseIndex};wheel.setPointerCapture?.(e.pointerId);});
 wheel.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;e.preventDefault();const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.axis&&Math.max(Math.abs(dx),Math.abs(dy))>8)drag.axis=Math.abs(dx)>Math.abs(dy)?'x':'y';if(drag.axis==='y'){position=clamp(drag.start-dy/step(),-.25,E.rows.length-.75);drag.speed=(e.clientY-drag.lastY)/Math.max(16,now()-drag.lastTime);}else if(drag.axis==='x')personPosition=drag.startPerson-dx/lane;render();drag.lastY=e.clientY;drag.lastTime=now();});
 function end(e,canceled=false){if(!drag||drag.id!==e.pointerId)return;const d=drag;drag=null;if(wheel.hasPointerCapture?.(e.pointerId))wheel.releasePointerCapture(e.pointerId);suppressUntil=now()+350;if(canceled){settle();return;}if(d.axis==='y')choose(position-(now()-d.lastTime<80?clamp(d.speed*60/step(),-.3,.3):0));else if(d.axis==='x'){const distance=e.clientX-d.x;const next=Math.abs(distance)>35?Math.round(d.startPerson)+(distance<0?1:-1):Math.round(d.startPerson);changePerson(Math.abs(distance)>lane*1.5?Math.round(personPosition):next,true);}else if(d.target!==undefined)choose(Number(d.target));else settle();}
 for(const type of ['pointerup','pointercancel','lostpointercapture'])wheel.addEventListener(type,e=>end(e,type!=='pointerup'));
 wheel.addEventListener('wheel',e=>{if(!valid())return;e.preventDefault();clearTimeout(wheelTimer);if(Math.abs(e.deltaX)>Math.abs(e.deltaY)){if(Math.abs(e.deltaX)>12&&now()>suppressUntil){changePerson(personTarget+(e.deltaX>0?1:-1),true);suppressUntil=now()+180;}return;}cancelAnimationFrame(raf);position=clamp(position+clamp(e.deltaY,-100,100)/150,0,E.rows.length-1);render();wheelTimer=setTimeout(()=>choose(position),120);},{passive:false});
 wheel.addEventListener('keydown',e=>{if(!valid()||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();if(e.key==='ArrowLeft'||e.key==='ArrowRight')changePerson(personTarget+(e.key==='ArrowRight'?1:-1),true);else choose(e.key==='Home'?0:e.key==='End'?E.rows.length-1:tense+(e.key==='ArrowDown'?1:-1));});
 root.addEventListener('resize',()=>{if(active){cancel();position=tense;personPosition=personTarget;metrics();render();}});reduced.addEventListener?.('change',()=>{if(valid())settle(true);});
 $('conjugationCoverage').textContent=D.order.length.toLocaleString('az')+' fel · '+E.rows.length+' forma ailəsi';
 return {engine:E,dictionary:D,hasVerb:word=>Object.hasOwn(D.verbs,word),open(query='',config={}){cancel();active=true;const analyzed=analyzedVerb(query);let base=E.get(query)?query:analyzed?.word||model.grammarSearch(query).find(f=>f.w===query)?.base||model.resolveWord(query)?.w||(query?'':'qaçmaq'),entry=E.get(base),match=analyzed?.grammar||null;if(entry&&!entry.blocked&&query!==base)for(let t=0;t<E.rows.length&&!match;t++)for(let n=0;n<2&&!match;n++){const p=entry.forms[t][n].indexOf(query);if(p>=0)match={tense:t,person:p,negative:!!n};}tense=clamp(Math.round(Number(config.tense??match?.tense)||0),0,E.rows.length-1);person=clamp(Math.round(Number(config.person??match?.person)||0),0,5);negative=Boolean(entry?.phrase?.negativeOnly||(config.negative??match?.negative??entry?.phrase?.negative));question=config.question===true;position=tense;personPosition=personTarget=person;if(!entry){root.SozVerbCases.showPanel($('conjugationVerbCases'),null);verb=null;pending=true;input.value=query;search();return false;}verb=base;pending=false;if(E.rows[tense].negativeOnly)negative=true;const accepted=selectVerb(base);if(accepted)wheel.focus?.({preventScroll:true});return accepted;},close(){active=false;cancel();closeSearch();},inspect:()=>({verb,tense,person,negative,question,pending,form:valid()?getForm().full:null,stem:valid()?getForm().stem:null,suffix:valid()?getForm().suffix:null,english:valid()?english(tense,person).text:null,active,position,personPosition,personTarget})};
}
root.ConjugationUI={mount};
})(window);
