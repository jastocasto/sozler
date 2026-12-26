/* Everyday plans. Recognize two independently inflected clauses, then bind
   their participants. Never infer a translation from a lone suffix. */
(function(root){
'use strict';
if(root.SozEventReadings)return;
const grammar=root.ConjugationEngine||(typeof require==='function'&&require('./conjugation-engine.js'));
const azPeople=['mən','sən','o','biz','siz','onlar'];
const enPeople=['I','you','they','we','you','they'];
const poss=['mənim','sənin','onun','bizim','sizin','onların'];
const times=['vaxtım','vaxtın','vaxtı','vaxtımız','vaxtınız','vaxtları'];
const be=['am','are','are','are','are','are'];
const cap=(s,lang)=>s[0].toLocaleUpperCase(lang)+s.slice(1);
const join=(...parts)=>parts.filter(Boolean).join(' ');
const plain=s=>s.normalize('NFC').trim().replace(/[ \t]+/gu,' ').replaceAll('’',"'");
const fold=s=>root.SozReadingMatches.azKey(s);
const enKey=s=>s.toLowerCase().replace(/\b(i|we|you|they)'ll\b/gu,'$1 will')
 .replace(/\b(we|you|they)'re\b/gu,'$1 are').replace(/\bi'm\b/gu,'i am')
 .replace(/\bgrab (a cup of (?:coffee|tea))\b/gu,'have $1')
 .replace(/\bthere's\b/gu,'there is')
 .replace(/\b(can not|cannot)\b/gu,"can't").replace(/\bwill not\b/gu,"won't")
 .replace(/\bwould not\b/gu,"wouldn't").replace(/\bdo not\b/gu,"don't")
 .replace(/\b(i|you|we|they)'d have\b/gu,'$1 would have');
const profile=stem=>({stem,vowelStem:({get:'ged',et:'ed',qayıt:'qayıd'})[stem]});
const keys={az:fold,en:enKey};
const mark=(lang,s)=>keys[lang](s);
const modifiers=[
 ['bu gün','today'],['bu axşam','tonight'],['sabah','tomorrow'],['sabah səhər','tomorrow morning'],
 ['sabah axşam','tomorrow evening'],['axşam','this evening'],['səhər','in the morning'],
 ['məşqdən sonra','after practice'],['məşqdən əvvəl','before practice'],
 ['işdən sonra','after work'],['dərsdən sonra','after class'],['oyundan sonra','after the game'],
 ['indi','now'],['tez','early'],['dərhal','right away'],['əvvəlcədən','in advance'],['sonra','later'],
 ['daha tez','earlier'],['daha gec','later than usual'],['bir az sonra','in a bit'],['bir az tez','a little earlier'],['bir az gec','a little later']
];
const modifiersByLang={az:new Map(),en:new Map()};
for(const [az,en] of modifiers)for(const lang of ['az','en'])modifiersByLang[lang].set(mark(lang,lang==='az'?az:en),{az,en});
for(const [lang,alias,key] of [['en','immediately','right away'],['en','beforehand','in advance'],['az','srazu','dərhal']]){
 modifiersByLang[lang].set(alias,modifiersByLang[lang].get(mark(lang,key)));
}
// Prefer the full compound before removing any time expression. A modifier
// may also sit between a recipient and the verb (mənə əvvəlcədən xəbər ver).
function findClause(map,text,lang){
 const exact=map.get(text);
 if(exact)return {...exact};
 const tokens=text.split(' ');
 for(let size=Math.min(3,tokens.length-1);size>0;size--){
  for(let i=0;i+size<=tokens.length;i++){
   if(lang==='en'&&i!==0&&i+size!==tokens.length)continue;
   const mod=modifiersByLang[lang].get(tokens.slice(i,i+size).join(' '));
   if(!mod)continue;
   const rest=[...tokens.slice(0,i),...tokens.slice(i+size)].join(' ');
   const row=map.get(rest);
   if(row)return {...row,mod,at:i};
  }
 }
}
const links=['as soon as','when','before','after','until','if'];
const indexes={};
function put(map,key,row){
 if(!map.has(key))map.set(key,row);
}
// Generate the small independent vocabularies only for the requested
// direction. No cross product of all event and response pairs is stored.
function build(lang){
 const event=new Map(),main=new Map(),questions=new Map();
 // Forms recur for all destinations and recipients. Cache only while building.
 const forms=new Map();
 function inflect(stem,form,p=2,negative=false){
  const key=stem+' '+form+p+Number(negative);
  if(!forms.has(key))forms.set(key,grammar.make(profile(stem),form,p,negative));
  return forms.get(key);
 }
 function addEvent(row){
  const key=lang==='az'?fold(row.az):row.relation+' '+enKey(row.en);
  put(event,key,row);
  if(lang==='en'&&(row.p===4||row.owner===5))put(event,'polite:'+key,row);
  if(lang==='az'&&row.owner){
   const az=poss[row.owner-1]+' '+row.az;
   put(event,fold(az),{...row,az});
  }
  if(lang==='az'&&row.relation==='if'&&row.p===4&&!row.past){
   put(event,key.replace(/seniz$/u,'sez').replace(/saniz$/u,'saz'),row);
  }
 }
 function addMain(row){
  // Bilərsən is an ability in a statement and a request in a question.
  const table=lang==='az'&&row.question?questions:main;
  put(table,lang==='az'?fold(row.az):enKey(row.en),row);
  if(lang==='en'&&row.p===4)put(main,'polite:'+enKey(row.en),row);
 }
 // Only the final verb inflects. The object and its case stay intact.
 function condition(prefix,stem,person,predicate,options={}){
  const {subject=enPeople[person],past=false,negative=false,ability=false,owner=false,fixed=false}=options;
  const verb=ability?inflect('bil',past?'past_conditional':'conditional',person,negative):
   inflect(stem,past?'past_conditional':'conditional',person,negative);
  const az=join(prefix,ability&&inflect(stem,'converb_a'),verb);
  const row={az,en:join(subject,predicate),p:person,relation:'if',past,owner,fixed};
  addEvent(row);
  if(ability&&negative&&lang==='en')put(event,'if '+enKey(join(subject,"won't be able to",predicate.slice(6))),row);
 }
 function eventVerb(prefix,stem,verb,participle,aliases=[]){
  const expressions=lang==='en'?[verb,...aliases]:[verb];
  for(const phrase of expressions){
   for(const p of [0,1,3,4,5,2]){
    condition(prefix,stem,p,phrase);
    condition(prefix,stem,p,"don't "+phrase,{negative:true});
    condition(prefix,stem,p,"can't "+phrase,{negative:true,ability:true});
    condition(prefix,stem,p,'can '+phrase,{ability:true});
    if(participle&&phrase===verb)condition(prefix,stem,p,'had '+participle,{past:true});
   }
  }
  const before=inflect(stem,'imperative',1,true);
  const {A,I}=grammar.harmony(before);
  const markers=[
   ['when',inflect(stem,'when')],['as soon as',inflect(stem,'as_soon_as')],
   ['before',before+'zd'+A+'n əvvəl'],['after',inflect(stem,'when')+'n sonra'],
   ['before',before+'m'+I+'ş'],['until',inflect(stem,'until')]
  ];
  for(const [relation,suffix] of markers){
   const az=join(prefix,suffix);
   if(lang==='az')addEvent({az,en:verb,relation});
   else for(const p of [0,1,3,5])for(const phrase of expressions){
    addEvent({az,en:join(enPeople[p],phrase),p,relation});
   }
  }
 }
 eventVerb('evə','çat','get home','gotten home',['arrive home']);
 eventVerb('evə','gəl','come home','come home');
 eventVerb('evə','qayıt','get back home','gotten back home',['return home']);
 eventVerb('','çat','arrive','arrived',['get there']);
 eventVerb('','gəl','come','come');
 eventVerb('','çıx','leave','left',['head out']);
 eventVerb('','get','leave','left');
 eventVerb('evdən','çıx','leave home','left home');
 eventVerb('işdən','çıx','leave work','left work',['get off work']);
 eventVerb('','qayıt','get back','gotten back',['come back','return']);
 eventVerb('','gecik','run late','been late');
 eventVerb('tıxacda','qal','get stuck in traffic','gotten stuck in traffic');
 eventVerb('','oyan','wake up','woken up');
 eventVerb('','başla','start','started');
 eventVerb('avtobusu','qaçır','miss the bus','missed the bus');
 eventVerb('qatarı','qaçır','miss the train','missed the train');
 for(const [place,noun] of [['məşqə','practice'],['oyuna','the game'],['işə','work'],['görüşə','the meeting'],['dərsə','class']]){
  eventVerb(place,'gəl','come to '+noun,'come to '+noun,['make it to '+noun]);
  eventVerb(place,'çat','get to '+noun,'gotten to '+noun,['arrive at '+noun]);
  eventVerb(place,'get','go to '+noun,'gone to '+noun);
 }
 for(const p of [0,1,3,4,5,2]){
  const subject=enPeople[p];
  for(const [az,en] of [['',''],['məşqə',' for practice'],['oyuna',' for the game'],['işə',' for work'],['dərsə',' for class'],['görüşə',' for the meeting']]){
   for(const phrase of ['running late','late'])condition(az,'gecik',p,be[p]+' '+phrase+en);
  }
  condition('','gəl',p,"can't make it",{ability:true,negative:true});
  condition('','bil',p,'had known',{past:true});
  condition(times[p],'ol',2,'have time',{subject,owner:p+1});
  condition(times[p],'ol',2,"don't have time",{subject,owner:p+1,negative:true});
  condition(times[p],'ol',2,'had had time',{subject,owner:p+1,past:true});
  condition('boş','ol',p,be[p]+' free');
  condition('məşğul','ol',p,be[p]+' busy');
  condition('yolda','ol',p,be[p]+' on the road');
  condition('hazır','ol',p,be[p]+' ready');
  condition('','bil',p,"hadn't known",{negative:true,past:true});
  if(p===0||p===3){
   for(const subjectWord of ['','sənin'])addEvent({az:join(subjectWord,'gələcəyini',inflect('bil','past_conditional',p)),en:subject+' had known you were coming',relation:'if',p,past:true,listener:!subjectWord});
  }
  if(lang==='az')addEvent({az:times[p]+' varsa',en:subject+' have time',p:2,owner:p+1,relation:'if'});
 }
 for(const [az,stem,subject,en] of [
  ['yağış','yağ','it','rains'],['qar','yağ','it','snows'],['hava yaxşı','ol','the weather','is good'],
  ['hava pis','ol','the weather','is bad'],['məşq','ol','there','is practice'],
  ['plan','dəyiş','the plan','changes']
 ]){
  condition(az,stem,2,en,{subject,fixed:true});
 }
 condition('yağış','yağ',2,"doesn't rain",{subject:'it',fixed:true,negative:true});
 condition('məşq','ol',2,'is no practice',{subject:'there',fixed:true,negative:true});
 for(const [az,en] of [['məşq','practice'],['oyun','the game'],['iclas','the meeting'],['dərs','class']]){
  for(const [stem,verb] of [['bit','ends'],['başla','starts']]){
   for(const [relation,suffix] of [['when',inflect(stem,'when')],['as soon as',inflect(stem,'as_soon_as')],['after',inflect(stem,'when')+'n sonra'],['until',inflect(stem,'until')]])
    addEvent({az:az+' '+suffix,en:en+' '+verb,relation,fixed:true,p:2});
  }
 }
 function response(word,object,stem,verb,participle,target){
  for(const p of [0,1,3,4,5,2]){
   if(target!=null&&target%3===p%3)continue;
   const who=enPeople[p],base={word,p,target};
   function send(tense,en,negative=false,flags={}){
    const row={...base,az:join(object,inflect(stem,tense,p,negative)),en,...flags};
    addMain(row);
    if(lang==='az'&&tense==='future'&&!negative)addMain({...row,az:join(object,inflect(stem,'aorist',p))});
   }
   send('future',who+"'ll "+verb);
   send('future',who+" won't "+verb,true);
   // A proposed arrangement uses bilərik (we can), while bilirik
   // also describes a present ability. Both readings keep the same actor.
   const ability=join(object,inflect(stem,'converb_a'),inflect('bil','aorist',p));
   addMain({...base,az:ability,en:who+' can '+verb});
   if(lang==='az')send('ability_present',who+' can '+verb);
   if(lang==='az'&&p!==1&&p!==4)send('ability_present',who+" can't "+verb,true);
   send('ability_future',who+" won't be able to "+verb,true);
   if(participle){
    send('aorist_past',who+' would have '+participle,false,{past:true});
    send('aorist_past',who+" wouldn't have "+participle,true,{past:true});
   }
   if(p===3){
    send('imperative',"let's "+verb);
    send('imperative',"let's not "+verb,true);
    addMain({...base,az:ability,en:'can we '+verb,question:true});
   }
   if(p===1||p===4){
    send('aorist','will you '+verb,false,{question:true});
    send('imperative',verb,false,{command:true});
    send('imperative',"don't "+verb,true,{command:true});
    const modal=inflect(stem,'converb_a');
    for(const [kind,aux] of [['aorist','can'],['aorist','could'],['present','can']]){
     addMain({...base,az:join(object,modal,inflect('bil',kind,p)),en:aux+' you '+verb,question:true});
    }
   }
  }
 }
 for(const [p,dat,acc,en] of [[0,'mənə','məni','me'],[1,'sənə','səni','you'],[3,'bizə','bizi','us'],[4,'sizə','sizi','you'],[5,'onlara','onları','them'],[2,'ona','onu','them']]){
  for(const [stem,word] of [['et','zəng etmək'],['elə','zəng etmək']]){
   response(word,dat+' zəng',stem,'call '+en,'called '+en,p);
   for(const person of [0,1,3,4,5,2])if(p%3!==person%3)condition(dat+' zəng',stem,person,'call '+en);
  }
  for(const stem of ['ver','elə'])response('xəbər vermək',dat+' xəbər',stem,'let '+en+' know','let '+en+' know',p);
  response('yazmaq',dat+' mesaj','yaz','text '+en,'texted '+en,p);
  response('yazmaq',dat,'yaz','message '+en,'messaged '+en,p);
  response('gözləmək',acc,'gözlə','wait for '+en,'waited for '+en,p);
  response('demək',dat,'de','tell '+en,'told '+en,p);
  response('xatırlatmaq',dat,'xatırlat','remind '+en,'reminded '+en,p);
 }
 for(const args of [
  ['zəng etmək','zəng','et','call','called'],
  ['cavab vermək','cavab','ver','answer','answered'],['başlamaq','','başla','start','started'],
  ['görüşmək','','görüş','meet','met'],['danışmaq','','danış','talk','talked'],
  ['oynamaq','','oyna','play','played'],['gəlmək','','gəl','come','come'],
  ['getmək','parka','get','go to the park','gone to the park'],['getmək','evə','get','go home','gone home'],
  ['çatmaq','vaxtında','çat','make it on time','made it on time'],
  ['qaçırmaq','avtobusu','qaçır','miss the bus','missed the bus'],['qaçırmaq','qatarı','qaçır','miss the train','missed the train'],
  ['təxirə salmaq','məşqi təxirə','sal','postpone practice','postponed practice'],
  ['qalmaq','evdə','qal','stay home','stayed home'],
  ['içmək','bir fincan çay','iç','have a cup of tea','had a cup of tea'],
  ['içmək','bir fincan qəhvə','iç','have a cup of coffee','had a cup of coffee'],
  ['içmək','çay','iç','have tea','had tea'],
  ['içmək','qəhvə','iç','have coffee','had coffee'],
  ['qoymaq','çaydanı ocağa','qoy','put the kettle on','put the kettle on'],
  ['getmək','başqa yolla','get','take a different route','taken a different route'],
  ['göndərmək','məşqçiyə mesaj','göndər','send a message to the coach','sent a message to the coach'],
  ['göndərmək','komandaya mesaj','göndər','send a message to the team','sent a message to the team']
 ])response(...args);
 for(const [place,destination] of [['məşqə','practice'],['oyuna','the game'],['işə','work'],['görüşə','the meeting'],['dərsə','class']]){
  response('gəlmək',place,'gəl','come to '+destination,'come to '+destination);
  response('getmək',place,'get','go to '+destination,'gone to '+destination);
  response('gecikmək',place,'gecik','be late for '+destination,'been late for '+destination);
 }
 for(const [place,destination] of [['meydana','the field'],['zala','the gym'],['evə','home'],['işə','work']]){
  const to=destination==='home'?'home':'to '+destination;
  response('gəlmək','birbaşa '+place,'gəl','come straight '+to,'come straight '+to);
  response('getmək','birbaşa '+place,'get','go straight '+to,'gone straight '+to);
 }
 return {event,main,questions};
}

function englishSplit(body){
 const lead=/^(as soon as|when|before|after|until|if) ([^,]+), (.+)$/u.exec(body);
 if(lead)return {dependent:lead[1]+' '+lead[2],other:lead[3]};
 // Don't split 'meet after work if …' at the first time adjunct.
 const tail=/^(.+?),? (as soon as|when|until|if) (.+)$/u.exec(body)||/^(.+?),? (before|after) (.+)$/u.exec(body);
 if(tail)return {dependent:tail[2]+' '+tail[3],other:tail[1]};
 // Text messages often omit the comma after a short opening condition.
 if(links.some(marker=>body.startsWith(marker+' ')))return {implicit:true};
}
function azWording(item,fromEnglish){
 if(!item.mod)return item.az;
 const words=item.az.split(' ');
 words.splice(fromEnglish?0:item.at,0,item.mod.az);
 return words.join(' ');
}
function pair(body,lang,index,asking){
 const english=lang==='en';
 const split=english?englishSplit(body):null;
 if(english&&!split)return;
 const prefix=english?'':body.startsWith('eger ')?'eger ':'';
 const line=body.slice(prefix.length);
 const candidates=[];
 if(split?.dependent)candidates.push([split.dependent,split.other]);
 else{
  const tokens=line.split(' ');
  for(let i=1;i<tokens.length;i++){
   const part=tokens.slice(0,i).join(' ').replace(/,$/u,'');
   if(part.includes(','))break;
   candidates.push([part,tokens.slice(i).join(' ')]);
  }
 }
 for(let [left,right] of candidates){
  let explicit;
  if(!english){
   const first=left.split(' ')[0];
   const id=azPeople.findIndex(person=>fold(person)===first);
   if(id>=0){explicit=id;left=left.slice(first.length+1);}
  }
  const a=findClause(index.event,left,lang);
  if(!a||prefix&&a.relation!=='if')continue;
  let polite=false,tag=false;
  if(english){
   if(/^please,? /u.test(right)){polite=true;right=right.replace(/^please,? /u,'');}
   if(right.endsWith(' please')){polite=true;right=right.slice(0,-7);}
   right=right.replace(/^(can|could) you please /u,(_,aux)=>{polite=true;return aux+' you ';});
  }else{
   if(/^zehmet olmasa,? /u.test(right)){polite=true;right=right.replace(/^zehmet olmasa,? /u,'');}
   if(/,? olar$/u.test(right)){tag=true;right=right.replace(/,? olar$/u,'');}
  }
  let actor;
  if(!english){
   const first=right.split(' ')[0];
   const id=azPeople.findIndex(person=>fold(person)===first);
   if(id>=0){actor=id;right=right.slice(first.length+1);}
  }
  const b=(!english&&asking&&!tag&&findClause(index.questions,right,lang))||findClause(index.main,right,lang);
  if(!b||!!a.past!==!!b.past||actor!=null&&actor!==b.p)continue;
  if((polite||tag)&&!b.command&&!b.question)continue;
  if(explicit!=null&&(a.fixed||a.owner||a.p!=null&&a.p!==explicit))continue;
  if(a.listener&&b.target!==1)continue;
  if(english&&polite){
   // Use the same polite addressee in both clauses (geciksəniz … yazın).
   if(b.p===1){
    const plural=index.main.get('polite:'+enKey(b.en));
    if(!plural)continue;
    Object.assign(b,plural);
   }
   if(a.p===1||a.owner===2){
    const plural=index.event.get('polite:'+a.relation+' '+enKey(a.en));
    if(plural)Object.assign(a,plural);
    else if(a.relation!=='if')a.p=4;
    else continue;
   }
  }
  const person=explicit??a.p??b.p;
  // With an unmarked -anda clause the subject normally carries over.
  // Keep a contrastive subject when a different person does the action.
  const who=english?(a.relation!=='if'&&!a.fixed&&person!==b.p?person:null):explicit;
  const leftAz=join(prefix&&'əgər',who!=null&&azPeople[who],azWording(a,english));
  const rightAz=join(polite&&'zəhmət olmasa,',actor!=null&&azPeople[actor],azWording(b,english));
  let eventEn=a.p!=null||a.fixed?a.en:join(enPeople[person],a.en);
  if(a.mod)eventEn+=' '+a.mod.en;
  const action=polite&&b.question?b.en.replace(/^(can|could) you /u,'$1 you please '):join(polite&&'please',b.en);
  const mainEn=join(action,b.mod?.en);
  const az=leftAz+(a.relation==='if'?', ':' ')+rightAz+(tag?', olar':'');
  const en=(a.relation==='until'?mainEn+' until '+eventEn:a.relation+' '+eventEn+', '+mainEn)+(tag?', okay':'');
  return {word:b.word,az:cap(az,'az'),en:cap(en,'en'),question:tag||b.question};
 }
}
function read(text,lang){
 if(!text||text.length>240||!['az','en'].includes(lang)||/[\r\n;:“”«»"\x60@/]/u.test(text))return;
 const raw=plain(text),end=raw.match(/[.!?…]+$/u)?.[0]||'';
 const body=mark(lang,raw.slice(0,raw.length-end.length));
 if(!body.includes(' ')||/[!?…\.]/u.test(body)||body.split(' ').length>30)return;
 if(lang==='en'?!/(?:^| )(?:when|if|after|before|until|as soon as) /u.test(body):
  !/(?:s[ae](?:m|n|q|k|niz|z|lar|ler|ydi[a-z]*)?|[ae]nd[ae]|m[ae]mis|evvel|sonra|kimi|qeder)(?=,? )/u.test(body))return;
 const found=pair(body,lang,indexes[lang]??=build(lang),end.includes('?'));
 if(!found||end.includes('?')&&!found.question)return;
 const punctuation=found.question&&!end.includes('?')?'?':end;
 return {word:found.word,az:found.az+punctuation,en:found.en+punctuation,event:true};
}
// An unfamiliar second clause still belongs to the full-sentence model.
// Only retry it separately if the first pass lost the opening condition
// or changed a known sense. Never split a reported "I wonder if ..." here.
function conditionFrame(text,lang){
 if(text.length>360||/[\r\n;:“”«»"\x60@/]/u.test(text))return;
 const pair=/^([^,!?…\.]{3,108}),[ \t]+([^,!?…\.]+)([.!?…]*)$/u.exec(plain(text));
 if(!pair||pair[2].split(' ').length<2)return;
 const [,lead,action,end]=pair;
 const english=lang==='en';
 let left=mark(lang,lead);
 if(english?!left.startsWith('if '):!/(?:s[ae](?:m|n|q|k|niz|z|lar|ler)?)$/u.test(left))return;
 if(!english)left=left.replace(/^eger /u,'');
 const {event}=indexes[lang]??=build(lang);
 const a=findClause(event,left,lang);
 if(!a||a.relation!=='if'||a.past||a.listener)return;
 const subject=a.owner?a.owner-1:a.p;
 if(!a.fixed&&(subject===2||subject===5))return;
 // An ending on the main action also supplies the politeness of "you".
 const formal=english&&subject===1&&event.get('polite:if '+enKey(a.en));
 const en=join('If',a.en,a.mod?.en);
 const cues=[
  [/\b(practice|training)\b/u,/məşq/u],
  [/\b(traffic|jam)\b/u,/tıxac|trafik/u],
  [/\bclass\b/u,/dərs|sinif/u],
  [/\b(meeting|appointment)\b/u,/görüş|iclas|toplantı/u],
  [/\blate\b/u,/gecik/u],
  [/\bfree\b/u,/boş|vaxt|müsait|asudə/u],
  [/\btomorrow\b/u,/sabah/u],
  [/\b(morning|a\.m\.)\b/u,/səhər/u],
  [/\b(tonight|evening)\b/u,/axşam|gecə/u]
 ];
 const required=cues.filter(([enCue])=>enCue.test(en));
 let polite=false;
 return {
  input:cap(action,lang)+end,
  review(answer){
   const first=answer.split(',')[0].toLocaleLowerCase(english?'az':'en');
   if(!english&&!/^if\b/u.test(first))return null;
   if(english){
    polite=/s[əa](?:n[ıi]z|z)$|s[ıiuü]n[ıiuü]z/u.test(first);
    if(!/^əgər |s[əa](?:m|n|q|k|n[ıi]z|z|lar|lər)?$/u.test(first))return null;
   }else if(!a.fixed&&!first.startsWith('if '+enPeople[subject].toLowerCase()+' ')&&
     !first.startsWith("if "+enPeople[subject].toLowerCase()+"'"))return null;
   if(required.some(c=>!c[english?1:0].test(first)))return null;
   return answer;
  },
  render(candidate){
   if(!candidate||/[⟦⟧\n]/u.test(candidate))return;
   // Don't trade a missing condition for a lost quantity, link or whole action.
   if((action.match(/\d+/gu)||[]).some(n=>!candidate.includes(n)))return;
   if(!/\p{L}/u.test(candidate)||action.length>24&&candidate.length<action.length*0.38)return;
   const target=english?'az':'en';
   const tail=candidate.replace(/^[–—-]\s+/u,'').replace(/[.!?…]+$/u,'');
   if(!tail||/^(?:if |əgər )/iu.test(tail))return;
   const formalAction=/(?:siz|sizə|sizi)\b|(?:n[ıiuü]z|[ıiuü]n)(?:[m][ıiuü])?$/iu.test(tail);
   const informal=/(?:sən|səni|sənə)(?!\p{L})|(?:san|sən)(?:m[ıiuü])?$/iu.test(tail);
   const item=formal&&!informal&&(polite||formalAction)?{...a,...formal}:a;
   const start=english?cap(azWording(item,true),'az'):en;
   // Keep proper names, first-person I and acronyms intact.
   const lower=tail.replace(/^\p{Lu}(?=\p{Ll})/u,c=>/^\p{Lu}/u.test(action)&&!/^I\b/u.test(action)?c:c.toLocaleLowerCase(target));
   return start+', '+lower+(end||candidate.match(/[.!?…]+$/u)?.[0]||'');
  }
 };
}
root.SozEventReadings={read,conditionFrame};
})(globalThis);
