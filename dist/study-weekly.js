/* Each Monday starts a focus. A learner can return to the same day's work after closing the app. */
(function(root) {
'use strict';
const topics = [
 {id:'progression', form:'-dıqca / -dikcə', forms:'-dıqca · -dikcə · -duqca · -dükcə',
  rule:'Bir hərəkət davam etdikcə və ya təkrarlandıqca başqa bir dəyişiklik baş verir. Şəxs və zaman əsas feldə görünür.',
  build:'Son saitə görə seç: danış + dıqca, dinlə + dikcə, oxu + duqca, gör + dükcə.',
  contrast:'“Oxuyarkən qeydlər aparıram” iki işin eyni vaxtda olduğunu bildirir. “Oxuduqca daha yaxşı başa düşürəm” isə anlayışın getdikcə artdığını bildirir.',
  usage:'Bu həftə söhbətdə nəyin getdikcə dəyişdiyini de.',
  own:'Məşq etdikcə sənin üçün nə asanlaşır? Öz həyatından bir cümlə yaz.',
  match:/[\p{L}]+(?:dıqca|dikcə|duqca|dükcə)$/u,
  examples:[
   ['Kitabı ___ qəhrəmanları daha yaxşı tanıyıram.','oxuduqca','oxuyarkən','oxuyana qədər','The more I read the book, the better I get to know the characters.'],
   ['Bakıda ___ şəhərə daha çox bağlanıram.','yaşadıqca','yaşayana qədər','yaşayan kimi','The longer I live in Baku, the more attached I grow to the city.'],
   ['Müsahibələri ___ qulağım bu ləhcəyə alışır.','dinlədikcə','dinləməzdən əvvəl','dinləyən kimi','The more I listen to the interviews, the more my ear gets used to this accent.'],
   ['Onları ___ fikrim dəyişir.','gördükcə','görən kimi','görməzdən əvvəl','My opinion gradually changes the more I see them.'],
   ['Azərbaycan dilində ___ özümü daha rahat hiss edirəm.','danışdıqca','danışana qədər','danışmazdan əvvəl','The more I speak Azerbaijani, the more at ease I feel.'],
   ['Mövzu haqqında ___ suallarım artır.','düşündükcə','düşünən kimi','düşünənə qədər','The more I think about the subject, the more questions I have.'],
   ['Söhbət ___ deyilənləri daha yaxşı başa düşürəm.','uzandıqca','bitən kimi','başlamazdan əvvəl','As the conversation goes on, I understand more of what is being said.']
  ]},
 {id:'until',form:'-ana qədər / -ənə qədər',forms:'-ana qədər · -ənə qədər',
  rule:'Bir hərəkətin hansı ana kimi davam etdiyini göstərir. Həmin həddi bildirən fel «qədər» sözündən əvvəl gəlir.',
  build:'çat + ana qədər, gəl + ənə qədər. Saitlə bitən feldə y artırılır: başla + yana qədər.',
  usage:'Bu həftə bir plan quranda nəyin nə vaxta qədər davam edəcəyini de.',
  own:'Görüş başlayana qədər nə edəcəksən? Öz planını yaz.',match:/[\p{L}]+(?:ana|ənə) (?:qədər|kimi)$/u,
  examples:[
   ['Avtobus ___ dayanacaqda gözlədik.','gələnə qədər','gəldikcə','gəlsə də','We waited at the stop until the bus came.'],
   ['Yağış ___ kafedə oturduq.','kəsənə qədər','kəssə də','kəsdikcə','We sat in the café until the rain stopped.'],
   ['Film ___ telefonumu açmadım.','bitənə qədər','bitsə də','bitdikcə','I kept my phone off until the film ended.'],
   ['Hamı ___ söhbət etdik.','yığışana qədər','yığışdıqca','yığışsa da','We chatted until everyone had gathered.']
  ]},
 {id:'as-soon',form:'-an kimi / -ən kimi',forms:'-an kimi · -ən kimi',
  rule:'İkinci hərəkət birincinin dərhal ardınca baş verir. İlk hadisəni bildirən feldən sonra «kimi» gəlir.',
  build:'çat + an kimi, gəl + ən kimi. Saitlə bitən feldə y artırılır: başla + yan kimi.',
  usage:'Bu həftə evə çatan kimi nə edəcəyini birinə de.',
  own:'Evə çatan kimi ilk işin nə olur? Bir cümlə yaz.',match:/[\p{L}]+(?:an|ən) kimi$/u,
  examples:[
   ['Evə ___ sənə zəng etdim.','çatan kimi','çatdıqca','çatana qədər','I called you as soon as I got home.'],
   ['Xəbəri ___ bacıma yazdım.','eşidən kimi','eşitdikcə','eşidənə qədər','I texted my sister as soon as I heard the news.'],
   ['Qapı ___ uşaqlar içəri qaçdılar.','açılan kimi','açıldıqca','açılana qədər','As soon as the door opened, the children ran inside.'],
   ['Dərs ___ müəllimə sual verdim.','bitən kimi','bitdikcə','bitənə qədər','I asked the teacher a question as soon as the lesson ended.']
  ]}
];
const stages=['Oxu','Boşluğu doldur','Tərcümə et','Öz cümləni yaz'];
const dayMs=86400000, firstMonday=Date.UTC(2026,10,30);
const mod=(n,size)=>((n%size)+size)%size;
const norm=text=>text.normalize('NFC').toLocaleLowerCase('az').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const line=row=>row[0].replace('___',row[1]);
function schedule(day) {
 const offset=Math.round((Date.parse(day+'T00:00:00Z')-firstMonday)/dayMs);
 const week=Math.floor(offset/7),topic=topics[mod(week,topics.length)];
 const weekday=mod(offset,7),pool=topic.examples;
 return {topic,week,examples:[0,1,2].map(i=>pool[mod(weekday+i+Math.floor(week/topics.length),pool.length)])};
}
function mount({host,study,navigate,onChange}) {
 const doc=host.ownerDocument;
 function el(tag,cls,text){const n=doc.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
 function action(text,cls,fn){const b=el('button',cls,text);b.type='button';b.onclick=fn;return b;}
 const status=()=>{const day=study.day(),s=schedule(day),prefix='weekly:'+day+':'+s.topic.id+':';
  return {...s,day,prefix,done:stages.filter((_,i)=>study.hasAttempt(prefix+i)).length};};
 function open() {
  const {day,week,topic,examples,prefix}=status(),key='weekly-'+topic.id;
  let step=stages.findIndex((_,i)=>!study.hasAttempt(prefix+i));
  function complete(selfReported,answer){
   const supported=selfReported||study.hasAttempt(prefix+step+':retry')||study.hasAttempt(prefix+step+':hint');
   study.record({id:prefix+step,kind:'lesson',key,channel:['recognize','recall','recall','use'][step],
    correct:true,condition:supported?'supported':'independent',selfReported,...(answer?{response:answer}:{})});
   onChange();step=stages.findIndex((_,i)=>!study.hasAttempt(prefix+i));render();
  }
  function render(){
   const panel=el('section','weekly-lesson'),header=el('header','weekly-rule');
   header.append(el('small','weekly-kicker','Həftənin forması'),el('h2','',topic.form),el('p','',topic.rule),el('small','weekly-forms',topic.forms),el('p','weekly-reminder',topic.usage));
   const formation=el('details','weekly-meaning');formation.append(el('summary','','Necə düzəlir?'),el('p','',topic.build));
   if(topic.contrast)formation.append(el('p','',topic.contrast));
   header.append(formation);host.replaceChildren(panel);panel.append(header);
   const work=el('section','weekly-work');panel.append(work);
   if(step<0){
    work.append(el('h3','','Bugünkü məşqi bitirdin'));
    const own=study.attempt(prefix+3)?.response;if(own)work.append(el('blockquote','weekly-own',own));
    const id='weekly-use:'+week+':'+day;
    const used=study.hasAttempt(id);
    const note=action(used?'Bu gün söhbətdə işlətdim ✓':'Bu gün söhbətdə işlətdim','study-button',()=>{
     study.record({id,kind:'lesson',key,channel:'use',correct:true,condition:'independent',selfReported:true});onChange();render();
    });note.disabled=used;
    work.append(note,action('Digər qrammatika məşqləri','study-text-link',()=>navigate('grammar')));return;
   }
   work.append(el('small','weekly-kicker',(step+1)+' / 4'),el('h3','',stages[step]));
   const row=examples[step],feedback=el('div','weekly-feedback');feedback.setAttribute('aria-live','polite');
   if(step===0){
    const sentence=el('p','weekly-line');const [before,after]=row[0].split('___');
    sentence.append(doc.createTextNode(before),el('mark','',row[1]),doc.createTextNode(after));
    const meaning=el('details','weekly-meaning');const english=el('p','',row[4]);english.lang='en';
    meaning.append(el('summary','','İngiliscə mənası'),english);
    work.append(sentence,meaning,action('Oxudum','study-cta',()=>complete(true)));return;
   }
   if(step===1){
    work.append(el('p','weekly-line',row[0].replace('___','_____')));
    const cue=el('p','study-note',row[4]);cue.lang='en';work.append(cue);
    const options=el('div','weekly-options');
    const choices=row.slice(1,4),start=Number(day.slice(-2))%choices.length;
    for(const value of choices.slice(start).concat(choices.slice(0,start))){
     const b=action(value,'study-button',()=>{
      const correct=value===row[1];b.dataset.result=correct?'correct':'incorrect';b.disabled=true;
      if(!correct && !study.hasAttempt(prefix+step+':retry'))study.record({id:prefix+step+':retry',kind:'lesson',key,channel:'recall',correct:false,condition:'independent',selfReported:false});
      feedback.textContent=correct?line(row):'Zaman əlaqəsinə bir də bax və başqa variant seç.';
      if(correct){for(const choice of options.children)choice.disabled=true;feedback.append(action('Davam et','study-cta',()=>complete(false)));}
     });options.append(b);
    }
    work.append(options,feedback);return;
   }
   const translation=step===2,label=el('label','weekly-prompt',translation?row[4]:topic.own);
   label.htmlFor='weekly-answer';if(translation)label.lang='en';
   const input=el('textarea','study-input');input.id='weekly-answer';input.lang='az';input.rows=3;input.maxLength=550;input.placeholder='Azərbaycanca yaz…';
   function check(){
    const value=input.value.replace(/\s+/gu,' ').trim(),words=norm(value).split(' ');
    if(words.length<2||!words.some((w,i)=>topic.match.test(w)||topic.match.test([w,words[i+1]].join(' ')))){
     feedback.textContent='Həftənin formasını işlədərək tam cümlə yaz. '+topic.forms;
     const hint=el('details','weekly-meaning');
     hint.append(el('summary','','Nümunəyə bax'),el('p','weekly-model',line(translation?row:examples[0])));
     hint.addEventListener('toggle',()=>{if(hint.open&&!study.hasAttempt(prefix+step+':hint'))study.record({id:prefix+step+':hint',kind:'lesson',key,channel:'recall',correct:false,condition:'supported',selfReported:false});});
     feedback.append(hint);input.focus();return;
    }
    const model=line(translation?row:examples[0]),exact=translation&&norm(model)===norm(value);
    feedback.replaceChildren(el('strong','',exact?'Düzdür!':'Nümunə ilə müqayisə et'),el('p','weekly-model',model));
    if(!exact)feedback.append(el('p','study-note',translation?'Fikir və zaman əlaqəsi sənin tərcüməndə də eynidirsə, cavabını qəbul et.':'Birinci hərəkətlə əsas fikir arasındakı əlaqəni öz cümləndə yoxla.'));
    feedback.append(action(exact?'Davam et':'Cümləmi təsdiqləyirəm','study-cta',()=>complete(!exact,value)));
   }
   input.oninput=()=>feedback.replaceChildren();
   work.append(label,input,action('Yoxla','study-button',check),feedback);
  }
  render();
 }
 return {status,open};
}
root.SozWeeklyGrammar={mount,schedule,keys:topics.map(topic=>'weekly-'+topic.id)};
})(window);
