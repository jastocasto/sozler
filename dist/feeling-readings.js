// The object of worry is not necessarily the person feeling it. Keep
// the postposition, case and verb together until both roles are known.
(function(root){
'use strict';
if(root.SozFeelingReadings)return;
const {azKey}=root.SozReadingMatches;
const {make}=root.ConjugationEngine||(typeof require==='function'&&require('./conjugation-engine.js'));
const {declension}=root.SozMorphology||(typeof require==='function'&&require('./morphology.js'));
const join=(...x)=>x.filter(Boolean).join(' ');
const cap=(s,l)=>s[0].toLocaleUpperCase(l)+s.slice(1);
const pronouns=[
 ['mən','I','me','məni','mənə','məndən','mənim'],
 ['sən','you','you','səni','sənə','səndən','sənin'],
 ['o','they','them','onu','ona','ondan','onun'],
 ['biz','we','us','bizi','bizə','bizdən','bizim'],
 ['siz','you','you','sizi','sizə','sizdən','sizin'],
 ['onlar','they','them','onları','onlara','onlardan','onlar']
].map(([az,en,obj,acc,dat,abl,forAz],p)=>({az,en,obj,acc,dat,abl,forAz,p,pronoun:true}));
const actors=new Map(),objects=new Map(),targets=new Map(),azSubjects=new Map();
function add(actor){
 actors.set(actor.en.toLowerCase(),actor);
 objects.set(actor.obj,actor);
 azSubjects.set(azKey(actor.az),actor);
 for(const [type,value] of [['direct',actor.acc],['fear',actor.abl],
  ['about',actor.forAz+' üçün'],['about',actor.dat+' görə'],['about',actor.abl+' ötrü']]){
  targets.set(azKey(value),{actor,type,value});
 }
}
pronouns.forEach(add);
actors.set('you',pronouns[1]);objects.set('you',pronouns[1]);
for(const [en,obj] of [['he','him'],['she','her']]){
 actors.set(en,{...pronouns[2],en,obj});objects.set(obj,pronouns[2]);
}
function noun(az,en,p=2,owner=0){
 const proper=az!==az.toLocaleLowerCase('az');
 const cases=declension(az,/[qk]$/u.test(az)?'soft':'')[owner].rows;
 const form=id=>{
  const c=cases.find(row=>row.id===id).singular;
  return proper?cap(c,'az'):c;
 };
 add({az:form('nom'),en,obj:en.toLowerCase(),acc:form('acc'),dat:form('dat'),abl:form('abl'),forAz:form('nom'),p});
}
// Use the same possessive and case endings as the noun tables in Kainat.
for(const name of ['Leyla','Aysel','Nigar','Murad','Rauf','Kamran','Elvin','Aydın','Əli','Zəhra','Ayan'])noun(name,name);
for(const [az,en,p] of [
 ['ana','mother'],['ata','father'],['qardaş','brother'],['bacı','sister'],['dost','friend'],
 ['dostlar','friends',5],['uşaq','child'],['uşaqlar','children',5],['oğul','son'],['qız','daughter'],
 ['ailə','family'],['qonşular','neighbors',5],['valideynlər','parents',5],['komanda yoldaşlar','teammates',5],['komanda yoldaş','teammate']
]){
 for(const [owner,poss] of [[1,'my'],[2,'your'],[4,'our'],[3,'their']]){
  const prefix=owner===3?'onun ':'';
  if(owner===3&&az==='oğul')continue;
  if(az==='oğul')noun(['','oğlum','oğlun','','oğlumuz'][owner],poss+' son');
  else noun(prefix+az,poss+' '+en,p,owner);
  if(owner===3){
   const person=actors.get('their '+en);
   noun('onların '+az,'their '+en,p,owner);
   for(const det of ['his','her']){
    actors.set(det+' '+en,person);objects.set(det+' '+en,person);
   }
  }
 }
}
for(const args of [
 ['uşaqlar','the children',5],['həkimlər','the doctors',5],['qonşular','the neighbors',5],['uşaq','the child'],['müəllim','the teacher'],['həkim','the doctor'],
 ['komanda','the team'],['it','the dog'],['itlər','dogs',5],['pişik','the cat'],['qaranlıq','the dark'],
 ['hamı','everyone'],['bu xəbər','this news'],['zəng','the call'],
 ['telefon zəng','the phone call',2,3],['gecə gələn zəng','the late-night call'],
 ['səs','the noise'],['bu səs','this noise'],['nəticə','the result'],['nəticələr','the results',5],['fırtına','the storm'],['imtahan','the exam']
])noun(...args);
add({az:'bu',en:'this',obj:'this',acc:'bunu',dat:'buna',abl:'bundan',forAz:'bu',p:2});
for(const [alias,canonical] of [['my mom','my mother'],['my dad','my father'],['the kids','the children'],['my kids','my children']]){
 actors.set(alias,actors.get(canonical));objects.set(alias,objects.get(canonical));
}
const words={about:'narahat olmaq',direct:'narahat etmək',fear:'qorxmaq',scare:'qorxutmaq',shift:'növbə'};
const verb=(stem,tense,p,neg)=>make({stem,vowelStem:({et:'ed',qorxut:'qorxud'})[stem]||stem},tense,p,neg);
const schedule=[['səhər','morning'],['gündüz','day'],['axşam','evening'],['gecə','night']];
const times=[['dünən axşam','last night'],['bu gün','today'],['dünən','yesterday'],['sabah','tomorrow'],['bu həftə','this week'],
 ['keçən həftə','last week'],['gələn həftə','next week'],['bu axşam','this evening'],['bu gecə','tonight'],
 ['hər gün','every day'],['hər həftə','every week'],
 ['oyundan sonra','after the game'],['oyundan əvvəl','before the game'],['məşqdən sonra','after practice'],
 ['işdən sonra','after work'],['bu səhər','this morning']];
function state(base,p,tense,neg){
 if(tense==='future')return join(base,verb('ol',tense,p,neg));
 if(tense==='past')return join(base,(neg?'deyil':'i')+['dim','din','di','dik','diniz','dilər'][p]);
 if(neg)return join(base,'deyil'+['əm','sən','','ik','siniz','lər'][p]);
 return base+(/[ə]$/u.test(base)?['yəm','sən','dir','yik','siniz','dirlər']:['am','san','dır','ıq','sınız','dırlar'])[p];
}
const forms=new Map();
function indexForms(){
 for(let p=0;p<6;p++)for(const neg of [false,true]){
  for(const tense of ['present','past','future','past_continuous','imperative']){
   if(tense==='imperative'&&p!==1&&p!==4)continue;
   const put=(az,type,extra={})=>forms.set(azKey(az),{az,p,neg,tense,type,...extra});
   for(const [type,prefix,stem] of [['about','narahat','ol'],['about','nigaran','qal'],['about','nigaran','ol'],['direct','narahat','et'],
    ['direct','narahat','elə'],['fear','','qorx'],['scare','','qorxut']]){
    put(join(prefix,verb(stem,tense,p,neg)),type,{word:prefix==='nigaran'?(stem==='ol'?'nigaran':'nigaran qalmaq'):words[type]});
   }
   if(tense==='imperative')continue;
   const want=verb('istə',tense,p,neg);
   for(const [type,inf] of [['direct','narahat etmək'],['direct','narahat eləmək'],['scare','qorxutmaq']])
    put(join(inf,want),type,{want:true});
   for(const [part,shift] of schedule){
    const base=part+' növbəsində';
    put(join(base,verb('işlə',tense,p,neg)),'shift',{shift,work:true});
    if(!neg&&(tense==='present'||tense==='past')){
     const t=tense==='present'?'necessity':'past_necessity';
     put(join(base,verb('işlə',t,p,false)),'shift',{shift,work:true,must:true});
    }
    if(tense!=='past_continuous')put(state(base,p,tense,neg),'shift',{shift});
   }
   if(tense==='past_continuous')continue;
   for(const name of ['nigaran','narahat']){
    const word=name==='nigaran'?'nigaran':words.about;
    put(state(name,p,tense,neg),'about',{word});
    if(!neg&&p===2&&tense==='present')put(name,'about',{word});
   }
  }
 }
}
function english(v,actor,object,q,adv,when){
 const {type,tense,neg,shift,want}=v;
 const past=tense.startsWith('past'),future=tense==='future';
 const third=actor.p===2&&actor.en!=='they',many=!third&&actor.p!==0;
 const subj=actor.en,obj=object?.pronoun?object.obj:object?.en;
 const tail=shift?'the '+shift+' shift':obj;
 const feel=type==='about'||type==='fear';
 const predicate=type==='about'?'worried':type==='fear'?'afraid':'on';
 const prep=!obj?'':type==='about'?'about':type==='fear'?'of':'';
 const act=type==='direct'?'bother':type==='scare'?'scare':'work';
 if(tense==='imperative'){
  if(shift||!neg||adv&&adv!=='very')return;
  return join("don't",feel?type==='about'?'worry':'be afraid':act,adv&&'too much',prep,tail,when);
 }
 let aux,rest;
 if(feel||shift&&!v.work){
  aux=future?'will':past?many?'were':'was':many?'are':third?'is':'am';
  rest=join(future&&'be',future&&adv,predicate,prep);
  if(future)adv='';
 }else{
  const base=want?'want':v.must?'have':act;
  const progressive=tense==='past_continuous'&&!want;
  aux=future?'will':progressive?many?'were':'was':q||neg?past?'did':third?'does':'do':'';
  const inflected=v.must?(aux?'have':past?'had':third?'has':'have'):progressive?base.replace(/e$/u,'')+'ing':aux?base:
   past?base+(base.endsWith('e')?'d':'ed'):third?base+'s':base;
  rest=join(inflected,(want||v.must)&&'to',(want||v.must)&&act);
 }
 return join(q?aux:subj,q?subj:aux,neg&&'not',adv,rest,tail,when);
}
function pullTime(s,lang){
 for(const [az,en] of times){
  const part=lang==='az'?azKey(az):en;
  if(s===part||s.startsWith(part+' '))return [s.slice(part.length+1),{az,en,first:true}];
  if(s.endsWith(' '+part))return [s.slice(0,-part.length-1),{az,en}];
 }
 return [s];
}
function fromAz(s,q){
 if(!forms.size)indexForms();
 let why='',please='';
 if(s.startsWith('niye ')||s.startsWith('ne ucun ')){
  why=s.startsWith('niye ')?'niyə':'nə üçün';s=s.slice(why.length+1);q=true;
 }
 const polite=/^(xahis edirem|zehmet olmasa)(,?) /u.exec(s);
 if(polite){please=(polite[1]==='xahis edirem'?'xahiş edirəm':'zəhmət olmasa')+polite[2];s=s.slice(polite[0].length);}
 const particle=/(?:mi|mu)$/u.test(s);
 if(particle){q=true;s=s.slice(0,-2);}
 const pieces=s.split(' ');
 let v;
 for(let n=Math.min(pieces.length,4);n>0;n--){
  v=forms.get(pieces.slice(-n).join(' '));
  if(v){pieces.splice(-n);break;}
 }
 if(!v||v.tense==='imperative'&&(q||!v.neg)||please&&v.tense!=='imperative')return;
 const degree=pieces.at(-1)==='cox'&&['about','fear'].includes(v.type);
 if(degree)pieces.pop();
 const again=pieces.at(-1)==='yene'&&v.type==='shift';
 if(again)pieces.pop();
 let [left,when]=pullTime(pieces.join(' '),'az');
 let ending=v.az;
 if(particle){
  const vowels=ending.match(/[aəeıioöuü]/gu);
  const i='ıiiıiuüuü'['aəeıioöuü'.indexOf(vowels.at(-1))];
  ending+='m'+i;
 }
 const kind=v.type==='scare'?'direct':v.type;
 let target;
 if(kind!=='shift'){
  for(let i=0;i<left.length;i++){
   if(i&&left[i-1]!==' ')continue;
   const item=targets.get(left.slice(i));
   if(item?.type===kind){target=item;left=left.slice(0,Math.max(0,i-1));break;}
  }
  if(!target&&(!['about','fear'].includes(kind)||v.az==='narahat'||v.az==='nigaran'))return;
 }
 const always=/(?:^| )hemise$/u.test(left);
 if(always)left=left.replace(/(?:^| )hemise$/u,'');
 const actor=left?azSubjects.get(left):pronouns[v.p];
 if(!actor||actor.p!==v.p&&!(actor.p===5&&v.p===2)||v.tense==='imperative'&&left)return;
 if(when&&(when.en==='tomorrow'&&v.tense.startsWith('past')||when.en==='yesterday'&&v.tense==='future'))return;
 const adv=join(always&&'always',degree&&'very');
 const en=english(v,actor,target?.actor,q,adv,join(again&&'again',when?.en));
 if(!en)return;
 return {word:v.word||words[kind],actor,target:target?.actor,az:join(please,why,when?.first&&when.az,left&&actor.az,when&&!when.first&&when.az,
  always&&'həmişə',target?.value,degree&&'çox',again&&'yenə',ending),en:join(please&&'please',why&&'why',en),q};
}
// Expand grammatical contractions only. A bare "worried" with an object
// is transitive. "Was worried about" and "did worry about" are not.
function expand(s){
 return s.replace(/\bwon't\b/gu,'will not').replace(/\b(are|is|was|were|do|does|did)n't\b/gu,'$1 not')
  .replace(/\bi'm\b/gu,'i am').replace(/\b(we|they|you)'re\b/gu,'$1 are')
  .replace(/\b(he|she|who|what)'s\b/gu,'$1 is').replace(/\b(i|he|she|we|they|you)'ll\b/gu,'$1 will');
}
function fromEn(s,q){
 const [line,when]=pullTime(s,'en');
 s=line;
 const why=s.startsWith('why ');
 if(why)s=s.slice(4);
 const please=s.startsWith('please ')||s.startsWith('please, ');
 if(please)s=s.replace(/^please,? /u,'');
 const command=!why&&/^do not (?:worry|bother|disturb|scare|frighten|be afraid)\b/u.test(s);
 if(please&&!command)return;
 const auxiliary=/^(am|are|is|was|were|do|does|did|will) (not )?/u;
 let aux=auxiliary.exec(s);
 const inverted=!!aux&&!command;
 if(inverted)q=true;
 if(why&&!inverted||command&&q||command&&when)return;
 if(aux)s=s.slice(aux[0].length);
 let subject=command?pronouns[please?4:1]:null;
 if(!subject){
  for(let i=s.lastIndexOf(' ');i>0;i=s.lastIndexOf(' ',i-1)){
   subject=actors.get(s.slice(0,i));
   if(subject){s=s.slice(i+1);break;}
  }
  if(!subject)return;
  if(!aux){aux=auxiliary.exec(s);if(aux)s=s.slice(aux[0].length);}
 }
 if(aux?.[2]&&s.startsWith('not '))return;
 const neg=!!aux?.[2]||s.startsWith('not ');
 if(s.startsWith('not '))s=s.slice(4);
 const always=s.startsWith('always ');
 if(always)s=s.slice(7);
 const a=aux?.[1],future=a==='will',be=['am','is','are','was','were'].includes(a)||future&&s.startsWith('be ');
 if(future&&be)s=s.slice(3);
 const p=subject.p;
 const degree=/^(?:really|very|so) (?:worried|concerned|afraid|scared of)/u.test(s);
 if(degree)s=s.slice(s.indexOf(' ')+1);
 const again=s.endsWith(' again');
 if(again)s=s.slice(0,-6);
 const must=/^(?:have|has|had|need|needs|needed) to work /u.exec(s);
 if(must){
  if(aux||command||neg)return;
  s='work '+s.slice(must[0].length);
 }
 const want=/^wants? to (?:bother|disturb|scare|frighten) /u.test(s);
 if(want)s=s.replace(/^wants? to /u,'');
 const m=/^(worried about|concerned about|worry about|worries about|afraid of|scared of|be afraid of|worried|concerned|afraid|worry|worries|bother(?:s|ed|ing)?|disturb(?:s|ed|ing)?|scar(?:e[sd]?|ing)|frighten(?:s|ed|ing)?|on|work(?:s|ed|ing)?)(?: (.+))?$/u.exec(s);
 if(!m)return;
 const [,form,tail]=m;
 let tense=command?'imperative':future?'future':/^(?:did|was|were)$/u.test(a)||!a&&/ed$/u.test(form)?'past':'present';
 if(must)tense=/^(?:had|needed)/u.test(must[0])?'past_necessity':'necessity';
 if(/ing$/u.test(form)&&tense==='past')tense='past_continuous';
 const type=/^(?:on|work)/u.test(form)?'shift':/afraid|scared of/u.test(form)?'fear':
  /about|concerned/u.test(form)||!tail&&/^worr/u.test(form)?'about':/^(?:scar|fright)/u.test(form)?'scare':'direct';
 const stative=type==='about'&&/^(?:worried|concerned)/u.test(form)||type==='fear'||form==='on';
 if(degree&&(!stative||command)||again&&type!=='shift')return;
 if(!command&&be!==(stative||/ing$/u.test(form))||!tail&&!(stative||command&&type==='about'))return;
 if(when&&(when.en==='tomorrow'&&tense.startsWith('past')||when.en==='yesterday'&&future))return;
 if(stative&&tail&&type!=='shift'&&!/ (?:of|about)$/u.test(form))return;
 const target=objects.get(tail);
 const part=type==='shift'&&schedule.find(([,en])=>tail==='the '+en+' shift');
 if(type==='shift'?!part:tail&&!target)return;
 if(!tail&&type==='fear'&&form.endsWith(' of')||!tail&&form.endsWith(' about'))return;
 const azObj=part?part[0]+' növbəsində':!target?'':type==='about'?target.forAz+' üçün':type==='fear'?target.abl:target.acc;
 let predicate;
 if(stative&&type==='about')predicate=state('narahat',p,tense,neg);
 else if(form==='on')predicate=state(azObj,p,tense,neg);
 else if(want)predicate=join(type==='scare'?'qorxutmaq':'narahat etmək',verb('istə',tense,p,neg));
 else{
  const stem={about:'ol',direct:'et',fear:'qorx',scare:'qorxut',shift:'işlə'}[type];
  predicate=join((type==='about'||type==='direct')&&'narahat',verb(stem,tense,p,neg));
 }
 const actor=subject.pronoun?p===2?'o,':p===5?'onlar':'':subject.az;
 const az=join(please&&'zəhmət olmasa,',why&&'niyə',when?.az,actor,always&&'həmişə',again&&'yenə',form!=='on'&&azObj,degree&&'çox',predicate);
 return {az,word:words[type],q};
}
function questions(s,lang){
 const isAz=lang==='az';
 const match=(az,en)=>isAz?s===azKey(az):s===en;
 if(isAz?s.includes('novbe'):/\b(?:shift|duty)\b/u.test(s)){
  for(const [mine,my] of [['növbəm','my'],['növbən','your'],['növbəmiz','our'],['növbəniz','your'],['növbə','the']]){
   for(const [verb,aux,action] of [['bitir','does','end'],['başlayır','does','start'],['bitəcək','will','end'],['başlayacaq','will','start']]){
    const az=join(mine,'nə vaxt',verb),en=join('when',aux,my,'shift',action);
    if(match(az,en))return {az,en,word:'növbə',q:true};
   }
  }
  const [body,when]=pullTime(s,lang);
  if(body===(isAz?'kim novbededir':'who is on duty'))
   return {az:join(when?.az,'kim növbədədir'),en:join('who is on duty',when?.en),word:'növbə',q:true};
  return;
 }
 if(!(isAz?/ ne |^ne(?: |den )/u:/^what /u).test(s))return;
 const [question,when]=pullTime(s,lang);
 const hit=(isAz?/^(.+) ne (qorxutdu|qorxudur)$/u:/^what (scared|frightened|scares|frightens) (.+)$/u).exec(question);
 if(hit){
  const obj=isAz?targets.get(hit[1]):null;
  const actor=isAz?(obj?.type==='direct'&&obj.actor):objects.get(hit[2]);
  if(!actor)return;
  const past=isAz?hit[2]==='qorxutdu':hit[1].endsWith('ed');
  return {az:join(when?.az,actor.acc,'nə',past?'qorxutdu':'qorxudur'),en:join('what',past?'scared':'scares',
   actor.pronoun?actor.obj:actor.en,when?.en),word:words.scare,q:true};
 }
 for(const [p,actor] of pronouns.entries()){
  if(!isAz&&p===2)continue;
  const az=actor.acc+' nə narahat edir',en='what is bothering '+actor.obj;
  if(match(az,en))return {az,en,word:words.direct,q:true};
  const aux=p?'are':'am';
  const left='nədən '+state('narahat',p,'present',false),right=join('what',aux,actor.en.toLowerCase(),'worried about');
  if(match(left,right))return {az:left,en:join('what',aux,actor.en,'worried about'),word:words.about,q:true};
 }
}
// A time clause can be translated independently of its main clause.
// Keep the owner of the event separate from the subject of the action.
const transitions=[];
for(const [noun,meaning] of [['növbə','shift'],['dərs','class'],['məşq','practice'],['oyun','game'],
 ['iclas','meeting'],['imtahan','exam'],['konsert','concert'],['fasilə','break']]){
 const forms=declension(noun);
 for(const [p,owner] of [[0,'the'],[1,'my'],[2,'your'],[4,'our']]){
  for(const [ending,action] of [['bitən kimi','ends'],['başlayan kimi','starts']]){
   const az=join(forms[p].rows[0].singular,ending);
   transitions.push({az,key:azKey(az),en:join('as soon as',owner,meaning,action),word:noun});
  }
 }
}
function timeClause(text,lang){
 if(text.length>300||/[?!\n;@#“”«»"/]|[.]\s+\S/u.test(text))return;
 const az=lang==='az';
 const key=az?azKey(text):text.toLowerCase();
 if(az?!/ kimi,? /u.test(key):!key.includes('as soon as '))return;
 for(const event of transitions){
  const head=az?event.key:event.en;
  const first=key.startsWith(head+' ')||key.startsWith(head+', ');
  const last=!az&&key.replace(/\.$/u,'').endsWith(' '+head);
  if(!first&&!last)continue;
  const end=text.endsWith('.')?'.':'';
  const rest=az?text.split(/ kimi,? /iu).slice(1):[];
  if(az&&rest.length!==1)return;
  const input=az?rest[0]:first?text.slice(head.length).replace(/^,?\s+/u,''):text.slice(0,-head.length-end.length-1)+end;
  if(!/^\p{L}/u.test(input)||input.split(/\s+/u).length<2||input.includes(','))return;
  const render=output=>{
   const answer=output.trim().replace(/[.!]+$/u,'');
   if(az)return answer+' '+event.en+end;
   const clause=answer.replace(/^(?:Mən|Sən|O|Biz|Siz|Onlar|Bu|Sizə|Sənə|Mənə|Sizi|Səni|Məni|Ona|Onu|Evə|İşə|Gəl|Zəng|Xəbər)(?=[ ,])/u,
     word=>word.toLocaleLowerCase('az'));
   return cap(event.az,'az')+' '+clause+end;
  };
  return {input,render,start:event.az,word:event.word};
 }
}
function callback(key,lang){
 const az=lang==='az';
 for(const [p,who] of [[0,'I'],[3,'we']]){
  const whom=[['sənə','you'],['sizə','you'],['ona','them'],['onlara','them']];
  for(const [to,obj] of whom){
   for(const [phrase,stem,action] of [['zəng','et','call '+obj],['xəbər','ver','let '+obj+' know']]){
    const left=join(to,phrase,verb(stem,'future',p,false));
    const right=join(who,'will',action);
    if(az?azKey(left)===key:right.toLowerCase()===key)return {az:left,en:right};
   }
  }
 }
}
function timedReading(line,lang){
 const frame=timeClause(line,lang);
 if(!frame)return;
 const clauseKey=lang==='az'?azKey(frame.input):expand(frame.input.toLowerCase().replaceAll('’',"'"));
 const pair=callback(clauseKey,lang);
 if(!pair)return;
 const az=lang==='az'?frame.start+' '+pair.az:frame.render(pair.az);
 const en=lang==='az'?frame.render(cap(pair.en,'en')):line;
 return {az,en,word:frame.word};
}
// A result or a contrast can have two different speakers. Compose two
// complete readings without assigning the second verb to the first person.
const attendance=new Map();
function absence(key,lang){
 if(!attendance.size){
  for(const [to,where] of [['məşqə','practice'],['dərsə','class'],['işə','work'],['oyuna','the game'],
    ['görüşə','the meeting'],['məktəbə','school']]){
   for(const [action,base] of [['gələ','come'],['gedə','go']]){
    for(const [tense,aux] of [['present',"can't"],['future',"won't be able to"],['past',"couldn't"]]){
     for(const [p,subject] of [[0,'I'],[3,'we']]){
      const az=join(to,action,verb('bil',tense,p,true)),en=join(subject,aux,base,'to',where);
      const row={az,en};
      attendance.set('az '+azKey(az),row);
      attendance.set('az '+azKey(pronouns[p].az+' '+az),row);
      attendance.set('en '+expand(en.toLowerCase()),row);
     }
    }
   }
  }
 }
 return attendance.get(lang+' '+key);
}
function paired(key,lang){
 const az=lang==='az';
 const m=(az?/^(.{1,92}?),? (amma|lakin|ona gore de|ona gore) (.+)$/u:/^(.{1,92}?),? (but|so) (.+)$/u).exec(key);
 if(!m)return;
 const simple=az?fromAz:fromEn;
 const left=simple(m[1],false);
 if(!left||left.q)return;
 const contrast=['amma','lakin','but'].includes(m[2]);
 const right=simple(m[3],false)||(!contrast&&absence(m[3],lang));
 if(!right||right.q)return;
 const azJoin=az?({'amma':'amma','lakin':'lakin','ona gore de':'ona görə də','ona gore':'ona görə'})[m[2]]:contrast?'amma':'ona görə də';
 const result={word:left.word,az:left.az+', '+azJoin+' '+right.az};
 if(az){
  // In “I worry about my sister but don't want to disturb her”,
  // only an explicit kinship word licenses a gendered pronoun.
  let rest=right.en;
  if(contrast&&left.actor===right.actor&&right.target===pronouns[2]&&left.word===words.about&&right.word===words.direct){
   const relative=left.target?.en||'';
   const pronoun=/ (?:sister|mother|daughter)$/u.test(relative)?'her':/ (?:brother|father|son)$/u.test(relative)?'him':'';
   if(pronoun)rest=rest.replace(/ them$/u,' '+pronoun);
  }
  result.en=left.en+(contrast?', but ':', so ')+rest;
 }
 return result;
}
function read(text,lang){
 if(!text||text.length>184||/[\n\r;@/"“”«»]/u.test(text))return;
 const raw=text.normalize('NFC').trim().replace(/[ \t]+/gu,' ');
 const end=raw.match(/[.!?…]+$/u)?.[0]||'';
 const line=raw.slice(0,raw.length-end.length);
 const isAz=lang==='az';
 const key=isAz?azKey(line).replace(/^o, /u,'o '):expand(line.toLowerCase().replaceAll('’',"'"));
 const timed=(isAz?/ kimi,? /u.test(key):key.includes('as soon as '))&&!end.includes('?')&&timedReading(line,lang);
 if(!timed&&!(isAz?/narahat|nigaran|qorx|novbe/u:/\b(?:worr|concern|scare|scaring|frighten|afraid|disturb|bother|shift|duty)/u).test(key))return;
 const q=end.includes('?');
 const row=timed||questions(key,lang)||(!q&&paired(key,lang))||(isAz?fromAz(key,q):fromEn(key,q));
 if(!row)return;
 const punct=end||(row.q?'?':'');
 const az=isAz&&/^o, /iu.test(line)?row.az.replace(/^o /u,'o, '):row.az;
 return {completeClause:true,word:row.word,...(row.word==='növbə'?{sense:'shift'}:{}),az:cap(az,'az')+punct,en:cap(isAz?row.en:line,'en')+punct};
}
root.SozFeelingReadings={read,timeClause};
})(globalThis);
