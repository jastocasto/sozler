(function(root){
'use strict';

const levels=Object.freeze(['Heç','Az','Babat','Rahat','Tam']);
const collator=new Intl.Collator('az');
const numbers=new Intl.NumberFormat('en');
const libraryPageSize=72;
const count=(n,noun)=>numbers.format(n)+' '+noun+(n===1?'':'s');
const sampleWords=(
 'göz gözəl gözəllik gözəlləşmək zərif incə baxmaq baxış görmək görünmək görünüş sevgi sevmək sevinmək sevinc '+
 'çiçək güllük gül gülmək gülüş bağ ağac yarpaq yağış yağmaq bulud külək dəniz çay su dalğa sahil dağ torpaq '+
 'söz sözlük danışmaq danışıq demək eşitmək dinləmək səs mahnı oxumaq oxucu yazmaq yazı yazıçı kitab şeir '+
 'vaxt zaman dəfə səfər saat səhər axşam gecə gün bugün sabah dünən gəlmək getmək yol yolçu yaxın uzaq '+
 'ev otaq pəncərə qapı açmaq bağlamaq yemək çörək almaq satmaq uşaq böyük böyümək ailə dost dostluq '+
 'insan ad adlandırmaq dil düşünmək düşüncə fikir fikirləşmək bilmək öyrənmək öyrətmək məktəb müəllim'
).split(' ');

function mount({host,study,model,openWord,getWord=word=>model.byWord.get(word),openPhrase,practiceWord,onChange,openBanks,reviewBank,openReading}){
 const document=host.ownerDocument;
 const fold=root.WordWeb.normalize;
 let filter='all',sort='recent',queryText='',page=0,activeBank=null;
 let records=[],byWord=new Map(),searchTimer=0;
 let libraryUI=null,view='list',map=null,mapHost=null,detail=null,detailSource=null,meaningsRequest=null,meaningsFailed=false,sample=false;

 function make(tag,cls,text){
  const el=document.createElement(tag);
  if(cls)el.className=cls;
  if(text!==undefined)el.textContent=text;
  return el;
 }
 function button(text,cls,action){
  const b=make('button',cls,text);
  b.type='button';
  b.addEventListener('click',action);
  return b;
 }
 function select(label,options,value,onSelect){
  const control=make('select','study-input study-select');
  control.setAttribute('aria-label',label);
  for(const [v,text] of options){
   const option=make('option','',text);
   option.value=String(v);
   if(String(v)===String(value))option.selected=true;
   control.append(option);
  }
  control.addEventListener('change',()=>onSelect(control.value));
  return control;
 }
 function readRecords(){
  const source=sample?sampleWords.filter(key=>getWord(key)).map((key,i)=>({key,rating:i%levels.length,added:''})):study.words();
  records=source.slice().sort((a,b)=>collator.compare(a.key,b.key));
  byWord=new Map(records.map(record=>[record.key,record]));
 }
 function refreshWord(word){
  const current=study.word(word);
  let lo=0,hi=records.length;
  while(lo<hi){
   const mid=Math.floor((lo+hi)/2);
   if(collator.compare(records[mid].key,word)<0)lo=mid+1;else hi=mid;
  }
  while(lo<records.length&&collator.compare(records[lo].key,word)===0&&records[lo].key!==word)lo++;
  records.splice(lo,records[lo]?.key===word?1:0,current);
  byWord.set(word,current);
 }
 function definition(n,language='en'){
  const gloss=make('p','study-word-gloss',n[language]||'');
  gloss.lang=language;
  if(!n[language]&&!model.primaryReady(n))Promise.resolve(model.ensurePrimary(n)).then(()=>{
   gloss.textContent=n[language]||'';
  },()=>{});
  return gloss;
 }
 function saveRating(word,rating){
  study.rateWord(word,rating);
  refreshWord(word);
  if(libraryUI)libraryUI.message.textContent=rating===null?'Rating cleared for '+word+'.':word+' · '+levels[rating];
  if(onChange)onChange();
 }
 function appendContext(body,context){
  if(!context)return;
  if(context.text){
   const phrase=make('blockquote','study-word-phrase',context.text);
   phrase.lang='az';body.append(phrase);
  }
  if(!context.source)return;
  const source=make('small','study-word-source');
  let url;
  try{
   const candidate=new URL(context.source);
   if((candidate.protocol==='https:'||candidate.protocol==='http:')&&!candidate.username&&!candidate.password)url=candidate.href;
  }catch{}
  if(url){
   const link=make('a','','Open source');
   link.href=root.SozStudyMedia?.linkAtTime(url,context.seconds)||url;
   link.target='_blank';link.rel='noopener noreferrer';source.append(link);
  }else source.textContent=context.source;
  if(Number.isInteger(context.seconds)&&context.seconds>=0){
   const time=root.SozStudyMedia?.timeLabel(context.seconds)??(Math.floor(context.seconds/60)+':'+String(context.seconds%60).padStart(2,'0'));
   source.append(document.createTextNode(' · '+time));
  }
  body.append(source);
 }
 function wordEvidence(record){
  const {recognize,listen,recall,use}=record.evidence;
  const attempts=recognize.attempts+listen.attempts+recall.attempts+use.attempts;
  if(!attempts)return '';
  const details=[count(attempts,'practice answer')];
  if(listen.attempts)details.push(numbers.format(listen.unaided)+' correct on the first listen');
  if(use.attempts)details.push(count(use.unaided,'independent use'));
  return details.join(' · ');
 }
 function appendReading(body,reading){
  if(!reading)return;
  const phrase=make('blockquote','study-word-phrase',reading.excerpt);phrase.lang='az';
  const title=reading.title+(reading.page?' · Page '+reading.page:'');
  const link=button(title,'study-text-link',()=>openReading?.(reading.pageId));
  body.append(phrase,link);
 }
 function wordLink(n){
  const name=button(n.w,'study-word-name',()=>n.phraseEntry?openPhrase(n.w):openWord(n.w));
  name.lang='az';
  name.setAttribute('aria-label','Open '+n.w+(n.phraseEntry?' in the phrasebook':' in the atlas'));
  return name;
 }
 function wordContext(body,record){
  appendContext(body,record.context);
  appendReading(body,record.reading);
  const evidence=wordEvidence(record);
  if(evidence)body.append(make('small','study-word-evidence',evidence));
 }
 function wordActions(n,record,rate){
  const actions=make('div','study-word-actions');
  const options=[['','Not rated'],...levels.map((label,i)=>[i,label])];
  const rating=select('Your level for '+n.w,options,record.rating??'',value=>rate(value===''?null:Number(value)));
  rating.dataset.action='rating';
  actions.append(rating);
  if(record.rating!==4){
   const practice=button('Practice','study-button study-secondary',()=>practiceWord(n.w));
   practice.dataset.action='practice';
   practice.setAttribute('aria-label','Practice '+n.w);
   actions.append(practice);
  }
  return actions;
 }
 function openDetails(n,source){
  detailSource=source;
  const dialog=make('dialog','study-library-detail');
  const title=make('h2','',n.w);title.lang='az';title.id='studyLibraryDetailTitle';
  dialog.setAttribute('aria-labelledby',title.id);
  const head=make('div','study-library-detail-heading');
  const close=button('×','study-library-close',()=>dialog.close());
  close.setAttribute('aria-label','Close word details');head.append(title,close);
  const body=make('div','study-library-detail-body');
  function populate(){
   const record=byWord.get(n.w);
   body.replaceChildren(definition(n),definition(n,'az'));
   if(!sample)wordContext(body,record);
   const actions=sample?make('div','study-word-actions'):wordActions(n,record,value=>{
    saveRating(n.w,value);
    renderResults();
    populate();
    body.querySelector('[data-action="rating"]').focus();
   });
   const open=button(n.phraseEntry?'Phrasebook':'Open in Kainat','study-text-link',()=>{
    dialog.close();
    if(n.phraseEntry)openPhrase(n.w);else openWord(n.w);
   });
   actions.append(open);body.append(actions);
  }
  populate();
  dialog.append(head,body);
  dialog.addEventListener('close',()=>{
   const target=detailSource?.isConnected?detailSource:
    Array.from(libraryUI?.results.querySelectorAll('[data-word]')||[]).find(row=>row.dataset.word===n.w)?.querySelector('.study-library-meaning');
   dialog.remove();
   if(detail===dialog){detail=null;detailSource=null;(target||libraryUI?.search)?.focus?.({preventScroll:true});}
  });
  detail=dialog;libraryUI.page.append(dialog);dialog.showModal();
 }
 function compactList(shown){
  const table=make('table','study-library-table');
  table.setAttribute('aria-label','Personal vocabulary');
  const head=make('thead'),labels=make('tr');
  for(const label of ['Word','Meaning']){
   const th=make('th','',label);th.scope='col';labels.append(th);
  }
  head.append(labels);table.append(head);
  const body=make('tbody');
  for(const record of shown){
   const n=getWord(record.key)||{w:record.key};
   const row=make('tr');row.dataset.word=n.w;
   const word=make('th');word.scope='row';
   const dot=make('span','study-library-dot');
   if(record.rating!==null)dot.dataset.rating=String(record.rating);
   dot.setAttribute('aria-hidden','true');
   const name=wordLink(n);
   name.setAttribute('aria-label',n.w+' · '+(levels[record.rating]||'Not rated')+(n.id!=null||n.phraseEntry?' · Open':''));
   word.append(dot,name);
   const meaning=make('td');
   const read=button('','study-library-meaning',()=>openDetails(n,read));
   const fill=()=>{
    read.textContent=n.en||n.az||'—';read.title=n.en||n.az||'';
    read.lang=n.en?'en':'az';
   };
   fill();
   read.setAttribute('aria-label','Details for '+n.w);
   read.dataset.action='details';
   if(n.id==null&&!n.phraseEntry){
    name.disabled=true;
   }else if(!n.en&&n.id!=null&&!model.primaryReady(n)){
    Promise.resolve(model.ensurePrimary(n)).then(fill,()=>{});
   }
   meaning.append(read);row.append(word,meaning);body.append(row);
  }
  table.append(body);return table;
 }
 function empty(message){
  return make('p','study-empty',message);
 }
 function matches(record,day,query){
  if(filter==='due'&&(!record.due||record.due>day))return false;
  if(filter==='unrated'&&record.rating!==null)return false;
  if(filter==='note'&&!record.context?.text&&!record.context?.source&&!record.reading)return false;
  if(filter==='both'&&!(record.evidence?.listen.unaided&&record.evidence?.use.unaided))return false;
  if(filter==='known'&&!(record.rating>=3))return false;
  if(/^\d$/.test(filter)&&record.rating!==Number(filter))return false;
  if(!query)return true;
  const n=getWord(record.key);
  return [record.key,n?.en,n?.az,n?.english,n?.azerbaijani,record.context?.text,record.context?.source,record.reading?.title,record.reading?.excerpt].some(x=>x&&fold(x).includes(query));
 }
 function paginate(total){
  const nav=make('nav','study-pagination');
  nav.setAttribute('aria-label','Library results');
  const max=Math.ceil(total/libraryPageSize);
  function turn(change){
   page+=change;renderResults();
   const first=libraryUI.results.querySelector('.study-word-name');
   first?.focus?.({preventScroll:true});
   libraryUI.results.scrollIntoView?.({block:'nearest'});
  }
  const prev=button('Previous','study-button study-secondary',()=>turn(-1));
  const next=button('Next','study-button study-secondary',()=>turn(1));
  prev.disabled=page===0;next.disabled=page>=max-1;
  nav.append(prev,make('span','study-note','Page '+(page+1)+' of '+max),next);
  return nav;
 }
 function renderResults(){
  if(!libraryUI||!host.contains(libraryUI.page))return;
  const {results}=libraryUI;
  results.replaceChildren();
  const query=fold(queryText.trim()),day=study.day();
  const entries=records.filter(record=>matches(record,day,query));
  if(query&&records.length&&!meaningsFailed&&!model.textLoaded()&&!meaningsRequest){
   meaningsRequest=Promise.resolve(model.ensureText()).then(()=>{
    meaningsFailed=!model.textLoaded();
   },()=>{meaningsFailed=true;}).then(()=>{
    meaningsRequest=null;
    if(queryText.trim())renderResults();
   });
  }
  libraryUI.total.textContent=query||filter!=='all'&&activeBank===null?numbers.format(entries.length)+' of '+count(records.length,'word'):
   count(entries.length,'word');
  if(!entries.length){
   if(mapHost)mapHost.hidden=true;
   results.append(empty(meaningsRequest?'Looking up dictionary meanings…':activeBank!==null?'No words in this bank match your search.':records.length?'No library words match these filters.':'Add words from Kainat or vocabulary practice to start your library.'));
   return;
  }
  if(view==='map'){
   if(!map){
    map=root.SozLibraryMap.mount({document,model,records,getWord,onDetails:openDetails});
    mapHost.append(map.element);
   }
   mapHost.hidden=false;
   map.update(entries,query);
   return;
  }
  if(sort==='recent')entries.sort((a,b)=>b.added.localeCompare(a.added));
  if(sort==='due')entries.sort((a,b)=>(a.due||'\uffff').localeCompare(b.due||'\uffff'));
  page=Math.min(page,Math.ceil(entries.length/libraryPageSize)-1);
  const first=page*libraryPageSize;
  results.append(compactList(entries.slice(first,first+libraryPageSize)));
  if(entries.length>libraryPageSize)results.append(paginate(entries.length));
 }
 function closeLibrary(){
  map?.dispose();map=null;
  detail?.remove();detail=null;detailSource=null;
  clearTimeout(searchTimer);
  libraryUI=null;mapHost=null;
 }
 function library({level,example=false}={}){
  closeLibrary();
  if(sample!==example||level!=null)queryText='';
  sample=example;activeBank=level??null;filter=activeBank===null?'all':String(level);page=0;
  meaningsFailed=false;
  readRecords();
  const container=make('div','study-library');
  const toolbar=make('div','study-library-toolbar'),switcher=make('div','study-segmented');
  if(sample){
   const own=make('a','study-button study-secondary','My words');own.href='#study/words';
   switcher.append(own);
  }else if(activeBank!==null){
   switcher.append(button('Word banks','study-button',openBanks));
   if(activeBank<4){
    const review=button('Kartlarla məşq et','study-cta',()=>reviewBank(activeBank));
    review.lang='az';review.disabled=!study.bankWords(activeBank).length;switcher.append(review);
   }
  }
  const search=make('input','study-input study-search');
  search.type='search';search.autocomplete='off';search.spellcheck=false;
  search.id='studyWordSearch';search.value=queryText;
  search.setAttribute('aria-label','Search your library');
  search.placeholder='Search your words';
  search.addEventListener('input',()=>{
   page=0;queryText=search.value;
   clearTimeout(searchTimer);
   if(search.value.trim())searchTimer=setTimeout(renderResults,95);
   else renderResults();
  });
  search.addEventListener('keydown',e=>{if(e.key==='Enter'){clearTimeout(searchTimer);renderResults();}});
  if(sample){
   const searchTools=make('div','study-library-search-tools');searchTools.append(search,switcher);toolbar.append(searchTools);
  }else if(activeBank!==null)toolbar.append(switcher,search);
  else toolbar.append(search);
  const results=make('div','study-library-results'),message=make('p','study-library-status');
  const total=make('span','study-library-total');
  mapHost=make('div');mapHost.hidden=true;
  const studyFilters=[['due','Due for review'],['note','With a saved context'],['both','Understood and used independently'],['unrated','Not rated']];
  const options=[['all','All levels'],['known','Rahat and Tam'],...(sample?[]:studyFilters),...levels.map((v,i)=>[i,v])];
  const controls=make('div','study-library-filters');
  if(activeBank===null)controls.append(select('Filter your library',options,filter,value=>{filter=value;page=0;renderResults();}));
  const ordering=select('Sort your library',[['recent','Recently added'],['az','Alphabetical'],['due','Next review']],sort,value=>{sort=value;page=0;renderResults();});
  ordering.hidden=view==='map'||sample;controls.append(ordering);
  const overview=make('div','study-library-overview');
  const views=make('div','study-library-views');
  views.setAttribute('role','group');views.setAttribute('aria-label','Library view');
  for(const [key,label] of [['list','List'],['map','Personal Kainat']]){
   const choice=button(label,'study-library-view',()=>{
    if(view===key)return;
    view=key;
    for(const b of views.children)b.setAttribute('aria-pressed',String(b===choice));
    ordering.hidden=view==='map'||sample;
    if(view==='list')mapHost.hidden=true;
    renderResults();
   });
   choice.setAttribute('aria-pressed',String(view===key));views.append(choice);
  }
  overview.append(views,total);
  toolbar.append(overview,controls);
  message.setAttribute('role','status');message.tabIndex=-1;
  container.append(toolbar,message,results,mapHost);host.replaceChildren(container);
  libraryUI={page:container,results,message,total,search};renderResults();
 }

 return {library,close:closeLibrary};
}

root.SozStudyLibrary={mount,levels};
})(typeof window!=='undefined'?window:globalThis);
