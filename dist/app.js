(() => {
'use strict';
const $=id=>document.getElementById(id),{types,normalize,restoreModel}=window.WordWeb;
// The model is precomputed at build time (scripts/build_runtime.cjs). Link
// evidence and the full forms archive are fetched when first needed.
const fetchJSON=window.SOZ_FETCH_JSON||((file,options)=>fetch(file,options).then(r=>{if(!r.ok)throw new Error(file+': '+r.status);return r.json();}));
const coreFile=document.getElementById('sozCore')?.getAttribute('href')||'soz-core.json';
const docRoot=document.documentElement, loading=$('appLoadingMessage'), retry=$('appLoadingRetry');
function bootFailed(error) {
 console.error(error);
 loading.textContent=navigator.onLine===false?'Sozler is offline. Reconnect and try again.':'Sozler couldn’t finish opening.';
 retry.hidden=false;
}
function begin(data) {
 try { start(data); } catch(error) { bootFailed(error); }
}
if(window.SOZ_FETCH_JSON){
 try {
  const core=fetchJSON(coreFile);
  if(core&&typeof core.then==='function')core.then(begin,bootFailed);else begin(core);
 } catch(error) { bootFailed(error); }
} else {
 async function fetchCore(retrying=false) {
  const controller=new AbortController();
  const deadline=setTimeout(()=>controller.abort(),28000);
  try { return await fetchJSON(coreFile,{signal:controller.signal,cache:retrying?'reload':'default'}); }
  finally { clearTimeout(deadline); }
 }
 fetchCore().catch(error=>{
  if(navigator.onLine===false)throw error;
  loading.textContent='Reconnecting to Sozler…';
  return fetchCore(true);
 }).then(begin,bootFailed);
}
function start(core){
const model=restoreModel(core,{fetchJSON});
window.SozPersonalNames.attach(model);
window.SozAcronyms?.attach(model,normalize);
// The owner's own corrections to a word's meanings, applied before any card opens.
const wordEdits=window.SozWordEdits?.mount({model,onChange:word=>{if(state.selected&&(!word||state.selected.w===word))detail();}});
let textStatus='idle',appStarted=false,retriedText=false,textRetryTimer,wordRequest=null,searchWarmPending=false;
// Full-text search, sources and games share this download. Word cards can
// already show the core's starter words or fetch a small group of meanings.
function loadText(){
 if(textStatus==='loading'||model.textLoaded())return;
 clearTimeout(textRetryTimer);textStatus='loading';
 if(appStarted&&state.selected)renderDefinitionPair(state.selected);
 const request=model.ensureText();
 if(request===true){textReady();return;}
 request.then(textReady,error=>{
  textStatus='failed';console.warn('Could not load dictionary text',error);
  if(state.selected)renderDefinitionPair(state.selected);
  if(!retriedText&&navigator.onLine!==false){
   retriedText=true;textRetryTimer=setTimeout(loadText,1800);
  }
 });
}
const {posNames,partOfSpeech}=window.WordInfo;
const bookmarkKey='soz-toxumasi:saved';
const bookmarkHead=word=>Object.hasOwn(model.aliases,word)?model.aliases[word]:word;
let saved=new Set();
const pendingBookmarks=new Map();
function refreshBookmarks(){
 try{
  const words=JSON.parse(localStorage.getItem(bookmarkKey));
  if(Array.isArray(words))saved=new Set(words.filter(word=>typeof word==='string'&&word.trim()&&word.length<=300).map(bookmarkHead));
 }catch{}
 for(const [word,keep] of pendingBookmarks){
  if(keep)saved.add(word);else saved.delete(word);
 }
}
refreshBookmarks();
const state={selected:null,filters:new Set(Object.keys(types)),history:[],arrival:null,searchItems:[],searchIndex:0,libraryMode:'all',libraryLimit:60};
let conjugation=null,pictureQuiz=null,activePage='map',grammarStudyReturn=null,routeOpening=false;
let race=null,morphology=null,personalStudy=null,studyDesk=null;
let printedCard=null,interviewUsage=null,heldEnglish=null;
let galaxy=null,sheetOpen=false,sheetGesture=null,suppressSheetClick=false;
const atlasPage=document.querySelector('.galaxy-studio'),appTabs=Array.from($('appTabs').querySelectorAll('[data-app-tab]'));
const titleMeasure=document.createElement('canvas').getContext('2d');
function fitMeaningTitle(){const title=document.getElementById('meaningWord'),holder=document.getElementById('sheetToggle');if(!title||!holder||!titleMeasure)return;const style=window.getComputedStyle?.(title),max=parseFloat(style?.getPropertyValue('--word-card-size'))||(innerWidth<640?21:23),available=Math.max(80,holder.clientWidth-16);titleMeasure.font=max+'px '+(style?.fontFamily||'Georgia, serif');const needed=Math.max(1,...title.textContent.split(/\s+/).map(word=>titleMeasure.measureText(word).width));title.style.fontSize=Math.min(max,max*available/needed)+'px';}
window.addEventListener('resize',fitMeaningTitle);
function html(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
const meaningPicture=html('figure','meaning-picture');
meaningPicture.id='meaningPicture';meaningPicture.hidden=true;
$('meaningExample').before(meaningPicture);
const retryDefinition=html('button','meaning-base','İzahı yenidən yüklə');
retryDefinition.id='retryDefinition';retryDefinition.type='button';retryDefinition.hidden=true;
$('meaningCard').querySelector('.meaning-main').append(retryDefinition);
function loadWordMeaning(n,retry=false){
 if(model.primaryReady(n)||navigator.onLine===false){wordRequest=null;return;}
 if(wordRequest?.node===n&&!retry&&!wordRequest.failed)return;
 const request=model.ensurePrimary(n);
 if(request===true){wordRequest=null;return;}
 const attempt={node:n,failed:false};wordRequest=attempt;
 function repaint(){if(state.selected===n&&wordRequest===attempt)renderDefinitionPair(n);}
 request.then(repaint,()=>{attempt.failed=true;repaint();});
}
function retryMeanings(){
 loadText();
 if(state.selected){loadWordMeaning(state.selected,true);renderDefinitionPair(state.selected);}
}
retryDefinition.onclick=retryMeanings;
window.addEventListener('online',retryMeanings);
const pendingAz='İzah hələ əlavə edilməyib.',pendingEn='Definition pending.';
// Temporary focus belongs to this visit. Never reorder the dictionary
// record, which is shared with the learner's flashcards and personal edits.
function focusedReading(n,id){
 if(!id||n.personalEdit)return;
 const senses=n.bilingualSenses;
 if(senses?.[0]?.id===id)return;
 return senses?.find(s=>s.id===id);
}
function cardInfo(n){
 const info=window.WordInfo.describeWord(n,model.byWord);
 const focus=n===state.selected&&!state.viewName&&focusedReading(n,state.readingId);
 if(!focus)return info;
 return {...info,definition:focus.az,definitionEnglish:focus.en,example:focus.example,focus,
  extraSenses:n.bilingualSenses.filter(s=>s!==focus)};
}
function preview(n,readingId){
 const reading=focusedReading(n,readingId);
 if(reading)n={...n,az:reading.az,en:reading.en};
 const waiting=!model.primaryReady(n);
 const az=html('small','preview-az',n.az||(waiting?'…':n.special?'Xüsusi':pendingAz));
 const en=html('small','preview-en',n.en||(waiting?'…':n.special?'Special':pendingEn));
 az.lang='az';en.lang='en';return [az,en];
}
let toastTimeout;function toast(message){$('toast').textContent=message;$('toast').classList.add('show');clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>$('toast').classList.remove('show'),2600);}
function closeMenu(){if($('menuDialog').open||$('menuDialog').hasAttribute('open'))$('menuDialog').close();}
function openDialog(id){closeMenu();$(id).showModal();}
function setSheet(open){
 const toggle=$('sheetToggle'),extra=$('sheetExtra');
 if(!open&&extra.contains(document.activeElement))toggle.focus({preventScroll:true});
 sheetOpen=open;if(open&&state.selected)renderInterviewUsage(state.selected);
 $('meaningCard').dataset.expanded=String(open);toggle.setAttribute('aria-expanded',String(open));extra.hidden=!open;
 if(state.selected)toggle.setAttribute('aria-label',state.selected.w+(open?' — tam izahı bağla':' — tam izahı aç'));
 else toggle.removeAttribute('aria-label');
}
function hideWordCard(){setSheet(false);$('meaningCard').hidden=true;}
function clearSelectedWord(){
 state.selected=state.arrival=state.searchedForm=state.pendingForm=null;
 state.viewName=false;state.history.length=0;wordRequest=null;
 hideWordCard();$('backButton').hidden=true;delete atlasPage.dataset.hasWord;
 if(location.hash.startsWith('#w='))setRoute('#kainat',true);
}
$('dismissWord').onclick=()=>{
 if(race?.blocking)hideWordCard();
 else if(galaxy)galaxy.deselect();
 else clearSelectedWord();
 $('graph').focus({preventScroll:true});
};
$('sheetToggle').onclick=()=>{if(suppressSheetClick){suppressSheetClick=false;return;}setSheet(!sheetOpen);};
$('sheetToggle').addEventListener('pointerdown',e=>{sheetGesture={id:e.pointerId,y:e.clientY,open:sheetOpen};suppressSheetClick=false;$('sheetToggle').setPointerCapture?.(e.pointerId);});
$('sheetToggle').addEventListener('pointermove',e=>{if(!sheetGesture||sheetGesture.id!==e.pointerId)return;const delta=e.clientY-sheetGesture.y;if(Math.abs(delta)>24){suppressSheetClick=true;setSheet(delta<0);}});
for(const type of ['pointerup','pointercancel'])$('sheetToggle').addEventListener(type,e=>{if(sheetGesture?.id===e.pointerId){sheetGesture=null;if($('sheetToggle').hasPointerCapture?.(e.pointerId))$('sheetToggle').releasePointerCapture(e.pointerId);}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sheetOpen&&!document.querySelector('dialog[open]'))setSheet(false);});
$('menuButton').onclick=()=>{closeSearch();$('search').blur();$('menuDialog').showModal();};
$('menuDialog').addEventListener('click',e=>{if(e.target.closest('.menu-actions button,.region-directory button,.menu-footer button'))closeMenu();},true);
function updateSaved(){ $('savedCount').textContent=[...saved].filter(word=>model.allByWord.has(word)).length;const yes=saved.has(state.selected?.w);$('bookmarkButton').classList.toggle('saved',yes);$('bookmarkButton').setAttribute('aria-pressed',yes);$('bookmarkButton').setAttribute('aria-label',yes?'Yaddaşdan sil':'Sözü yadda saxla');}
function storeBookmarks(){
 try{localStorage.setItem(bookmarkKey,JSON.stringify([...saved]));pendingBookmarks.clear();window.dispatchEvent(new Event('soz-private-field'));return true;}
 catch{return false;}
}
function setBookmark(word,keep){
 if(keep)saved.add(word);else saved.delete(word);
 pendingBookmarks.set(word,keep);
}
function restoreBookmarks(bookmarks){
 if(!bookmarks.length)return {added:0,persistent:true};
 refreshBookmarks();
 const before=saved.size;
 for(const word of bookmarks)setBookmark(bookmarkHead(word),true);
 const persistent=storeBookmarks();
 updateSaved();
 return {added:saved.size-before,persistent};
}
function toggleSave(){
 if(!state.selected)return;
 refreshBookmarks();
 const word=state.selected.w,keep=!saved.has(word);
 setBookmark(word,keep);
 toast(storeBookmarks()?(keep?'Söz yadda saxlanıldı.':'Söz yaddaşdan silindi.'):'Brauzer yaddaşı əlçatan deyil; siyahı yalnız bu sessiyada qalacaq.');
 updateSaved();
}
function wordHash(word){return '#w='+encodeURIComponent(word);}
$('copyWordLink').onclick=async()=>{
 const word=state.selected?.w;
 if(!word||race?.blocking)return;
 const url=new URL(location.protocol==='file:'?'https://soz-toxumasi.vercel.app/':location.href);
 url.search='';
 url.hash=wordHash(word);
 try{
  await navigator.clipboard.writeText(url.href);
  toast('Sözün keçidi kopyalandı.');
 }catch{
  if(state.selected?.w!==word||!sheetOpen||activePage!=='map'||race?.blocking||document.querySelector('dialog[open]'))return;
  const field=$('wordLinkField');
  field.value=url.href;
  $('wordLinkDialog').showModal();
  field.focus();
  field.select();
 }
};
function detail(){
 const n=state.selected;
 if(!n)return;
 const details=model.ensureDetails(n.w);if(details!==true)details.then(()=>{if(state.selected===n)refreshEvidence(n);},()=>{});
 renderMeaning(n);
 const linked=model.related(n,state.filters).filter(link=>race?.blocking||!atlasWordFilter||atlasWordFilter(link.node));$('connectionCount').textContent=linked.length;$('connections').replaceChildren();
 for(const type of ['syn','ant','root','topic','ending']){
  const t=types[type],group=linked.filter(x=>x.edge.type===type);if(!group.length&&(!state.filters.has(type)||!['syn','ant'].includes(type)))continue;
  if(type==='root')group.sort((a,b)=>window.ConnectionLayout.rank(a.edge)-window.ConnectionLayout.rank(b.edge));
  const section=html('section','connection-group');section.dataset.type=type;section.style.setProperty('--color',t.color);
  const heading=html('h4');heading.textContent=t.name;heading.append(html('small','relation-count',group.length));const chips=html('div','word-chips');
  for(const x of group){const chip=html('button','word-chip',x.node.w);chip.style.cssText=`--chip-border:${t.border};--chip-bg:${t.fill};--chip-text:${t.text}`;chip.linkInfo={edge:x.edge,description:t.description};chipTitle(chip,n);chip.onclick=()=>select(x.node,true,true,x.edge);chips.append(chip);}
  if(!group.length){const empty=html('span','no-relation','—');empty.title='Bu söz üçün bu növ əlaqə qeyd edilməyib.';empty.setAttribute('aria-label',empty.title);chips.append(empty);}section.append(heading,chips);$('connections').append(section);
 }
 if(!linked.length)$('connections').append(html('p','empty-results',state.filters.size?'Bu söz üçün əlaqə qeyd edilməyib. Başqa bir söz axtarın.':'Əlaqələri göstərmək üçün rəng süzgəclərini aktiv edin.'));
 updateSaved();
}
function chipTitle(chip,n){const {edge,description}=chip.linkInfo,proof=model.connectionInfo(edge,n.w);chip.title=description+' · '+(proof?proof.from+': '+proof.sense:edge.note);}
// Link evidence arrived: update chip titles and the arrival sense without redrawing the sheet.
function refreshEvidence(n){for(const chip of $('connections').querySelectorAll('.word-chip'))if(chip.linkInfo)chipTitle(chip,n);renderContext(n);renderDeclension(n);renderOrigin(n);}
// Noun table: every case, singular and plural, for the chosen possessor. Forms
// follow the rules in morphology.js; the stem change (çörək → çörəy-, ağız → ağz-)
// comes from the word's detail file (scripts/build_noun_stems.cjs).
let declensionOwner=0;
const OWNER_LABEL=['adi','mənim','sənin','onun','bizim','sizin','onların'];
const STEM_SOURCE={archive:'formalar arxivinə görə',corpus:'mətnlərdəki işlənməyə görə',compound:'sözün son hissəsinə görə',rule:'qayda ilə',uncertain:'mənbədə yoxlanılmayıb'};
// An initialism takes a hyphen and follows its pronunciation. A regular
// noun table would invent forms such as “bduda” and “vöenim”.
const acronymEndings=new Map([
 ['VÖEN',['im','iniz','siz']],['FİN',['im','iniz']],
 ['ƏDV',['li','siz']],['ABŞ',['a','da','dan']],
 ['BMT',['nin','yə']],['Aİ',['nin','yə','də']],['ÜST',['ün','ə']],
 ...['DİN','XİN','FHN','DİM'].map(word=>[word,['in','ə']]),
 ...['BDU','ADU','ADNSU','ADPU','AzTU','ATU'].map(word=>[word,['ya','dan']])
]);
function renderDeclension(n){
 const box=$('meaningDeclension'),M=window.SozMorphology;box.replaceChildren();
 if(n.acronym){
  const endings=acronymEndings.get(n.w);
  box.hidden=!endings;
  if(!endings)return;
  const table=html('table','declension-table'),body=html('tbody');
  for(const ending of endings){
   const form=n.w+'-'+ending,tr=html('tr'),th=html('th','',form);
   const en=html('td','',window.SozAcronyms.translate(form,'az'));
   th.scope='row';en.lang='en';tr.append(th,en);body.append(tr);
  }
  table.append(body);box.append(html('div','section-label','ŞƏKİLÇİLİ FORMALAR'),table);
  return;
 }
 // A word retained under its original noun ID can now lead with a verb
 // form. Only offer declension for a noun sense and name it in the heading.
 const senses=n.bilingualSenses;
 const mixed=senses?.[0]?.pos&&senses[0].pos!=='noun';
 const noun=mixed&&senses.find(s=>s.pos==='noun');
 const show=!!M?.declension&&n.pos==='noun'&&(!mixed||noun)&&!/[\s-]/.test(n.w);
 box.hidden=!show;if(!show)return;
 box.append(html('div','section-label',noun?'HAL VƏ CƏM · isim · '+noun.en:'HAL VƏ CƏM'));
 if(!model.detailsLoaded(n.w)){box.append(html('p','declension-note','…'));return;}
 const stem=model.wordDetails(n.w)?.s,tables=M.declension(n.w,stem?.[0]),lower=n.w.toLocaleLowerCase('az');
 const documented=new Set(model.nominalRecords.filter(r=>(r.lemma||r.base)===n.w).map(r=>r.w.toLocaleLowerCase('az')));
 const owners=html('div','owner-filters');owners.setAttribute('role','group');owners.setAttribute('aria-label','Mənsubiyyət');
 OWNER_LABEL.forEach((label,i)=>{const b=html('button','',label);b.setAttribute('aria-pressed',String(i===declensionOwner));b.onclick=()=>{declensionOwner=i;renderDeclension(n);};owners.append(b);});
 const {owner,rows}=tables[declensionOwner],table=html('table','declension-table'),head=html('tr');
 head.append(html('th'),html('th','','tək'),html('th','','cəm'));table.append(html('thead'));table.firstChild.append(head);
 const body=html('tbody');let marked=false,changed=false;
 for(const row of rows){
  const tr=html('tr'),th=html('th');th.scope='row';th.append(html('span','case-name',row.az),html('small','case-question',row.question));tr.append(th);
  for(const form of [row.singular,row.plural]){
   const td=html('td'),altered=!form.startsWith(lower);changed||=altered;
   td.textContent=form;td.title=[row.en,owner.en].filter(Boolean).join(' · ');
   if(documented.has(form)){td.classList.add('documented');td.title+=' · lüğət arxivində qeyd olunub';}
   if(altered&&stem?.[1]==='uncertain'){td.append(html('span','unverified','*'));marked=true;}
   tr.append(td);
  }
  body.append(tr);
 }
 table.append(body);const scroll=html('div','declension-scroll');scroll.append(table);box.append(owners,scroll);
 const notes=[];
 if(stem&&(changed||stem[0]==='hard'))notes.push(stem[0]==='hard'?`k/q dəyişmir: ${lower}${M.declension(n.w,'hard')[3].rows[0].singular.slice(lower.length)} (${STEM_SOURCE[stem[1]]})`:`Saitlə başlayan şəkilçidən əvvəl kök dəyişir: ${lower} → ${stem[0]==='drop'?lower.slice(0,-2)+lower.slice(-1):lower.slice(0,-1)+(lower.endsWith('k')?'y':'ğ')}- (${STEM_SOURCE[stem[1]]}${marked?' *':''})`);
 if(documented.size)notes.push('● lüğətin formalar arxivində qeyd olunan formalar');
 notes.push('Formalar qayda ilə qurulub. Onların: onların kitabı / kitabları.');
 const p=html('p','declension-note',notes.join(' · '));box.append(p);
}
// Word origin and homonyms (English Wiktionary), shown in the expanded sheet.
const KAIKKI_POS={adj:'adjective',adv:'adverb',num:'numeral',pron:'pronoun',intj:'interjection',postp:'postposition',conj:'conjunction',name:'name',suffix:'suffix',prefix:'prefix'},EXTRA_POS={name:'xüsusi ad',suffix:'şəkilçi',prefix:'önşəkilçi'};
const FAMILY_AZ={turkic:'türk',arabic:'ərəb',persian:'fars',russian:'rus'},FAMILY_EN={turkic:'Turkic',arabic:'Arabic',persian:'Persian',russian:'Russian'},ROMAN=['I','II','III','IV','V','VI'];
function originLabel(o){
 const languages=model.meta.etymologyLanguages||{};
 if(o.kind==='formed'||!o.chain.length)return {az:'Azərbaycan dilində düzəlmiş söz',en:'formed in Azerbaijani'};
 const donor=o.chain.find(l=>languages[l]?.[1]!=='turkic');
 if(!donor)return {az:'türk mənşəli söz',en:'Turkic origin'};
 const [name,family]=languages[donor]||[donor,''];
 return {az:(FAMILY_AZ[family]||name.replace(/ dili$| dilləri$/,''))+' mənşəli söz',en:(FAMILY_EN[family]||donor)+' origin'};
}
function originLine(o){
 const languages=model.meta.etymologyLanguages||{},label=originLabel(o),line=html('p','origin-line'),chip=html('span','origin-chip',label.az),en=html('span','origin-chip-en',label.en);
 en.lang='en';line.append(chip,en);
 if(o.chain.length)line.append(html('span','origin-chain',o.chain.map(l=>languages[l]?.[0]||l).join(' ← ')));
 const text=html('span','origin-text',o.text);text.lang='en';line.append(text);return line;
}
function homonymMeaning(gloss){
 const ref=gloss.match(/^synonym of ([^()]+?)(?: \(“([^”]+)”\))?$/iu);
 if(!ref)return window.WordWeb.meaningText(gloss);
 const base=ref[1].split(',')[0].trim();
 return ref[2]||model.byWord.get(base)?.en||'';
}
function renderOrigin(n){
 const box=$('meaningOrigin'),found=model.wordDetails(n.w),details=found?.o||found?.h?found:null;box.replaceChildren();box.hidden=!details;if(!details)return;
 box.append(html('div','section-label',details.h?'OMONİMLƏR VƏ MƏNŞƏ':'MƏNŞƏYİ'));
 if(details.h){
  const note=html('p','homonym-note','Eyni yazılan, lakin mənşəcə fərqli sözlər. ');const en=html('span','',' Words spelled alike, with different origins.');en.lang='en';note.append(en);
  const list=html('ol','homonym-list');
  details.h.forEach((h,i)=>{const li=html('li'),pos=KAIKKI_POS[h.pos]||h.pos,gloss=html('span','homonym-gloss',h.glosses.map(homonymMeaning).filter(Boolean).join('; '));gloss.lang='en';li.append(html('span','homonym-number',n.w+' '+ROMAN[i]),html('span','homonym-pos',EXTRA_POS[pos]||posNames[pos]||pos),gloss);if(h.origin!==null&&details.o?.[h.origin])li.append(originLine(details.o[h.origin]));list.append(li);});
  box.append(note,list);
 }else for(const o of details.o||[])box.append(originLine(o));
 const link=html('a','relation-source','Wiktionary (en) ↗');link.href='https://en.wiktionary.org/wiki/'+encodeURIComponent(n.w)+'#Azerbaijani';link.target='_blank';link.rel='noopener';
 box.append(html('span','origin-source','Mənbə: '),link,html('span','origin-source',' · CC BY-SA 4.0'));
}
function renderContext(n){
 const context=$('meaningContext');context.replaceChildren();context.hidden=!state.arrival;if(state.arrival){const t=types[state.arrival.type],proof=model.connectionInfo(state.arrival.edge,n.w);context.append(document.createTextNode(`${state.arrival.from} — ${n.w} · ${t.description}`));context.style.setProperty('--relation-color',t.color);if(proof){const line=html('span','relation-sense',`əlaqənin mənası · ${proof.from}: ${proof.sense}`);line.lang=proof.language;context.append(line);if(proof.senseEnglish){const english=html('span','relation-sense-en',proof.senseEnglish);english.lang='en';context.append(english);}const labels={'South-Azerbaijani':'Cənubi Azərbaycan işlənməsi',euphemistic:'evfemizm',poetic:'poetik',informal:'qeyri-rəsmi',obsolete:'köhnəlmiş',broadly:'geniş mənada',offensive:'təhqiramiz',slur:'təhqiramiz ad',derogatory:'alçaldıcı',ethnic:'etnik',dated:'köhnəlmiş',slang:'jarqon',rare:'az işlənən',archaic:'köhnəlmiş',dialectal:'şivə',colloquial:'danışıq dili',Classical:'klassik dil',figuratively:'məcazi',vulgar:'kobud ifadə'};const tags=(proof.tags||[]).map(x=>labels[x]).filter(Boolean);if(proof.qualifier||tags.length)context.append(html('span','relation-register',[proof.qualifier,...tags].filter(Boolean).join(' · ')));for(const ref of proof.refs||[{edition:proof.edition,head:proof.head}]){const a=html('a','relation-source','mənbə · '+(ref.title||ref.head||'lüğət')+' ↗');a.href=ref.url||'https://'+ref.edition+'.wiktionary.org/wiki/'+encodeURIComponent(ref.head);a.target='_blank';a.rel='noopener';context.append(a);}}}
}
// Commonness from corpus frequency: five dots and an approximate learner level.
const BAND_LABEL={5:['çox işlənən','very common'],4:['geniş işlənən','common'],3:['orta tezlikli','moderately common'],2:['az işlənən','less common'],1:['nadir','rare']};
function renderInterviewUsage(n){
 const slot=$('meaningInterviews');if(!slot)return;
 slot.hidden=true;slot.open=false;
 if(!sheetOpen)return;
 interviewUsage??=Promise.resolve().then(()=>fetchJSON('interview-usage.json?v=f2125d21a1649011')).catch(()=>{interviewUsage=null;return null;});
 interviewUsage.then(data=>{
  if(!data||state.selected!==n||!sheetOpen)return;
  const hits=Object.entries(Object.hasOwn(data.words,n.w)?data.words[n.w]:{});if(!hits.length)return;
  const count=hits.reduce((sum,[,value])=>sum+value,0);
  const summary=html('summary','',`Müsahibələrdə · ${count} dəfə`),list=html('ul','');
  for(const [i,value] of hits){
   const source=data.sources[i],item=html('li'),label=html(source.url?'a':'span','',source.title);
   if(source.url){label.href=source.url;label.target='_blank';label.rel='noopener noreferrer';}
   item.append(label,document.createTextNode(' · '+value+' · '+source.kind));
   if(source.video){const video=html('a','','Video ↗');video.href=source.video;video.target='_blank';video.rel='noopener noreferrer';item.append(document.createTextNode(' · '),video);}
   list.append(item);
  }
  slot.replaceChildren(summary,html('small','','Bu yazılışın müsahibə mətnlərində işlənmə sayı.'),list);slot.hidden=false;
 });
}
function renderFrequency(n){
 const meter=$('meaningFrequency'),f=model.learnerLevel(n);
 const az=f.band?BAND_LABEL[f.band][0]:'tezlik balı məlum deyil';
 const level=html('span','frequency-level',f.level||'Səviyyə —');
 meter.hidden=false;meter.replaceChildren(...(f.band?[html('span','frequency-dots','●'.repeat(f.band)+'○'.repeat(5-f.band))]:[]),level);
 const info=[f.rank?'Korpus sırası '+f.rank.toLocaleString('az'):null,
  f.band?az+' · '+f.band+'/5':az,
  f.sample?'Əlavə mətnlər üzrə təxmin':null,f.level?'Təxmini səviyyə '+f.level:'Səviyyə məlum deyil'].filter(Boolean).join(' · ');
 meter.title=info;meter.setAttribute('aria-label',info);
 const details=$('usageEvidence');details.replaceChildren();details.hidden=!f.sample&&!f.reviewed;details.open=false;
 if(details.hidden)return;
 details.append(html('summary','','Səviyyə və tezlik'),html('small','',info));
 if(f.reviewed)details.append(html('p','','Səviyyə bu sözün və ya ifadənin öyrənmə çətinliyinə görə təxmin edilib.'));
 if(f.sample){
  const [,,count,hits]=f.sample,list=html('ul','');
  details.append(html('p','',Object.keys(hits).length+' mənbədə '+count+' işlənmə. Bal bu mətnlərdəki oxşar tezlikli sözlərlə müqayisəyə əsaslanır.'));
  for(const [id,times] of Object.entries(hits)){
   const src=window.SozUsageEvidence.sources[id],li=html('li',''),label=html(src.url?'a':'span','',src.title);
   if(src.url){label.href=src.url;label.target='_blank';label.rel='noopener noreferrer';}
   li.append(label,document.createTextNode(' · '+times));list.append(li);
  }
  details.append(list);
 }
}
function renderDefinitionPair(n,info=cardInfo(n)){
 const ready=model.primaryReady(n),current=wordRequest?.node===n?wordRequest:null;
 const unavailable=!ready&&textStatus==='failed'&&(!current||current.failed);
 const az=$('meaningDefinition'),en=$('meaningEnglish');
 if(n.personalName && (n.nameOnly||state.viewName)){
  [az.textContent,en.textContent]=nameBook.usage(n.personalName);
  az.lang='az';en.lang='en';en.hidden=false;$('definitionLanguage').hidden=false;retryDefinition.hidden=true;return;
 }
 az.textContent=ready?info.definition||(n.special?window.WordInfo.specialMeaning.az:pendingAz)
                     :unavailable?'İzah yüklənmədi.':'İzah yüklənir…';
 en.textContent=ready?info.definitionEnglish||(n.special?window.WordInfo.specialMeaning.en:pendingEn)
                     :unavailable?'Couldn’t load the definition.':'Loading definition…';
 az.lang='az';en.lang='en';en.hidden=false;$('definitionLanguage').hidden=false;
 retryDefinition.hidden=ready||(!unavailable&&!current?.failed);
}
function renderMeaning(n){
 window.SozVerbCases.showPanel($('wordVerbCases'),n);
 if($('meaningInterviews'))$('meaningInterviews').hidden=true;
 if(sheetOpen)renderInterviewUsage(n);
 const info=cardInfo(n);$('meaningCard').querySelector('.sheet-scroll').scrollTop=0;
 $('meaningWord').textContent=n.w;fitMeaningTitle();renderFrequency(n);$('meaningPos').textContent=[posNames[info.focus?.pos]||partOfSpeech(n),info.register,model.isHomonym(n.w)?'omonim':''].filter(Boolean).join(' · ');renderDefinitionPair(n,info);
 showStudyRating();
 window.SozLessonLinks.render($('wordPracticeLinks'),state.viewName||n.nameOnly?null:n.w,
  word=>select(model.byWord.get(word)),route=>openStudy(route));
 const grammar=$('meaningGrammar');grammar.replaceChildren();
 const annotation=window.SozPoetryGlosses?.[n.w],poemSense=$('wordPoemSense');
 poemSense.hidden=!annotation;
 if(poemSense.dataset.word!==n.w){poemSense.open=false;poemSense.dataset.word=n.w;}
 if(annotation){
  const poem=window.SozPoems.find(p=>p.id===annotation.poem);
  poemSense.querySelector('[lang=az]').textContent=annotation.az;
  poemSense.querySelector('[lang=en]').textContent=annotation.en;
  const source=poemSense.querySelector('a');source.textContent=poem.author+' · '+poem.title;source.href='#study/read/'+poem.id;
 }
 const personalName=n.personalName,nameSense=$('wordNameSense');
 nameSense.hidden=!personalName||n.nameOnly;
 if(nameSense.dataset.word!==n.w){nameSense.open=false;nameSense.dataset.word=n.w;}
 if(!nameSense.hidden){
  const [az,en]=nameBook.usage(personalName);
  nameSense.querySelector('summary').textContent='Şəxs adı · '+personalName.name;
  nameSense.querySelector('[lang=az]').textContent=personalName.az||az;
  nameSense.querySelector('[lang=en]').textContent=personalName.en||en;
 }
 if(personalName){const b=html('button','meaning-base','Şəxs adı · '+personalName.name);b.onclick=()=>showNames(personalName);grammar.append(b);}
 if(state.searchedForm){const f=state.searchedForm,line=html('span','searched-form');line.append(html('strong','',f.form),document.createTextNode(' — '+f.parts.map(x=>x.az).join(' · ')));if(f.english){const en=html('span','searched-form-en',' · '+f.english);en.lang='en';line.append(en);}grammar.append(line);}
 if(info.base){const label=html('span','',info.form?info.form.label+' · əsas söz: ':'əsas söz: '),base=html('button','meaning-base',info.base.w);base.onclick=()=>select(info.base);grammar.append(label,base);if(info.suffix)grammar.append(html('span','suffix-note',` + -${info.suffix}`));grammar.append(html('span','base-gloss',` (${info.base.en})`));}
 // How the word is built (istək + arzulu), kept apart from its meaning.
 if(n.definitionFormation){const line=html('span','formation-note');line.append(html('span','formation-label','quruluş: '),document.createTextNode(n.definitionFormation.az));const en=html('span','base-gloss',' · '+n.definitionFormation.en);en.lang='en';line.append(en);grammar.append(line);}
 if(info.listedForm)grammar.append(html('span','form-notice','lüğət cədvəlindən forma'));
 if(info.generated){grammar.append(html('span','form-notice','qayda ilə yaradılmış forma'));}
 if(conjugation?.hasVerb(n.w)||n.pos==='verb'&&model.grammarRecords.some(f=>f.base===n.w)){const b=html('button','meaning-base','təsrif formaları ↗');b.onclick=()=>library('grammar',n.w);grammar.append(b);}if(model.nominalRecords.some(f=>f.lemma===n.w||f.w===n.w)){const b=html('button','meaning-base','hal və cəm formaları ↗');b.onclick=()=>library('forms',n.w);grammar.append(b);}grammar.hidden=!grammar.childNodes.length;
 renderContext(n);renderDeclension(n);renderOrigin(n);
 const example=$('meaningExample');example.replaceChildren();example.hidden=!info.example;
 if(info.example){example.append(html('span','example-label','məsələn'),html('q','example-az',info.example[0]));const en=html('span','example-en',info.example[1]);en.lang='en';example.append(en);}
 $('meaningUsage').textContent=info.usage;$('meaningUsage').hidden=!info.usage;
 const picture=n.definitionPicture;
 meaningPicture.replaceChildren();meaningPicture.hidden=!picture;
 if(picture){
  const img=html('img');img.src=picture.file;img.alt=picture.alt;img.loading='lazy';img.decoding='async';
  const caption=html('figcaption');
  caption.append(html('strong','',picture.caption),html('small','','SÖZ illüstrasiyası'));
  meaningPicture.append(img,caption);
 }
 const sources=$('meaningSource');sources.replaceChildren();sources.hidden=!info.focus?.refs?.length&&!n.orthographyPage&&!info.source&&!n.definitionSources?.length&&!n.special?.length&&n.definitionAuditStatus!=='needs-review'&&!n.personalEdit;
 if(n.personalEdit)sources.append(html('span','translation-notice','Mənim redaktəm · My edit'));
 if(n.orthographyPage){
  const source=model.meta.orthography;
  const link=html('a','relation-source',source.title+' ('+source.year+'), s. '+n.orthographyPage+' ↗');
  link.href=source.url+'#page='+n.orthographyPage;link.target='_blank';link.rel='noopener';
  sources.append(document.createTextNode('yazılış üçün mənbə: '),link);
 }
 function sourceLink(ref){
  const a=html('a','relation-source',(ref.title||'lüğət')+' ↗');
  a.href=ref.url;a.target='_blank';a.rel='noopener';return a;
 }
 // A citation for a different meaning is misleading on a focused card.
 const selectedSense=info.focus||n.bilingualSenses?.[0];
 const primaryRefs=selectedSense?.refs??(info.focus?.id?[]:n.definitionSources);
 const teachingSense=!!selectedSense?.id&&['authored','paraphrase'].includes(n.definitionMethod);
 if(primaryRefs?.length){sources.append(document.createTextNode(sources.childNodes.length?' · izah mənbələri: ':'izah üçün mənbələr: '));for(const ref of primaryRefs)sources.append(sourceLink(ref));}
 else if(!teachingSense&&info.source?.kind==='editorial'){const link=html('a','','SÖZ · izah qeydləri ↗');link.href=info.source.attribution||'expansion-attribution.json';link.target='_blank';link.rel='noopener';sources.append(link,html('span','translation-notice','Süni intellekt dəstəyi ilə hazırlanmış izah · AI-assisted definition'));}
 else if(!teachingSense&&info.source){const edition=info.source.edition||'en',link=html('a','','Wiktionary ('+edition+')');link.href=info.source.url||'https://'+edition+'.wiktionary.org/wiki/'+encodeURIComponent(info.source.head)+'#'+(({es:'Azerí',pl:'azerbejdżański',nl:'Azerbeidzjaans',fi:'Azeri',sv:'Azerbajdzjanska',it:'Azero',ja:'アゼルバイジャン語',pt:'Azerbaijano',en:'Azerbaijani',tr:'Azerice',ru:'Азербайджанский',fr:'Azéri',de:'Aserbaidschanisch',ku:'Azerî',az:'Azərbaycan_dili'})[edition]||'');link.target='_blank';link.rel='noopener';sources.append(document.createTextNode('mənbə: '),link,document.createTextNode((info.source.via==='mediawiki'?'':' · Kaikki')+' · CC BY-SA 4.0'));}
 const methodNotice={'traffic-law':'Yol hərəkəti haqqında qanundakı işlənmə · Road traffic law usage','phrase-usage':'Söz birləşməsinin işlənməsinə əsaslanan izah · Explained from usage','scripture-context':'Müqəddəs Kitabdakı işlənməyə əsaslanan izah · Explained from Biblical usage',paraphrase:'Mənbələr əsasında süni intellekt dəstəyi ilə yazılmış izah · AI-assisted explanation based on the cited sources',derivation:'İzahlı lüğətin törəmə qeydi əsasında · from the dictionary’s derivation note',['cross-reference']:'İzahlı lüğətin istinadı əsasında · from the dictionary’s cross-reference',rule:'Qayda ilə qurulub · rule-based definition from the base word',authored:'Süni intellektlə yazılıb · AI-written · yoxlanılmalıdır / needs review',meaning:'Mənası süni intellektlə yazılıb · AI-written meaning · yoxlanılmalıdır / needs review'}[teachingSense&&info.focus?(primaryRefs?.length?'paraphrase':'authored'):n.definitionMethod];
 if(methodNotice){if(sources.childNodes.length)sources.append(document.createTextNode(' · '));sources.append(html('span','translation-notice',methodNotice+(n.definitionConfidence==='low'?' · yoxlanılmalıdır / needs review':'')));if(n.definitionBase&&model.byWord.has(n.definitionBase)){const b=html('button','meaning-base',n.definitionBase);b.onclick=()=>select(model.byWord.get(n.definitionBase));sources.append(document.createTextNode(n.definitionMethod==='cross-reference'?' bax: ':' əsas söz: '),b);}}
 if(n.special?.length){
  sources.append(document.createTextNode(sources.childNodes.length?' · məna araşdırması: ':'Məna araşdırması: '));
  for(const [index,url] of n.special.entries()){
   const link=html('a','relation-source','İzahlı lüğət'+(n.special.length>1?' '+(index+1):'')+' ↗');
   link.href=url;link.target='_blank';link.rel='noopener';sources.append(link);
  }
 }
 if(n.definitionReview){const a=html('a','translation-notice','SÖZ · izahın dəqiqləşdirilməsi ↗');a.href=n.definitionReviewAttribution||'relations-attribution.json';a.target='_blank';a.rel='noopener';sources.append(a);}
 if(n.definitionAuditStatus==='needs-review')sources.append(html('span','translation-notice','Bu sözün bəzi mənaları hələ dəqiqləşdirilir · Some senses still need review'));
 if(info.translationMethod==='machine')sources.append(html('span','translation-notice','Avtomatik tərcümə · Machine translated'));
 const senses=$('otherSenses');senses.hidden=!info.extraSenses.length;senses.open=true;
 const senseList=$('senseList');senseList.replaceChildren();
 for(const sense of info.extraSenses){
  const li=html('li'),az=html('span','sense-az',sense.az||pendingAz),en=html('span','sense-en',sense.en||pendingEn);
  az.lang='az';en.lang='en';li.append(az,en);
  if(sense.example){
   const sentence=html('q','example-az',sense.example[0]),reading=html('span','example-en',sense.example[1]);
   sentence.lang='az';reading.lang='en';li.append(sentence,reading);
  }
  for(const ref of sense.refs||[])li.append(sourceLink(ref));
  if(sense.id&&!sense.refs?.length&&!n.personalEdit&&['authored','paraphrase'].includes(n.definitionMethod))
   li.append(html('span','translation-notice','Bu məna dəqiqləşdirilir · Sense under review'));
  senseList.append(li);
 }

}

function select(n,record=true,writeHash=true,viaEdge=null,initial=false,source='ordinary',readingId=null){
 closePrinted();
 if(!n)return;
 if(!initial&&atlasWordFilter&&!atlasWordFilter(n)&&!race?.blocking){
  if(source==='map')return;
  $('atlasResetWords').click();
 }
 const note=state.pendingForm;state.pendingForm=null;state.searchedForm=note&&note.node===n?note:null;if(race?.blocking&&!race.allow(n.w,source))return;if(activePage==='grammar'||activePage==='study')showMap(false);const previous=state.selected;state.arrival=null;
 state.viewName=Boolean(n.personalName&&(source==='name'||source==='map'&&galaxy?.atlas.names?.active));
 if(previous&&previous.id!==n.id){const relation=viaEdge?{edge:viaEdge}:model.related(previous).find(x=>x.node.id===n.id);if(relation)state.arrival={from:previous.w,type:relation.edge.type,edge:relation.edge};if(record)state.history.push(previous.id);}
 $('meaningCard').hidden=false;state.selected=n;if(!initial)atlasPage.dataset.hasWord='true';if(writeHash)history.replaceState(null,'',wordHash(n.w));
 if(textStatus==='failed'&&navigator.onLine!==false)loadText();
 state.readingId=readingId;
 if(readingId&&!n.personalEdit){
  const task=model.ensureCardSenses(n);
  if(task!==true)task.then(()=>{
   if(state.selected===n&&state.readingId===readingId)renderMeaning(n);
  },()=>{if(state.selected===n)loadWordMeaning(n,true);});
 }else loadWordMeaning(n);
 $('backButton').hidden=!state.history.length;closeSearch();closeMenu();$('search').value='';if(document.activeElement===$('search'))$('search').blur();setSheet(false);detail();galaxy?.select(n,{initial});
}
function visibleFilters(){
 for(const b of document.querySelectorAll('#filters button, #mapFilterKeys button')){
  const enabled=state.filters.has(b.dataset.type);
  b.setAttribute('aria-pressed',String(enabled));
  const check=b.querySelector('.check');if(check)check.textContent=enabled?'✓':'−';
 }
}
function toggleRelation(type){
 if(race?.blocking)return;
 if(state.filters.has(type))state.filters.delete(type);else state.filters.add(type);
 visibleFilters();detail();galaxy?.setFilters(state.filters);
}
const keyNames={root:'Kök',syn:'Sinonim',ant:'Antonim',topic:'Mövzu',ending:'Sonluq'};
for(const[type,t]of Object.entries(types)){
 const button=html('button','filter');
 button.dataset.type=type;button.style.setProperty('--color',t.color);button.title=t.description;
 button.append(html('span','line-swatch'),document.createTextNode(t.name),html('span','check','✓'));
 button.setAttribute('aria-pressed','true');button.onclick=()=>toggleRelation(type);$('filters').append(button);
}
for(const[type,name]of Object.entries(keyNames)){
 const button=html('button','map-key',name);
 button.dataset.type=type;button.style.setProperty('--key',types[type].color);
 button.setAttribute('aria-pressed','true');button.title=types[type].description;
 button.onclick=()=>toggleRelation(type);$('mapFilterKeys').append(button);
}
$('resetFilters').onclick=()=>{state.filters=new Set(Object.keys(types));visibleFilters();detail();galaxy?.setFilters(state.filters);};
$('fitButton').onclick=()=>{setSheet(false);galaxy?.focus();};
$('universeButton').onclick=()=>{setSheet(false);closeSearch();galaxy?.home();};
// A browser can suppress the click immediately after a map drag or a word
// swipe. Activate these controls on a single stationary tap, exactly once.
const tapTargets=new Set(document.querySelectorAll('#universeButton,#brandHome,#wheelBest,.wheel-middle,.wheel-controls button,#crossHint,#crossPause,#crossAgain,#studyCrossword dialog button'));
let tapContact=null;
document.addEventListener('touchstart',event=>{
 const finger=event.touches[0],control=event.target.closest?.('button,a');
 tapContact=event.touches.length===1&&tapTargets.has(control)?{control,id:finger.identifier,x:finger.clientX,y:finger.clientY}:null;
},{passive:true});
function isTap(control,finger){
 return tapContact?.control===control&&finger&&finger.identifier===tapContact.id&&Math.hypot(finger.clientX-tapContact.x,finger.clientY-tapContact.y)<=10;
}
for(const control of tapTargets){
 control.addEventListener('touchmove',event=>{if(!isTap(control,event.touches[0]))tapContact=null;},{passive:true});
 control.addEventListener('touchcancel',()=>{tapContact=null;},{passive:true});
 control.addEventListener('touchend',event=>{
  const finger=event.changedTouches[0];
  const activate=isTap(control,finger)&&!event.touches.length&&control.contains(document.elementFromPoint(finger.clientX,finger.clientY));
  tapContact=null;
  if(!event.cancelable)return;
  event.preventDefault();
  if(activate)control.click();
 },{passive:false});
}
$('backButton').onclick=()=>{const id=state.history.pop();if(id!==undefined)select(model.byId.get(id),false,true,null,false,'back');};
let interesting=null;
$('randomButton').onclick=()=>{interesting??=model.nodes.filter(n=>['curated','wiktionary','editorial'].includes(n.quality)&&model.degree(n)>0);const options=interesting.filter(n=>n!==state.selected&&(!atlasWordFilter||atlasWordFilter(n)));select(options[Math.floor(Math.random()*options.length)]);};$('bookmarkButton').onclick=toggleSave;$('editWordButton').onclick=()=>{if(state.selected)wordEdits?.open(state.selected.w,{from:$('editWordButton')});};
// One search row for an analysed form (kitab·lar·ımız·dan), or the verb-wheel shortcut after it.
function analysisOption(item,i){
 const a=item.analysis||item.conjugationOf,b=html('button',item.analysis?'search-option form-analysis':'wheel-shortcut');b.id='search-option-'+i;b.dataset.word=a.word;b.setAttribute('role','option');b.setAttribute('aria-selected',i===0);b.onpointerdown=e=>e.preventDefault();
 if(item.conjugationOf){b.textContent='«'+a.form+'» təsrif cədvəlində · '+a.word+' ↗';b.onclick=()=>openAnalysisForm(a);return b;}
 const form=html('span','analysis-form');a.segments.forEach((part,k)=>{if(k)form.append(html('span','analysis-joint','·'));form.append(html(k?'span':'b','',part));});
 const az=html('small','preview-az',a.word+' · '+a.parts.map(x=>x.az).join(' · '));az.lang='az';b.append(form,az);
 if(a.english){const en=html('small','preview-en',a.english);en.lang='en';b.append(en);}
 b.onclick=()=>chooseAnalysis(a);return b;
}
function chooseAnalysis(a){state.pendingForm=a;select(a.node);}
function openAnalysisForm(a){closeSearch();openGrammar(a.word,true,a.grammar);}
let atlasWordFilter=null, poemForms=null;
for(const poem of window.SozPoems){
 const option=html('option','',poem.title+' · '+poem.author);
 option.value=poem.id;$('atlasPoem').append(option);
}
function applyAtlasWordFilter(){
 const level=$('atlasLevel').value, frequency=$('atlasFrequency').value,band=Number($('atlasPopularity').value);
 poemForms=window.SozPoemIndex[$('atlasPoem').value]||null;
 const members=poemForms&&new Set(Object.values(poemForms));
 atlasWordFilter=level||frequency||band||members?node=>{
  if(members&&!members.has(node.w))return false;
  if(!level&&!frequency&&!band)return true;
  const entry=model.learnerLevel(node);
  return (!band||band===entry.band)&&(!level||entry.level===level)&&(!frequency||(frequency==='unranked'?entry.rank===null:entry.rank!==null&&entry.rank<=Number(frequency)));
 }:null;
 $('atlasWordFilters').toggleAttribute('data-filtered',Boolean(atlasWordFilter));
 galaxy?.setWordFilter(atlasWordFilter);
 if(state.selected&&atlasWordFilter&&!atlasWordFilter(state.selected)){
  if(galaxy&&atlasPage.dataset.mapView==='word')galaxy.home();
  else clearSelectedWord();
 }else if(state.selected)detail();
 if(!$('searchResults').hidden)showSearch();
}
for(const id of ['atlasLevel','atlasFrequency','atlasPopularity','atlasPoem'])$(id).addEventListener('change',applyAtlasWordFilter);
$('atlasResetWords').onclick=()=>{$('atlasLevel').value=$('atlasFrequency').value=$('atlasPopularity').value=$('atlasPoem').value='';applyAtlasWordFilter();};
const nameBook=window.SozPersonalNames;
const openNames=nameBook.mount({dialog:$('namesDialog'),list:$('namesList'),html,model,select:(node,entry)=>select(node,true,true,null,false,entry?'name':'ordinary')});
function showNames(entry){closeMenu();closeSearch();openNames(entry);}
$('namesButton').onclick=()=>showNames();
function closeSearch(){heldEnglish=null;$('searchResults').hidden=true;$('search').setAttribute('aria-expanded','false');$('search').removeAttribute('aria-activedescendant');}
function lookupSentence(text){
 closeSearch();$('search').blur();openStudy('sentences');studyDesk?.openSentence(text);
}
function scriptureOption(item,i){
 const [book,locator]=item.bibleRef.split(' '),[chapter,verse]=locator.split(':');
 const link=html('a','search-option scripture-search');
 link.href='https://ebible.org/azb/'+book+chapter.padStart(book==='PSA'?3:2,'0')+'.htm#V'+verse;
 link.target='_blank';link.rel='noopener noreferrer';link.id='search-option-'+i;
 link.setAttribute('role','option');link.setAttribute('aria-selected',i===0);
 link.append(html('span','',item.w),html('small','preview-az','Müqəddəs Kitab · '+item.bibleRef+' ↗'),
  html('small','preview-en','Verse lookup · definition under review'));
 return link;
}
function closePrinted(){printedCard?.remove();printedCard=null;}
function openPrinted(entry){
 closeSearch();closePrinted();$('search').blur();
 const box=html('section','printed-lookup');printedCard=box;box.setAttribute('role','dialog');box.setAttribute('aria-label',entry.word);
 const close=html('button','reader-close','×');close.setAttribute('aria-label','Bağla');close.onclick=closePrinted;
 box.addEventListener('keydown',e=>{if(e.key==='Escape'){closePrinted();$('search').focus();}});
 const heading=html('header','reader-lookup-header');heading.append(html('h2','',entry.word),close);
 const meaning=html('p','reader-english',entry.en||'…');meaning.lang=entry.lang==='en'?'az':'en';meaning.setAttribute('aria-live','polite');
 box.append(heading,html('small','',entry.label),meaning);
 if(entry.az)box.append(html('p','reader-az',entry.az));
 const base=entry.base&&model.resolveWord(entry.base);
 if(base){const link=html('button','reader-tool',base.w+' ↗');link.onclick=()=>select(base);box.append(link);}
 atlasPage.append(box);close.focus({preventScroll:true});
 if(!entry.en){
  const run=()=>window.SozSentenceUI.translatePassage(entry.word,msg=>{if(box.isConnected)meaning.textContent=msg;},entry.lang||'az')
   .then(en=>{if(box.isConnected)meaning.textContent=en;},err=>{
    if(!box.isConnected)return;const retry=html('button','reader-tool','Yenidən cəhd et');retry.onclick=run;
    meaning.replaceChildren(document.createTextNode(err.userMessage||'Translation unavailable. '),retry);
   });
  run();
 }
}
window.SozSiteWords?.holdDefinitions($('meaningCard'),(word,lang)=>{
 if(race?.blocking)return;
 heldEnglish=null;
 if(lang==='az'){
  const base=model.resolveWord(word);
  if(base){select(base);return;}
  const analysis=morphology?.analyze(word).find(entry=>entry.node&&!entry.loose);
  if(analysis){chooseAnalysis(analysis);return;}
  const printed=window.SozSiteWords.find(word);
  openPrinted(printed||{word,label:'Tərcümə'});return;
 }
 heldEnglish={word,hits:[]};
 const request=heldEnglish;
 Promise.resolve(model.ensureText()).then(()=>{
  if(heldEnglish!==request)return;
  const term=word.toLowerCase();
  const matches=model.nodes.filter(n=>[n.en,...(n.bilingualSenses||[]).map(s=>s.en)].some(s=>
   s?.split(/[;,]/u).some(part=>part.trim().toLowerCase().replace(/^(?:to|a|an|the) /u,'').replace(/[.!]$/u,'')===term)));
  matches.sort((a,b)=>(model.frequency(a)?.rank??Infinity)-(model.frequency(b)?.rank??Infinity));
  if(matches.length===1){heldEnglish=null;select(matches[0]);}
  else if($('search').value===word&&!$('searchResults').hidden){request.hits=matches.slice(0,9);showSearch();}
 }).catch(()=>{});
 $('search').value=word;$('search').focus({preventScroll:true});showSearch();
});
// Course forms fill gaps in the general analyser. Deliberately accept only
// the taught spelling and its plain-keyboard equivalent, never a guessed stem.
const studyForms=new Map();
for(const [form,[word,parts,english]] of Object.entries(window.SozFoundations.forms)){
 const reading={form,word,parts,english};
 studyForms.set(form,reading);studyForms.set(normalize(form),reading);
}
function showSearch(){const query=$('search').value;const result=$('searchResults');result.replaceChildren();result.scrollTop=0;if(!query.trim()){closeSearch();return;}let forms=[];
 const hints=new Map(),readings=new Map();
 if(poemForms){
  const poem=window.SozPoems.find(p=>p.id===$('atlasPoem').value);
  const q=normalize(query.trim()), ranks=new Map();
  for(const [surface,word] of Object.entries(poemForms)){
   const node=model.byWord.get(word);
   if(!node||!atlasWordFilter(node))continue;
   const keys=[normalize(surface),normalize(node.w)];
   const rank=keys.includes(q)?0:keys.some(k=>k.startsWith(q))?1:node.english?.split(' ').includes(q)?2:3;
   if(rank<3)ranks.set(node,Math.min(ranks.get(node)??3,rank));
  }
  state.searchItems=[...ranks.keys()].sort((a,b)=>ranks.get(a)-ranks.get(b)||a.w.localeCompare(b.w,'az')).slice(0,12);
  if(!$('atlasLevel').value&&!$('atlasFrequency').value&&!$('atlasPopularity').value){
   const additional=Object.keys(poem.glosses).filter(form=>!poemForms[form]&&normalize(form).startsWith(q))
    .sort((a,b)=>Number(normalize(b)===q)-Number(normalize(a)===q));
   for(const form of additional){
    const item={poemId:poem.id,form,gloss:poem.glosses[form]};
    if(normalize(form)===q)state.searchItems.unshift(item);else state.searchItems.push(item);
   }
   state.searchItems=state.searchItems.slice(0,12);
  }
  if(!state.searchItems.length)state.searchItems=model.search(query,9,atlasWordFilter,hints);
 }else{
 const foldedQuery=normalize(query.trim());
 state.searchItems=model.search(query,9,atlasWordFilter,hints);forms=[...model.grammarSearch(query),...model.nominalSearch(query)].filter(n=>n.key===foldedQuery);
 if(forms.length&&!model.byWord.has(query.trim())){const bases=[...new Set(forms.map(f=>model.resolveWord(f.lemma||f.base)).filter(Boolean))];state.searchItems=[...bases,...state.searchItems.filter(n=>!bases.includes(n))].slice(0,9);}
 const reading=model.byWord.has(query.trim().toLocaleLowerCase('az'))?null:window.WordWeb.chatReading(query);
 const analyses=(morphology?.analyze(reading||query)||[]).filter(a=>a.node),exact=state.searchItems[0]?.lower===query.trim().toLocaleLowerCase('az');
 const typed=query.trim().normalize('NFC').toLocaleLowerCase('az');
 const course=!heldEnglish&&studyForms.get(typed),base=course&&model.byWord.get(course.word);
 if(base&&!analyses.some(a=>a.node===base)){
  analyses.unshift({kind:'course',node:base,word:course.word,form:course.form,english:course.english,
   segments:course.parts.split(' + '),parts:[{az:course.parts}]});
 }
 if(!state.searchItems.length&&!analyses.length&&!forms.length){
  const guess=morphology?.suggestEnding(query,atlasWordFilter);
  if(guess){state.searchItems.push(guess.node);hints.set(guess.node,guess.form);}
 }
 const analysisItems=analyses.flatMap(a=>a.kind==='verb'?[{analysis:a},{conjugationOf:a}]:[{analysis:a}]);
 const lookup=model.lookupAlias(query);
 const explicit=state.searchItems.filter((node,index)=>index===0&&exact||node.key===foldedQuery||node===lookup||window.WordWeb.isPreferredSearchResult(query,node));
 state.searchItems=[...explicit,...analysisItems,...state.searchItems.filter(node=>!explicit.includes(node))];
 const scripture=window.SozScriptureAttested,printed=query.trim().normalize('NFC').toLocaleLowerCase('az');
 if(!exact&&scripture&&Object.hasOwn(scripture,printed))state.searchItems.splice(explicit.length+analysisItems.length,0,{w:printed,bibleRef:scripture[printed]});
 if(window.SozSentenceLookup.shouldOffer(query)){
  const tag={sentenceQuery:query};
  if(exact||explicit.length||analysisItems.length||forms.length)state.searchItems.push(tag);
  else if(hints.has(state.searchItems[0]))state.searchItems.splice(1,0,tag);
  else state.searchItems.unshift(tag);
 }
 // Keep exact Azerbaijani words, spelling aliases, conjugations and active
 // filters authoritative. A complete bilingual match can outrank a guess.
 const contextual=window.SozReadingMatches.search(query);
 if(contextual){
  const node=model.byWord.get(contextual.word);
  if(node&&!node.personalEdit&&(!atlasWordFilter||atlasWordFilter(node))){
   // A folded spelling can be both an Azerbaijani word and an English
   // meaning (axis / axış). Keep the existing headword in first place.
   const keep=exact||explicit.length||analysisItems.length||forms.length;
   if(!keep||state.searchItems[0]!==node){
    state.searchItems=state.searchItems.filter(n=>n!==node);
    state.searchItems.splice(keep?1:0,0,node);
   }
   if(contextual.suggestion)hints.set(node,contextual.suggestion.replace(/[.!?…]+$/u,''));
   else hints.delete(node);
   readings.set(node,contextual.sense);
  }
  const alt=contextual.alternateReading;
  const other=alt&&model.byWord.get(alt.word);
  if(other&&!other.personalEdit&&(!atlasWordFilter||atlasWordFilter(other))){
   state.searchItems=state.searchItems.filter(n=>n!==other);
   state.searchItems.splice(exact||state.searchItems[0]===node?1:0,0,other);
   hints.delete(other);
   readings.set(other,alt.sense);
  }
 }
 const englishQuery=heldEnglish?.word===query;
 if(englishQuery)state.searchItems=[...heldEnglish.hits,...state.searchItems.filter(n=>!heldEnglish.hits.includes(n))];
 const printedEntry=!englishQuery&&window.SozSiteWords?.find(query);
 if(printedEntry&&(printedEntry.en||!exact&&!analysisItems.length)){
  state.searchItems.splice(exact||readings.size?1:0,0,{printedEntry});
 }else if(!exact&&!analysisItems.length&&!forms.length&&/^[\p{L}\p{M}’'-]+$/u.test(query.trim())){
  state.searchItems.push({printedEntry:{word:query.trim(),label:'Tərcümə',lang:englishQuery?'en':'az'}});
 }
 const nameHits=nameBook.matches(query);
 const exactName=nameBook.exact(query),alternativeNames=nameBook.alternatives(query);
 let alternativeIndex=exact||exactName?1:0;
 for(const entry of nameHits){
  const node=model.nameMembers.get(entry),index=state.searchItems.indexOf(node);
  const sameSpelling=entry===exactName||!exactName&&!exact&&[entry.name,...(entry.aliases||[])].some(w=>normalize(w)===normalize(printed));
  const alternative=alternativeNames?.has(entry);
  if(index>=0 && !sameSpelling && !alternative)continue;
  if(index>=0)state.searchItems.splice(index,1);
  if(sameSpelling)state.searchItems.unshift(node);
  else if(alternative)state.searchItems.splice(alternativeIndex++,0,node);
  else state.searchItems.push(node);
 }
 if(!atlasWordFilter){
  // Places are not invented headwords. Keep a real word, name, form or
  // contextual reading first when the same spelling also names a place.
  const places=heldEnglish?[]:window.SozAzMap.find(course&&!base?course.word:typed);
  if(places.length){
   const keep=exact||exactName||explicit.length||analysisItems.length||readings.size;
   state.searchItems.splice(keep?1:0,0,...places.map(place=>({place,parts:course?.word===place.name?course.parts:''})));
  }
  const phrase=window.SozPhraseBook.find(printed);
  if(phrase){
   const top=state.searchItems[0]?.w;
   const onCard=top===phrase.phrase||(phrase.sense&&top===phrase.anchor);
   state.searchItems.splice(onCard?1:0,0,{studyPhrase:phrase});
  }
 }
 }
 if(atlasWordFilter&&!poemForms){
  state.searchItems=state.searchItems.filter(item=>{
   const node=item.analysis?.node||item.conjugationOf?.node||item;
   return model.byId.get(node.id)===node&&atlasWordFilter(node);
  });
  forms=forms.filter(f=>{const base=model.resolveWord(f.lemma||f.base);return base&&atlasWordFilter(base);});
 }
 // A verified acronym (or its expansion) outranks a similarly spelled
 // personal name or the general sentence shortcut. Keep both alternatives.
 const term=!poemForms&&!heldEnglish&&model.acronymFor?.(query);
 if(term&&(!atlasWordFilter||atlasWordFilter(term))){
  hints.delete(term);
  state.searchItems=[term,...state.searchItems.filter(item=>item!==term)];
 }
 state.searchIndex=0;result.hidden=false;$('search').setAttribute('aria-expanded','true');
 for(const [i,n]of state.searchItems.entries()){
  if(n.place){
   const b=html('button','search-option');b.type='button';b.id='search-option-'+i;b.dataset.place=n.place.name;
   b.setAttribute('role','option');b.setAttribute('aria-selected',i===0);
   b.append(html('strong','',n.place.name),html('small','preview-az',(n.parts?n.parts+' · ':'')+n.place.kind+' · Azərbaycan xəritəsi'));
   b.onpointerdown=e=>e.preventDefault();b.onclick=()=>{closeSearch();openStudy('map/'+encodeURIComponent(n.place.key));};
   result.append(b);continue;
  }
  if(n.studyPhrase){
   const p=n.studyPhrase,b=html('button','search-option');b.type='button';b.id='search-option-'+i;b.setAttribute('role','option');b.setAttribute('aria-selected',i===0);
   b.append(html('strong','',p.phrase),html('small','preview-en','İfadə kitabı · '+p.english));
   b.onpointerdown=e=>e.preventDefault();b.onclick=()=>{closeSearch();openStudy('phrases/'+encodeURIComponent(p.phrase));};result.append(b);continue;
  }
  if(n.printedEntry){
   const entry=n.printedEntry,b=html('button','search-option');b.type='button';b.id='search-option-'+i;
   b.setAttribute('role','option');b.setAttribute('aria-selected',i===0);
   b.append(html('strong','',entry.word),html('small','preview-en',entry.label+(entry.en?' · '+entry.en:'')));
   b.onpointerdown=e=>e.preventDefault();b.onclick=()=>openPrinted(entry);result.append(b);continue;
  }
  if(n.poemId){
   const b=html('button','search-option');b.id='search-option-'+i;b.type='button';
   b.setAttribute('role','option');b.setAttribute('aria-selected',i===0);
   b.append(html('strong','',n.form),html('small','preview-en',n.gloss));
   b.onclick=()=>{
    closeSearch();openStudy('read/'+n.poemId);
    const word=[...$('studyReadingContent').querySelectorAll('.reader-word')].find(w=>w.textContent.toLocaleLowerCase('az')===n.form);
    if(word){word.scrollIntoView({block:'center'});word.click();}
   };
   result.append(b);continue;
  }
  if(n.sentenceQuery){
   const b=html('button','search-option sentence-search-option');b.id='search-option-'+i;
   b.setAttribute('role','option');b.setAttribute('aria-selected',i===0);
   b.append(html('strong','','Cümləni tərcümə et'),html('small','preview-en','Tərcümə ↗'));
   b.onpointerdown=e=>e.preventDefault();b.onclick=()=>lookupSentence(n.sentenceQuery);result.append(b);continue;
  }
  if(n.analysis||n.conjugationOf){result.append(analysisOption(n,i));continue;}
  if(n.bibleRef){result.append(scriptureOption(n,i));continue;}
  const b=html('button','search-option');b.dataset.word=n.w;b.id='search-option-'+i;b.setAttribute('role','option');b.setAttribute('aria-selected',i===0);const head=html('span','search-word-heading'),f=model.learnerLevel(n);
  head.append(html('strong','',n.w),html('small','search-level',n.acronym?'Qısaltma':f.level||'Səviyyə məlum deyil'));
  const spelling=hints.get(n);
  if(spelling)head.append(html('small','search-register',spelling===n.w?'Oxşar yazılış':'Bəlkə “'+spelling+'”?'));
  if(n.personalName)head.append(html('small','search-register','Şəxs adı'));
  const usageLabel=window.WordInfo.registerLabel(n);
  if(usageLabel)head.append(html('small','search-register',usageLabel));
  const reading=readings.get(n);
  b.append(head,...preview(n,reading));b.onpointerdown=e=>e.preventDefault();b.onclick=()=>select(n,true,true,null,false,n.personalName&&query.trim()===n.personalName.name?'name':'ordinary',reading);result.append(b);}
 for(const mode of ['forms','grammar']){if(!forms.some(f=>(f.kind==='nominal'?'forms':'grammar')===mode))continue;const i=state.searchItems.length;state.searchItems.push({grammarQuery:query,archiveMode:mode});const b=html('button','grammar-shortcut',mode==='forms'?'hal / cəm forması · formalarda aç ↗':'təsrif forması · qrammatikada aç ↗');b.id='search-option-'+i;b.setAttribute('role','option');b.setAttribute('aria-selected',i===0);b.onpointerdown=e=>e.preventDefault();b.onclick=()=>{closeSearch();library(mode,query);};result.append(b);}
 if(!state.searchItems.length&&!forms.length)result.append(html('div','empty-results',atlasWordFilter?'Bu süzgəclərə uyğun söz tapılmadı.':'Söz tapılmadı. “melumat”, “etmək” və ya “beautiful” ilə axtarın.'));
 if(state.searchItems.length)$('search').setAttribute('aria-activedescendant','search-option-0');else $('search').removeAttribute('aria-activedescendant');}
$('search').addEventListener('input',()=>{heldEnglish=null;showSearch();});$('search').addEventListener('focus',()=>{if($('search').value)showSearch();});
$('search').addEventListener('keydown',e=>{if(e.key==='Escape'){closeSearch();return;}if($('searchResults').hidden)return;if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const count=state.searchItems.length;if(!count)return;state.searchIndex=(state.searchIndex+(e.key==='ArrowDown'?1:-1)+count)%count;for(const[b,i]of [...$('searchResults').children].map((b,i)=>[b,i]))b.setAttribute('aria-selected',i===state.searchIndex);$('search').setAttribute('aria-activedescendant','search-option-'+state.searchIndex);$('search-option-'+state.searchIndex).scrollIntoView({block:'nearest'});}if(e.key==='Enter'&&state.searchItems.length){e.preventDefault();const item=state.searchItems[state.searchIndex];if(item.sentenceQuery){lookupSentence(item.sentenceQuery);return;}if(item.printedEntry||item.poemId||item.bibleRef){$('search-option-'+state.searchIndex).click();return;}if(item.analysis){chooseAnalysis(item.analysis);return;}if(item.conjugationOf){openAnalysisForm(item.conjugationOf);return;}if(item.grammarQuery){closeSearch();library(item.archiveMode||'grammar',item.grammarQuery);}else $('search-option-'+state.searchIndex).click();}});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.search-wrap'))closeSearch();});
document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(race?.blocking)return;const open=document.querySelector('dialog[open]');if(open)open.close();if(activePage!=='map')openAtlas();$('search').focus();$('search').select();}});
function library(mode,query=''){if(mode==='grammar'){openGrammar(query);return;}if(activePage==='grammar')showMap(true);restoreLibrary();closeMenu();state.libraryMode=mode;state.libraryLimit=60;$('libraryTitle').textContent=mode==='acronyms'?'Qısaltmalar':mode==='common'?'Ən çox işlənən sözlər':mode==='saved'?'Yadda saxlananlar':mode==='grammar'?'Qrammatika':mode==='forms'?'Hal və cəm formaları':mode==='special'?'Xüsusi sözlər · Special':'Sözlük';$('librarySearch').value=query;$('librarySearch').placeholder=mode==='acronyms'?'Qısaltma və ya məna axtar…':mode==='grammar'?'Fel və ya təsrif forması ilə axtar…':mode==='forms'?'Əsas söz və ya forma ilə axtar…':'Söz və ya məna ilə axtar…';$('librarySearch').setAttribute('aria-label',mode==='grammar'?'Qrammatika arxivində axtar':mode==='forms'?'Formalar arxivində axtar':'Sözlükdə axtar');$('grammarIntro').hidden=mode!=='grammar';$('formsIntro').hidden=mode!=='forms';for(const b of document.querySelectorAll('[data-library-mode]'))b.setAttribute('aria-pressed',b.dataset.libraryMode===mode);renderLibrary();if(!$('libraryDialog').open&&!$('libraryDialog').hasAttribute('open'))$('libraryDialog').showModal();}
const grammarLabels={past:'keçmiş zaman',present:'indiki zaman',future:'gələcək zaman',negative:'inkar',positive:'təsdiq',singular:'tək',plural:'cəm','first-person':'I şəxs','second-person':'II şəxs','third-person':'III şəxs',participle:'feli sifət',imperative:'əmr şəkli',conditional:'şərt şəkli',indicative:'xəbər şəkli',converb:'feli bağlama',conjugated:'təsrif forması','non-past':'keçmiş olmayan zaman',definite:'müəyyən',indefinite:'qeyri-müəyyən',perfect:'bitmiş',imperfect:'bitməmiş',nominative:'adlıq hal',genitive:'yiyəlik hal',dative:'yönlük hal',accusative:'təsirlik hal',locative:'yerlik hal',ablative:'çıxışlıq hal',possessive:'mənsubiyyət',comitative:'birgəlik',comparative:'müqayisə',predicative:'xəbərlik',misspelling:'yazılış variantı'};
const LEVEL_NAMES=['A1','A2','B1','B2','C1','C2'];
function commonList(query){let list=model.commonWords();if(state.libraryLevel)list=list.filter(n=>model.learnerLevel(n).level===state.libraryLevel);if(query){const q=normalize(query.trim());model.prepareSearch();list=list.filter(n=>n.key.includes(q)||(n.english||'').includes(q)||(n.azerbaijani||'').includes(q));}return list;}
function levelFilters(){const bar=html('div','level-filters');bar.setAttribute('role','group');bar.setAttribute('aria-label','Səviyyə');for(const level of [null,...LEVEL_NAMES]){const b=html('button','',level||'hamısı');b.setAttribute('aria-pressed',String((state.libraryLevel||null)===level));b.onclick=()=>{state.libraryLevel=level;state.libraryLimit=60;renderLibrary();};bar.append(b);}return bar;}
function renderLibrary(){const query=$('librarySearch').value,mode=state.libraryMode;
 if(mode==='forms'&&!model.formsLoaded()){const pending=model.ensureForms();if(pending!==true){$('libraryList').replaceChildren(html('p','empty-results','Formalar arxivi yüklənir…'));$('libraryMeta').textContent='';$('loadMore').hidden=true;pending.then(()=>{if(state.libraryMode==='forms')renderLibrary();},()=>{if(state.libraryMode==='forms')$('libraryList').replaceChildren(html('p','empty-results','Formalar arxivi yüklənmədi. İnternet bağlantısını yoxlayıb yenidən açın.'));});return;}}let list=mode==='acronyms'?model.acronymList(query):mode==='grammar'?model.grammarSearch(query):mode==='forms'?model.nominalSearch(query):mode==='common'?commonList(query):query?model.search(query,model.nodes.length):model.alphabetical;
 if(mode==='special')list=query?list.filter(node=>node.special):model.specialNodes;
 if(mode==='saved'){
  list=list.filter(node=>saved.has(node.w));
  for(const word of saved){
   const archived=model.allByWord.get(word);
   if(archived&&!model.byWord.has(word)&&(!query||normalize(word).includes(normalize(query))))list.push(archived);
  }
 }
 const container=$('libraryList');container.replaceChildren();container.classList.toggle('grammar-list',mode==='grammar'||mode==='forms');$('libraryMeta').textContent=mode==='acronyms'?list.length+' qısaltma':mode==='grammar'?`${list.length.toLocaleString('az')} təsrif forması · ${new Set(list.map(n=>n.base)).size.toLocaleString('az')} fel`:mode==='forms'?`${list.length.toLocaleString('az')} forma · ${new Set(list.map(n=>n.lemma||n.base)).size.toLocaleString('az')} əsas söz`:mode==='common'?`${list.length.toLocaleString('az')} söz · işlənmə tezliyinə görə`:`${list.length.toLocaleString('az')} söz və ifadə`;
 if(mode==='common'){const note=html('p','frequency-note','Sıra Vikipediya, veb mətnləri və film altyazılarında sözün və onun formalarının işlənmə tezliyinə əsaslanır. Səviyyələr təxminidir.');$('libraryMeta').append(levelFilters(),note);}
 if(!list.length)container.append(html('p','empty-results',mode==='saved'&&!saved.size?'Hələ yadda saxlanmış söz yoxdur. Xəritədə söz seçin və əlfəcin işarəsinə toxunun.':(mode==='grammar'||mode==='forms')?'Bu axtarışa uyğun saxlanmış forma yoxdur.':'Bu axtarışa uyğun söz tapılmadı.'));
 if(mode==='grammar'||mode==='forms'){
  const groups=new Map();for(const form of list.slice(0,state.libraryLimit)){if(!groups.has(form.base))groups.set(form.base,[]);groups.get(form.base).push(form);}
  for(const[base,forms]of groups){const section=html('section','grammar-group'),heading=html('h3');const lemma=model.resolveWord(base),button=html(lemma?'button':'span','grammar-lemma',base||'əsas söz qeyd edilməyib');if(lemma){button.title='Əsas sözü xəritədə aç';button.onclick=()=>{$('libraryDialog').close();select(lemma);};}heading.append(button,html('small','',base?(mode==='forms'?'əsas söz':'məsdər'):'arxiv'));section.append(heading);
   for(const f of forms){const row=html('div','grammar-row');row.dataset.grammarWord=f.w;if(mode==='forms')row.dataset.nominalWord=f.w;row.append(html('strong','',f.w));const tags=(f.analyses?.[0]?.tags||f.tags).map(t=>grammarLabels[t]).filter(Boolean);if(tags.length)row.append(html('small','grammar-tags',[...new Set(tags)].join(' · ')));const meaning=html('p','grammar-az',f.az),english=html('p','grammar-en',f.en);meaning.lang='az';english.lang='en';row.append(meaning,english);if(mode==='forms'&&f.definitions.length>1){const more=html('details','form-analyses');more.append(html('summary','','digər qrammatik mənalar'));for(const d of f.definitions.slice(1)){const az=html('p','grammar-az',d.az),en=html('p','grammar-en',d.en);az.lang='az';en.lang='en';more.append(az,en);}row.append(more);}const sourceLine=html('small','grammar-source','AZ · EN · ');if(f.origin==='original')sourceLine.append(document.createTextNode('ilkin kolleksiya'));else{const source=html('a','','Wiktionary ↗');source.href='https://en.wiktionary.org/wiki/'+encodeURIComponent(f.source.head)+'#Azerbaijani';source.target='_blank';source.rel='noopener';sourceLine.append(source);}row.append(sourceLine);if(saved.has(f.w))row.append(html('small','grammar-tags','yadda saxlanılıb'));section.append(row);}container.append(section);}
 }else for(const n of list.slice(0,state.libraryLimit)){const archived=!model.byWord.has(n.w),b=html('button','library-row'),label=html('span');label.append(html('strong','',n.w));if(archived)label.append(html('small','',model.archiveMode(n.w)==='forms'?'formalar · saxlanmış hal / cəm forması':'qrammatika · saxlanmış təsrif forması'));else label.append(...preview(n));if(mode==='common'){const f=model.frequency(n);label.prepend(html('small','frequency-rank',f.rank+' · '+f.level));}b.append(label,html('span','','↗'));b.onclick=()=>{if(archived)library(model.archiveMode(n.w),n.w);else{$('libraryDialog').close();select(n);}};container.append(b);}
 $('loadMore').hidden=state.libraryLimit>=list.length;}
$('librarySearch').oninput=()=>{state.libraryLimit=60;renderLibrary();};$('loadMore').onclick=()=>{state.libraryLimit+=60;renderLibrary();};$('dictionaryTab').onclick=()=>library('all');$('acronymsButton').onclick=()=>library('acronyms');$('commonWordsButton').onclick=()=>library('common');$('savedTab').onclick=()=>library('saved');
$('grammarTab').onclick=()=>library('grammar');$('formsTab').onclick=()=>library('forms');for(const b of document.querySelectorAll('[data-library-mode]'))b.onclick=()=>library(b.dataset.libraryMode);
$('relationshipRulesButton').onclick=()=>openDialog('relationshipDialog');$('helpButton').onclick=()=>openDialog('helpDialog');$('dataInfoButton').onclick=()=>openDialog('dataDialog');
for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>b.closest('dialog').close();
for(const d of document.querySelectorAll('dialog'))d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}});

const archiveNodes=['grammarIntro','librarySearch','libraryMeta','libraryList','loadMore'];
function restoreLibrary(){for(const id of archiveNodes)if($(id).parentElement!==$('libraryDialog'))$('libraryDialog').append($(id));}
function setAppTab(which){
 if(which!=='kainat')closePrinted();
 for(const link of appTabs){
  if(link.dataset.appTab===which)link.setAttribute('aria-current','page');
  else link.removeAttribute('aria-current');
 }
}
function mapHash(){return atlasPage.dataset.mapView==='word'&&state.selected?'#w='+encodeURIComponent(state.selected.w):'#kainat';}
function setRoute(hash,replace=false){
 if(location.hash!==hash)(replace?history.replaceState:history.pushState||history.replaceState).call(history,null,'',hash);
}
function leaveStudy(){if(activePage==='study'){studyDesk?.close();$('studyPage').hidden=true;}}
function showMap(writeRoute=true){
 const fromStudy=activePage==='study';leaveStudy();
 const restoreFocus=$('conjugationPage').contains(document.activeElement)||$('pictureQuizPage').contains(document.activeElement);
 conjugation?.close();pictureQuiz?.close();activePage='map';$('conjugationPage').hidden=true;$('pictureQuizPage').hidden=true;
 atlasPage.hidden=false;document.title='SÖZ — Söz kainatı';setAppTab('kainat');restoreLibrary();
 if(!galaxy&&ensureGalaxy()&&state.selected){galaxy.select(state.selected,{initial:true});galaxy.setFilters(state.filters);}
 loadText();
 syncMapRatings();galaxy?.setPageHidden(false);
 if(appStarted)prepareSearchWhenIdle();
 if(fromStudy)appTabs[0].focus?.({preventScroll:true});else if(restoreFocus)$('menuButton').focus?.({preventScroll:true});
 if(writeRoute)setRoute(mapHash(),true);
}
function openAtlas(){setRoute(mapHash());showMap(false);}
function studyStore(){return personalStudy||(personalStudy=window.SozStudyUI.createStore(model));}
function syncMapRatings(){
 galaxy?.setWordRatings(studyStore().wordRatings());
 if(state.selected)showStudyRating();
}
function showStudyRating(){
 const value=studyStore().word(state.selected.w)?.rating;
 const row=$('mapStudyRatings');row.toggleAttribute('data-rated',value!=null);
 for(const button of row.children)button.setAttribute('aria-pressed',String(value===Number(button.dataset.rating)));
}
window.addEventListener('storage',event=>{
 if(event.key===bookmarkKey){refreshBookmarks();updateSaved();}
 if(activePage==='map'&&event.key?.startsWith('soz-toxumasi:study:v1:')){studyStore().refresh();syncMapRatings();}
});
window.SozStudyLibrary.levels.forEach((label,rating)=>{
 const button=html('button','',label);button.type='button';button.dataset.rating=String(rating);
 button.addEventListener('click',()=>{
  if(race?.blocking||!state.selected)return;
  const store=studyStore(),word=state.selected.w;
  store.rateWord(word,rating);
  syncMapRatings();
  toast(store.status().persistent?'Şəxsi qiymətləndirmə saxlanıldı.':'Dəyişiklik bu sessiyadadır. Şəxsi məşqdən ehtiyat nüsxə yüklə.');
 });
 $('mapStudyRatings').append(button);
});
function mapFromStudy(word,readingPage,readingId){
 const node=model.resolveWord(word);if(!node)return;
 const back=$('mapReaderReturn');
 const screen=window.SozStudyUI.readRoute(location.hash);
 const deck=screen&&/^vocab\/(?:new|repeat|review|bank\/[0-3])$/u.test(screen);
 const phraseRoute=screen?.startsWith('phrases');
 const game={path:'Dərsə qayıt',map:'Xəritə',sentences:'Tərcümə',driving:'Sürücülük',build:'Cümləni qur',chat:'Söhbəti davam etdir',letters:'Hərflərdən söz',wheel:'Söz halqası',crossword:'Krossvord',pairs:'Söz cütləri',forms:screen?.startsWith('forms/change')?'Cümləni dəyiş':'Formanı seç'}[screen?.split('/')[0]],comparison=screen==='compare',bibleRoute=screen==='bible'||screen?.startsWith('bible/');
 back.hidden=!readingPage&&!deck&&!phraseRoute&&!comparison&&!bibleRoute&&!game;
 if(!back.hidden){
  back.href=window.SozStudyUI.routeHash(readingPage?'read/'+readingPage:screen);
  back.lang=game||phraseRoute||comparison||bibleRoute?'az':'en';
  back.textContent=game?'← '+game:readingPage?'← Back to book':phraseRoute?'← İfadələr':comparison?'← Müqayisə':bibleRoute?'← Müqəddəs Kitab':'← Back to cards';
 }
 setRoute('#w='+encodeURIComponent(node.w));
 showMap(false);select(node,true,false,null,false,'ordinary',readingId);
}
function openStudy(screen='today',writeRoute=true,replace=false){
 if(race?.blocking){toast('Yarışı bitirdikdən sonra şəxsi məşqi aça bilərsiniz.');return;}
 if(!studyDesk)studyDesk=window.SozStudyUI.mount({study:studyStore(),model,savedWords:()=>{refreshBookmarks();return saved;},restoreBookmarks,openWord:mapFromStudy,
  navigate:(next,replace=false)=>openStudy(next,true,replace),
  openConjugation:()=>openGrammar(),
  engine:conjugation.engine,
  analyze:spelling=>morphology?.analyze(spelling)||[]});
 if(activePage!=='study'){
  $('mapReaderReturn').hidden=true;
  closeMenu();closeSearch();for(const d of document.querySelectorAll('dialog[open]'))d.close();
  if(activePage==='pictures'){pictureQuiz?.close();$('pictureQuizPage').hidden=true;}
  if(activePage==='grammar'){conjugation?.close();$('conjugationPage').hidden=true;restoreLibrary();}
  activePage='study';galaxy?.setPageHidden(true);atlasPage.hidden=true;$('studyPage').hidden=false;
 }
 if(writeRoute)setRoute(window.SozStudyUI.routeHash(screen),replace);
 setAppTab(window.SozStudyUI.tabFor(screen));
 studyDesk.open(screen);
}
for(const link of document.querySelectorAll('[data-soz-home],#readerShelfBack')){
 link.addEventListener('click',event=>{
  if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  event.preventDefault();
  if(race?.blocking)race.stop();
  openStudy(window.SozStudyUI.readRoute(link.getAttribute('href')));
 });
}
for(const [id,screen] of [['menuStudyButton','today'],['mapStudyLibrary','words']]){
 $(id).addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();openStudy(screen);});
}
for(const tab of appTabs){
 tab.addEventListener('click',event=>{
  if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  event.preventDefault();
  if(race?.blocking)return;
  const hash=tab.getAttribute('href');
  if(hash==='#kainat')openAtlas();else openStudy(window.SozStudyUI.readRoute(hash));
 });
}
function openGrammar(query='',writeRoute=true,config={}){
 if(race?.blocking){toast('Yarışı bitirdikdən sonra qrammatikanı aça bilərsiniz.');return;}
 if(activePage!=='grammar')grammarStudyReturn=activePage==='study'?($('studyPage').dataset.desk==='today'?'today':'grammar'):null;
 leaveStudy();
 closeMenu();closeSearch();if($('libraryDialog').hasAttribute('open'))$('libraryDialog').close();
 if(activePage==='pictures'){pictureQuiz?.close();$('pictureQuizPage').hidden=true;}
 if(writeRoute&&activePage!=='grammar')setRoute('#grammar='+encodeURIComponent(query||'qaçmaq'));
 activePage='grammar';galaxy?.setPageHidden(true);atlasPage.hidden=true;$('conjugationPage').hidden=false;document.title='Fel təsrifləri — SÖZ';setAppTab('home');
 const back=$('conjugationBack'),backLabel=grammarStudyReturn==='today'?'Ana səhifəyə qayıt':grammarStudyReturn?'Məşqə qayıt':'Xəritəyə qayıt';
 back.href=grammarStudyReturn?window.SozStudyUI.routeHash(grammarStudyReturn):mapHash();
 back.setAttribute('aria-label',backLabel);back.title=backLabel;
 for(const id of archiveNodes)$('conjugationArchiveBody').append($(id));
 state.libraryMode='grammar';state.libraryLimit=60;$('libraryTitle').textContent='Qrammatika';$('grammarIntro').hidden=false;$('librarySearch').value=query;$('librarySearch').placeholder='Fel və ya saxlanmış forma ilə axtar…';$('librarySearch').setAttribute('aria-label','Qrammatika arxivində axtar');$('conjugationArchiveCount').textContent=model.grammarRecords.length+' forma';renderLibrary();
 routeOpening=true;const supported=conjugation.open(query,config);routeOpening=false;$('conjugationArchive').open=!!query&&!supported;
 if(writeRoute)writeGrammarRoute(conjugation.inspect());$('conjugationPage').scrollTop=0;
}
function writeGrammarRoute(c){if(activePage==='grammar'&&!routeOpening&&c.verb&&!c.pending)history.replaceState({page:'grammar'},'','#grammar='+encodeURIComponent(c.verb)+'&t='+c.tense+'&p='+c.person+'&n='+(c.negative?1:0)+'&q='+(c.question?1:0));}
function readGrammarRoute(){if(!location.hash.startsWith('#grammar='))return null;try{const [word,...parts]=location.hash.slice(9).split('&'),params=Object.fromEntries(parts.map(p=>p.split('=')));return {word:decodeURIComponent(word),tense:params.t,person:params.p,negative:params.n===undefined?undefined:params.n==='1',question:params.q==='1'};}catch{return {word:'qaçmaq'};}}
$('conjugationBack').onclick=e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();if(grammarStudyReturn)openStudy(grammarStudyReturn,true,true);else {showMap(true);$('menuButton').focus?.({preventScroll:true});}};
// The picture quiz is its own page (#sekil). Pictures never appear in the word map.
function openPictures(writeRoute=true){
 if(!pictureQuiz){loadText();if(writeRoute)toast('Şəkillər hazırlanır, bir anlıq gözləyin…');return;}
 if(race?.blocking){toast('Yarışı bitirdikdən sonra şəkilli sınağı aça bilərsiniz.');if(location.hash==='#sekil')history.replaceState(null,'','#w='+encodeURIComponent(state.selected.w));return;}
 leaveStudy();
 closeMenu();closeSearch();for(const d of document.querySelectorAll('dialog[open]'))d.close();
 if(activePage==='grammar'){conjugation?.close();$('conjugationPage').hidden=true;restoreLibrary();}
 if(writeRoute)setRoute('#sekil');
 activePage='pictures';galaxy?.setPageHidden(true);atlasPage.hidden=true;$('pictureQuizPage').hidden=false;document.title='Şəkilli sınaq — SÖZ';setAppTab('kainat');
 pictureQuiz.open();
}
$('pictureBack').onclick=e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();showMap(true);$('menuButton').focus?.({preventScroll:true});};
function route(){
 if(race?.blocking){history.replaceState(null,'','#w='+encodeURIComponent(state.selected.w));return;}
 const studyRoute=window.SozStudyUI.readRoute(location.hash);
 if(studyRoute){openStudy(studyRoute,false);return;}
 if(!location.hash){showMap(false);galaxy?.home();return;}
 if(location.hash==='#sekil'){openPictures(false);return;}
 const g=readGrammarRoute();if(g){openGrammar(g.word,false,g);return;}
 if(activePage!=='map')showMap(false);
 const n=fromHash();
 if(n){
  // An overview can already have this word selected without showing its card.
  if(n!==state.selected||atlasPage.dataset.mapView!=='word')select(n,false,false);
 }else if(location.hash==='#kainat'&&atlasPage.dataset.mapView==='word'){setSheet(false);galaxy?.home();}
 else if(model.formsByWord.has(hashWord()))library(model.archiveMode(hashWord()),hashWord());
}
function hashWord(){try{return decodeURIComponent(location.hash.replace(/^#w=/,''));}catch{return '';}}
function fromHash(){return model.resolveWord(hashWord());}
window.addEventListener('hashchange',route);window.addEventListener('popstate',route);
const initialStudy=window.SozStudyUI.readRoute(location.hash);
const initialGrammar=readGrammarRoute();
const atlasPreview=typeof URLSearchParams==='function'?new URLSearchParams(location.search):null;
let atlasTried=false;
function ensureGalaxy() {
 if(atlasTried)return galaxy;
 atlasTried=true;
 try {
  galaxy=window.GalaxyView.mount({model,layout:window.WordGalaxy.worldLayout,motionPreference:'full',onSelect:n=>select(n,true,true,null,false,'map'),
   onView:view=>{
    const leavingWord=atlasPage.dataset.mapView==='word'&&view!=='word';
    atlasPage.dataset.mapView=view;
    if(leavingWord)clearSelectedWord();
   }});
  if(atlasWordFilter)galaxy.setWordFilter(atlasWordFilter);
  $('mapLoading').hidden=true;
  mountRace();
 } catch(error) {
  console.error(error);
  $('mapLoading').replaceChildren(html('p','','Xəritə bu brauzerdə açıla bilmədi. Sözlük və axtarışdan istifadə edə bilərsiniz.'));
 }
 return galaxy;
}
for(const r of [...window.WORD_GALAXY_DATA.regions,{id:'personal-names',label:'Şəxs adları',color:'#ac92c5',count:model.nameMembers.size}]){
 const b=html('button','',r.label);b.style.setProperty('--region-color',r.color);b.dataset.region=r.id;
 b.append(html('span','',r.count.toLocaleString('az')));
 b.onclick=()=>{closeMenu();setSheet(false);ensureGalaxy()?.visitRegion(r.id);};$('regionDirectory').append(b);
}
// Kainat guide: browse regions and word groups by name, built from the mounted atlas on first use.
{
 const dialog=$('atlasGuide'),list=$('atlasGuideList'),search=$('atlasGuideSearch'),count=new Intl.NumberFormat('az');
 let atlas=null,examples=null;
 const guideExamples=()=>{
  const samples=atlas.clusters.map((cluster,i)=>new Set((cluster.featured||[]).filter(word=>atlas.byWord.get(word)?.cluster===i).slice(0,3)));
  for(const point of atlas.points){const group=samples[point.cluster];if(group&&group.size<3)group.add(point.word);}
  return samples;
 };
 const guideNames=area=>{const names=html('span','guide-names'),english=html('small','',area.en||'');english.lang='en';names.append(html('strong','',area.label),english);return names;};
 const groupRow=(cluster,i)=>{
  const row=html('div','guide-group'),jump=html('button','guide-jump'),words=html('div','guide-words');
  jump.type='button';jump.dataset.cluster=cluster.id;jump.setAttribute('aria-label',cluster.label+' qrupunu xəritədə aç');
  jump.append(guideNames(cluster),html('span','guide-count',count.format(cluster.count)+' söz'));
  for(const word of examples[i]){const b=html('button','',word);b.type='button';b.dataset.word=word;words.append(b);}
  row.append(jump,words);return row;
 };
 function renderGuide(){
  const terms=normalize(search.value.trim()).split(/\s+/).filter(Boolean),sections=[];
  const here=state.selected?atlas.byWord.get(state.selected.w)?.region:null;
  let groups=0;
  for(const [r,region] of atlas.regions.entries()){
   const matches=(region.clusters||[]).filter(i=>atlas.clusters[i]?.count&&terms.every(term=>normalize([region.label,region.en,atlas.clusters[i].label,atlas.clusters[i].en].join(' ')).includes(term)));
   if(!matches.length)continue;
   const section=html('details','guide-region'),summary=html('summary');
   section.style.setProperty('--region-color',region.color);
   if(terms.length||here===r)section.setAttribute('open','');
   summary.append(guideNames(region),html('span','guide-count',matches.length+' qrup'));
   section.append(summary,...matches.map(i=>groupRow(atlas.clusters[i],i)));
   sections.push(section);groups+=matches.length;
  }
  list.replaceChildren(...sections);list.scrollTop=0;
  $('atlasGuideStatus').textContent=groups?sections.length+' bölgə · '+groups+' qrup':'Uyğun bölgə və ya qrup tapılmadı.';
 }
 $('atlasGuideButton').onclick=()=>{
  if(race?.blocking)return;
  const map=ensureGalaxy();if(!map)return;
  atlas=map.atlas;examples??=guideExamples();
  search.value='';renderGuide();openDialog('atlasGuide');
 };
 search.oninput=renderGuide;
 list.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(!button||race?.blocking)return;
  dialog.close();
  if(button.dataset.word)select(atlas.byWord.get(button.dataset.word).node);
  else{setSheet(false);galaxy.visitCluster(button.dataset.cluster,{openFeatured:false});}
  $('graph').focus({preventScroll:true});
 });
}
for(const selector of ['#atlasHeaderActions','.conjugation-header .page-bar-actions','.picture-header .page-bar-actions']){
 const header=document.querySelector(selector);
 if(header)header.append(window.SozTheme.button(document));
}
if(!initialStudy&&!initialGrammar&&location.hash!=='#sekil')ensureGalaxy();
function renderCounts(){
 const defined=model.meta.orthography.defined??(model.textLoaded()?model.orthographyNodes.filter(n=>n.az&&n.en).length:null);
 $('collectionSize').textContent=model.nodes.length.toLocaleString('az')+' söz və ifadə';$('sourceCounts').textContent=`Xəritədə ${model.nodes.length.toLocaleString('az')} ayrı lüğət girişi: ${model.nodes.filter(n=>!n.w.includes(' ')).length.toLocaleString('az')} tək söz və ${model.nodes.filter(n=>n.w.includes(' ')).length.toLocaleString('az')} söz birləşməsi / ifadə. ${model.meta.nominal.moved_entries.toLocaleString('az')} qrammatik forma ayrıca formalar bölməsinə keçirilib. Fel təsrifləri ayrıca qrammatika arxivindədir (${model.grammarRecords.length.toLocaleString('az')} qeyd). İki böyük-kiçik hərf variantı birləşdirilib. İlkin məlumatlar saxlanılıb. ${model.orthographyNodes.length.toLocaleString('az')} yazılış orfoqrafiya lüğətinə əsasən əlavə edilib. Onlardan ${defined?.toLocaleString('az')??'…'} sözün izahı Azərbaycan və ingilis dillərində göstərilir. ${model.meta.growth.added_entries} söz və ifadədən ibarət genişlənmədən sonra tam məna yoxlaması aparılıb: ${model.meta.verification.assessed_entries.toLocaleString('az')} girişə baxılıb, ${model.meta.verification.corrected_entries.toLocaleString('az')} girişin izahı və ya əlavə mənaları dəqiqləşdirilib. Düzəlişlərin mənbələri söz kartında və yoxlama hesabatında göstərilir. Azərbaycan əlifbasının bütün hərfləri üzrə yeni söz əlaqələrində lüğət və qrammatika mənbələri göstərilir.`;}
renderCounts();
conjugation=window.ConjugationUI.mount({model,analyze:value=>morphology?.analyze(value),onChange:writeGrammarRoute,onMap:word=>select(model.byWord.get(word))});
try{morphology=window.SozMorphology.create({model,normalize,engine:conjugation.engine,verbs:conjugation.dictionary.verbs,english:window.ConjugationEnglish,englishData:window.CONJUGATION_ENGLISH_DATA});}catch(error){console.warn('Word-form analysis is unavailable',error);}
// The picture quiz and the daily word/quiz read definitions when they start,
// so they start once soz-text.json has arrived (at once in tests).
function recordQuizRecognition(answer){
 // Both existing games score one visible multiple-choice response per question.
 const head=model.resolveWord(answer.word);
 if(head)studyStore().record({kind:'word',key:head.w,channel:'recognize',correct:answer.correct});
}
function mountTextModules(){
 pictureQuiz=window.PictureQuizUI.mount({model,html,onStudyAnswer:recordQuizRecognition,onMap:word=>{history.replaceState(null,'','#w='+encodeURIComponent(word));showMap(false);select(model.byWord.get(word));}});
 window.LearningUI.mount({model,select,html,onStudyAnswer:recordQuizRecognition});
 if(location.hash==='#sekil')openPictures(false);
}
$('pictureQuizButton').onclick=()=>openPictures(true);
const initialWord=hashWord(),initialNode=fromHash();select(initialNode||model.byWord.get('gözəl'),false,!!initialNode,null,!initialNode);if(!initialNode&&model.formsByWord.has(initialWord))library(model.archiveMode(initialWord),initialWord);
if(atlasPreview?.get('world')&&(!location.hash||location.hash==='#kainat'))galaxy?.visitRegion(atlasPreview.get('world'));
if(initialGrammar)openGrammar(initialGrammar.word,false,initialGrammar);
if(initialStudy)openStudy(initialStudy,false);
else if(!initialGrammar){setAppTab('kainat');syncMapRatings();}
window.SozPersonalSave.mount({study:studyStore,restored:()=>{
 refreshBookmarks();updateSaved();syncMapRatings();
 window.dispatchEvent(new Event('soz-library-restored'));
}});
window.SozProgressKeeper?.mount({study:studyStore,restoreBookmarks,toast,onRestored:()=>{
 refreshBookmarks();updateSaved();syncMapRatings();
 window.dispatchEvent(new Event('soz-library-restored'));
}});
docRoot.classList.remove('app-launch');
loading.textContent='';
if(model.textLoaded())mountTextModules();
function mountRace(){
 race=window.RaceUI.mount({
  model,galaxy,select,resetHistory:()=>{state.history=[];},
  prepareMap:()=>{
   const previous=state.filters;state.filters=new Set(Object.keys(types));
   galaxy.setWordFilter(null);galaxy.setFilters(state.filters);visibleFilters();
   return ()=>{state.filters=previous;galaxy.setWordFilter(atlasWordFilter);galaxy.setFilters(previous);visibleFilters();detail();};
  },
  selected:()=>state.selected?.w,toast
 });
}

// Vercel Web Analytics: anonymous page-view counts, no cookies. Only on the deployed site.
try{if(location.protocol==='https:'&&!/^(localhost|127\.|\[)/.test(location.hostname)){window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments);};const script=document.createElement('script');script.defer=true;script.src='/_vercel/insights/script.js';document.head.append(script);}}catch{}
// Prepare search text in small slices while the visitor looks at the map.
const idle=window.requestIdleCallback||(fn=>setTimeout(()=>{const start=performance.now();fn({timeRemaining:()=>Math.max(0,12-(performance.now()-start))});},40));
function prepareSearchWhenIdle(){
 if(activePage==='study'||searchWarmPending)return;
 searchWarmPending=true;
 idle(deadline=>{
  searchWarmPending=false;
  if(activePage==='study')return;
  let done=false;
  while(!done&&deadline.timeRemaining()>4)done=model.prepareSearch(250);
  if(!done)prepareSearchWhenIdle();
  else idle(()=>{if(activePage!=='study')morphology?.warm();});
 });
}
prepareSearchWhenIdle();
// Definitions arrive in soz-text.json after the map: fill in what is on screen.
function textReady(){
 textStatus='ready';if(!appStarted)return;
 if(state.selected){const scroll=$('meaningCard').querySelector('.sheet-scroll'),top=scroll.scrollTop,senses=$('otherSenses').open;detail();scroll.scrollTop=top;$('otherSenses').open=senses;}
 if(model.meta.orthography.defined==null)renderCounts();
 galaxy?.refreshText();
 if(!$('searchResults').hidden)showSearch();
 if($('libraryDialog').open||$('libraryDialog').hasAttribute('open'))renderLibrary();
 prepareSearchWhenIdle();mountTextModules();
}
appStarted=true;
if(location.hash==='#sekil'||activePage==='map')loadText();
else idle(()=>loadText(),{timeout:2500});
window.SozApp={selectWord:word=>select(model.resolveWord(word)),inspect:()=>({selected:state.selected?.w,sheetOpen,page:activePage,race:race?.inspect(),conjugation:conjugation?.inspect(),...galaxy?.inspect()})};
}
})();
