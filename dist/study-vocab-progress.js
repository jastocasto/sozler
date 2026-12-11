(function(root){
'use strict';

const numbers=new Intl.NumberFormat('en');
const compact=new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1});
const weekdays=['Baz.','B.e.','Ç.a.','Çər.','C.a.','Cüm.','Şən.'];
const dayMs=86400000;
const parse=day=>Date.parse(day+'T12:00:00Z');

function render({document,study,model,summary,openWord,openPhrase}){
 const {dateReading,months}=root.SozTimeLanguage;
 const formatDate=date=>date.getUTCDate()+' '+months[date.getUTCMonth()];
 function element(tag,cls,text){
  const el=document.createElement(tag);
  if(cls)el.className=cls;
  if(text!==undefined)el.textContent=text;
  return el;
 }
 function button(text,cls,action){
  const control=element('button',cls,text);control.type='button';
  control.addEventListener('click',action);return control;
 }
 const panel=element('section','vocab-progress');
 const heading=element('h2','','Kainatda irəliləyiş');
 heading.id='vocabProgressTitle';panel.setAttribute('aria-labelledby',heading.id);
 const ratings=study.wordRatings();
 const atlasRated=[...ratings.keys()].filter(word=>model.byWord.has(word)).length;
 const count=element('span','vocab-progress-count',numbers.format(atlasRated)+' / '+numbers.format(summary.totalWords));
 count.setAttribute('aria-label',numbers.format(summary.totalWords)+' sözdən '+numbers.format(atlasRated)+' söz qiymətləndirilib');
 const title=element('div','vocab-progress-heading');title.append(heading,count);
 const views=element('div','vocab-progress-views');
 views.setAttribute('role','group');views.setAttribute('aria-label','İrəliləyiş görünüşü');
 const details=element('div','vocab-progress-details');

 const calendar=element('div','vocab-calendar');
 const period=element('div','vocab-week-period');
 const range=element('span','vocab-week-range');range.setAttribute('aria-live','polite');
 const older=button('‹','vocab-week-arrow',()=>turn(1));older.setAttribute('aria-label','Əvvəlki həftə');
 const newer=button('›','vocab-week-arrow',()=>turn(-1));newer.setAttribute('aria-label','Növbəti həftə');
 period.append(older,range,newer);
 const line=element('p','vocab-week-summary'),gains=element('p','vocab-week-gains');
 const days=element('ol','vocab-week-days');days.setAttribute('aria-label','Günlük cavablar və yeni sözlər');
 calendar.append(period,line,days,gains);
 const history=new Map(summary.history.map(day=>[day.day,day]));
 const today=parse(summary.day);
 const oldestWeek=summary.history.length?Math.floor((today-parse(summary.history[0].day))/(7*dayMs)):0;
 const lastWeek=Math.max(4,oldestWeek);
 let week=0,swipe=null;
 function turn(direction){
  const next=week+direction;
  if(next<0||next>lastWeek)return;
  week=next;renderWeek();
 }
 function renderWeek(){
  const end=new Date(today-week*7*dayMs),start=new Date(end.getTime()-6*dayMs);
  range.textContent=(start.getUTCMonth()===end.getUTCMonth()?start.getUTCDate():formatDate(start))+'–'+formatDate(end)+' '+end.getUTCFullYear();
  newer.disabled=week===0;older.disabled=week===lastWeek;
  let answers=0,active=0,added=0,known=0;
  const rows=document.createDocumentFragment();
  for(let i=0;i<7;i++){
   const date=new Date(start.getTime()+i*dayMs),iso=date.toISOString().slice(0,10),record=history.get(iso);
   const attempts=record?.attempts||0,newWords=record?.added||0;
   const used=Boolean(attempts||newWords||record?.ratings);
   answers+=attempts;active+=Number(used);added+=newWords;known+=record?.proficientChange||0;
   const item=element('li','vocab-week-day');
   item.dataset.active=String(used);
   const label=formatDate(date)+', '+dateReading(iso).weekday+' · '+numbers.format(attempts)+' cavab · '+numbers.format(newWords)+' yeni söz';
   item.title=label;item.setAttribute('aria-label',label);
   const time=element('time','vocab-week-date');
   time.setAttribute('datetime',iso);
   if(iso===summary.day)time.setAttribute('aria-current','date');
   time.append(element('span','',weekdays[date.getUTCDay()]),element('span','',String(date.getUTCDate())));
   item.append(time,element('strong','vocab-day-answers',compact.format(attempts)),element('span','vocab-day-additions','+'+compact.format(newWords)));
   rows.append(item);
  }
  line.textContent=(week?'':'Son 7 gün · ')+numbers.format(answers)+' cavab · '+active+' fəal gün';
  gains.textContent=numbers.format(added)+' söz əlavə edilib'+(known?' · '+(known>0?'+':'−')+numbers.format(Math.abs(known))+' yaxşı bildiyin söz':'');
  days.replaceChildren(rows);
 }
 days.addEventListener('pointerdown',event=>{
  if(event.pointerType==='touch')swipe={x:event.clientX,y:event.clientY,id:event.pointerId};
 });
 days.addEventListener('pointerup',event=>{
  if(swipe?.id!==event.pointerId)return;
  const x=event.clientX-swipe.x,y=event.clientY-swipe.y;swipe=null;
  if(Math.abs(x)>44&&Math.abs(x)>Math.abs(y)*1.5)turn(Math.sign(x));
 });
 days.addEventListener('pointercancel',()=>{swipe=null;});
 renderWeek();

 function recent(){
  const list=element('ol','vocab-recent-words');
  list.setAttribute('aria-label','Ən son əlavə olunan sözlər');list.tabIndex=0;
  // The journal's word map keeps the order in which each word first appeared.
  const words=study.words().slice(-10).reverse();
  if(!words.length)return element('p','vocab-progress-empty','Əlavə etdiyin sözlər burada görünəcək.');
  for(const {key,added} of words){
   const item=element('li'),link=button('','vocab-recent-word',()=>model.byWord.has(key)?openWord(key):openPhrase(key));
   const date=element('time','',formatDate(new Date(parse(added))));date.setAttribute('datetime',added);
   const word=element('span','',key);word.title=key;link.append(word,date);item.append(link);list.append(item);
  }
  return list;
 }
 function placement(){
  const bands=element('div','vocab-atlas-bands'),ranked=model.commonWords();
  for(const maximum of [1000,5000]){
   const group=ranked.slice(0,maximum);
   if(!group.length||maximum===5000&&group.length<=1000)continue;
   let assessed=0,known=0;
   for(const node of group){
    const rating=ratings.get(node.w);
    if(rating!==undefined)assessed++;
    if(rating>=3)known++;
   }
   const label='Ən çox işlənən '+numbers.format(group.length)+' söz';
   const row=element('div','vocab-atlas-band'),meter=element('progress');
   meter.max=group.length;meter.value=assessed;meter.setAttribute('aria-label',label);
   const stats=element('div','vocab-band-stats');
   stats.append(element('span','',numbers.format(assessed)+' / '+numbers.format(group.length)),
    element('span','',numbers.format(known)+' yaxşı bildiyin söz'));
   row.append(element('h3','',label),meter,stats);bands.append(row);
  }
  return bands;
 }
 for(const [label,view] of [['Təqvim',()=>calendar],['Son sözlər',recent],['Kainatda yerim',placement]]){
  const action=button(label,'vocab-progress-view',()=>{
   if(action.getAttribute('aria-pressed')==='true')return;
   for(const other of views.children)other.setAttribute('aria-pressed',String(action===other));
   details.replaceChildren(view());
  });
  action.setAttribute('aria-pressed',String(!views.childElementCount));
  views.append(action);
 }
 details.append(calendar);panel.append(title,views,details);return panel;
}

root.SozVocabProgress={render};
})(typeof window!=='undefined'?window:globalThis);
