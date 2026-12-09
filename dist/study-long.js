/* Long sentences: read, hear, build, join and say sentences with two or three linked parts.
   Each linking pattern has five steps. Progress is kept in the study journal, so it saves and syncs
   with the rest of the learner's work. */
(function(root) {
'use strict';
const {patterns} = root.SozLongSentenceData;
const stages = ['Oxu və başa düş','Dinlə və anla','Hissələri düz','Cümlələri birləşdir','Öz cümləni yaz və de'];
const stagesEn = ['Read and understand','Listen and understand','Put the parts in order','Join the sentences','Write and say your own'];
const channels = ['recognize','listen','recall','recall','use'];
const byId = new Map(patterns.map(p => [p.id, p]));
const norm = text => String(text).normalize('NFC').toLocaleLowerCase('az').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const bare = text => text.replace(/[,.;:!?]+$/u,'').trim();
const lessonKey = id => 'long-' + id;
const keys = patterns.map(p => lessonKey(p.id));
// True when a sentence uses the pattern's linking form, in one word or a two-word pair.
const paired = pattern => pattern.match.source.includes(' ');
function uses(pattern, text) {
 const words = norm(text).split(' ').filter(Boolean);
 return words.some((w,i) => pattern.match.test(w) || (paired(pattern) && i+1<words.length && pattern.match.test(w+' '+words[i+1])));
}
const wordCount = text => norm(text).split(' ').filter(Boolean).length;
// A fixed order that never matches the sentence: reversed halves, then rotated.
function scrambled(count, seed) {
 const order = Array.from({length:count}, (_,i) => i);
 if (count < 2) return order;
 const turn = 1 + seed % (count - 1), rotated = order.slice(turn).concat(order.slice(0, turn));
 return rotated.every((v,i) => v === i) ? order.reverse() : rotated;
}
function mount({host,study,navigate,onChange}) {
 const doc = host.ownerDocument;
 let speaking = null;
 function el(tag,cls,text,lang){const n=doc.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;if(lang)n.lang=lang;return n;}
 function action(text,cls,fn){const b=el('button',cls,text);b.type='button';b.onclick=fn;return b;}
 function icon(d){
  const ns='http://www.w3.org/2000/svg',svg=doc.createElementNS(ns,'svg'),path=doc.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');path.setAttribute('d',d);svg.append(path);return svg;
 }
 const speaker='M3 9v6h4l5 4V5L7 9H3m12 1a3 3 0 0 1 0 4m2-7a7 7 0 0 1 0 10';
 function voice(){
  const synth=root.speechSynthesis;
  if(!synth||!root.SpeechSynthesisUtterance)return null;
  return synth.getVoices().find(v=>v.lang.toLowerCase().split(/[-_]/)[0]==='az')||null;
 }
 function stopVoice(){if(speaking){root.speechSynthesis?.cancel();speaking=null;}}
 // Returns false when this device has no Azerbaijani voice.
 function say(text,slow){
  const found=voice();if(!found)return false;
  stopVoice();
  const utterance=new root.SpeechSynthesisUtterance(text);
  utterance.lang=found.lang;utterance.voice=found;utterance.rate=slow?.7:.95;speaking=utterance;
  utterance.onend=()=>{if(speaking===utterance)speaking=null;};
  root.speechSynthesis.speak(utterance);return true;
 }
 function listenButton(text,notice,label='Dinlə'){
  const b=action('','study-button long-listen',()=>{
   if(!say(text))notice.textContent='Bu cihazda azərbaycanca səs yoxdur. Cümləni özün ucadan oxu.';
  });
  b.append(icon(speaker),el('span','',label));return b;
 }
 const passPrefix=(id,review)=>'long:'+id+':'+(review?review+':':'');
 function progress(pattern,review){
  const prefix=passPrefix(pattern.id,review);
  return stages.filter((_,i)=>study.hasAttempt(prefix+i)).length;
 }
 // The next pattern to work on; once every pattern is finished, one pattern a day comes back for review.
 function status(){
  const rows=patterns.map(pattern=>({pattern,done:progress(pattern)}));
  const next=rows.find(row=>row.done<stages.length);
  if(next)return {...next,review:null,finished:rows.filter(row=>row.done===stages.length).length,total:patterns.length};
  const day=study.day(),index=Math.floor(Date.parse(day+'T00:00:00Z')/86400000)%patterns.length,pattern=patterns[index];
  return {pattern,done:progress(pattern,day),review:day,finished:patterns.length,total:patterns.length};
 }
 function markLinks(pattern,text){
  const line=el('p','long-line',undefined,'az'),parts=text.split(/(\s+)/u);
  parts.forEach((part,i)=>{
   if(/^\s+$/u.test(part)||!part){line.append(doc.createTextNode(part));return;}
   const word=norm(part),next=parts.slice(i+1).find(p=>p.trim()),previous=parts.slice(0,i).filter(p=>p.trim()).pop();
   const linked=word&&(pattern.match.test(word)||paired(pattern)&&(next&&pattern.match.test(word+' '+norm(next))||
    previous&&pattern.match.test(norm(previous)+' '+word)));
   line.append(linked?el('mark','',part):doc.createTextNode(part));
  });
  return line;
 }
 function landing(){
  stopVoice();
  const page=el('section','long-page'),intro=el('header','weekly-rule long-intro');
  intro.append(el('small','weekly-kicker','Oxu · dinlə · yaz · danış'),el('h2','','İki-üç hissəli uzun cümlələr'),
   el('p','','Qısa cümlələri bağlayıcılarla birləşdirib uzun, çoxhissəli cümlələr qurmağı öyrən. Hər bağlayıcının beş addımı var.'),
   el('p','long-en','Learn to understand, build and say sentences with two or three linked parts. Each linking pattern has five short steps.','en'));
  const now=status();
  intro.append(action((now.review?'Bugünkü təkrar: ':now.done?'Davam et: ':'Başla: ')+now.pattern.form,'study-cta',()=>navigate('long/'+now.pattern.id)));
  const list=el('ol','long-list');
  for(const pattern of patterns){
   const done=progress(pattern),item=el('li','long-item'),copy=el('div','long-item-copy');
   copy.append(el('strong','',pattern.form),el('span','',pattern.ruleEn,'en'));
   const go=action(done===stages.length?'Təkrarla':done?'Davam et · '+done+'/5':'Başla','study-button',()=>navigate('long/'+pattern.id));
   go.setAttribute('aria-label',pattern.form+' · '+go.textContent);
   if(done===stages.length)item.dataset.done='true';
   item.append(copy,go);list.append(item);
  }
  page.append(intro,list);host.replaceChildren(page);
 }
 function lesson(pattern){
  stopVoice();
  const key=lessonKey(pattern.id),day=study.day();
  // A finished pattern opened again starts a dated review pass with the same five steps.
  let review=progress(pattern)===stages.length?day:null;
  const prefix=()=>passPrefix(pattern.id,review);
  let step=stages.findIndex((_,i)=>!study.hasAttempt(prefix()+i));
  const supported=i=>study.hasAttempt(prefix()+i+':retry')||study.hasAttempt(prefix()+i+':hint');
  function note(i,kind){
   const id=prefix()+i+':'+kind;
   if(!study.hasAttempt(id))study.record({id,kind:'lesson',key,channel:channels[i],correct:false,condition:kind==='hint'?'supported':'independent',selfReported:false});
  }
  function complete({selfReported=false,condition,response}={}){
   stopVoice();
   study.record({id:prefix()+step,kind:'lesson',key,channel:channels[step],correct:true,
    condition:condition||(supported(step)?'supported':'independent'),selfReported,...(response?{response}:{})});
   onChange();step=stages.findIndex((_,i)=>!study.hasAttempt(prefix()+i));render();
  }
  function rule(){
   const header=el('header','weekly-rule');
   header.append(el('small','weekly-kicker',review?'Təkrar':'Bağlayıcı'),el('h2','',pattern.form),el('p','',pattern.rule),
    el('p','long-en',pattern.ruleEn,'en'),el('small','weekly-forms',pattern.forms));
   return header;
  }
  function english(text,summary='İngiliscə mənası'){
   const box=el('details','weekly-meaning');box.append(el('summary','',summary),el('p','',text,'en'));return box;
  }
  function breakdown(sentence){
   const table=el('dl','long-parts');
   for(const [az,en] of sentence.parts)table.append(el('dt','',bare(az),'az'),el('dd','',bare(en),'en'));
   return table;
  }
  function finished(work){
   work.append(el('h3','',review?'Bugünkü təkrarı bitirdin':'Bu bağlayıcını bitirdin'));
   const own=study.attempt(prefix()+4)?.response;if(own)work.append(el('blockquote','weekly-own',own,'az'));
   const index=patterns.indexOf(pattern),next=patterns.slice(index+1).concat(patterns.slice(0,index)).find(p=>progress(p)<stages.length);
   if(next)work.append(action('Növbəti: '+next.form,'study-cta',()=>navigate('long/'+next.id)));
   work.append(action('Bütün bağlayıcılar','study-button',()=>navigate('long')));
  }
  function render(){
   const panel=el('section','weekly-lesson long-lesson'),work=el('section','weekly-work');
   panel.append(rule(),work);host.replaceChildren(panel);
   if(step<0){finished(work);return;}
   work.append(el('small','weekly-kicker',(step+1)+' / '+stages.length),el('h3','',stages[step]),el('p','long-en long-step',stagesEn[step],'en'));
   const feedback=el('div','weekly-feedback');feedback.setAttribute('aria-live','polite');
   const notice=el('p','study-note long-notice');notice.setAttribute('aria-live','polite');
   [readStep,listenStep,buildStep,joinStep,ownStep][step](work,feedback,notice);
  }
  function readStep(work,feedback,notice){
   const sentence=pattern.sentences[0],parts=el('details','weekly-meaning');
   parts.append(el('summary','','Hissələrə böl'),breakdown(sentence));
   work.append(markLinks(pattern,sentence.az),listenButton(sentence.az,notice),notice,parts,english(sentence.en),
    el('p','study-note','Cümləni hissə-hissə oxu, sonra bütöv oxu. Mənanı yoxlamazdan əvvəl özün tərcümə etməyə çalış.'),
    action('Başa düşdüm','study-cta',()=>complete({selfReported:true})));
  }
  function listenStep(work,feedback,notice){
   const sentence=pattern.sentences[1],assist={plays:0,slow:false,read:false};
   const transcript=el('div','long-transcript');transcript.hidden=true;transcript.append(markLinks(pattern,sentence.az));
   const reveal=()=>{assist.read=true;transcript.hidden=false;show.disabled=true;};
   const play=slow=>{
    if(say(sentence.az,slow)){assist.plays++;assist.slow||=slow;notice.textContent='';}
    else{notice.textContent='Bu cihazda azərbaycanca səs yoxdur, ona görə cümlə yazılı göstərilir.';reveal();}
   };
   const normal=action('','study-button long-listen',()=>play(false));normal.append(icon(speaker),el('span','','Dinlə'));
   const slower=action('Yavaş','study-button',()=>play(true)),show=action('Mətni göstər','study-text-link',reveal);
   work.append(el('p','study-note','Cümləni dinlə və mənasını seç.'),normal,slower,show,notice,transcript);
   const others=patterns.filter(p=>p!==pattern),seed=patterns.indexOf(pattern);
   const wrong=[others[seed%others.length].sentences[1].en,others[(seed+5)%others.length].sentences[2].en];
   const choices=[sentence.en,...wrong],start=(seed*2+1)%choices.length,options=el('div','long-options');
   let missed=false;
   for(const value of choices.slice(start).concat(choices.slice(0,start))){
    const b=action(value,'study-button long-choice',()=>{
     const correct=value===sentence.en;b.dataset.result=correct?'correct':'incorrect';b.disabled=true;
     if(!correct){missed=true;note(1,'retry');feedback.textContent='Bir də dinlə və başqa variant seç.';return;}
     for(const choice of options.children)choice.disabled=true;
     transcript.hidden=false;
     feedback.replaceChildren(el('strong','','Düzdür!'),breakdown(sentence));
     const condition=assist.read?'transcript':assist.slow?'slower':assist.plays>1||missed?'replay':'normal';
     feedback.append(action('Davam et','study-cta',()=>complete({condition})));
    });
    b.lang='en';options.append(b);
   }
   work.append(options,feedback);
  }
  function buildStep(work,feedback,notice){
   const sentence=pattern.sentences[2],order=scrambled(sentence.parts.length,patterns.indexOf(pattern));
   let placed=0;
   const built=el('p','long-line long-built',undefined,'az'),pool=el('div','long-options long-chunks');
   built.setAttribute('aria-live','polite');
   const cue=el('p','study-note',sentence.en,'en');
   work.append(el('p','study-note','Hissələrə toxunaraq cümləni düzgün sırada qur.'),cue,built,pool,feedback);
   for(const index of order){
    const b=action(bare(sentence.parts[index][0]),'study-button long-chunk',()=>{
     if(index!==placed){b.dataset.result='incorrect';note(2,'retry');feedback.textContent='Bu hissə hələ tez gəlir. Mənaya bax: '+bare(sentence.parts[placed][1])+'.';return;}
     delete b.dataset.result;b.hidden=true;placed++;feedback.textContent='';
     for(const other of pool.children)delete other.dataset.result;
     built.textContent=sentence.parts.slice(0,placed).map(p=>p[0]).join(' ');
     if(placed===sentence.parts.length){
      pool.hidden=true;
      feedback.replaceChildren(el('strong','','Düzdür!'),markLinks(pattern,sentence.az),listenButton(sentence.az,notice),notice,
       action('Davam et','study-cta',()=>complete()));
     }
    });
    b.lang='az';pool.append(b);
   }
  }
  function writer(work,feedback,{prompt,promptLang,check,placeholder}){
   const label=el('label','weekly-prompt',prompt,promptLang);label.htmlFor='long-answer';
   const input=el('textarea','study-input');input.id='long-answer';input.lang='az';input.rows=4;input.maxLength=550;
   input.placeholder=placeholder||'Azərbaycanca yaz…';input.autocomplete='off';
   input.oninput=()=>feedback.replaceChildren();
   work.append(label,input,action('Yoxla','study-button',()=>check(input.value.replace(/\s+/gu,' ').trim(),input)),feedback);
   return input;
  }
  function hint(text,i){
   const box=el('details','weekly-meaning');box.append(el('summary','','Nümunəyə bax'),el('p','weekly-model',text,'az'));
   box.addEventListener('toggle',()=>{if(box.open)note(i,'hint');});return box;
  }
  function joinStep(work,feedback){
   const task=pattern.combine,list=el('ol','long-from');list.lang='az';
   for(const line of task.from)list.append(el('li','',line));
   work.append(el('p','study-note','Bu qısa cümlələri “'+pattern.form+'” ilə bir uzun cümləyə çevir.'),list,
    el('p','study-note long-en',task.en,'en'),el('p','weekly-forms','İpucu: '+task.hint));
   writer(work,feedback,{prompt:'Bir cümlə yaz',check(value,input){
    if(wordCount(value)<5||!uses(pattern,value)){
     feedback.replaceChildren(el('p','','Hissələri “'+pattern.form+'” ilə birləşdirərək tam cümlə yaz.'),hint(task.az,3));input.focus();return;
    }
    const exact=norm(value)===norm(task.az);
    feedback.replaceChildren(el('strong','',exact?'Düzdür!':'Nümunə ilə müqayisə et'),el('p','weekly-model',task.az,'az'));
    if(!exact)feedback.append(el('p','study-note','Sənin cümlən də eyni hissələri eyni əlaqə ilə birləşdirirsə, onu qəbul et.'));
    feedback.append(action(exact?'Davam et':'Cümləmi təsdiqləyirəm','study-cta',()=>complete({selfReported:!exact,response:value})));
   }});
  }
  function ownStep(work,feedback,notice){
   writer(work,feedback,{prompt:pattern.own,placeholder:'Ən azı iki hissəli cümlə yaz…',check(value,input){
    if(wordCount(value)<6||!uses(pattern,value)){
     feedback.replaceChildren(el('p','','“'+pattern.form+'” formasını işlədərək ən azı iki hissəli cümlə yaz. '+pattern.forms),hint(pattern.sentences[0].az,4));
     input.focus();return;
    }
    input.readOnly=true;
    feedback.replaceChildren(el('blockquote','weekly-own',value,'az'),
     el('p','study-note','İndi cümləni ucadan iki dəfə de: əvvəl yavaş, hissə-hissə, sonra bütöv və normal sürətlə.'),
     listenButton(pattern.sentences[0].az,notice,'Nümunəni dinlə'),notice,
     action('Ucadan dedim','study-cta',()=>complete({selfReported:true,response:value})),
     action('Yenidən yazım','study-text-link',()=>{input.readOnly=false;feedback.replaceChildren();input.focus();}));
   }});
  }
  render();
 }
 function open(id){
  const pattern=id&&byId.get(id);
  if(pattern)lesson(pattern);else landing();
 }
 return {open,status,close:stopVoice};
}
root.SozLongSentences={mount,keys,lessonKey,uses,scrambled,stages,patterns};
})(window);
