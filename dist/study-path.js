/* Each step uses the existing study journal. Revisiting a lesson never
   assigns a word rating, touches a bookmark or resets a learning interval. */
(function(root){
'use strict';
const art=root.SozPathArt;
const {chapters:advanced,units,targets}=root.SozPathData;
const chapters=[],lessons=[];
const audioNames=new Map(Object.entries({'su':'su','çay':'cay','süd':'sud','və':'ve','bir':'bir','iki':'iki','üç':'uc','beş':'bes','böyük':'boyuk','uşaq':'usaq','var':'var'}));
const fileFor=text=>audioNames.has(text)?'study-audio/path/'+audioNames.get(text)+'.mp3':'';
const rowFor=line=>{
 const [az,en,tip]=line.split('|');
 // Person endings often make a subject optional. Keep the teaching model
 // visible in feedback while accepting a natural short reply too.
 const also=[];
 if(/^(Mən|Sən) .+[.?!]$/u.test(az)&&!/[.?!] /u.test(az))also.push(az.slice(4));
 if(az.endsWith(', zəhmət olmasa.')&&!az.includes('!'))also.push('Zəhmət olmasa, '+az.slice(0,az.indexOf(','))+'.');
 if(az==='Sənin adın nədir?')also.push('Adın nədir?');
 return {az,en,tip,focus:az,before:'',after:'',also,anchor:az};
};
const add=(lesson,steps)=>{
 lesson.index=lessons.length;
 lesson.steps=steps.map(([mode,i])=>({mode,row:lesson.rows[i],lesson,key:'path-'+lesson.id+'-'+mode+'-'+i}));
 lessons.push(lesson);
 chapters[lesson.chapter].items.push(lesson);
};
for(const [slug,title,az,aim,note,parts,challenge] of root.SozFoundations.units){
 const chapter=chapters.length;
 const section={slug,title,az,aim,note,items:[]};
 chapters.push(section);
 for(const [id,label,...lines] of parts){
  const rows=lines.map(rowFor);
  const sound=rows.findIndex((r,i)=>i<3&&fileFor(r.az));
  const pictured=rows.slice(0,3).every(r=>art.has(r.az));
  add({id,title:label,chapter,rows,beginner:true,note,aim},[
   ...[0,1,2].map(i=>[pictured?'picture':'discover',i]),
   ['match',0],[sound<0?'choose':'hear',sound<0?1:sound],['english',3],['build',4]
  ]);
 }
 // Use one word from each of the last three lessons, then an unseen combination.
 const [first,second,say,sample]=challenge;
 const rows=section.items.map((l,i)=>l.rows[(chapter+i)%3]);
 const [context,question,reply,...other]=root.SozFoundations.exchanges[slug];
 rows.push(rowFor(first),rowFor(second),{...rowFor(reply),context,question,other});
 add({id:slug+'-check',chapter,title:'Unit challenge',aim,beginner:true,checkpoint:true,note,rows,say,sample},
  [['choose',0],['choose',1],['choose',2],['match',0],['english',3],['reply',5],['build',4]]);
}
const offset=chapters.length;
for(const [i,[az,aim]] of advanced.entries()){
 const title=['At home','Making plans','Conversation','Case endings','Link actions','Share opinions'][i];
 chapters.push({slug:'more-'+units[i*3][0],az,title,aim,note:units[i*3][3],items:[]});
}
for(const [index,[id,title,aim,note,anchor,lines,say,sample]] of units.entries()){
 const rows=lines.map(([line,en,also=[],hint=''],i)=>{
  const [,before,focus,after]=line.match(/^([^[]*)\[([^\]]+)\](.*)$/u);
  return {before,focus,after,az:before+focus+after,en,also,hint,anchor:targets[id]?.[i]||anchor};
 });
 // Original IDs, channels and step order keep the earlier preview's saved work valid.
 add({id,title,aim,note,anchor,rows,say,sample,chapter:offset+Math.floor(index/3)},
  [['meaning',0],['build',1],...[0,2,1,3].map(i=>['write',i])]);
}
const keys=lessons.flatMap(l=>l.steps.map(s=>s.key));
const byKey=new Map(lessons.flatMap(l=>l.steps.map(s=>[s.key,s])));
const channel=s=>s.mode==='write'||(s.lesson.beginner&&s.mode==='build')?'recall':'recognize';
// Revisit a trio together and a sentence separately, instead of scheduling
// three more recognition questions for every completed lesson.
const spaced=s=>channel(s)==='recall'||(s.mode==='match'&&!s.lesson.checkpoint);
const evidence=(study,s)=>study.lesson(s.key)?.evidence[channel(s)];
function status(study){
 const day=study.day(),due=[],progress=[];
 let xp=0;
 for(const lesson of lessons){
  const pending=[];
  let last='',at=-1,order=-1;
  for(const step of lesson.steps){
   const record=study.lesson(step.key),e=record?.evidence[channel(step)];
   if(record?.lastAnswerAt>at||record?.lastAnswerAt===at&&record.lastAnswerOrder>order){
    at=record.lastAnswerAt;order=record.lastAnswerOrder;
   }
   if(e){
    xp+=e.correct*2;
    if(e.last>last)last=e.last;
   }
   if(!e?.correct)pending.push(step);
   else if(spaced(step)&&e.due&&e.due<=day)due.push({step,e});
  }
  progress.push({lesson,pending,last,at,order,done:lesson.steps.length-pending.length});
 }
 const finished=progress.filter(x=>!x.pending.length).length;
 const next=progress.filter(x=>x.last&&x.pending.length).sort((a,b)=>b.at-a.at||b.order-a.order||b.last.localeCompare(a.last))[0]||progress.find(x=>x.pending.length);
 due.sort((a,b)=>Number(a.e.lastCorrect)-Number(b.e.lastCorrect)||a.e.due.localeCompare(b.e.due)||a.e.unaidedDays-b.e.unaidedDays);
 // Interleave topics without moving a failed recall behind a successful one.
 const review=[];
 while(due.length&&review.length<6){
  const i=due.findIndex(x=>x.e.lastCorrect===due[0].e.lastCorrect&&x.step.lesson!==review.at(-1)?.lesson);
  review.push(due.splice(Math.max(0,i),1)[0].step);
 }
 return {progress,next,finished,xp,review,due:review.length+due.length,day};
}
function normalized(s){
 return s.normalize('NFC').replace(/İ/g,'i').toLowerCase().replace(/\u0307/g,'')
  .replace(/[\p{P}\s]+/gu,' ').trim();
}
function accepts(row,value,whole=false){
 const clean=normalized(value);
 const forms=whole?[row.az]:[row.focus,row.az,...row.also];
 for(const alt of row.also){
  forms.push(/[.!?]$/u.test(alt)?alt:row.before+alt+row.after);
 }
 if(!clean)return false;
 // Allow plain-keyboard input for the requested chunk. A different Azerbaijani
 // vowel typed explicitly is not the same as an omitted keyboard accent.
 return forms.some(s=>{
  const target=normalized(s);
  if(target===clean)return true;
  const variants={ə:'e',ı:'i',ğ:'g',ü:'u',ö:'o',ş:'s|sh|w',ç:'c|ch'};
  const pattern=Array.from(target,c=>variants[c]?'(?:'+c+'|'+variants[c]+')':c).join('');
  return new RegExp('^'+pattern+'$','u').test(clean);
 });
}
function mix(values){
 const list=values.slice();
 for(let i=list.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [list[i],list[j]]=[list[j],list[i]];
 }
 return list;
}
// The unit vocabulary doubles as contextual hints. Prefer whole chunks
// (sağ ol, zəhmət olmasa) over misleading literal, word-by-word glosses.
const glosses=new Map([['və','and'],['leyladır','is Leyla']]);
for(const l of lessons)if(l.beginner&&!l.checkpoint){
 for(const r of l.rows.slice(0,3))glosses.set(r.az.toLocaleLowerCase('az'),r.en);
}
// Look up only the chunks taught in the beginner course. In particular do
// not guess by stripping a suffix off an arbitrary word or split a greeting.
function terms(row){
 const tokens=row.az.match(/\p{L}+/gu)||[],items=[];
 for(let i=0;i<tokens.length;i++){
  const pair=tokens.slice(i,i+2).join(' ').toLocaleLowerCase('az');
  const joined=i+1<tokens.length&&['sağ ol','sabahınız xeyir','zəhmət olmasa'].includes(pair);
  const text=joined?tokens[i]+' '+tokens[++i]:tokens[i];
  const key=text.toLocaleLowerCase('az');
  const [word,parts,en]=root.SozFoundations.forms[key]||[key,'',glosses.get(key)];
  if(!items.some(x=>x.key===key))items.push({key,word,parts,text,en});
 }
 return items;
}
function mount({host,study,model,openWord,navigate,explore=navigate,tabStorage,onChange}){
 const doc=host.ownerDocument;
 host.lang='en';
 let session=null,audio=null,speech=null,suspended=null;
 // The journal is authoritative. A temporary tab checkpoint remembers only
 // the queue and help used, never a learner's text, a rating or an event.
 // Keep the current DOM in memory for an exact round trip to a word card.
 const cache=new Map(),prefix='soz-path-run-v1:';
 function stamp(steps){
  return JSON.stringify([study.day(),...steps.map(step=>{
   const {key}=step;
   const item=study.lesson(key);
   return [key,item?.lastAnswerAt,item?.lastAnswerOrder,item?.evidence[channel(step)].attempts];
  })]);
 }
 function remember(run){
  const id=run.id,keys=steps=>steps.map(s=>s.key);
  run.stamp=stamp(run.steps);
  const data={stamp:run.stamp,steps:keys(run.steps),todo:keys(run.todo),
   missed:[...run.retries],start:run.start,helped:run.helped};
  cache.set(id,data);
  try{tabStorage?.setItem(prefix+id,JSON.stringify(data));}catch{}
 }
 function discard(id){
  cache.delete(id);
  if(suspended?.run.id===id)suspended=null;
  try{tabStorage?.removeItem(prefix+id);}catch{}
 }
 function checkpoint(id){
  let data=cache.get(id);
  try{data??=JSON.parse(tabStorage?.getItem(prefix+id)||'null');}catch{return;}
  if(!data)return;
  const {steps,todo,missed,start,helped}=data,review=id==='review';
  const unique=list=>Array.isArray(list)&&list.length<=7&&list.length===new Set(list).size;
  if(!unique(steps)||!steps.length||!unique(todo)||!unique(missed)||
    !Number.isInteger(start)||start<todo.length||start>steps.length||
    ![...todo,...missed].every(k=>steps.includes(k)))return discard(id);
  const entries=steps.map(k=>byKey.get(k));
  if(!entries.every(s=>s&&(review?spaced(s):s.lesson.id===id))||
    (review?steps.length>6:steps.length!==entries[0].lesson.steps.length)||
    stamp(entries)!==data.stamp)return discard(id);
  return {id,review,lesson:review?null:entries[0].lesson,steps:entries,total:steps.length,start,
   todo:todo.map(k=>byKey.get(k)),retries:new Set(missed),earned:2*(start-todo.length),helped:helped===true,stamp:data.stamp};
 }
 function reviewLink(data){
  const left=checkpoint('review')?.todo.length;
  // Leaving on the final feedback already cleared the due items. A later
  // review button should start the next batch, not reopen that last result.
  if(left===0)discard('review');
  return left?'Resume review · '+left+' left':data.due?'Review · '+data.review.length+' questions':'';
 }
 function el(tag,cls,text){
  const n=doc.createElement(tag);n.className=cls;
  if(text!==undefined)n.textContent=text;
  return n;
 }
 function az(text,cls='path-az'){
  const n=el('span',cls,text);n.lang='az';return n;
 }
 function graphic(key,cls='path-icon'){
  const n=el('span',cls);
  n.innerHTML=cls==='path-art'?art.picture(key):art.icon(key);
  return n;
 }
 function button(text,cls,action){
  const b=el('button',cls,text);b.type='button';b.addEventListener('click',action);return b;
 }
 const primary=(label,action)=>button(label,'path-primary g2-surface',action);
 const link=(text,action)=>button(text,'path-link',action);
 const go=id=>navigate('path'+(id?'/'+id:''));
 const back=(chapter)=>go('unit-'+chapters[chapter].slug);
 function stop(){
  if(audio){audio.pause();audio=null;}
  if(speech){root.speechSynthesis.cancel();speech=null;}
 }
 function voice(){
  return root.speechSynthesis?.getVoices?.().find(v=>v.localService&&/^az\b/i.test(v.lang));
 }
 function play(text,rate=1,failed=()=>{}){
  stop();
  const url=fileFor(text);
  if(url&&root.Audio){
   const clip=audio=new root.Audio(url);
   clip.playbackRate=rate;
   const fail=()=>{if(audio===clip){audio=null;failed();}};
   clip.onerror=fail;clip.onended=()=>{if(audio===clip)audio=null;};
   clip.play()?.catch(fail);return;
  }
  const local=voice();
  if(!local||!root.SpeechSynthesisUtterance)return failed();
  const turn=speech=new root.SpeechSynthesisUtterance(text);
  turn.voice=local;turn.lang=local.lang;turn.rate=.9*rate;
  turn.onend=()=>{if(speech===turn)speech=null;};
  turn.onerror=()=>{if(speech===turn){speech=null;failed();}};
  root.speechSynthesis.speak(turn);
 }
 function listen(text){
  if(!fileFor(text)&&!voice())return '';
  const b=button('','path-listen',()=>play(text,1,()=>{b.textContent='No audio';}));
  b.append(graphic('voice'));b.setAttribute('aria-label','Hear '+text);return b;
 }
 function paint(...children){
  stop();host.replaceChildren(...children);
  doc.getElementById('studyPage').scrollTop=0;
  const heading=host.querySelector('h2');
  if(heading){heading.tabIndex=-1;heading.focus?.({preventScroll:true});}
 }
 function progress(done,total){
  const bar=el('div','path-progress');
  bar.setAttribute('role','progressbar');bar.setAttribute('aria-label','Lesson progress');
  bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax',total);bar.setAttribute('aria-valuenow',done);
  const fill=el('span','');fill.style.width=100*done/total+'%';bar.append(fill);return bar;
 }
 function home(){
  const {next,finished,due}=status(study);
  const left=checkpoint('review')?.todo.length;
  const card=button('','path-home g2-surface',()=>go()),title=el('span','path-home-text');
  title.append(el('strong','','Öyrənmə yolu'),el('span','',left?'Resume review · '+left+' left':due?due+' to review · '+finished+'/'+lessons.length+' lessons':
   next?(next.last?'Continue':'Unit '+(next.lesson.chapter+1))+' · '+next.lesson.title:'All lessons complete'));
  card.append(graphic('book'),title,graphic('next'));return card;
 }
 function practiceDays(){
  const {day,history,today}=study.summary();
  const active=new Set(history.filter(d=>d.attempts||d.ratings).map(d=>d.day));
  const time=Date.parse(day+'T00:00:00Z');
  const date=i=>new Date(time-i*86400000).toISOString().slice(0,10);
  let streak=0;
  const start=active.has(day)?0:1;
  while(active.has(date(start+streak)))streak++;
  return {streak,active,date,daily:today.correct};
 }
 function stats(xp){
  const {streak,daily}=practiceDays();
  const row=el('div','path-stats');
  const habit=el('span',''),points=el('span','');
  habit.append(graphic('streak'),streak+' day'+(streak===1?'':'s'));
  habit.title='Consecutive practice days across SÖZ';
  points.append(graphic('points'),xp+' XP');
  points.title='Earn 2 XP per correct answer on the learning path';
  row.append(habit,points,el('span','',daily>=7?'Daily goal ✓':daily+' / 7 today'));
  row.lastElementChild.title='Daily goal · 7 correct practice answers across SÖZ';
  return row;
 }
 function directory(){
  const data=status(study);
  const menu=el('div','path-directory');
  menu.append(link('← Back to your path',()=>go()),el('h2','','Course units'),el('p','path-sub','Begin with Unit 1 or start at a unit you already understand.'));
  for(const [i,c] of chapters.entries()){
   if(i===0||i===offset)menu.append(el('h3','path-eyebrow',i?'Everyday conversations':'From zero'));
   const b=button('','path-index-item',()=>back(i));
   const done=c.items.filter(l=>!data.progress[l.index].pending.length).length;
   b.append(el('span','path-stat',String(i+1).padStart(2,'0')),el('strong','',c.title),el('span','path-stat',done+' / '+c.items.length),graphic('next'));
   menu.append(b);
  }
  paint(menu);
 }
 function overview(index){
  const data=status(study),i=chapters[index]?index:data.next?.lesson.chapter??chapters.length-1;
  const c=chapters[i],rows=c.items.map(l=>data.progress[l.index]);
  const active=rows.findIndex(x=>x.pending.length);
  const header=el('div','path-unit g2-surface');
  const menu=button('','path-menu',()=>go('units'));
  menu.append(graphic('list'),'Unit '+(i+1)+' of '+chapters.length);
  const guide=button('','path-guide-btn',()=>go('guide-'+c.slug));guide.append(graphic('book'),'Guide');
  const line=el('div','path-line');line.append(menu,guide);
  const subtitle=el('p','path-sub');subtitle.append(az(c.az),'  ·  ',c.aim);
  header.append(line,el('h2','',c.title),subtitle);
  const track=el('div','path-track');
  const points=[15,31,31,15].slice(0,rows.length);
  if(rows.length===3)points[2]=15;
  const svg=doc.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 100 '+rows.length*100);
  svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');
  for(let j=1;j<rows.length;j++){
   const curve=doc.createElementNS(svg.namespaceURI,'path'),y=j*100;
   curve.setAttribute('d','M'+points[j-1]+' '+(y-50)+'C'+points[j-1]+' '+(y+8)+' '+points[j]+' '+(y-8)+' '+points[j]+' '+(y+50));
   if(!rows[j-1].pending.length)curve.setAttribute('class','is-filled');
   svg.append(curve);
  }
  track.append(svg);
  for(const [j,{lesson,done,pending,last}] of rows.entries()){
   const current=j===active,finished=!pending.length,locked=!current&&!finished&&!last;
   const saved=checkpoint(lesson.id);
   if(saved&&!saved.todo.length)discard(lesson.id);
   const b=button('','path-stop',()=>go(lesson.id));
   b.style.setProperty('--stop',points[j]+'%');
   b.disabled=locked;
   if(current)b.setAttribute('aria-current','step');
   if(finished)b.classList.add('is-done');
   const disc=el('span','path-disc'),label=el('span','path-stop-label');
   disc.append(graphic(finished?'done':locked?'lock':lesson.checkpoint?'finish':j===0?'star':'book'));
   label.append(el('strong','',lesson.title));
   const detail=saved?.todo.length&&(last||saved.helped)?'Resume · '+(saved.total-saved.todo.length)+'/'+saved.total:
    finished?'Practice again':locked?'Lesson '+(j+1):last?'Resume · '+done+'/'+lesson.steps.length:'Start lesson';
   const cue=el('span','path-action',detail);
   if(current)cue.append(graphic('next'));
   label.append(cue);b.append(disc,label);track.append(b);
  }
  const controls=el('div','path-line path-pager');
  controls.append(link('All units',()=>go('units')));
  if(i+1<chapters.length)controls.append(link('Next unit →',()=>back(i+1)));
  const label=reviewLink(data);
  const review=label?button(label+' →','path-review g2-surface',()=>go('review')):null;
  paint(stats(data.xp),header,...(review?[review]:[]),track,controls);
 }
 function guide(i){
  const c=chapters[i],box=el('div','path-guide');
  box.append(link('← Unit '+(i+1),()=>back(i)),el('h2','',c.title),el('p','path-note',c.note));
  for(const l of c.items.filter(l=>!l.checkpoint)){
   box.append(el('h3','path-eyebrow',l.title));
   for(const r of l.rows.slice(0,3)){
    const item=el('div','path-guide-line');
    item.append(az(r.az),listen(r.az),el('span','path-sub',r.en));box.append(item);
   }
  }
  box.append(primary('Back to unit',()=>back(i)));paint(box);
 }
 function lookup({word}){
  const phrase=root.SozPhraseBook.find(word);
  const node=model.byWord.get(word)||model.byWord.get(phrase?.anchor);
  if(node)return {label:'Kainat · '+node.w,visit:()=>openWord(node.w,null,phrase?.anchor===node.w?phrase.sense:null)};
  if(word==='Bakı')return {label:'Xəritə · Bakı',visit:()=>explore('map/'+encodeURIComponent(word))};
 }
 function resources(row,l,match=false){
  const links=el('div','path-resources');
  const items=match?l.rows.slice(0,3).flatMap(terms):l.beginner?terms(row):[{word:row.anchor}];
  if(items.length===1){
   const item=items[0],target=lookup(item),phrase=root.SozPhraseBook.find(item.word);
   if(item.parts)links.append(az(item.parts,'path-parts'));
   if(target)links.append(link(target.label,target.visit));
   if(phrase)links.append(link('Phrasebook',()=>explore('phrases/'+encodeURIComponent(phrase.phrase))));
  }else{
   const box=el('details','path-terms');
   box.append(el('summary','',match?'Explore the words':'See how it’s built'));
   for(const item of items){
    const target=lookup(item);
    if(!target)continue;
    const b=button('','path-term',target.visit),label=el('span','');
    label.append(az(item.text),el('span','path-sub',item.en));
    if(item.parts)label.append(az(item.parts,'path-parts'));
    b.append(label,az(target.label,'path-destination'));box.append(b);
   }
   links.append(box);
  }
  if(l.id==='vaxt')links.append(link('Clock',()=>explore('time')));
  if(l.chapter===offset+4)links.append(link('Long sentences',()=>explore('long')));
  return links;
 }
 function open(id){
  session=null;
  if(!id)return overview();
  if(id==='units')return directory();
  const unit=chapters.findIndex(c=>'unit-'+c.slug===id||'guide-'+c.slug===id);
  if(unit>=0)return id.startsWith('guide-')?guide(unit):overview(unit);
  const data=status(study),review=id==='review',item=data.progress.find(x=>x.lesson.id===id);
  if(!item&&!review)return overview();
  const saved=checkpoint(id);
  if(saved&&suspended?.run.id===id&&suspended.run.stamp===saved.stamp){
   const {run,shell,scroll}=suspended;
   suspended=null;session=run;host.replaceChildren(shell);
   root.requestAnimationFrame?.(()=>{
    if(shell.isConnected&&session===run)doc.getElementById('studyPage').scrollTop=scroll;
   });
   return;
  }
  if(!saved&&review&&!data.review.length)return overview();
  if(saved)session=saved;
  else{
   const steps=review?data.review:item.lesson.steps;
   const todo=(!review&&item.pending.length?item.pending:steps).slice();
   session={id,review,lesson:item?.lesson,steps,todo,total:steps.length,start:todo.length,
    retries:new Set(),helped:false,earned:0};
   remember(session);
  }
  exercise();
 }
 function exercise(){
  const run=session;
  if(!run.todo.length)return complete(run);
  const step=run.todo[0],{lesson:l,mode}=step;
  const first=l.rows.slice(0,3);
  const done=run.total-run.todo.length,previous=evidence(study,step);
  // Rotate recordings across replays. A missed sound stays the same until solved.
  const recorded=mode==='hear'?first.filter(r=>fileFor(r.az)):[];
  const row=recorded.length?recorded[(previous?.correct||0)%recorded.length]:step.row;
  const strong=run.review&&previous?.lastCorrect&&previous.unaidedDays>=2&&!run.retries.has(step.key);
  const shell=el('div','path-shell'),nav=el('div','path-nav');
  const exit=button('','path-exit',()=>run.review?go():back(l.chapter));
  exit.setAttribute('aria-label','Leave lesson and keep progress');exit.append(graphic('close'));
  nav.append(exit,progress(done,run.total),el('span','path-stat',(done+1)+' / '+run.total));
  const card=el('div','path-work'),bottom=el('div','path-bottom');
  const type=run.retries.has(step.key)?'Try again':run.review?'Daily review':l.checkpoint?'Unit challenge':
    mode==='picture'||mode==='discover'?'New '+(row.az.includes(' ')?'phrase':'word'):l.title;
  const heading=el('h2','path-prompt');
  card.append(el('span','path-eyebrow',type),heading);
  let submitted=false,verify,auto;
  function support(){
   if(!run.helped&&!submitted&&session===run){run.helped=true;remember(run);}
  }
  const check=primary('Check',()=>{if(!check.disabled&&verify)verify();});check.disabled=true;
  bottom.append(check);
  if(mode==='write'||mode==='build'||mode==='english'){
   bottom.prepend(link('Show answer',()=>answer(false,true)));
  }
  function answer(correct,shown=false,value=''){
   if(submitted||session!==run)return;
   submitted=true;stop();
   const supported=shown||run.helped||run.retries.has(step.key)||(previous?.last===study.day()&&previous.lastCorrect===false);
   study.record({kind:'lesson',key:step.key,channel:channel(step),correct,condition:supported?'supported':'independent'});
   onChange();run.todo.shift();
   if(!correct){
    run.retries.add(step.key);
    run.todo.splice(Math.min(2,run.todo.length),0,step);
   }else run.earned+=2;
   run.helped=false;remember(run);
   nav.querySelector('.path-progress').replaceWith(progress(run.total-run.todo.length,run.total));
   nav.lastElementChild.textContent=run.earned+' XP';
   card.inert=true;card.setAttribute('inert','');
   card.querySelectorAll('button,input').forEach(b=>{b.disabled=true;});
   const result=el('div','path-answer g2-surface');
   result.dataset.outcome=correct?'right':'again';result.setAttribute('role','status');
   const line=el('div','path-line');
   line.append(el('strong','',correct?(supported?'You got it!':'Correct!'):shown?'Here’s the answer':'Let’s try that again'),correct?'+2 XP':'');
   result.append(line);
   if(mode==='match'){
    for(const r of l.rows.slice(0,3)){
     const pair=el('div','path-pair-result');pair.append(az(r.az),' · ',r.en);result.append(pair);
    }
   }else{
    if(!correct&&value)result.append(el('p','path-sub','Your answer · '+value));
    const resultAz=el('div','path-result-az');
    resultAz.append(az(row.az),listen(row.az));result.append(resultAz,el('p','path-sub',row.en));
    if(!correct||mode==='picture'||mode==='discover'||mode==='hear')result.append(el('p','path-note',row.tip||l.note));
   }
   if(!correct)result.append(el('p','path-sub','This question will come back.'));
   const proceed=primary(run.todo.length?'Continue':'Finish lesson',()=>{
    if(session===run&&result.isConnected)exercise();
   });
   result.append(proceed);
   result.append(resources(row,l,mode==='match'));
   bottom.replaceChildren(result);bottom.classList.add('is-answered');
   proceed.focus({preventScroll:true});
   if(typeof root.requestAnimationFrame==='function')root.requestAnimationFrame(()=>{
    if(!result.isConnected)return;
    const page=doc.getElementById('studyPage');
    page.scrollTop=page.scrollHeight;
   });
  }
  function hint(text,content,host=card){
   const b=link(text,()=>{
    support();
    const note=el('p','path-note path-hint',content);
    note.setAttribute('role','status');b.replaceWith(note);
   });b.classList.add('path-hint-link');host.append(b);
  }
  function choices(rows,correct,key,illustrated=false){
   let current;
   const group=el('div',illustrated?'path-images':'path-choices');
   for(const choice of mix(rows)){
    const text=choice[key];
    const b=button('','path-option g2-surface',()=>{
     if(submitted)return;
     current=choice;check.disabled=false;
     for(const item of group.children)item.setAttribute('aria-pressed',String(item===b));
     if(key==='az'&&mode!=='hear')play(choice.az);
    });
    b.setAttribute('aria-pressed','false');
    if(illustrated)b.append(graphic(choice.az,'path-art'));
    b.append(key==='az'?az(text):el('span','',text));group.append(b);
   }
   verify=()=>answer(current===correct,false,current[key]);card.append(group);
  }
  if(mode==='picture'){
   heading.textContent='Which one is “'+row.en+'”?';
   choices(first,row,'az',true);hint('Show a hint',row.az+' · '+row.tip);
  }else if(mode==='discover'||mode==='meaning'){
   heading.textContent='Choose the meaning';
   const prompt=el('div','path-big');
   prompt.append(az(row.az),listen(row.az));card.append(prompt);
   if(mode==='discover'&&!previous){
    // First encounter with an abstract term gets a translation before recall.
    heading.textContent='Learn this '+(row.az.includes(' ')?'phrase':'word');
    const meaning=el('p','path-gloss-note',row.en);
    card.append(meaning,el('p','path-note',row.tip));
    bottom.replaceChildren(primary('Practice',()=>{
     stop();meaning.remove();heading.textContent='Choose the meaning';
     hint('See the meaning',row.en);choices(first,row,'en');bottom.replaceChildren(check);
     heading.focus?.({preventScroll:true});
    }));
   }else{
    card.append(el('p','path-note',row.tip||l.note));
    hint('See the meaning',row.en);choices(first,row,'en');
   }
  }else if(mode==='reply'){
   heading.textContent='Choose your reply';
   const prompt=el('div','path-big');
   prompt.append(az(row.question),listen(row.question));
   card.append(el('p','path-note',row.context),prompt);
   choices([row,...row.other.map(az=>({az}))],row,'az');
  }else if(mode==='hear'||mode==='choose'){
   function read(){
    heading.textContent='How do you say “'+row.en+'”?';
    card.querySelector('.path-audio')?.remove();
   }
   if(mode==='hear'&&root.Audio){
    heading.textContent='What do you hear?';
    const controls=el('div','path-audio');
    const repeat=button('','path-play g2-surface',()=>play(row.az,1,read));
    repeat.append(graphic('voice'),'Listen');
    controls.append(repeat,link('Slower',()=>play(row.az,.72,read)),link('Can’t listen now',()=>{stop();read();}));
    card.append(controls);auto=()=>play(row.az,1,read);
   }else read();
   choices(first,row,'az');
  }else if(mode==='match'){
   heading.textContent='Match the pairs';
   const grid=el('div','path-pairs'),a=el('div',''),b=el('div',''),message=el('p','path-sub','Tap a word and its translation.');
   message.setAttribute('aria-live','polite');
   let count=0;
   const selected=[null,null];
   const left=mix(first),right=mix(first);
   if(right.some((r,i)=>left[i]===r))right.splice(0,3,left[1],left[2],left[0]);
   for(const [side,rows] of [left,right].entries())for(const r of rows){
    const btn=button('','path-option g2-surface',()=>{
     if(submitted||btn.disabled)return;
     const previous=selected[side]?.btn;
     previous?.setAttribute('aria-pressed','false');selected[side]=null;
     if(previous===btn)return;
     if(side===0)play(r.az);
     selected[side]={r,btn};btn.setAttribute('aria-pressed','true');
     const other=selected[1-side];if(!other)return;
     const correct=other.r===r;
     for(const control of [btn,other.btn]){
      control.setAttribute('aria-pressed','false');
      if(correct){control.disabled=true;control.classList.add('is-matched');}
     }
     selected.fill(null);
     if(correct){
      count++;message.textContent=r.az+' · '+r.en;
      if(count===3)check.disabled=false;
     }else{
      support();message.textContent='Those don’t match. Try another pair.';
     }
    });
    btn.setAttribute('aria-pressed','false');
    btn.append(side?el('span','',r.en):az(r.az));(side?b:a).append(btn);
   }
   grid.append(a,b);card.append(message,grid);
   verify=()=>answer(count===3);
  }else if(mode==='build'||mode==='english'||mode==='write'){
   const english=mode==='english';
   const target=english?row.en:row.az;
   const prompt=el('div','path-cue');
   if(english){
    const sentence=az(''),note=el('span','path-gloss-note');
    note.setAttribute('role','status');
    const words=row.az.split(/(\p{L}+)/u);
    for(let i=0;i<words.length;i++){
     const chunk=words.slice(i,i+3).join('');
     const term=glosses.has(chunk.toLocaleLowerCase('az'))?chunk:words[i];
     if(term===chunk&&i+2<words.length)i+=2;
     const key=term.toLocaleLowerCase('az'),definition=glosses.get(key);
     if(!definition){sentence.append(term);continue;}
     const b=button(term,'path-gloss',()=>{
      const show=b.getAttribute('aria-expanded')!=='true';
      for(const other of sentence.querySelectorAll('button'))other.setAttribute('aria-expanded','false');
      note.textContent=show?term+' · '+definition:'';
      if(show){support();b.setAttribute('aria-expanded','true');play(key);}
     });
     b.setAttribute('aria-expanded','false');sentence.append(b);
    }
    prompt.append(sentence,listen(row.az),note);
   }
   else prompt.append(row.en);
   const controls=el('div','path-input-area');
   card.append(prompt);
   if(row.hint)card.append(el('p','path-note',row.hint==='Baba cavab verir.'?'Grandpa answers.':'Grandma answers.'));
   if(l.beginner&&!run.review&&!l.checkpoint)card.append(el('p','path-note',row.tip));
   else hint('Hint',row.tip||l.note);
   card.append(controls);
   function typing(whole){
    controls.replaceChildren();check.disabled=true;
    heading.textContent=whole?'Write in Azerbaijani':'Fill in the blank';
    if(!whole){
     const blank=az('','path-blank-line');
     blank.append(row.before,el('span','path-blank','…'),row.after);controls.append(blank);
    }
    const field=el('input','path-input g2-surface');
    field.type='text';field.maxLength=180;field.autocomplete='off';field.spellcheck=false;
    field.setAttribute('autocorrect','off');field.autocapitalize='none';field.placeholder='Type in Azerbaijani…';
    field.lang='az';field.setAttribute('aria-label',heading.textContent);
    field.addEventListener('input',()=>{check.disabled=!field.value.trim();});
    field.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();check.click();}});
    verify=()=>answer(accepts(row,field.value,whole),false,field.value.trim());
    controls.append(field);
    const letters=el('div','path-letters');
    for(const c of 'əıöüğşç'){
     const b=button(c,'path-token g2-surface',()=>{
      field.focus();field.setRangeText(c,field.selectionStart,field.selectionEnd,'end');check.disabled=false;
     });b.addEventListener('mousedown',e=>e.preventDefault());letters.append(b);
    }
    controls.append(letters);
    if(whole&&mode==='write'){
     const help=link('Show part of the sentence',()=>{support();typing(false);});
     help.classList.add('path-scaffold');controls.append(help);
    }else if(mode==='build')controls.append(link('Use word bank',()=>{if(strong)support();bank();}));
   }
   function bank(){
    controls.replaceChildren();check.disabled=true;
    heading.textContent=english?'Write in English':'Write in Azerbaijani';
    const words=target.replace(/[.,?!…]/gu,'').split(/\s+/u).map(w=>/^(I|Bakıya|Leyladır|Leyla)$/u.test(w)?w:w.toLocaleLowerCase(english?'en':'az'));
    const size=words.length;
    // Spare tiles belong to the same lesson, never an unexplained new word.
    for(const r of mix(first)){
     const extra=english?r.en:r.az;
     if(!extra.includes(' ')&&!words.includes(extra)&&words.length<size+2)words.push(extra);
    }
    const order=mix(words.map((_,i)=>i));
    if(order.slice(0,size).every((n,i)=>words[n]===words[i]))order.push(order.shift());
    const picked=[],line=el('div','path-pieces path-picked'),pool=el('div','path-pieces path-pool');
    line.setAttribute('aria-live','polite');
    function move(){
     line.replaceChildren();pool.replaceChildren();
     if(!picked.length)line.append(el('span','path-stat','Tap words in order'));
     picked.forEach((n,i)=>line.append(button(words[n],'path-token g2-surface',()=>{picked.splice(i,1);move();})));
     for(const n of order){
      const b=button(words[n],'path-token g2-surface',()=>{
       if(picked.includes(n))return;
       picked.push(n);if(!english)play(words[n]);move();
      });
      b.disabled=picked.includes(n);pool.append(b);
     }
     check.disabled=!picked.length;
    }
    verify=()=>{
     const value=picked.map(n=>words[n]).join(' ');
     answer(english?normalized(value)===normalized(target):accepts(row,value,true),false,value);
    };
    move();controls.append(line,pool);
    if(!english)controls.append(link('Use keyboard',()=>typing(true)));
   }
   if(mode==='write'||strong)typing(strong);
   else bank();
  }
  shell.append(nav,card,bottom);paint(shell);auto?.();
 }
 function complete(run){
  discard(run.id);session=null;
  const l=run.lesson,card=el('div','path-card path-finish g2-surface');
  const data=status(study);
  const next=l?data.progress.slice(l.index+1).find(x=>x.pending.length)||data.next:data.next;
  const days=practiceDays(),week=el('div','path-week');
  for(let i=6;i>=0;i--){
   const date=days.date(i),active=days.active.has(date);
   const cell=el('span',active?'is-active':'',['Su','Mo','Tu','We','Th','Fr','Sa'][new Date(date).getUTCDay()]);
   cell.append(el('span','',active?'✓':'·'));
   cell.setAttribute('aria-label',date+(active?' practiced':' no practice'));week.append(cell);
  }
  card.append(graphic('star'),el('h2','',run.review?'Review complete!':l.checkpoint?'Unit complete!':'Lesson complete!'),
   el('p','path-result-points','+'+run.earned+' XP · '+run.total+' / '+run.total+' steps'),
   el('p','path-sub',run.retries.size?'You worked through '+run.retries.size+' tricky question'+(run.retries.size===1?'':'s')+'.':'Afərin! Well done.'),week);
  if(l){
   const prompt=el('div','path-transfer'),example=el('details','');
   const sample=l.sample||l.rows[4].az;
   prompt.append(el('h3','path-eyebrow','Say it aloud'),el('p','',l.say||l.rows[4].en));
   example.append(el('summary','path-link','See an example'),az(sample),listen(sample));
   prompt.append(example);card.append(prompt);
  }
  const label=reviewLink(data);
  if(label)card.append(primary(label,()=>{if(run.review)open('review');else go('review');}));
  if(next)card.append((label?link:primary)('Next · '+next.lesson.title,()=>go(next.lesson.id)));
  card.append(link('Back to path',()=>l?back(l.chapter):go()));
  paint(card);
 }
 return {home,open,close(){
  if(session)suspended={run:session,shell:host.firstElementChild,scroll:doc.getElementById('studyPage').scrollTop};
  session=null;stop();host.replaceChildren();
 }};
}
root.SozStudyPath={chapters,lessons,keys,status,terms,accepts,mount};
})(window);
