/* Each step uses the existing study journal. Revisiting a lesson never
   assigns a word rating, touches a bookmark or resets a learning interval. */
(function(root){
'use strict';
const {chapters,units,targets}=root.SozPathData;
const lessons=units.map(([id,title,aim,note,anchor,lines,say,sample],index)=>{
 const rows=lines.map(([line,en,also=[],hint=''],i)=>{
  const [,before,focus,after]=line.match(/^([^[]*)\[([^\]]+)\](.*)$/u);
  return {before,focus,after,az:before+focus+after,en,also,hint,anchor:targets[id]?.[i]||anchor};
 });
 const lesson={id,title,aim,note,anchor,rows,say,sample,index,chapter:Math.floor(index/3)};
 const step=(mode,i)=>({mode,row:rows[i],lesson,key:'path-'+id+'-'+mode+'-'+i});
 // Introduce three examples. The fourth is transfer to a new context.
 lesson.steps=[step('meaning',0),step('build',1),...[0,2,1,3].map(i=>step('write',i))];
 return lesson;
});
const keys=lessons.flatMap(l=>l.steps.map(s=>s.key));
const channel=s=>s.mode==='write'?'recall':'recognize';
const evidence=(study,s)=>study.lesson(s.key)?.evidence[channel(s)];
function status(study){
 const day=study.day(),due=[],progress=[];
 for(const lesson of lessons){
  const pending=[];
  for(const step of lesson.steps){
   const e=evidence(study,step);
   if(!e?.correct)pending.push(step);
   else if(step.mode==='write'&&e.due&&e.due<=day)due.push({step,e});
  }
  progress.push({lesson,pending,done:lesson.steps.length-pending.length});
 }
 const finished=progress.filter(x=>!x.pending.length).length;
 const next=progress.find(x=>x.done&&x.pending.length)||progress.find(x=>x.pending.length);
 due.sort((a,b)=>Number(a.e.lastCorrect)-Number(b.e.lastCorrect)||a.e.due.localeCompare(b.e.due)||a.e.unaidedDays-b.e.unaidedDays);
 // Interleave topics without moving a failed recall behind a successful one.
 const review=[];
 while(due.length&&review.length<6){
  const i=due.findIndex(x=>x.e.lastCorrect===due[0].e.lastCorrect&&x.step.lesson!==review.at(-1)?.lesson);
  review.push(due.splice(Math.max(0,i),1)[0].step);
 }
 return {progress,next,finished,review,due:review.length+due.length,day};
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
function mount({host,study,model,openWord,navigate,onChange}){
 const doc=host.ownerDocument;
 let speech=null,session=null;
 function el(tag,cls,text){
  const node=doc.createElement(tag);node.className=cls;
  if(text!==undefined)node.textContent=text;
  return node;
 }
 function en(text,cls='path-english'){
  const node=el('p',cls,text);node.lang='en';return node;
 }
 function button(text,cls,action){
  const b=el('button',cls,text);b.type='button';b.addEventListener('click',action);return b;
 }
 const primary=(label,action)=>button(label,'path-primary g2-surface',action);
 const link=(label,action)=>button(label,'path-link',action);
 const go=key=>navigate('path'+(key?'/'+key:''));
 function stop(){
  if(speech){root.speechSynthesis.cancel();speech=null;}
 }
 function listen(text){
  const voice=root.speechSynthesis?.getVoices?.().find(v=>v.localService&&/^az\b/i.test(v.lang));
  if(!voice||!root.SpeechSynthesisUtterance)return '';
  const b=button('Dinlə','path-listen',()=>{
   stop();
   const turn=new root.SpeechSynthesisUtterance(text);
   turn.voice=voice;turn.lang=voice.lang;turn.rate=.9;speech=turn;
   turn.onend=turn.onerror=()=>{if(speech===turn)speech=null;};
   root.speechSynthesis.speak(turn);
  });
  b.setAttribute('aria-label','Dinlə · '+text);return b;
 }
 function paint(...children){
  stop();host.replaceChildren(...children);
  doc.getElementById('studyPage').scrollTop=0;
  const heading=host.querySelector('h2');
  if(heading){heading.tabIndex=-1;heading.focus?.({preventScroll:true});}
 }
 function progress(done,total){
  const bar=el('div','path-progress');
  bar.setAttribute('role','progressbar');bar.setAttribute('aria-label','İrəliləyiş');
  bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax',total);bar.setAttribute('aria-valuenow',done);
  for(let i=0;i<total;i++)bar.append(el('span',i<done?'is-filled':''));
  return bar;
 }
 function home(){
  const {next,finished,due}=status(study);
  const card=button('','path-home g2-surface',()=>go());
  const title=el('span','path-home-text');
  title.append(el('strong','','Öyrənmə yolu'),el('span','',due?due+' təkrar · '+finished+'/'+lessons.length+' dərs':
   next?(next.done?'Davam et':'Dərs '+(next.lesson.index+1))+' · '+next.lesson.title:'Bütün dərslər tamamlandı'));
  const mark=el('span','path-mark');
  mark.setAttribute('aria-hidden','true');
  mark.innerHTML='<svg viewBox="0 0 54 46" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M7 36C10 17 44 42 45 21C46 4 25 6 19 10"/><circle cx="7" cy="36" r="4" fill="currentColor"/><circle cx="45" cy="20" r="3.5"/><circle cx="15" cy="11" r="4"/><path d="M27 20v-8m-4 4h8"/></svg>';
  card.append(mark,title,el('span','path-arrow','→'));return card;
 }
 function overview(){
  const {progress:rows,next,finished,review,due}=status(study);
  const hero=el('div','path-card path-hero g2-surface');
  const top=el('div','path-line');
  top.append(el('span','path-eyebrow',next?.done?'Qaldığın yerdən':next?'Növbəti dərs':'Yekun'),el('span','path-stat',finished+' / '+lessons.length+' dərs'));
  hero.append(top,progress(finished,lessons.length));
  if(next){
   const l=next.lesson;
   hero.append(el('h2','',l.title),en(l.aim),primary(next.done?'Davam et · '+next.done+'/'+l.steps.length:'Dərsə başla →',()=>go(l.id)));
  }else hero.append(el('h2','','Afərin!'),el('p','path-sub','Bütün dərsləri bitirdin. İstədiyin dərsi yenidən seçə bilərsən.'));
  const list=el('div','path-list');
  if(due){
   const b=button('','path-review g2-surface',()=>go('review'));
   b.append(el('strong','','Bugünkü təkrar'),el('span','',review.length+' sual'+(due>review.length?' · cəmi '+due:'')+' →'));
   list.append(b);
  }
  for(const [i,[title,subtitle]] of chapters.entries()){
   const group=rows.filter(x=>x.lesson.chapter===i);
   const details=el('details','path-chapter');
   details.open=i===(next?.lesson.chapter??0);
   const summary=el('summary',''),labels=el('span','');
   labels.append(el('strong','',title),el('small','',subtitle));
   summary.append(el('span','path-num',String(i+1).padStart(2,'0')),labels,el('span','path-stat',group.filter(x=>!x.pending.length).length+'/'+group.length));
   details.append(summary);
   for(const item of group){
    const l=item.lesson,b=button('','path-lesson',()=>go(l.id));
    if(item===next)b.setAttribute('aria-current','step');
    b.append(el('span','path-dot'+(!item.pending.length?' is-filled':''),item.pending.length?'':'✓'),el('span','',l.title),
     el('span','path-stat',!item.pending.length?'Yenidən':item.done?item.done+'/'+l.steps.length:'→'));
    details.append(b);
   }
   list.append(details);
  }
  paint(hero,list);
 }
 function top(label){
  const nav=el('div','path-line');
  nav.append(link('← Dərslər',()=>go()),el('span','path-stat',label));
  return nav;
 }
 function resources(lesson,anchor=lesson.anchor){
  const links=el('div','path-resources');
  const phrase=root.SozPhraseBook.find(anchor);
  const word=model.byWord.get(anchor)||model.byWord.get(phrase?.anchor);
  if(word)links.append(link('Kainat · '+word.w,()=>openWord(word.w)));
  if(phrase)links.append(link('İfadə kitabı',()=>navigate('phrases/'+encodeURIComponent(phrase.phrase))));
  if(lesson.id==='vaxt')links.append(link('Saat və tarix',()=>navigate('time')));
  if(lesson.chapter===4)links.append(link('Uzun cümlələr',()=>navigate('long')));
  return links;
 }
 function sentence(row){
  const line=el('p','path-sentence');
  line.append(row.before,el('mark','',row.focus),row.after);return line;
 }
 function intro(l){
  const panel=el('div','path-card g2-surface');
  panel.append(el('h2','',l.title),en(l.note,'path-note'));
  for(const row of l.rows.slice(0,3)){
   const ex=el('div','path-example');
   ex.append(listen(row.az),sentence(row),en(row.en));panel.append(ex);
  }
  panel.append(primary('Başla · '+l.steps.length+' addım',exercise));
  paint(top(chapters[l.chapter][0]+' · '+(l.index+1)+'/'+lessons.length),panel,resources(l));
 }
 function open(id){
  session=null;
  const data=status(study),review=id==='review',item=data.progress.find(x=>x.lesson.id===id);
  if(!item&&(!review||!data.review.length))return overview();
  const replay=!review&&!item.pending.length;
  const todo=review?data.review:replay?item.lesson.steps.slice():item.pending.slice();
  session={review,replay,lesson:item?.lesson,todo,total:review?todo.length:item.lesson.steps.length,
   retries:new Set(),errors:new Set()};
  if(!review&&(replay||!item.done))intro(item.lesson);
  else exercise();
 }
 function exercise(){
  const run=session;
  if(!run.todo.length)return complete(run);
  const step=run.todo[0],{row,lesson:l,mode}=step;
  const done=run.total-run.todo.length;
  // After two successful spaced recalls, fade the sentence frame.
  // Restoring it keeps the attempt supported and the next gap short.
  const previous=evidence(study,step);
  let whole=run.review&&previous?.lastCorrect&&previous.unaidedDays>=2&&!run.retries.has(step.key);
  let submitted=false,scaffold=false;
  const nav=top((run.review?'Təkrar':'Dərs '+(l.index+1))+' · '+(done+1)+' / '+run.total);
  const card=el('div','path-card path-question g2-surface');
  const label=mode==='meaning'?'Mənanı seç':mode==='build'?'Cümləni qur':whole?'Cümləni yaddaşdan yaz':'Boşluğu doldur';
  const heading=el('h2','path-prompt',label);
  card.append(heading);
  function answer(correct,shown=false,value=''){
   if(submitted||session!==run)return;
   submitted=true;
   const helped=shown||scaffold||run.retries.has(step.key)||(previous?.last===study.day()&&previous.lastCorrect===false);
   study.record({kind:'lesson',key:step.key,channel:channel(step),correct,condition:helped?'supported':'independent'});
   onChange();
   run.todo.shift();
   if(!correct){
    run.retries.add(step.key);run.errors.add(step.key);
    run.todo.splice(Math.min(2,run.todo.length),0,step);
   }
   const result=el('div','path-card path-answer g2-surface');
   result.dataset.outcome=correct?'right':'again';
   result.append(el('h2','',correct?(helped?'İndi düzdür!':'Düzdür!'):shown?'Birlikdə baxaq':'Bir də sınayacağıq'));
   if(!correct&&value)result.append(el('p','path-sub','Sənin cavabın · '+value));
   result.append(sentence(row),en(row.en),listen(row.az));
   if(!correct||step===l.steps.at(-1))result.append(en(l.note,'path-note'));
   if(!correct)result.append(el('p','path-sub','Bu sual yenidən gələcək.'));
   result.append(primary(run.todo.length?'Davam et →':'Nəticə →',exercise));
   paint(nav,progress(run.total-run.todo.length,run.total),result,resources(l,row.anchor));
  }
  if(mode==='meaning'){
   card.append(sentence(row),listen(row.az));
   for(const choice of mix(l.rows.slice(0,3))){
    const b=button(choice.en,'path-option g2-surface',()=>answer(choice===row,false,choice.en));b.lang='en';card.append(b);
   }
  }else if(mode==='build'){
   card.append(en(row.en,'path-cue'));
   const words=row.az.replace(/[.,?!…]/gu,'').split(/\s+/u);
   const order=mix(words.map((_,i)=>i));
   if(order.every((n,i)=>words[n]===words[i]))order.push(order.shift());
   const chosen=[],line=el('div','path-pieces path-picked'),bank=el('div','path-pieces'),check=primary('Yoxla',()=>{
    const value=chosen.map(i=>words[i]).join(' ');
    answer(normalized(value)===normalized(row.az),false,value);
   });
   line.setAttribute('aria-live','polite');
   function move(){
    line.replaceChildren();bank.replaceChildren();
    if(!chosen.length)line.append(el('span','path-sub','Sözləri sıra ilə seç.'));
    chosen.forEach((n,i)=>line.append(button(words[n],'path-token g2-surface',()=>{chosen.splice(i,1);move();})));
    for(const n of order){
     const b=button(words[n],'path-token g2-surface',()=>{chosen.push(n);move();});
     b.disabled=chosen.includes(n);bank.append(b);
    }
    check.disabled=chosen.length!==words.length;
   }
   move();card.append(line,bank,check);
  }else{
   const blank=el('p','path-sentence');
   blank.append(row.before,el('span','path-blank','…'),row.after);
   const form=el('form','path-form'),field=el('input','path-input g2-surface');
   field.type='text';field.maxLength=180;field.autocomplete='off';field.spellcheck=false;
   field.setAttribute('autocorrect','off');field.autocapitalize='none';field.placeholder='Azərbaycanca yaz…';
   const inputLabel='Çatışmayan söz və ya ifadə';
   field.setAttribute('aria-label',whole?'Cümləni yaddaşdan yaz':inputLabel);
   const check=el('button','path-primary g2-surface','Yoxla');check.type='submit';check.disabled=true;
   field.addEventListener('input',()=>{check.disabled=!field.value.trim();});
   form.addEventListener('submit',event=>{
    event.preventDefault();
    if(field.value.trim())answer(accepts(row,field.value,whole),false,field.value.trim());
   });
   form.append(field,check);card.append(en(row.en,'path-cue'),blank);
   blank.hidden=whole;
   if(row.hint)card.append(el('p','path-sub',row.hint));
   card.append(form);
   if(whole){
    const help=link('Cümlənin bir hissəsini göstər',()=>{
     whole=false;scaffold=true;blank.hidden=false;
     heading.textContent='Boşluğu doldur';field.setAttribute('aria-label',inputLabel);
     help.remove();field.focus();
    });
    help.classList.add('path-scaffold');card.append(help);
   }
  }
  card.append(link('Cavabı göstər',()=>answer(false,true)));
  paint(nav,progress(done,run.total),card);
 }
 // Use the study journal’s Baku dates, including other practice on the site.
 function recentPractice(){
  const {day,history}=study.summary();
  const days=new Set(history.filter(d=>d.attempts||d.ratings).map(d=>d.day));
  const end=Date.parse(day+'T00:00:00Z');
  const strip=el('div','path-week');
  const dates=Array.from({length:7},(_,i)=>new Date(end-(6-i)*86400000));
  const names=['B.','B.e.','Ç.a.','Ç.','C.a.','C.','Ş.'];
  let count=0;
  for(const date of dates){
   const key=date.toISOString().slice(0,10),active=days.has(key);
   const cell=el('span',active?'is-active':'',names[date.getUTCDay()]);
   cell.append(el('span','',active?'✓':'·'));
   cell.setAttribute('aria-label',key+(active?' · məşq etdin':' · məşq etmədin'));
   strip.append(cell);
   if(active)count++;
  }
  const box=el('div','path-recent');
  box.append(el('span','path-stat','Son 7 gündə '+count+' gün məşq etdin'),strip);
  return box;
 }
 function complete(run){
  const l=run.lesson,card=el('div','path-card path-finish g2-surface');
  const {next,review}=status(study);
  card.append(el('span','path-eyebrow',run.review?'Təkrar tamamlandı':'Dərs tamamlandı'),el('h2','','Afərin!'),
   progress(run.total,run.total),el('p','path-sub',run.total+' / '+run.total+' addım'+(run.errors.size?' · '+run.errors.size+' suala qayıtdın':'')));
  if(l){
   const prompt=el('div','path-transfer'),example=el('details','');
   prompt.append(el('h3','','İndi sən de'),el('p','path-sentence',l.say));
   example.append(el('summary','path-link','Nümunəyə bax'),el('p','',l.sample),listen(l.sample));
   prompt.append(example);card.append(prompt);
  }
  card.append(recentPractice());
  if(review.length)card.append(primary('Təkrar · '+review.length+' sual',()=>{if(run.review)open('review');else go('review');}));
  if(next)card.append((review.length?link:primary)('Davam et · '+next.lesson.title,()=>go(next.lesson.id)));
  card.append(link('Dərslərə qayıt',()=>go()));
  paint(card);
 }
 return {home,open,close(){session=null;stop();host.replaceChildren();}};
}
root.SozStudyPath={lessons,keys,status,accepts,mount};
})(window);
