// Read a result as a whole. The same number can be a score, a margin
// or an object of buraxmaq. A missed event is different from a release.
(function(root){
'use strict';
if(root.SozOutcomeReadings)return;
const {azKey}=root.SozReadingMatches;
const {make}=root.ConjugationEngine||(typeof require==='function'&&require('./conjugation-engine.js'));
const {numberWords}=root.SozTimeLanguage;
const join=(...x)=>x.filter(Boolean).join(' ');
const cap=(s,l)=>s[0].toLocaleUpperCase(l)+s.slice(1);
const actors=['I','you','they','we','you','they'];
const subjects=['mən','sən','o','biz','siz','onlar'];
const clubs=[
 ['komanda','the team'],['komandamız','our team'],['rəqib komanda','the opposing team'],
 ['qapıçı','the goalkeeper'],['futbolçu','the player'],['oyunçu','the player'],
 ['namizəd','the candidate'],['qonaqlar','the visitors',5],['rəqibimiz','our opponent']
];
const times=[
 ['birinci hissədə','in the first half'],['ilk yarıda','in the first half'],['ikinci hissədə','in the second half'],
 ['ilk hissədə','in the first half'],['ikinci yarıda','in the second half'],
 ['ilk oyunda','in the first game'],['ilk matçda','in the first match'],
 ['ikinci oyunda','in the second game'],['son oyunda','in the last game'],
 ['oyunun son dəqiqəsində','in the last minute of the game'],['son dəqiqədə','in the last minute'],
 ['finalda','in the final'],['seçkidə','in the election'],['seçkilərdə','in the elections'],
 ['bu mövsüm','this season'],['keçən mövsüm','last season'],['ötən mövsüm','last season'],
 ['bu gün','today'],['səhər','in the morning'],['axşam','in the evening'],['bu səhər','this morning'],['dünən axşam','last night'],
 ['dünən','yesterday'],['sabah','tomorrow'],['keçən həftə','last week'],['gələn həftə','next week']
];
const missed=[
 ['məşqi','practice'],['dərsi','class'],['oyunu','the game'],['matçı','the match'],
 ['növbəti oyunu','the next game'],['növbəti matçı','the next match'],
 ['ilk oyunu','the first game'],['ilk dərsi','the first class'],['son məşqi','the last practice'],
 ['növbəti məşqi','the next practice'],['növbəti dərsi','the next class']
];
const things=[['oyun','game'],['matç','match'],['məşq','practice session'],['dərs','class']];
const margins=[['xal','point','point'],['qol','goal','goal'],['səs','vote','vote']];
const units='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const tens='zero ten twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const counts={az:new Map(),en:new Map()};
for(let n=1;n<100;n++){
 const en=units[n]||[tens[Math.floor(n/10)],units[n%10]].slice(0,n%10?2:1).join('-');
 const entry={n,az:numberWords(n),en};
 counts.en.set(en,entry);counts.az.set(azKey(entry.az),entry);
}
for(const key of ['a','a single'])counts.en.set(key,{n:1,az:'bir',en:key});
function amount(key,lang){
 if(/^[1-9]\d{0,5}$/u.test(key))return {n:Number(key),az:key,en:key};
 return counts[lang].get(key);
}
function counted(key,lang,items){
 for(const [az,en,sense] of items){
  const suffix=lang==='az'?azKey(az):en;
  const plural=lang==='en'&&key.endsWith(' '+suffix+(en==='class'?'es':'s'));
  const noun=plural?suffix+(en==='class'?'es':'s'):suffix;
  if(!key.endsWith(' '+noun))continue;
  const c=amount(key.slice(0,-noun.length-1),lang);
  if(!c||lang==='en'&&plural!==(c.n!==1))continue;
  const name=c.n===1?en:en+(en==='class'?'es':'s');
  return {az:join(c.az,az),en:join(c.en,name),word:az,sense,n:c.n};
 }
}
const goal=[margins[1]];
function object(key,lang,kind){
 if(kind==='draw'){
  const pair=[['oyunu heç-heçə','the game'],['matçı heç-heçə','the match']].find(a=>lang==='az'?azKey(a[0])===key:a[1]===key);
  if(pair)return {az:pair[0],en:pair[1],word:'heç-heçə'};
  return;
 }
 if(kind==='score'||kind==='concede'){
  const item=key==='qol'&&lang==='az'?{az:'qol',en:'a goal'}:counted(key,lang,goal);
  if(item)return {...item,...(kind==='score'?{word:'qol',sense:'goal'}:{word:'buraxmaq',sense:'concede'})};
  return;
 }
 if(kind==='miss'){
  const pair=missed.find(a=>lang==='az'?azKey(a[0])===key:a[1]===key);
  if(pair)return {az:pair[0],en:pair[1],word:'buraxmaq',sense:'miss'};
  const next=lang==='az'?key.startsWith('novbeti '):key.startsWith('the next ');
  let rest=next?key.slice(lang==='az'?8:9):key;
  // A definite Azerbaijani object has an accusative ending.
  if(lang==='az'&&next)rest=rest.replace(/ (oyun|matc|ders|mesq)[iu]$/u,' $1');
  const count=counted(rest,lang,things);
  if(!count)return;
  const ending=['oyun','matç','məşq','dərs'].indexOf(count.word);
  const az=next?'növbəti '+count.az+['u','ı','i','i'][ending]:count.az;
  if(lang==='az'&&azKey(az)!==key)return;
  return {az,en:join(next&&'the next',count.en),word:'buraxmaq',sense:'miss'};
 }
 const elected=lang==='az'&&/^(.* ferqi ile) (seckini|oyunu)$/u.exec(key);
 if(elected)key=elected[2]+' '+elected[1];
 const part=lang==='az'?/^(?:(seckini|oyunu) )?(.+) ferqi ile$/u.exec(key):
  /^(?:(the election|the game) )?by (.+)$/u.exec(key);
 if(!part)return;
 const focus=(lang==='az'?/^(cemi|yalniz) /u:/^(just|only) /u).exec(part[2]);
 const narrow=focus&&(['cemi','just'].includes(focus[1])?['cəmi','just']:['yalnız','only']);
 const count=counted(part[2].slice(focus?.[0].length||0),lang,margins);
 if(!count)return;
 if(narrow){count.az=join(narrow[0],count.az);count.en=join(narrow[1],count.en);}
 const election=['seckini','the election'].includes(part[1]);
 if(part[1]&&election!==(count.word==='səs'))return;
 const az=elected?join(count.az,'fərqi ilə',election?'seçkini':'oyunu'):join(part[1]&&(election?'seçkini':'oyunu'),count.az,'fərqi ilə');
 const en=join(part[1]&&(election?'the election':'the game'),'by',count.en);
 return {...count,az,en};
}
// With an explicit direct object, use seçkini qazanmaq. An unmarked
// result takes qalib gəlmək instead. Both describe a win.
const winPattern=(kind,particle,en)=>kind!=='win'||Boolean(particle)!==/^(?:the election|the game) /u.test(en);
const actions=[
 ['score','scored','vur'],['concede','conceded','burax'],['miss','missed','burax'],
 ['win','won','gəl','qalib'],['win','won','qazan'],['lose','lost','uduz'],
 ['draw','drew','bitir']
];
let endings;
function verbs(){
 if(endings)return endings;
 endings=new Map();
 for(const [kind,past,stem,particle] of actions){
  for(let p=0;p<6;p++)for(const tense of ['past','future','perfect','past_perfect','required'])for(const negative of [false,true]){
   // A past obligation is expressed with an invariant -malı/-məli
   // plus a personal form of olmaq. A negated obligation is ambiguous.
   if(tense==='required'&&(negative||kind!=='miss'))continue;
   const az=tense==='required'?join('buraxmalı',make({stem:'ol'},'past',p,false)):join(particle,make({stem},tense,p,negative));
   const key=azKey(az.split(' ').at(-1));
   const list=endings.get(key)||[];
   list.push({p,tense,negative,az,kind,past,particle});
   endings.set(key,list);
  }
 }
 return endings;
}
function readAz(key,question){
 for(const v of verbs().get(key.split(' ').at(-1))||[]){
  const {p,tense,negative,az,kind,past}=v;
  if(!key.endsWith(' '+azKey(az)))continue;
  let body=key.slice(0,-az.length-1);
  const actor=()=>clubs.find(([name,,person=2])=>p===person&&body.startsWith(azKey(name)+' '))||
   (body.startsWith(azKey(subjects[p])+' ')&&[subjects[p],actors[p]]);
  const first=actor();
  if(first)body=body.slice(first[0].length+1);
  const time=times.find(([word])=>body.startsWith(azKey(word)+' '));
  if(time)body=body.slice(time[0].length+1);
  const after=!first&&actor();
  if(after)body=body.slice(after[0].length+1);
  const who=first?.[1]||after?.[1]||actors[p];
  const item=object(body,'az',kind);
  if(!item||!winPattern(kind,v.particle,item.en))continue;
  const sentence=join(first?.[0],time?.[0],after?.[0],item.az,az);
  if(azKey(sentence)!==key)continue;
  if(tense==='required')return {...item,az:sentence,p,who,implicit:!first&&!after,
   en:join(question?join('did',who,'have to'):join(who,'had to'),kind,item.en,time?.[1])};
  const aux=tense==='past_perfect'?'had':tense==='future'?'will':tense==='perfect'?who!=='they'&&p===2?'has':'have':'did';
  const participle=tense==='perfect'||tense==='past_perfect';
  const action=participle||tense==='past'&&!negative&&!question?(kind==='draw'&&participle?'drawn':past):kind;
  const lead=question?join(aux,who):join(who,(negative||tense!=='past')&&aux);
  return {...item,az:sentence,en:join(lead,negative&&'not',action,item.en,time?.[1]),p,who,implicit:!first&&!after};
 }
}
function readEn(key,question,shared=false,prior){
 const inverted=/^(did|has|have|had)n't |^won't /u.test(key);
 key=key.replace(/\b(did|have|has|had)n't\b/gu,'$1 not').replace(/\bwon't\b/gu,'will not')
  .replace(/\b(i|we|he|she|you|they)'ll\b/gu,'$1 will').replace(/\b(i|we|you|they)'ve\b/gu,'$1 have');
 const when=times.find(([,en])=>key.endsWith(' '+en));
 if(when)key=key.slice(0,-when[1].length-1);
 const ask=/^(did|will|have|has|had) /u.exec(key);
 if(!ask&&question)return;
 if(ask)key=key.slice(ask[0].length);
 if(inverted)key=key.slice(4);
 const club=clubs.find(([,en])=>key.startsWith(en+' '));
 const sub=club?.[1]||key.split(' ')[0],p=club?(club[2]??2):({i:0,you:1,he:2,she:2,we:3,they:5})[sub];
 if(p==null)return;
 let body=key.slice(sub.length+1);
 const aux=ask||/^(will|did|have|has|had) /u.exec(body);
 if(!ask&&aux)body=body.slice(aux[0].length);
 const neg=inverted||body.startsWith('not ');
 if(neg&&!aux)return;
 if(neg&&!inverted)body=body.slice(4);
 const required=!neg&&((!ask&&aux?.[1]==='had'&&body.startsWith('to miss '))||
  (ask?.[1]==='did'&&body.startsWith('have to miss ')));
 if(required)body=body.slice(ask?8:3);
 const tense=required?'required':aux?.[1]==='had'?'past_perfect':aux?.[1]==='will'?'future':/^ha/u.test(aux?.[1])?'perfect':'past';
 if(tense==='perfect'&&(aux[1]==='has')!==(p===2))return;
 for(const [kind,past,stem,particle] of actions){
  const participle=tense==='perfect'||tense==='past_perfect';
  const v=participle&&kind==='draw'?'drawn':aux&&!participle?kind:past;
  if(!body.startsWith(v+' '))continue;
  let noun=body.slice(v.length+1);
  if(prior&&['goal','concede'].includes(prior.sense)&&['score','concede'].includes(kind)){
   const count=amount(noun,'en');
   if(count&&!noun.startsWith('a'))noun+=count.n===1?' goal':' goals';
  }
  const item=object(noun,'en',kind);
  if(!item||!winPattern(kind,particle,item.en))continue;
  const actor=!shared&&(club?.[0]||(p===2&&'o,'));
  const arg=neg&&/^(?:score|concede)$/u.test(kind)&&body.endsWith(' a goal')?'qol':item.az;
  const verb=required?join('buraxmalı',make({stem:'ol'},'past',p,false)):make({stem},tense,p,neg);
  const az=join(actor,when?.[0],arg,particle,verb);
  return {...item,az,question:!!ask,sub,tense};
 }
}
// A second predicate can share the team or player. Only combine two
// complete readings. Never translate just one side of an unknown clause.
function coordinated(key,lang){
 const az=lang==='az';
 const m=(az?/^(.+?)(,?) (amma|lakin|ve) (.+)$/u:/^(.+?)(,?) (but|and) (.+)$/u).exec(key);
 if(!m)return;
 const [,start,comma,link,rest]=m;
 const contrast=link!=='and'&&link!=='ve';
 let first,second,right;
 if(az){
  first=readAz(start,false);
  if(!first)return;
  second=readAz(rest,false);
  if(!second||(first.word==='səs')!==(second.word==='səs'))return;
  const shared=second.implicit&&first.p===second.p;
  right=shared?second.en.slice(second.who.length+1):second.en;
  if(shared&&first.n&&second.n&&['goal','concede'].includes(first.sense)&&['goal','concede'].includes(second.sense))
   right=right.replace(/ goals?\b/u,'');
  if(shared&&first.p===2&&first.who!=='they')right=right.replace(/^have /u,'has ');
  const azLink=link==='ve'?'və':link;
  return {...first,az:first.az+comma+' '+azLink+' '+second.az,
   en:first.en+(!shared&&contrast?',':'')+(contrast?' but ':' and ')+right};
 }
 first=readEn(start,false);
 if(!first||first.question)return;
 second=readEn(rest,false,false,first);
 if(!second&&first.tense==='past')second=readEn(first.sub+' '+rest,false,true,first);
 if(!second||second.question||(first.word==='səs')!==(second.word==='səs'))return;
 return {...first,az:first.az+(contrast?', amma ':' və ')+second.az};
}
// Telling someone to join a queue, waiting in one and taking a turn
// are separate constructions. A queue can never be inferred from növbəti.
const durations=[['yarım saat','half an hour'],['bir saat','an hour'],['bir az','a while']];
const queueTimes=[['dünən','yesterday'],['bu gün','today'],['dünən axşam','last night'],
 ['bu səhər','this morning'],['keçən həftə','last week'],['bu həftə','this week']];
// Test the longest prefix first so dünən axşam is not shortened to dünən.
queueTimes.sort((a,b)=>b[0].length-a[0].length);
const queuePlaces=[['bankda','at the bank'],['mağazada','at the shop'],['kassada','at the checkout'],
 ['poçtda','at the post office'],['xəstəxanada','at the hospital'],['girişdə','at the entrance']];
const queuePredicates=['gözlə','dayan','dur'].flatMap(stem=>subjects.flatMap((subject,p)=>
 [false,true].map(neg=>({verb:make({stem},'past',p,neg),subject,p,neg}))));
function duration(body,lang){
 const pair=durations.find(a=>lang==='az'?azKey(a[0])===body:a[1]===body);
 if(pair)return {az:pair[0],en:pair[1]};
 return counted(body,lang,[['dəqiqə','minute'],['saat','hour']]);
}
const shifts=['növbəm','növbən','növbəsi','növbəmiz','növbəniz','növbələri'];
const owners=['my','your','their','our','your','their'];
const periods=[['bu gün','today'],['sabah','tomorrow'],['dünən','yesterday']];
const shiftsAt=[['günorta','at noon'],['gecə yarısı','at midnight']];
for(let n=1;n<=12;n++){
 const hour=numberWords(n);
 shiftsAt.push(['saat '+hour+(/[aıou][^aıoueəiöü]*$/u.test(hour)?'da':'də'),'at '+units[n]+" o'clock"]);
}
function shiftReading(key,lang){
 const az=lang==='az';
 const period=periods.find(a=>az?key.startsWith(azKey(a[0])+' '):key.endsWith(' '+a[1]));
 if(period)key=az?key.slice(period[0].length+1):key.slice(0,-period[1].length-1);
 const p=az?shifts.findIndex(s=>key.startsWith(azKey(s)+' ')):owners.findIndex(s=>key.startsWith(s+' shift '));
 if(p<0)return;
 const slot=shiftsAt.find(([a,b])=>az?key.includes(' '+azKey(a)+' '):key.endsWith(' '+b));
 if(!slot)return;
 for(const [verb,action] of [['başlayır','starts'],['başladı','started'],['başlayacaq','will start'],
  ['bitir','ends'],['bitdi','ended'],['bitəcək','will end']]){
  if(period?.[1]==='tomorrow'&&/ed$/u.test(action)||period?.[1]==='yesterday'&&!/ed$/u.test(action))continue;
  const left=join(shifts[p],slot[0],verb),right=join(owners[p],'shift',action,slot[1]);
  if(key===(az?azKey(left):right))return {az:join(period?.[0],left),en:join(right,period?.[1]),word:'növbə',sense:'shift'};
 }
}
function lineReading(key,lang,q){
 const shift=!q&&shiftReading(key,lang);
 if(shift)return shift;
 const result=(az,en,sense='queue')=>({az,en,word:'növbə',sense});
 if(lang==='az'){
  const command=/^(?:(zehmet olmasa|xahis edirem),? )?novbeye (dur|durun|dayan|dayanin)(?:,? (zehmet olmasa|xahis edirem))?$/u.exec(key);
  if(command&&!q&&!(command[1]&&command[3])){
   const [,before,verb,after]=command,please=(before||after)==='xahis edirem'?'xahiş edirəm':'zəhmət olmasa';
   const az='növbəyə '+(verb==='dayanin'?'dayanın':verb);
   return result((before?please+', ':'')+az+(after?', '+please:''),(before?'please ':'')+'get in line'+(after?', please':''));
  }
  if(!q&&/^novbeye (durmaq|dayanmaq) lazimdir$/u.test(key))return result('növbəyə '+key.split(' ')[1]+' lazımdır','you need to get in line');
  if(key==='kimin novbesidir'||key==='novbe kimindir')return {...result(key[0]==='k'?'kimin növbəsidir':'növbə kimindir','whose turn is it','turn'),question:true};
  const m=/^(?:(.+) )?novbe(de)? (\p{L}+)$/u.exec(key);
  if(!m)return;
  const v=queuePredicates.find(x=>azKey(x.verb)===m[3]);
  if(!v||!m[2]&&!v.verb.startsWith('gözlə'))return;
  let left=m[1]||'';
  const peel=az=>{
   if(left===azKey(az)||left.startsWith(azKey(az)+' ')){
    left=left.slice(az.length+1);return true;
   }
  };
  const before=queueTimes.find(([w])=>peel(w));
  const subject=peel(v.subject);
  const after=!before&&subject&&queueTimes.find(([w])=>peel(w));
  const place=queuePlaces.find(([w])=>peel(w));
  const span=left&&duration(left,'az');
  if(left&&!span)return;
  const az=join(before?.[0],subject&&v.subject,after?.[0],place?.[0],span?.az,m[2]?'növbədə':'növbə',v.verb);
  if(azKey(az)!==key)return;
  const who=actors[v.p];
  const action=q?join('did',who,v.neg&&'not','wait'):join(who,v.neg?'did not wait':'waited');
  return result(az,join(action,'in line',span&&'for '+span.en,place?.[1],(before||after)?.[1]));
 }
 if(!q&&/^(please )?(?:get in line|join the queue|queue up)(?:,? please)?$/u.test(key))
  return result((key.includes('please')?'zəhmət olmasa, ':'')+'növbəyə durun',key);
 if(key==='whose turn is it')return {...result('kimin növbəsidir',key,'turn'),question:true};
 const when=queueTimes.find(([,en])=>key.endsWith(' '+en));
 const body=when?key.slice(0,-when[1].length-1):key;
 const site=queuePlaces.find(([,en])=>body.endsWith(' '+en));
 const line=site?body.slice(0,-site[1].length-1):body;
 const m=/^(i|you|he|she|they|we) (waited|did not wait|didn't wait) in (?:line|the queue|a queue)(?: for (.+))?$/u.exec(line);
 if(!m||q)return;
 const p=({i:0,you:1,he:2,she:2,we:3,they:5})[m[1]],span=m[3]&&duration(m[3],'en');
 if(m[3]&&!span)return;
 return result(join(when?.[0],p===2&&'o,',site?.[0],span?.az,'növbədə',make({stem:'gözlə'},'past',p,m[2]!=='waited')),key);
}
// Losing one's way, a match and a possession take different predicates.
// Match the whole clause, with either a way object or a location in AZ.
const places=[
 ['meşədə','in the forest'],['meşədə','in the woods'],['şəhərdə','in the city'],
 ['kənddə','in the village'],['dağlarda','in the mountains'],['yolda','on the way'],
 ['evə gedərkən','on the way home'],['evə qayıdarkən','on the way back home'],
 ['işə gedərkən','on the way to work'],['məktəbə gedərkən','on the way to school'],
 ['şəhərin mərkəzində','in the city center'],['Bakıda','in Baku']
];
const ways=['yolumu','yolunu','yolunu','yolumuzu','yolunuzu','yollarını'];
const routeForms=new Map();
function routeVerb(key){
 if(!routeForms.size){
  for(const [form,aux,part] of [
   ['past','did','get'],['perfect','have','gotten'],['past_perfect','had','gotten'],
   ['future','will','get'],['present','do','get'],['past_continuous','did','get']
  ]){
   for(let p=0;p<6;p++)for(const neg of [false,true]){
    const verb=make({stem:'az'},form,p,neg);
    const row={p,verb,neg,form,aux,part};
    routeForms.set(azKey(verb),row);
    if(form==='perfect'&&p===2)routeForms.set(azKey(verb.replace(/dır$/u,'')),{...row,verb:verb.replace(/dır$/u,'')});
   }
  }
 }
 return routeForms.get(key);
}
function lostReading(key,lang,question){
 if(lang==='az'){
  const parts=key.split(' ');
  const row=routeVerb(parts.pop());
  if(!row)return;
  const {p,verb,neg,form,aux,part}=row;
  const who=actors[p],subject=subjects[p];
  const stated=parts[0]===azKey(subject);
  if(stated)parts.shift();
  const way=[ways[p],'yolu'].find(x=>azKey(x)===parts.at(-1));
  if(way)parts.pop();
  const near=parts.slice(-2).join(' ')==='az qala'||parts.slice(0,2).join(' ')==='az qala';
  if(near){
   if(neg||!['past','past_continuous'].includes(form))return;
   parts.splice(parts[0]==='az'?0:parts.length-2,2);
  }else if(form==='past_continuous')return;
  const place=parts.length&&places.find(([az])=>azKey(az)===parts.join(' '));
  if(parts.length&&!place||!place&&!way)return;
  const auxiliary=neg?(aux==='will'?"won't":aux+"n't"):aux;
  const bare=!neg&&!question&&(aux==='did'||aux==='do');
  const en=join(question&&auxiliary,who,!bare&&!question&&auxiliary,near&&'almost',
   bare&&aux==='did'?'got':part,'lost',place?.[1]);
  return {word:'azmaq',sense:'navigation',az:join(stated&&subject,place?.[0],near&&'az qala',way,verb),en,question};
 }
 const trimmed=key.replace(/\b(i|we|they|you)'ve\b/gu,'$1 have').replace(/\b(i|we|they|you)'ll\b/gu,'$1 will')
  .replace(/\b(did|do|does|have|has|had)n't\b/gu,'$1 not').replace(/\bwon't\b/gu,'will not');
 const m=/^(?:(did|do|does|have|has|had|will) )?(i|you|he|she|we|they) (?:(did|do|does|have|has|had|will) )?(not )?(almost |nearly )?(?:(get|gets|got|gotten) lost|(lose|loses|lost) (my|your|his|her|our|their) way)(?: (.+))?$/u.exec(trimmed);
 if(!m)return;
 const [,lead,actor,tail,neg,near,get,lose,owner,location]=m;
 const p={i:0,you:1,he:2,she:2,we:3,they:5}[actor];
 if(lead&&tail||!lead&&question||owner&&owner!==({i:'my',you:'your',he:'his',she:'her',we:'our',they:'their'})[actor])return;
 const place=location&&places.find(([,en])=>en.toLowerCase()===location);
 if(location&&!place)return;
 const aux=lead||tail;
 let form;
 if(aux){
  if(['does','has'].includes(aux)&&p!==2||['do','have'].includes(aux)&&p===2)return;
  form={did:'past',does:'present',do:'present',will:'future',have:'perfect',has:'perfect',had:'past_perfect'}[aux];
  if(['perfect','past_perfect'].includes(form)?!['got','gotten','lost'].includes(get||lose):!['get','lose'].includes(get||lose))return;
 }else{
  if(neg)return;
  form=['got','lost'].includes(get||lose)?'past':'present';
  if(form==='present'&&(get==='gotten'||['gets','loses'].includes(get||lose)!==(p===2)))return;
 }
 if(near&&(neg||form!=='past'))return;
 const verb=make({stem:'az'},form,p,!!neg);
 return {word:'azmaq',sense:'navigation',az:join(place?.[0],near&&'az qala',ways[p],verb),question:!!lead};
}

function read(text,lang){
 if(!text||text.length>210||/[\n\r;@/"“”«»]/u.test(text))return;
 const raw=text.normalize('NFC').trim().replace(/[ \t]+/gu,' ');
 const end=raw.match(/[.!?…]+$/u)?.[0]||'';
 const line=raw.slice(0,raw.length-end.length);
 const key=lang==='az'?azKey(line).replace(/^o, /u,'o '):line.toLowerCase().replaceAll('’',"'");
 const queue=(lang==='az'?key.includes('novbe'):/\b(?:queue|in line|whose turn|shift)\b/u.test(key))&&lineReading(key,lang,end.includes('?'));
 const relevant=lang==='az'?/(?:^| )(?:qol|ferqi|hec-hece|burax\p{L}+)(?: |$)/u.test(key):
  /\b(?:goals?|miss(?:ed)?|conced(?:e|ed)|by|draw|drew|drawn)\b/u.test(key);
 const route=(lang==='az'?/(?:^| )az(?:d|m|ir|a|i)/u.test(key):/\b(?:lost|lose|loses)\b/u.test(key))&&lostReading(key,lang,end.includes('?'));
 if(!queue&&!route&&!relevant)return;
 const question=end.includes('?');
 const row=route||queue||(lang==='az'?readAz(key,question):readEn(key,question))||(!question&&coordinated(key,lang));
 if(!row)return;
 const punctuation=row.question&&!end?'?':end;
 const az=lang==='az'&&/^[Oo], /u.test(line)?row.az.replace(/^o /u,'o, '):row.az;
 return {completeClause:true,word:row.word,sense:row.sense,az:cap(az,'az')+punctuation,en:cap(lang==='en'?line:row.en,'en')+punctuation};
}
// The model may preserve an unfamiliar team's name and the score yet
// reverse the result. Require a single explicit scoring action on both
// sides, preserving all person, tense, polarity and surrounding text.
const goalVerbs=new Map();
function goalVerb(form){
 if(!goalVerbs.size){
  for(const tense of ['past','perfect','future','past_perfect','present','past_continuous','infinitive','converb_ip']){
   for(let p=0;p<6;p++)for(const neg of [true,false]){
    const score=make({stem:'vur'},tense,p,neg),concede=make({stem:'burax'},tense,p,neg);
    goalVerbs.set(score,{type:'score',other:concede});
    goalVerbs.set(concede,{type:'concede',other:score});
   }
  }
 }
 return goalVerbs.get(form);
}
const goalForms={score:'concede',scores:'concedes',scored:'conceded',scoring:'conceding',
 concede:'score',concedes:'scores',conceded:'scored',conceding:'scoring'};
function protectGoal(source,target,lang){
 const [az,en]=lang==='az'?[source,target]:[target,source];
 if(!/\bgoals?\b/iu.test(en)||!/(?:^| )qol /iu.test(az))return target;
 if(/[;:"“”«»\n\x60@#]|https?:\/\/|[.!?]\s+\S/u.test(source)||/[.!?]\s+\S/u.test(target)||
    (az.match(/(?:^| )qol\p{L}*/giu)||[]).length!==1||
    (en.match(/\bgoals?\b/giu)||[]).length!==1||
    (en.match(/\b(?:scor(?:e[sd]?|ing)|conced(?:e[sd]?|ing))\b/giu)||[]).length!==1||
    /\b(?:own|against|opponent|allowed|denied|forced|let|by whom|instead of)\b/iu.test(en))return target;
 const left=/(?:^| )qol (\p{L}+)(?=[,.!? ]|$)/iu.exec(az);
 const right=/\b(scor(?:e[sd]?|ing)|conced(?:e[sd]?|ing)) (.{1,26}?) goals?\b/iu.exec(en);
 if(!left||!right||!amount(right[2].toLowerCase(),'en'))return target;
 const verb=goalVerb(left[1]);
 if(!verb||right[1].toLowerCase().startsWith(verb.type.slice(0,-1)))return target;
 if(lang==='en'){
  const at=left.index+left[0].length-left[1].length;
  return az.slice(0,at)+verb.other+az.slice(at+left[1].length);
 }
 const replacement=goalForms[right[1].toLowerCase()];
 const word=right[1][0]===right[1][0].toUpperCase()?cap(replacement,'en'):replacement;
 return en.slice(0,right.index)+word+en.slice(right.index+right[1].length);
}
root.SozOutcomeReadings={read,protectGoal};
})(globalThis);
