/* A row is a single reading. Slots joined with + occur together. */
(function (root) {
 'use strict';
 const forms = {
  acc: ['Kimi? Nəyi?', '-ı/-i/-u/-ü', 'Təsirlik hal', 'Definite direct object. Use səni and kitabı after a consonant. Add n after a vowel, as in qapını. An indefinite object can be bare, as in kitab oxumaq.'],
  dat: ['Kimə? Nəyə? Haraya?', '-a/-ə', 'Yönlük hal', 'Recipient, target or destination. Compare sənə and evə with qapıya, which adds y after a vowel.'],
  abl: ['Kimdən? Nədən? Haradan?', '-dan/-dən', 'Çıxışlıq hal', 'Forms such as səndən, işdən and Bakıdan mark a source, reason or point of comparison.'],
  loc: ['Kimdə? Nədə? Harada?', '-da/-də', 'Yerlik hal', 'Forms such as məndə, evdə and Bakıda show who holds something or where something happens.'],
  with: ['Kimlə? Nə ilə?', 'ilə · -la/-lə', 'İlə qoşması', 'With a person or thing. With sən, use sənin + lə → səninlə. With nouns, compare dostumla and Leyla ilə.'],
  owner: ['Kimin? Nəyin?', '-ın/-in/-un/-ün', 'Yiyəlik hal + mənsubiyyət', 'The next noun agrees with its possessor, as in mənim başım and sənin xoşun. Most vowel-final nouns add n, as in ananın. The possessor can be left implicit.'],
  about: ['Kim haqqında? Nə haqqında?', 'haqqında', 'Mövzu', 'Use kitab haqqında or sənin haqqında to name a topic. Barədə can also introduce a topic.'],
  for: ['Kimin üçün? Nə üçün?', 'üçün', 'Üçün qoşması', 'Sənin üçün means “for you” and ailəm üçün means “for my family.”'],
  because: ['Nəyə görə?', '-a/-ə görə', 'Səbəb', 'Köməyinə görə means “for your help” and gecikdiyimə görə means “because I was late.”'],
  after: ['Kimin arxasınca?', 'arxasınca', 'Yiyəlik hal + arxasınca', 'Onun arxasınca means “after them” or “in pursuit of them.”'],
  clause: ['Hansı fikri?', 'ki + cümlə', 'Tamamlıq budaq cümləsi', 'Ki introduces what is thought or supposed, as in Elə bildim ki, getmisən.'],
  bare: ['Kim? Nə?', 'şəkilçisiz', 'Şəkilçisiz xəbər tamamlayıcısı', 'In O, müəllim oldu (“She became a teacher”), the noun müəllim takes no case suffix.'],
  intr: ['Təsirlik tamamlığı almır', '', 'Təsirsiz işlənmə', 'This reading has no direct object. A place, source, partner or another complement can still occur.'],
  none: ['Tamamlıq lazım deyil', '', 'Tamamlıqsız işlənmə', 'This reading can stand on its own. A time or place can still be added.'],
  passive: ['Kim? Nə?', 'şəkilçisiz mübtəda', 'Məchul növ', 'In Məktub göndərildi (“The letter was sent”), the affected thing is the subject. Other complements can accompany particular meanings.'],
  change: ['Kim? Nə?', 'şəkilçisiz mübtəda', 'Vəziyyət dəyişikliyi', 'In Hava soyudu (“The weather got colder”), the thing that changes is the subject. This reading needs no direct object.'],
  cause: ['Kimi? Nəyi?', '-ı/-i/-u/-ü', 'Təsirlik hal', 'Use the accusative for the definite person or thing made to change or affected by the action. A specific verb may also allow a person carrying out the action in the dative.']
 };
 const data=root.SozVerbCaseData;
 const homonyms=new Set(data.homonyms);
 const profiles=new Map();
 for(const [pattern,words] of Object.entries(data.groups))
  for(const word of words.split('|'))profiles.set(word,pattern);
 function forWord(node) {
  if(!node || node.pos!=='verb'&&!homonyms.has(node.w))return null;
  const word=node.w,examples=Object.hasOwn(data.examples,word)?data.examples[word]:[],types=profiles.get(word)?.split('/')||[];
  const frames=[...new Set([...examples.filter(row=>row[2]).map(row=>row[0]),...types,...examples.map(row=>row[0])])];
  return {word,examples,frames,verbalReading:node.pos!=='verb',spellingSource:node.verbEvidence?.source};
 }
 function label(slot) {
  const [question,suffix]=forms[slot];
  return suffix?question+' '+suffix:question;
 }
 function cue(entry) {
  return (entry.verbalReading?'Fel kimi · ':'')+firstCue(entry);
 }
 function firstCue(entry) {
  if(!entry.frames.length)return 'Tamamlıq hələ yoxlanmayıb';
  const first=entry.frames[0].split('+').map(slot=>forms[slot][1]||forms[slot][0]);
  if(entry.frames[0]==='with')return 'Kimlə? Nə ilə? · ilə';
  if(entry.frames[0].includes('+'))return first.join(' + ')+(entry.frames.length>1?' · ⋯':'');
  return label(entry.frames[0])+(entry.frames.length>1?' · ⋯':'');
 }
 function append(parent,tag,content,lang) {
  const el=document.createElement(tag);
  el.textContent=content;
  if(lang)el.lang=lang;
  parent.append(el);
  return el;
 }
 function source(parent,ref) {
  if(!ref)return;
  const match=/^([1-4]):(\d+)$/.exec(ref);
  const citation=data.citations[ref];
  if(citation){
   const a=append(parent,'a',citation[0]);a.href=citation[1];a.target='_blank';a.rel='noopener noreferrer';return;
  }
  if(!match&&!/^b\d+$/.test(ref))return;
  const a=append(parent,'a',match?'İzahlı lüğət · '+match[1]+', s. '+match[2]:'BivalTyp · '+ref.slice(1));
  a.href=match?'https://www.urmu.eu/Azerbaycan_dilinin_izahli_lugeti_'+match[1]+'.pdf#page='+match[2]:'https://bivaltyp.info/languages/descriptions/Azerbaijani.html';
  a.target='_blank';a.rel='noopener noreferrer';
 }
 function sentence(parent,text,spans=[]) {
  const p=append(parent,'p','','az');
  let at=0;
  for(const [start,length] of spans){
   p.append(text.slice(at,start));
   append(p,'b',text.slice(start,start+length)).className='case-suffix';
   at=start+length;
  }
  p.append(text.slice(at));
 }
 function render(parent,entry) {
  const section=append(parent,'section','');section.className='verb-patterns';
  append(section,'h3',entry.verbalReading?'Fel kimi hansı halla işlənir?':'Hansı halla işlənir?', 'az');
  if(!entry.frames.length){
   append(section,'p','Bu felin tamamlığı hələ yoxlanmayıb.','az');
   append(section,'small','The complement pattern for this verb has yet to be verified.','en');
   if(entry.spellingSource?.startsWith('https://')){
    const link=append(section,'a','Lüğətdə yazılışı');link.href=entry.spellingSource;link.target='_blank';link.rel='noopener noreferrer';
   }
   return;
  }
  const drills=root.SozFormPractice?.items.filter(item=>item.verb===entry.word)||[];
  if(drills.length){
   const play=append(section,'a','Formanı seç · bu fellə məşq et','az');
   play.className='verb-game-link';
   play.href='#study/forms/'+encodeURIComponent(entry.word);
  }
  if(root.SozCaseSentences?.verbs.includes(entry.word)){
   const change=append(section,'a','Cümləni dəyiş','az');
   change.className='verb-game-link';
   change.href='#study/forms/change/'+encodeURIComponent(entry.word);
  }
  for(const frame of entry.frames){
   const line=append(section,'div','');line.className='verb-pattern';
   const slots=frame.split('+');
   const matching=entry.examples.filter(row=>row[0]===frame);
   const observed=matching.length&&matching.every(row=>!row[2]);
   append(line,'strong',(observed?'Lüğətdəki nümunədə · ':'')+slots.map(label).join(' + '),'az');
   if(!matching.length && slots.every(slot=>['acc','dat','abl','loc','with','about','for','cause'].includes(slot))){
    const complement={acc:'…-ı/-i/-u/-ü',cause:'…-ı/-i/-u/-ü',dat:'…-a/-ə',abl:'…-dan/-dən',loc:'…-da/-də',with:'… ilə',about:'… haqqında',for:'… üçün'};
    append(line,'p',slots.map(slot=>complement[slot]).join(' ')+' '+entry.word,'az');
   }
   const sample=drills.find(item=>item.slot===frame);
   if(sample&&!matching.some(row=>row[1]===sample.az)){
    const pair=append(line,'div','');pair.className='verb-pattern-example';
    append(pair,'p',sample.az,'az');
    append(pair,'small',sample.en,'en');
   }
   for(const [,az,en,ref,spans] of matching){
    const example=append(line,'div','');example.className='verb-pattern-example';
    sentence(example,az,spans);
    if(en)append(example,'small',en,'en');
    source(example,ref);
   }
   for(const slot of slots){
    const [, ,name,note]=forms[slot];
    append(line,'small',name+' · '+note).className='verb-case-note';
   }
  }
 }
 function showPanel(panel,node) {
  if(!panel||panel.dataset.word===(node?.w||''))return;
  panel.dataset.word=node?.w||'';panel.open=false;
  const entry=forWord(node);panel.hidden=!entry;
  const body=panel.querySelector('div');body.replaceChildren();
  if(entry){
   panel.querySelector('summary').textContent='Felin işlənməsi · '+cue(entry);
   render(body,entry);
  }
 }
 root.SozVerbCases={forWord,cue,render,showPanel,slotName:slot=>forms[slot][2],question:slot=>forms[slot][0]};
})(globalThis);
