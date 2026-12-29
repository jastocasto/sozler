/* The daily desk assembles private learning records, the dictionary and the two kinds of listening practice. */
(function(root) {
'use strict';
const sources = [
 {id:'sohbetgah-city',name:'Söhbətgah',title:'İnsanyönümlü şəhər, avtobus zolaqları, tıxaclar və həlli',
  url:'https://www.youtube.com/watch?v=Y93NbcHsmHI&t=568s',
  prompt:'At 9:28 the conversation turns to new bike lanes. Listen for a claim and the reason that follows it. Retell both in your own words.'},
 {id:'akinchi-heritage',name:'Əkinçi',title:'Tarixlə gələcək arasında: Bakıda memarlıq irsinin taleyi',
  url:'https://www.youtube.com/watch?v=dn_CL7fE_qE',
  prompt:'Listen for a contrast between development and preservation. Replay a short stretch and paraphrase the speaker’s reasoning.'},
 {id:'sohbetgah-cinema',name:'Söhbətgah',title:'Kino nədir? · Hikmət Rəhimov',
  url:'https://www.youtube.com/watch?v=4YMvyaVTO2I',
  prompt:'Choose one exchange with the filmmaker. What does the host ask, and how directly does the guest answer? Rephrase the answer as if you were telling a friend.'},
 {id:'akinchi-reading',name:'Əkinçi',title:'Oxu bacarığı, fikrin ifadəsi və tərcümələr',
  url:'https://www.youtube.com/watch?v=RJ5J78TBRPo',
  prompt:'Catch one observation about reading or translation. What wording tells you whether the speaker is making a strong claim or leaving room for doubt?'},
 {id:'sohbetgah-interview',name:'Söhbətgah',title:'Söhbətgah nədir? · Geniş müsahibə',
  url:'https://www.youtube.com/watch?v=-oB0CnQ8kDc',
  prompt:'Follow a change of speaker. Notice a phrase that signals agreement, interruption or a follow-up. Try the phrase in a different conversation.'},
 {id:'akinchi-art',name:'Əkinçi',title:'Azərbaycanda təsviri sənət bazarı',
  url:'https://www.youtube.com/watch?v=qWpTPG9A1jk',
  prompt:'Listen for two things that can affect the value of a painting. Put the comparison into a single Azerbaijani sentence.'},
 {id:'sohbetgah-traffic',name:'Söhbətgah',title:'Tıxac probleminin səbəbi',
  url:'https://www.youtube.com/watch?v=Y93NbcHsmHI&t=2225s',
  prompt:'Start at the chapter on congestion, 37:05. Which wording introduces a cause? Use it to describe a different problem in your neighbourhood.'},
 {id:'akinchi-expectations',name:'Əkinçi',title:'Perfeksionizm haqqında bilməli olduqlarımız',
  url:'https://www.youtube.com/watch?v=ai0fIbT0AwI',
  prompt:'Catch a contrast between a benefit and a cost of high expectations. Repeat the transition aloud, then give a different example.'}
];
function dateHeading(day) {
 const date=root.SozTimeLanguage.dateReading(day);
 return date.words+', '+date.weekday+' · Bakı';
}
const routeHash = route => route==='sentences'?'#interpret':route==='today'?'#study':'#study/'+route;
function readRoute(hash) {
 if(hash==='#interpret')return 'sentences';
 if(hash==='#study'||hash==='#study/'||hash==='#study/today')return 'today';
 if(!hash.startsWith('#study/'))return null;
 const path=hash.slice(7);
 if(path==='progress')return 'vocab';
 if(path==='words/find')return 'words';
 if(['path','driving','letters','wheel','crossword','build','chat','forms','pairs','pairs/wheel','phrases','weekly','long','time','compare','words','words/sample','media','settings','grammar','signals','resources','patterns','sentences','vocab','read','reading-practice'].includes(path) ||
  /^(?:patterns|grammar|signals|long|path|build|chat)\/[a-z-]+$/.test(path) ||
  /^forms\/change(?:\/[^/]{1,180}){1,4}$/.test(path) ||
  /^(?:forms|phrases|vocab\/phrase)\/[^/]{1,180}$/.test(path) || /^read\/[a-z0-9-]{1,80}$/.test(path) ||
  /^vocab\/(new|repeat|review(?:\/[0-3])?|bank\/[0-4]|list\/[0-4])$/.test(path) || /^practice\/(words|clips|phrasing|speaking)$/.test(path) ||
  /^(media\/)?word\/[^/]+$/.test(path) || /^bible(?:\/[a-z]+-\d{1,3})?$/.test(path) || /^map(?:\/[^/]{1,80})?$/.test(path) || sources.some(s=>path==='media/'+s.id))return path;
 return 'today';
}
function tabFor(route) {
 if(route==='sentences')return 'interpret';
 if(route==='bible'||route.startsWith('bible/'))return 'bible';
 return route==='settings'?'settings':'home';
}
function rotate(items,offset) {
 if(!items.length)return [];
 const split=offset%items.length;
 return items.slice(split).concat(items.slice(0,split));
}
function createStore(model) {
 const lessonIds=new Set([...root.SozStudyContent,...root.SozStudyListening,...sources].map(x=>x.id));
 for(const pattern of root.SozStudyPatterns.patterns)lessonIds.add(root.SozStudyPatterns.lessonKey(pattern.id));
 for(const key of root.SozWeeklyGrammar.keys)lessonIds.add(key);
 for(const key of root.SozStudyGames.lessonKeys)lessonIds.add(key);
 for(const key of root.SozLongSentences.keys)lessonIds.add(key);
 for(const item of root.SozCloze.items)lessonIds.add(root.SozCloze.key(item));
 for(const key of root.SozStudyPath.keys)lessonIds.add(key);
 const phraseCards=root.SozPhraseBook.studyCards();
 const store=root.SozStudyModel.create({validWord:w=>model.byWord.has(w)||phraseCards.has(w),validLesson:id=>lessonIds.has(id)});
 // A settings event preserves the goal used when replaying older flashcard sessions.
 if(store.settings().newWords!==10)store.setSettings({newWords:10});
 // Ask the browser to keep card ratings and progress instead of clearing them
 // under storage pressure or after a period without visits.
 try{const disk=root.navigator?.storage;if(disk?.persist)void disk.persisted().then(kept=>kept||disk.persist()).catch(()=>{});}catch{}
 return store;
}
function mount({study,model,savedWords,restoreBookmarks,openWord,navigate,openConjugation,engine,analyze}) {
 const $=id=>document.getElementById(id);
 const lessons=root.SozStudyContent,clips=root.SozStudyListening;
 const lessonsById=new Map(lessons.map(x=>[x.id,x])),clipsById=new Map(clips.map(x=>[x.id,x]));
 const wordsWithAudio=new Map();
 for(const clip of clips)if(clip.word&&!wordsWithAudio.has(clip.word))wordsWithAudio.set(clip.word,clip);
 let current=null,currentDay=null;
 const boxes={phrases:$('studyPhrases'),weekly:$('studyWeekly'),long:$('studyLong'),today:$('studyToday'),resources:$('studyDaily'),grammar:$('studyCloze'),signals:$('studyCloze'),vocab:$('studyVocab'),words:$('studyLibraryContent'),media:$('studyMediaContent'),practice:$('studyPracticeContent'),word:$('studyPracticeContent'),read:$('studyReadingContent'),'reading-practice':$('studyReadingContent'),settings:$('studySettings')};
 boxes.patterns=$('studyGrammarPatterns');
 boxes.sentences=$('studySentences');
 boxes.time=$('studyTime');
 boxes.driving=$('studyDriving');
 boxes.compare=$('studyComparison');
 boxes.bible=$('studyBible');
 boxes.map=$('studyMap');
 boxes.wheel=$('studyWheel');
 boxes.letters=$('studyLetters');
 boxes.crossword=$('studyCrossword');
 boxes.pairs=$('studyPairs');
 boxes.build=$('studyBuild');
 boxes.chat=$('studyChat');
 boxes.forms=$('studyForms');
 boxes.path=$('studyPath');
 function element(tag,cls,text) {
  const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;
 }
 function button(text,cls,action) {
  const b=element('button',cls,text);b.type='button';b.addEventListener('click',action);return b;
 }
 $('studyHeaderActions').append(root.SozTheme.button(document));
 function storageFeedback() {
  const bar=$('studyStorageStatus'),state=study.status();bar.hidden=state.persistent&&!state.skipped;
  if(!bar.hidden)bar.textContent=state.pending||(!state.persistent&&state.reason!=='invalid-data')
   ? 'This browser could not save all of your progress. Download a backup in Settings & backup before closing this page.'
   : 'Some study records could not be read. '+study.counts().rated+' rated words loaded. Check your saved copies in Settings.';
 }
 let pathTrip=null,tabStorage;
 try{tabStorage=root.sessionStorage;}catch{}
 const path=root.SozStudyPath.mount({host:boxes.path,study,model,openWord,navigate,onChange:storageFeedback,
  tabStorage,explore(dest){pathTrip={origin:current,dest};navigate(dest);}
 });
 const catalog=root.SozStudyVocab.catalog(model);
 const library=root.SozStudyLibrary.mount({host:boxes.words,study,model,getWord:catalog.get,openWord,onChange:storageFeedback,
  openPhrase:w=>navigate('phrases/'+encodeURIComponent(w)),
  openReading:id=>navigate('read/'+id),
  openBanks:()=>navigate('vocab'),reviewBank:level=>navigate('vocab/bank/'+level),practiceWord:w=>navigate('word/'+encodeURIComponent(w))});
 const practice=root.SozStudyPractice.mount({host:boxes.practice,study,model,getWord:catalog.get,lessons,clips,onChange:storageFeedback,onFinish:()=>navigate(current?.startsWith('word/')?'words':'resources')});
 const media=root.SozStudyMedia.mount({host:boxes.media,study,model,sources,onChange:storageFeedback});
 const reader=root.SozStudyReader.mount({host:boxes.read,study,model,analyze,navigate,openWord,onChange:storageFeedback});
 const vocab=root.SozStudyVocab.mount({host:boxes.vocab,study,model,catalog,navigate,openWord,discover:discoverWord,onChange:storageFeedback});
 const phrases=root.SozStudyPhrases.mount({host:boxes.phrases,model,openWord,openCard:w=>navigate('vocab/phrase/'+encodeURIComponent(w)),openCards:()=>{
  study.setSettings({vocabKind:'phrases'});navigate('vocab/new');
 }});
 const weekly=root.SozWeeklyGrammar.mount({host:boxes.weekly,study,navigate,onChange:storageFeedback});
 const long=root.SozLongSentences.mount({host:boxes.long,study,navigate,onChange:storageFeedback});
 const games=root.SozStudyGames.mount({boxes,model,study,openWord,navigate,onChange:storageFeedback});
 let time,comparison,bible,azMap,wheel,crossword,driving,letters;
 const cloze=root.SozCloze.mount({host:boxes.grammar,study,navigate,onChange:storageFeedback});
 const patterns=root.SozStudyPatterns.mount({host:boxes.patterns,engine,study,navigate,onChange:storageFeedback});
 const sentences=root.SozSentenceUI.mount({host:boxes.sentences,model,analyze,navigate,openWord});
 function discoverWord(day,skipped,track,kind='all') {
  const ratings=study.wordRatings(),rankBand=track.startsWith('rank-')?Number(track.slice(5)):0;
  const cefr=root.SozStudyModel.newWordLevels.includes(track);
  let candidates;
  if(kind==='phrases')candidates=catalog.phraseList(track);
  else if(kind==='verbs')candidates=catalog.verbList(track);
  else if(cefr)candidates=model.levelWords(track);
  else candidates=model.commonWords();
  for(const node of candidates){
   const rank=rankBand?model.frequency(node).rank:0;
   if(rankBand && rank>(rankBand*1000))break;
   if(rankBand && rank<=(rankBand-1)*1000 || ratings.has(node.w) || skipped.has(node.w))continue;
   if(!catalog.matches(node.w,kind))continue;
   const card=catalog.get(node.w,kind);
   if(card.phraseEntry||card.studyVerbReading||!model.primaryReady(card)||card.az&&root.SozStudyAnswer.englishCue(card))return card;
  }
  return null;
 }
 function daily() {
  const day=study.day(),ordinal=Math.floor(Date.parse(day+'T00:00:00Z')/86400000);
  const {minutes,speaking}=study.settings(),source=sources[ordinal%sources.length];
  const lessonCandidates=rotate(lessons,ordinal),clipCandidates=rotate(clips,ordinal);
  const lessonCount=minutes>=30?3:minutes>=14?2:1;
  const grammarPlan=study.plan({kind:'lesson',lessons:lessonCandidates.map(l=>l.id),accept:(kind,id)=>lessonsById.has(id),limit:lessonCount,newLimit:lessonCount});
  const clipCount=Math.max(1,Math.min(4,Math.round(minutes/12)));
  const listenPlan=study.plan({kind:'lesson',lessons:clipCandidates.map(c=>c.id),accept:(kind,id)=>clipsById.has(id),limit:clipCount,newLimit:clipCount});
  const speakingLesson=grammarPlan[0]?.key||lessonCandidates[0]?.id;
  const speakTasks=speakingLesson?[{type:'speak',key:speakingLesson}]:[];
  const rows=[
   {key:'phrasing',title:'Grammar & phrasing',description:'Interpret the speaker’s intent and reconstruct the phrase in Azerbaijani.',tasks:grammarPlan.flatMap(({key})=>[{type:'read',key},{type:'grammar',key}])},
   {key:'media',title:'Follow a native speaker',description:source.name+' · '+source.title,source}
  ];
  if(clips.length && (minutes>=10||ordinal%2===0))rows.push({key:'clips',title:'Listen without the transcript',description:'Catch the meaning on a first listen. Replay to find what you missed.',tasks:listenPlan.map(i=>({type:'listen',key:i.key}))});
  if(speaking)rows.push({key:'speaking',title:'Put it in your own words',description:'Use today’s expressions in a fresh sentence and check it against a model.',tasks:speakTasks});
  for(const row of rows) {
   if(row.source){row.done=study.hasAttempt('media:'+day+':'+source.id);row.total=1;row.completed=Number(row.done);}
   else{
    const session=practice.status(row.key);row.total=session?.total??row.tasks.length;row.completed=session?.completed||0;
    row.finished=!!session?.finished;row.done=row.total===0||row.completed===row.total;row.skipped=session?.skipped||0;
   }
  }
  return {rows,source,minutes};
 }
 function startRow(row) {navigate(row.source?'media/'+row.source.id:'practice/'+row.key);}
 function practiceList(rows) {
  const list=element('ul','study-plan-list');
  for(const row of rows){
   const li=element('li','study-plan-row'),copy=element('div');
   copy.append(element('h3','',row.title),element('p','',row.description));
   const text=row.done?(row.total?'Complete':'Up to date'):row.finished?'Finished · '+row.skipped+' skipped':row.completed?'Continue':'Start';
   const action=button(text,'study-button',()=>startRow(row));action.setAttribute('aria-label',row.title+' · '+text);action.dataset.studyTask=row.key;
   if(row.done&&!row.total)action.disabled=true;
   li.append(copy,action);list.append(li);
  }
  return list;
 }
 const icons={
  driving:'M3 12l2.6-6A2 2 0 0 1 7.4 5h9.2a2 2 0 0 1 1.8 1L21 12v7h-3v-2H6v2H3z M3 11h18 M6 14h2m8 0h2',
  build:'M5 4h3c3 0 3 0 3 3s0 3-3 3H5c-3 0-3 0-3-3s0-3 3-3Z M18 4h1c3 0 3 0 3 3s0 3-3 3h-1c-3 0-3 0-3-3s0-3 3-3Z M5 14h6c3 0 3 0 3 3s0 3-3 3H5c-3 0-3 0-3-3s0-3 3-3Z M20 15v4m-2-2h4',
  chat:'M7 3h4c5 0 5 0 5 5s0 5-5 5H9l-5 4v-4c-2 0-2 0-2-5s0-5 5-5Z M19 8c3 0 3 0 3 5s0 5-2 5v4l-5-4h-2c-3 0-3 0-3-2 M6 8h6',
  pairs:'M3 4h6v6H3z M15 14h6v6h-6z M9 7c5 0 1 10 6 10 M3 14h6v6H3z M15 4h6v6h-6z',
  forms:'M3 5h18 M3 10h7 M14 10h7 M3 15h6 M13 17l3 3 5-6',
  letters:'M2 18 8 4l6 14M4.5 12h7 M19 15a4 4 0 1 1-8 0 4 4 0 1 1 8 0Zm-1 3 4 4',
  crossword:'M3 9h18v6H3z M9 3h6v18H9z M3 9V3h6 M15 21h6v-6',
  wheel:'M12 6a2 2 0 1 0 0-4 2 2 0 1 0 0 4ZM4 14a2 2 0 1 0 0-4 2 2 0 1 0 0 4Zm16 0a2 2 0 1 0 0-4 2 2 0 1 0 0 4Zm-8 8a2 2 0 1 0 0-4 2 2 0 1 0 0 4ZM5.5 10.5l5-5m3 0 5 5m0 3-5 5M4.3 14a8 8 0 0 0 5.7 5.7',
  phrases:'M3 4h18v12H9l-5 4v-4H3z M7 8h10 M7 12h6',vocab:'M5 7h12v14H5z M9 3h12v14',weekly:'M4 18V5h6c2 0 3 1 3 2v13c0-2-2-2-4-2H4Zm9-11c0-2 2-2 4-2h4v13h-4c-2 0-4 0-4 2',
  long:'M3 6h18 M3 11h10 M3 16h7 M13 16h3 M16 9h5v5 M21 9l-6 6',
  book:'M5 4h13a1 1 0 0 1 1 1v15H7a3 3 0 0 1-3-3V6a2 2 0 0 1 1-2z M4 17c0-1 1-2 3-2h12 M9 4v6l2-1 2 1V4',
  time:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0z M12 6v6l4 2',
  conjugation:'M4 5h16v14H4z M7 9h10 M7 12h7 M7 15h10',
  compare:'M3 5h18v14H3z M3 9h18 M9 5v14 M15 5v14',
  map:'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z M9 4v14 M15 6v14'
 };
 function renderToday() {
  const {target,completed,due}=vocab.status();
  const grid=element('div','desk-grid');grid.lang='az';
  function tile(key,title,detail,open){
   const card=element('div','desk-card g2-surface desk-'+key),go=button('','desk-tile g2-surface',open),top=element('span','desk-tile-top');
   const ns='http://www.w3.org/2000/svg',icon=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
   icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('aria-hidden','true');path.setAttribute('d',icons[key]);icon.append(path);
   top.append(icon);
   go.append(top,element('strong','desk-title',title),element('span','desk-detail',detail));card.append(go);grid.append(card);return card;
  }
  tile('vocab','Söz bazarı',completed+' / '+target+' yeni söz'+(due?' · '+due+' təkrar':''),()=>navigate('vocab'));
  tile('conjugation','Fel təsrifləri','Zamanlar və şəkillər',openConjugation);
  tile('time','Saat və tarix','Saat, gün və fəsil',()=>navigate('time'));
  tile('compare','Söz müqayisəsi','İngiliscə və azərbaycanca',()=>navigate('compare'));
  tile('map','Azərbaycan xəritəsi','Şəhər, çay və dağ adları',()=>navigate('map'));
  const reading=reader.readingShortcut();
  tile('book','Kitabım',reading?.title||'Oxu rəfi',()=>navigate(reading?.route||'read'));
  const focus=weekly.status();
  tile('weekly','Həftənin qrammatikası',focus.topic.form+' · '+focus.done+'/4',()=>navigate('weekly'));
  tile('phrases','İfadə kitabı','Gündəlik danışıq və yazışma',()=>navigate('phrases'));
  tile('letters','Hərflərdən söz','Eyni və əlavə hərflərlə axtar',()=>navigate('letters'));
  tile('wheel','Söz halqası','Hərfləri birləşdir, söz tap',()=>navigate('wheel'));
  tile('crossword','Krossvord','Hərfləri birləşdir, xanaları doldur',()=>navigate('crossword'));
  tile('pairs','Söz cütləri','Sözü mənası ilə birləşdir',()=>navigate('pairs'));
  tile('build','Cümləni qur','Sözləri sırala',()=>navigate('build'));
  tile('chat','Söhbəti davam etdir','Uyğun cavabı seç',()=>navigate('chat'));
  tile('forms','Formanı seç','Səni, sənə, yoxsa səninlə?',()=>navigate('forms'));
  const longest=long.status();
  tile('long','Uzun cümlələr',(longest.review?'Təkrar · ':'')+longest.pattern.form+' · '+longest.done+'/5',()=>navigate('long'));
  const drivingTile=tile('driving','Sürücülük','Driving theory',()=>navigate('driving'));
  drivingTile.querySelector('.desk-detail').lang='en';
  boxes.today.replaceChildren(path.home(),grid);
 }
 function renderGrammar() {
  const {rows,source}=daily(),grid=element('div','study-today-grid');
  const patternCard=element('section','study-section grammar-pattern-intro');
  const intro=element('div');
  intro.append(element('h2','','Grammar patterns'),element('p','','Change the person, tense or verbs in a full sentence and see how the pattern works.'));
  const grammarActions=element('div','study-word-actions');
  grammarActions.append(button('Open sentence wheel','study-cta',()=>navigate('patterns')),
   button('Tərcümə','study-button',()=>navigate('sentences')));
  patternCard.append(intro,grammarActions);
  const exercises=element('section','study-section study-planned');
  exercises.append(element('h2','','Today’s exercises'),practiceList(rows));
  const materials=element('aside','study-day-aside'),listen=element('section','study-section');
  const reading=element('section','study-section');
  reading.append(element('h2','','Reading desk'),element('p','','Scan a page, tap words for their meanings, and save them for study.'),
   button('Read a page','study-button',()=>navigate('read')),
   button('Reading practice','study-button',()=>navigate('reading-practice')));
  listen.append(element('h2','','Listening desk'),element('p','',source.prompt),button('Open listening desk','study-button',()=>navigate('media')));
  const conjugation=element('section','study-section study-study-reference');
  const link=element('a','study-button','Open verb conjugations');link.href='#grammar=qa%C3%A7maq';
  conjugation.append(element('h2','','Grammar reference'),element('p','','Look up a verb and explore its tenses and forms.'),link);
  reading.append(button('Şeirlər','study-text-link',()=>navigate('read/poetry')));
  grammarActions.append(button('Boşluqları doldur','study-button',()=>navigate('grammar')),button('Sözlər və ifadələr','study-button',()=>navigate('signals')));
  materials.append(reading,listen,conjugation);grid.append(exercises,materials);boxes.resources.replaceChildren(patternCard,grid);
 }
 function settings() {
  const prefs=study.settings();$('studyMinutes').value=String(prefs.minutes);$('studySpeaking').checked=prefs.speaking;
  $('studySettingsStatus').textContent='';
  root.dispatchEvent?.(new Event('soz-private-settings'));
 }
 $('studySaveSettings').addEventListener('click',()=>{
  const n=Number($('studyMinutes').value),status=$('studySettingsStatus');
  if(!Number.isInteger(n)||n<5||n>90){status.textContent='Choose a whole number from 5 to 90 minutes.';$('studyMinutes').focus();return;}
  study.setSettings({minutes:n,speaking:$('studySpeaking').checked});
  storageFeedback();status.textContent='Your daily routine has been updated.';
 });
 $('studyExport').addEventListener('click',()=>{
  const status=$('studyBackupStatus');
  try {
   study.refresh();
   const backup=JSON.parse(study.exportJSON());
   const bookmarks=[...savedWords()],pages=reader.exportPages(),place=reader.exportPlace();
   if(bookmarks.length)backup.bookmarks=bookmarks;
   if(pages.length)backup.readingPages=pages;
   if(place)backup.readingPlace=place;
   const file=new Blob([JSON.stringify(backup)],{type:'application/json'}),url=URL.createObjectURL(file);
   const a=document.createElement('a');a.href=url;a.download='sozler-study-'+study.day()+'.json';
   document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
   status.textContent='Your backup file is ready to save.';
  }catch{status.textContent='The backup download could not start. Try opening this page directly in your phone’s browser.';}
 });
 $('studyImport').addEventListener('change',async e=>{
  const input=e.currentTarget,file=input.files?.[0],status=$('studyBackupStatus');if(!file)return;
  try{
   const contents=await file.text(),data=JSON.parse(contents);
   const bookmarks=data?.bookmarks??[];
   if(!Array.isArray(bookmarks)||bookmarks.some(word=>typeof word!=='string'||!word.trim()||word.length>300))throw Error('This backup contains invalid bookmarks.');
   const pages=root.SozStudyReader.validatePages(data?.readingPages??[]);
   const place=root.SozStudyReader.validatePlace(data?.readingPlace);
   study.refresh();
   const result=study.importJSON(contents),saved=restoreBookmarks(bookmarks),reading=reader.restore(pages,place);
   root.dispatchEvent?.(new Event('soz-personal-change'));
   if(study.settings().newWords!==10)study.setSettings({newWords:10});
   settings();storageFeedback();
   const counts=[[result.added,'study record'],[saved.added,'bookmark'],[reading.added,'reading page']]
    .map(([count,label])=>count+' '+label+(count===1?'':'s'));
   const persisted=study.status().persistent&&saved.persistent&&reading.saved;
   status.textContent='Backup merged. Added '+counts.join(', ')+'.'+(persisted?'':' Keep this file. This browser could not save all restored data.');
  }catch(err){status.textContent='Could not restore this backup. '+err.message;}
  input.value='';
 });
 function singleWord(w) {
  const tasks=[{type:'recognize',key:w},{type:'recall',key:w}],clip=wordsWithAudio.get(w);
  if(clip)tasks.push({type:'listen',key:clip.id,source:'word'});
  if(study.settings().speaking)tasks.push({type:'speak',key:w,source:'word'});
  practice.start({key:'word/'+w,title:w,tasks});
 }
 function close() {
  if(current==='forms'||current?.startsWith('forms/'))games.closeForms();
  if(current==='path'||current?.startsWith('path/'))path.close();
  if(current==='time')time.close();
  if(current==='wheel')wheel?.close();
  if(current==='crossword')crossword?.close();
  if(current==='compare')comparison.close();
  if(current==='bible'||current?.startsWith('bible/'))bible?.close();
  if(current==='map'||current?.startsWith('map/'))azMap?.close();
  if(current==='long'||current?.startsWith('long/'))long.close();
  if(current==='sentences')sentences.close();
  if(current?.startsWith('practice/')||current?.startsWith('word/'))practice.close();
  if(current?.startsWith('media'))media.close();
  if(current?.startsWith('vocab'))vocab.close();
  if(current?.startsWith('words')||current?.startsWith('vocab/list/'))library.close();
  if(current==='read'||current?.startsWith('read/')||current==='reading-practice')reader.close();
  current=null;
 }
 function open(route='today',force=false) {
  if(!force&&route===current&&study.day()===currentDay)return;
  if(route==='pairs/wheel'&&!games.hasWheel()){navigate('wheel',true);return;}
  if(route==='practice/words'){navigate(vocab.status().due?'vocab/review':'vocab/new',true);return;}
  close();current=route;currentDay=study.day();
  const boundary=route.indexOf('/'),tab=boundary<0?route:route.slice(0,boundary),key=boundary<0?'':route.slice(boundary+1);
  if(tab==='vocab'&&/^review\/\d$/.test(key)){navigate('vocab/bank/'+key.slice(7),true);return;}
  if(tab==='vocab'&&key==='bank/4'){navigate('vocab/list/4',true);return;}
  const bank=tab==='vocab'&&key.startsWith('list/')?Number(key.slice(5)):null;
  const area=bank===null?boxes[tab]||boxes.today:boxes.words;
  for(const box of new Set(Object.values(boxes)))box.hidden=box!==area;
  const titles={path:'Öyrənmə yolu',build:'Cümləni qur',chat:'Söhbəti davam etdir',forms:'Formanı seç',pairs:'Söz cütləri',letters:'Hərflərdən söz',wheel:'Söz halqası',crossword:'Krossvord',phrases:'İfadə kitabı',weekly:'Həftənin qrammatikası',long:'Uzun cümlələr',time:'Saat və tarix',compare:'Söz müqayisəsi',bible:'Müqəddəs Kitab',map:'Azərbaycan xəritəsi',today:'Ana səhifə',resources:'Study resources',grammar:'Grammar practice',signals:'Words & signals',patterns:'Grammar patterns',sentences:'Tərcümə',vocab:'Söz ehtiyatı',words:'My words',media:'Listening desk',read:'Kitabım','reading-practice':'Reading practice',settings:'Ayarlar',word:'Word practice',practice:'Daily practice'};
  let title=titles[tab]||titles.today;
  $('studyDate').textContent=tab==='today'||tab==='grammar'?dateHeading(currentDay):'';
  const sourceLink=$('studyWordSource');sourceLink.hidden=true;
  // Keep the page title and home button accessible even on the fixed clock
  // and place map. Ordinary visits to a resource have no lesson attached.
  if(pathTrip?.dest!==route)pathTrip=null;
  const pathBack=$('studyPathBack');
  pathBack.hidden=!pathTrip;
  if(pathTrip)pathBack.href=routeHash(pathTrip.origin);
  if(tab==='words'){
   if(key==='sample')title='Sample library';
   library.library({example:key==='sample'});
  }
  else if(tab==='vocab'){
   if(bank!==null){
    title=root.SozStudyLibrary.levels[bank];library.library({level:bank});
   }else if(!key)vocab.landing();
   else if(key.startsWith('bank/')){
    const level=Number(key.slice(5));
    title=root.SozStudyLibrary.levels[level];vocab.open('bank',level);
   }
   else if(key.startsWith('phrase/')){
    let entry;try{entry=root.SozPhraseBook.find(decodeURIComponent(key.slice(7)));}catch{}
    if(!entry){navigate('phrases',true);return;}
    title='İfadə kartı';vocab.open('phrase',undefined,entry.phrase);
   }
   else{
    const [mode,level]=key.split('/');
    title=mode==='new'?'Yeni sözlər':mode==='repeat'?'Bugünkü sözlər':'Təkrar';vocab.open(mode);
   }
  }
  else if(tab==='phrases'){let term='';try{term=decodeURIComponent(key);}catch{}phrases.open(term);}
  else if(tab==='path')path.open(key);
  else if(tab==='weekly')weekly.open();
  else if(tab==='long')long.open(key);
  else if(tab==='build')games.build(key);
  else if(tab==='chat')games.chat(key);
  else if(tab==='forms')games.forms(key);
  else if(tab==='pairs')games.pairs(key);
  else if(tab==='letters'){
   letters??=root.SozLetterFinder.mount({host:boxes.letters,model,openWord});
  }
  else if(tab==='crossword'){
   crossword??=root.SozCrosswordUI.mount({host:boxes.crossword,model,openWord});
   crossword.open();
  }
  else if(tab==='wheel'){
   wheel??=root.SozWheelUI.mount({host:boxes.wheel,model,openWord,navigate,games});
   wheel.open();
  }
  else if(tab==='time'){time??=root.SozStudyTime.mount(boxes.time);time.open();}
  else if(tab==='bible'){bible??=root.SozStudyBible.mount({host:boxes.bible,model,analyze,study,openWord,navigate});bible.open(key);}
  else if(tab==='map'){azMap??=root.SozAzMap.mount({host:boxes.map,openWord});azMap.open(key);}
  else if(tab==='driving'){
   driving??=root.SozStudyDriving.mount({host:boxes.driving,model,analyze,openWord,heading:$('studyHeading')});
   title=driving.title();
  }
  else if(tab==='compare'){comparison??=root.SozStudyComparison.mount({host:boxes.compare,model,openWord});comparison.open();}
  else if(tab==='grammar'||tab==='signals')cloze.open(tab,key);
  else if(tab==='resources')renderGrammar();
  else if(tab==='patterns')patterns.open(key);
  else if(tab==='sentences')sentences.open();
  else if(tab==='media'){
   let word=null;if(key.startsWith('word/'))try{word=model.resolveWord(decodeURIComponent(key.slice(5)));}catch{}
   media.open(word?null:key,word?.w);
  }
  else if(tab==='settings')settings();
  else if(tab==='read')title=reader.open(key);
  else if(tab==='reading-practice')reader.openPractice();
  else if(tab==='practice'){
   const row=daily().rows.find(r=>r.key===key);
   if(!row){navigate('today',true);return;}
   title=row.title;practice.start({key:row.key,title:row.title,tasks:row.tasks});
  }else if(tab==='word'){
   let word;try{const spelling=decodeURIComponent(key);word=catalog.get(spelling)||model.resolveWord(spelling);}catch{}
   if(!word){navigate('words',true);return;}title=word.w;singleWord(word.w);
   const record=study.word(word.w),context=record?.context,reading=record?.reading;
   if(context?.text||context?.source||reading){
    const listening=Boolean(context?.text||context?.source);
    const dest=listening?'media/word/'+encodeURIComponent(word.w):'read/'+reading.pageId;
    sourceLink.textContent=listening?'Revisit my saved excerpt':'Revisit my saved page';sourceLink.href=routeHash(dest);sourceLink.hidden=false;
    sourceLink.onclick=e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();navigate(dest);};
   }
  }else renderToday();
  if(route==='forms/change'||route.startsWith('forms/change/'))title='Cümləni dəyiş';
  $('studyHeading').lang=tab==='driving'?boxes.driving.lang:['today','path','letters','wheel','crossword','build','chat','forms','pairs','weekly','long','sentences','phrases','time','compare','bible','map','vocab','read','settings'].includes(tab)?'az':'en';
  $('studyPage').dataset.desk=tab;
  $('studyDate').lang='az';
  $('studyHeading').textContent=title;document.title=title+' — SÖZ';storageFeedback();
  const reading=document.documentElement.classList.contains('book-reader-open');
  if(tab==='driving')driving.resume();
  else if(!reading)$('studyPage').scrollTop=tab==='letters'?letters.scrollTop():0;
  if(!reading||!boxes.read.contains(document.activeElement))$('studyHeading').focus?.({preventScroll:true});
 }
 let refreshDeck=false;
 function resume(event){
  if(event?.type==='soz-library-restored')refreshDeck=true;
  if(!current||document.hidden)return;
  study.refresh();storageFeedback();
  const restored=refreshDeck;refreshDeck=false;
  if((restored&&(current.startsWith('vocab/')||current.startsWith('path/')))||study.day()!==currentDay || ['today','grammar','words','vocab'].includes(current)||current.startsWith('vocab/list/'))open(current,true);
 }
 document.addEventListener('visibilitychange',resume);root.addEventListener?.('pageshow',resume);
 root.addEventListener?.('soz-library-restored',resume);
 return {open,close,openSentence:sentences.open};
}
root.SozStudyUI={sources,readRoute,routeHash,tabFor,createStore,mount};
})(typeof window!=='undefined'?window:globalThis);
