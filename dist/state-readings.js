// Azerbaijani often makes a person's resource or body part the subject.
// Keep the owner and the event separate until both languages have a reading.
(function(root){
'use strict';
if(root.SozStateReadings)return;
const {azKey}=root.SozReadingMatches;
const {make,harmony:rootHarmony}=root.ConjugationEngine||(typeof require==='function'&&require('./conjugation-engine.js'));
const {declension}=root.SozMorphology||(typeof require==='function'&&require('./morphology.js'));
const join=(...parts)=>parts.filter(Boolean).join(' ');
const cap=(s,lang)=>s[0].toLocaleUpperCase(lang)+s.slice(1);
const pronouns=[
 ['I','my','mənim',1],['you','your','sənin',2],['they','their','onların',6],
 ['we','our','bizim',4],['you','your','sizin',5],['they','their','onun',3],
 ['he','his','onun',3],['she','her','onun',3]
];
const periods=[
 ['dünən axşam','last night'],['dünən gecə','last night'],['bu səhər','this morning'],
 ['bu gün','today'],['dünən','yesterday'],['sabah','tomorrow'],['səhər','in the morning'],
 ['axşam','in the evening'],['gecə','at night'],['az əvvəl','a moment ago'],
 ['zəlzələ zamanı','during the earthquake'],['zəlzələdən sonra','after the earthquake'],
 ['fırtına zamanı','during the storm'],['keçən həftə','last week'],['indi','now']
].map(([az,en])=>({az,en,key:azKey(az)}));
const joins=[['artıq','already'],['birdən','suddenly'],['yenə','again'],['yenidən','again']];
const forms={
 collapse:['collapse','collapses','collapsed','collapsed','collapsing'],
 cave:['cave in','caves in','caved in','caved in','caving in'],
 go:['go out','goes out','went out','gone out','going out'],
 back:['come back on','comes back on','came back on','come back on','coming back on'],
 down:['go down','goes down','went down','gone down','going down'],
 cut:['be cut off','is cut off','was cut off','been cut off','being cut off'],
 drop:['drop','drops','dropped','dropped','dropping'],
 stop:['stop','stops','stopped','stopped','stopping'],
 die:['die','dies','died','died','dying'],
 freeze:['freeze','freezes','froze','frozen','freezing'],
 run:['run out of','runs out of','ran out of','run out of','running out of'],
 have:['have enough','has enough','had enough','had enough',null],
 lose:['lose','loses','lost','lost','losing'],
 twist:['twist','twists','twisted','twisted','twisting'],
 sprain:['sprain','sprains','sprained','sprained','spraining'],
 hurt:['hurt','hurts','hurt','hurt','hurting'],
 feel:['feel','feels','felt','felt','feeling'],
 spin:['spin','spins','spun','spun','spinning'],
 fail:['fail','fails','failed','failed','failing']
};
const tenseIds=['past','present','perfect','past_perfect','past_continuous','future','possible'];
const dictionary=new Map();
function verb(word,english,statelike=false){
 const id=word+english;
 if(!dictionary.has(id)){
  const stem=word.split(' ').at(-1).slice(0,-3);
  const profile={stem,vowelStem:({get:'ged',qayıt:'qayıd'})[stem]};
  dictionary.set(id,{word,profile,english,statelike,cache:new Map()});
 }
 return dictionary.get(id);
}
function azForm(v,tense,no,p){
 if(tense==='possible')return make(v.profile,'converb_a',p,false)+' bilər';
 return make(v.profile,tense==='perfect'&&p===2?'converb_ip':tense,p,no);
}
function englishParts(v,tense,person){
 const [base,singular,past,part,ing]=forms[v.english];
 const third=person===2;
 switch(tense){
  case 'present':return v.english==='cut'?['is','cut off']:[third?'does':'do',base,third?singular:base];
  case 'past':return v.english==='cut'?['was','cut off']:['did',base,past];
  case 'present_continuous':return [third?'is':person===0?'am':'are',ing];
  case 'past_continuous':return [third||person===0?'was':'were',ing];
  case 'perfect':return [third?'has':'have',part];
  case 'past_perfect':return ['had',part];
  case 'future':return ['will',base];
  case 'possible':return ['might',base];
 }
}
function enForm(row,tense,no,question,modifier){
 const {subject,person,tail,v}=row;
 const [aux,base,finite]=englishParts(v,tense,person);
 if(!base)return;
 if(!no&&!question&&finite)return join(subject,modifier,finite,tail);
 return join(question&&aux,subject,!question&&aux,no&&'not',modifier,base,tail);
}
// Index only the predicate. A speaker and the amount or object are
// checked separately, so an unparsed phrase cannot silently disappear.
function paradigms(row){
 const {v,p,person}=row;
 const key=p+'-'+person;
 if(v.cache.has(key))return v.cache.get(key);
 const en=new Map(),az=new Map();
 for(const tense of tenseIds){
  for(const no of [false,true]){
   if(tense==='possible'&&(no||v.english!=='collapse'&&v.english!=='cave'))continue;
   if(tense==='past_continuous'&&!forms[v.english][4])continue;
   const local=azForm(v,tense,no,p);
   const preferred=tense==='present'&&!v.statelike?'present_continuous':tense;
   const record={local,tense:preferred,no};
   az.set(azKey(local),record);
   const question=local+'m'+rootHarmony(local).I;
   az.set(azKey(question),{...record,local:question,ask:true});
   if(tense==='perfect'&&p===2)az.set(azKey(make(v.profile,'perfect',p,no)),record);
   for(const t of tense==='present'&&forms[v.english][4]?[tense,'present_continuous']:[tense]){
    const [aux,base,finite]=englishParts(v,t,person);
    if(!base)continue;
    const part=join(aux,no&&'not',base);
    const pass={local,aux};
    en.set(part,pass);
    if(finite&&!no&&!en.has(finite))en.set(finite,{local});
    if(t==='possible')for(const modal of ['may','could'])en.set(join(modal,base),{local,aux:modal});
   }
  }
 }
 const result={en,az};
 v.cache.set(key,result);
 return result;
}
const lookup={en:new Map(),az:new Map()};
function index(lang,key,row){
 let list=lookup[lang].get(key);
 if(!list)lookup[lang].set(key,list=[]);
 list.push(row);
}
function add(local,subject,v,{tail='',person=2,p=2,only}={}){
 const row={local,subject,tail,v,person,p};
 if(only!=='az')index('en',subject.toLowerCase(),row);
 if(only!=='en')index('az',azKey(local),row);
 return row;
}
const collapsed=verb('uçmaq','collapse'),caved=verb('uçmaq','cave');
const structures=[
 ['bina','building'],['ev','house'],['divar','wall'],['tavan','ceiling'],['dam','roof'],
 ['körpü','bridge'],['otel','hotel'],['mehmanxana','hotel'],['məktəb','school'],
 ['tunel','tunnel'],['qüllə','tower'],['hasar','fence'],['anbar','warehouse']
];
const headForms=new Map();
function noun(az){
 if(!headForms.has(az)){
  const shape=['boyun','çiyin','səbir'].includes(az)?'drop':/[qk]$/u.test(az)?'soft':'';
  headForms.set(az,declension(az,shape).map(owner=>owner.rows[0]));
 }
 return headForms.get(az);
}
function building(local,en,plural=false){
 const person=plural?1:2;
 add(local,en,collapsed,{person});
 add(local,en,caved,{person,only:'en'});
}
function setup(){
 for(const [az,en] of structures){
  const plural=noun(az)[0].plural;
  for(const [adj,attr] of [['',''],['köhnə','old'],['yeni','new'],['hündür','tall']]){
   const head=join(adj,az),label=join(attr,en);
   for(const [d,e] of [['','the'],['bu','this'],['o','that'],['bir',/^[aeiou]/u.test(label)?'an':'a']])
    building(join(d,head),join(e,label));
   building(join(adj,plural),join('the',label+'s'),true);
   for(const [count,num] of [['iki','two'],['üç','three'],['dörd','four'],['beş','five'],['bir neçə','several']])
    building(join(count,head),join(num,label+'s'),true);
  }
  for(const [,poss,,id] of pronouns){
   if(id===3||id===6)continue;
   building(noun(az)[id].singular,poss+' '+en);
  }
 }
 for(const [az,en] of [['ev','house'],['məktəb','school'],['bina','building'],['otel','hotel'],['anbar','warehouse']]){
  const genitive=declension(az)[0].rows.find(r=>r.id==='gen').singular;
  for(const [part,label] of [['damı','roof'],['divarı','wall'],['tavanı','ceiling']]){
   building(genitive+' '+part,'the '+label+' of the '+en);
   building(genitive+' '+part,'the '+en+"'s "+label);
  }
 }
 for(const [local,subject,word,kind] of [
  ['işıq','the power','getmək','go'],['işıq','the power','kəsilmək','go'],
  ['elektrik','the electricity','kəsilmək','go'],['elektrik enerjisi','the electricity','kəsilmək','go'],
  ['işıq','the light','sönmək','go'],['işıqlar','the lights','sönmək','go'],
  ['işıqlar','the lights','getmək','go'],['işıqlar','the lights','gəlmək','back'],
  ['işıq','the power','gəlmək','back'],['elektrik','the electricity','qayıtmaq','back'],
  ['işıq','the power','qayıtmaq','back'],['su','the water','kəsilmək','cut'],
  ['qaz','the gas','kəsilmək','cut'],['internet','the internet','kəsilmək','down'],
  ['əlaqə','the connection','kəsilmək','drop'],['zəng','the call','kəsilmək','drop'],
  ['yağış','the rain','kəsilmək','stop'],['qar','the snow','kəsilmək','stop'],
  ['yağış','the rain','dayanmaq','stop']
 ])add(local,subject,verb(word,kind),{person:subject==='the lights'?1:2});
 for(const [az,en] of [['telefon','phone'],['kompüter','computer'],['ekran','screen'],['noutbuk','laptop'],['planşet','tablet']]){
  for(const [d,e] of [['','the'],['bu','this'],['o','that']])add(join(d,az),join(e,en),verb('donmaq','freeze'));
 }
 for(const [who,poss,owner,id] of pronouns){
  const person=who==='I'?0:/^(he|she)$/u.test(who)?2:1;
  const third=id===3||id===6;
  function owned(word,subject,v,tail='',asPerson=true,ending=''){
   const base=noun(word)[id].singular;
   const row=add(join(third&&owner,base,ending),subject,v,{tail,person:asPerson?person:2,only:who==='he'||who==='she'?'en':undefined});
   if(!third)index('az',azKey(join(owner,row.local)),{...row,local:join(owner,row.local)});
   if(id===3&&who==='they')index('az',azKey(join(base,ending)),{...row,local:join(base,ending)});
   return row;
  }
  for(const [az,en] of [['pul','money'],['vaxt','time'],['su','water'],['süd','milk'],['çörək','bread'],['benzin','gas'],
   ['yanacaq','fuel'],['çay','tea'],['qəhvə','coffee'],['şəkər','sugar'],['duz','salt'],['un','flour'],
   ['ərzaq','food'],['bilet','tickets'],['enerji','energy'],['səbir','patience']]){
   for(const word of ['bitmək','qurtarmaq','tükənmək'])owned(az,who,verb(word,'run'),en);
   owned(az,who,verb('çatmaq','have',true),en);
  }
  for(const [az,en] of [['su','water'],['qaz','gas']])owned(az,poss+' '+en,verb('kəsilmək','cut'),'',false);
  owned('səs',who,verb('batmaq','lose'),poss+' voice');
  owned('baş',who,verb('gicəllənmək','feel',true),'dizzy');
  owned('baş',poss+' head',verb('gicəllənmək','spin'),'',false);
  for(const tail of ['nauseous','queasy','nauseated'])owned('ürək',who,verb('ürəyi bulanmaq','feel',true),tail);
  for(const [az,en] of [['ayaq','ankle'],['bilək','wrist'],['topuq','ankle'],['diz','knee']]){
   for(const kind of ['twist','sprain'])owned(az,who,verb('burxulmaq',kind),poss+' '+en);
  }
  for(const [az,en] of [['baş','head'],['bel','back'],['qulaq','ear'],['diş','tooth'],['boğaz','throat'],['diz','knee'],['bilək','wrist'],['boyun','neck'],['qol','arm'],['çiyin','shoulder']]){
   owned(az,poss+' '+en,verb('ağrımaq','hurt',true),'',false);
  }
  for(const [az,en] of [['telefon','phone'],['kompüter','computer'],['ekran','screen'],['noutbuk','laptop'],['planşet','tablet']]){
   owned(az,poss+' '+en,verb('donmaq','freeze'),'',false);
  }
  owned('batareya',poss+' battery',verb('bitmək','die'),'',false);
  owned('telefon',poss+' phone',verb('sönmək','die'),'',false);
  const phone=noun('telefon')[id].singular;
  add(join(third&&owner,phone+(id===3||id===6?'nun':'un'),'enerjisi'),poss+' phone',verb('bitmək','die'),{only:'az'});
 }

 for(const [p,subject] of ['I','you','they','we','you','they'].entries()){
  for(const [local,tail] of [['imtahandan','the exam'],['testdən','the test']]){
   const row=add(local,subject,verb('kəsilmək','fail'),{tail,p,person:p===0?0:1,only:p===2?'az':undefined});
   const full=['mən','sən','o','biz','siz','onlar'][p]+' '+local;
   index('az',azKey(full),{...row,local:full});
   if(p===2)for(const who of ['he','she'])add(local,who,row.v,{tail,p,only:'en'});
  }
 }
}
function expand(line){
 return line.toLowerCase().replaceAll('’',"'").replace(/\bwon't\b/gu,'will not')
  .replace(/n't\b/gu,' not').replace(/'ve\b/gu,' have').replace(/'ll\b/gu,' will')
  .replace(/'re\b/gu,' are').replace(/^i'm /u,'i am ')
  .replace(/'s (?=(?:already )?(?:run|lost|gone|died|collapsed|failed|felt)\b)/u,' has ')
  .replace(/'s (?=(?:not )?(?:[a-z]+ing|dead|dizzy|nauseous|queasy)\b)/u,' is ')
  .replace(/\bbattery is dead$/u,'battery has died');
}
function timeFrame(key,az){
 for(const period of periods){
  const value=az?period.key:period.en;
  if(key.startsWith(value+' ')||key.startsWith(value+', '))return {key:key.slice(value.length).replace(/^,? /u,''),period};
  if(key.endsWith(' '+value))return {key:key.slice(0,-value.length-1),period,final:true};
 }
 return {key};
}
function modifier(key,az){
 for(const [local,en] of joins){
  const word=az?azKey(local):en;
  const parts=key.split(' '),i=parts.indexOf(word);
  if(i<0)continue;
  if(az&&i!==0||!az&&i>0&&i!==parts.length-1&&!/^(?:am|is|are|was|were|have|has|had|will|did|does|do|might|could|may)$/u.test(parts[0]))continue;
  parts.splice(i,1);
  return {key:parts.join(' '),local,en};
 }
 return {key};
}
// “In her thirties” describes an age band. The possessive, person and
// copula must all agree before replacing a possible reference to a decade.
const ages=['twenties','thirties','forties','fifties','sixties','seventies','eighties','nineties'];
const ageWords=['iyirmi','otuz','qırx','əlli','altmış','yetmiş','səksən','doxsan'];
const bands=[['early','əvvəllərində'],['mid','ortalarında'],['late','sonlarında']];
const people=[
 ['I','my','mən','am','was','yəm','ydim'],['you','your','sən','are','were','sən','ydin'],
 ['he','his','o','is','was'],['she','her','o','is','was'],
 ['we','our','biz','are','were','yik','ydik'],['you','your','siz','are','were','siniz','ydiniz'],
 ['they','their','onlar','are','were','dirlər','ydilər'],
 ['my mother','her','anam'],['my father','his','atam'],['my sister','her','bacım'],
 ['my brother','his','qardaşım'],['my daughter','her','qızım'],['my son','his','oğlum'],
 ['the woman','her','qadın'],['the man','his','kişi'],['my parents','their','valideynlərim','are','were','dirlər','ydilər']
];
let ageCases;
function ageReading(line,az){
 const key=az?azKey(line).replace(/^o, /u,'o '):line.toLowerCase().replaceAll('’',"'")
  .replace(/^i'm /u,'i am ').replace(/^(he|she)'s /u,'$1 is ').replace(/^(you|we|they)'re /u,'$1 are ');
 const range=!az&&key.match(/^(.*?) (am|is|are|was|were) in (my|your|his|her|our|their) (?:(early|mid|late)[ -])?([2-9]0s|[a-z]+)$/u);
 if(!az&&!range)return;
 const local=az&&key.match(/^(\w+) (\w+) (yaslar\w+(?: \w+)?)$/u);
 if(az&&!local)return;
 const raw=az?local[2]:range[5];
 const index=ageWords.findIndex((word,i)=>az?azKey(word)===raw||String((i+2)*10)===raw||azKey(word+'l'+rootHarmony(word).I)===raw:
  ages[i]===raw||((i+2)*10)+'s'===raw);
 if(index<0)return;
 const n=ageWords[index];
 ageCases??=declension('yaş');
 for(const [subject,owner,who,now='is',then='was',present='dir',past='ydi'] of people){
  if(az?azKey(who)!==local[1]:subject.toLowerCase()!==range[1]||owner!==range[3]||![now,then].includes(range[2]))continue;
  const person=({mən:1,sən:2,biz:4,siz:5})[who]||3;
  for(const [part,stem] of [['',''],...bands]){
   if(!az&&part!==(range[4]||''))continue;
   const head=ageCases[person].rows.find(r=>r.id===(part?'gen':'loc')).plural;
   const base=join(head,stem);
   const ending=s=>base.endsWith('ə')?s:s.replaceAll('i','ı').replaceAll('ə','a').replaceAll('k','q');
   const before=az?local[3]===azKey(base+ending(past)):range[2]===then;
   const result=base+ending(before?past:present);
   if(az&&local[3]!==azKey(result))continue;
   const azText=join(who==='o'?'o,':who,part?n:n+'l'+rootHarmony(n).I,result);
   const neutral=who==='o',approx=az&&!part&&(raw===azKey(n)||/^\d/u.test(raw));
   const span=part==='mid'?'mid-'+ages[index]:join(part,ages[index]);
   const en=join(neutral?'they':subject,neutral?before?'were':'are':before?then:now,
    approx?'around '+(index+2)*10:join('in',neutral?'their':owner,span));
   return {word:'yaş',az:az?line:azText,en:az?en:line};
  }
 }
}
function read(text,lang){
 if(!text||text.length>180||/[\n\r;@/"“”«»]/u.test(text))return;
 const raw=text.normalize('NFC').trim().replace(/[ \t]+/gu,' ');
 const end=raw.match(/[.!?…]+$/u)?.[0]||'';
 const line=raw.slice(0,raw.length-end.length);
 const az=lang==='az';
 // Only fill missing accents. An explicit ö in döndü is a different verb.
 if(az&&/(?:^| )dön/iu.test(line))return;
 let key=az?azKey(line):expand(line);
 if(!end.includes('?')&&(az?key.includes(' yaslar'):key.includes(' in '))){
  const age=ageReading(line,az);
  if(age)return {completeClause:true,word:age.word,az:cap(age.az,'az')+end,en:cap(age.en,'en')+end};
 }
 if(!(az?/(?:^| )(?:uc|kesil|get|ged|gel|son|qay[iı][td]|dayan|don|bit|qurtar|tuken|cat|bat|gicellen|bulan|burxul|agri)\w+(?: biler)?$/u:
  /\b(?:collaps\w*|cav\w*|go\w*|went|came|com\w*|cut|drop\w*|stop\w*|died|die\w*|froze\w*|freez\w*|run\w*|ran|enough|los\w*|twist\w*|sprain\w*|hurt\w*|feel\w*|felt|dizzy|nauseous|queasy|spin\w*|spun|fail\w*)\b/u).test(key))return;
 if(!lookup.az.size)setup();
 const {key:timeless,period}=timeFrame(key,az);
 const leading=az?modifier(timeless,true):{key:timeless};
 key=leading.key;
 if(!az){
  key=key.replace(/^(i|we|you|they|he|she) (?:am|are|is) (not )?(dizzy|nauseous|queasy)$/u,
   (_,who,no,state)=>join(who,/^(?:he|she)$/u.test(who)?no?'does not feel':'feels':no?'do not feel':'feel',state))
   .replace(/^(?:am|is|are) (i|we|you|they|he|she) (dizzy|nauseous|queasy)$/u,(_,who,state)=>join(/^(?:he|she)$/u.test(who)?'does':'do',who,'feel',state));
 }
 const front=!az&&key.match(/^(am|is|are|was|were|have|has|had|will|did|does|do|might|could|may) (not )?/u);
 if(front)key=key.slice(front[0].length);
 const parts=key.split(' ');
 for(let n=Math.min(5,parts.length-1);n>=1;n--){
  const head=parts.slice(0,n).join(' ');
  const rows=lookup[lang].get(head);
  if(!rows)continue;
  const rest=parts.slice(n).join(' ');
  const inner=az&&!period?timeFrame(rest,true):{key:rest};
  const mod=modifier(join(front&&front[1],front&&front[2]&&'not',inner.key),az);
  if(leading.local&&mod.local)continue;
  const adverb=leading.local?leading:mod;
  for(const row of rows){
   let part=mod.key;
   if(!az&&row.tail){
    if(!part.endsWith(' '+row.tail))continue;
    part=part.slice(0,-row.tail.length-1);
   }
   const record=paradigms(row)[lang].get(part);
   if(!record||front&&front[1]!==record.aux)continue;
   const time=period||inner.period;
   const punct=end||(front||record.ask?'?':'');
   const local=join(period?.az,leading.local,row.local,inner.period?.az,mod.local,record.local);
   const en=az?join(enForm(row,record.tense,record.no,punct.includes('?'),adverb.en!=='again'&&adverb.en),
    adverb.en==='again'&&'again',time?.en):line;
   // A spelling hint must keep an explicit owner and the original word order.
   const exact=az&&azKey(local)!==azKey(line)?line:local;
   return {completeClause:true,word:row.v.word,az:cap(exact,'az')+punct,en:cap(en,'en')+punct};
  }
 }
}
// A structure immediately governing uçmaq can also disambiguate a clause
// in a longer sentence. Leave paths (damdan, binanın üstündən) to 'fly'.
const structurePattern=new RegExp('(^|[^\\p{L}\\p{M}])('+structures.map(([word])=>word).join('|')+'|damı|divarı|tavanı)((?: (?:artıq|birdən|yenə|yenidən))? )(uç[\\p{L}]+(?: bilər)?)(?![\\p{L}\\p{M}])','giu');
function clarify(text){
 if(!/uç/iu.test(text)||/külək|qasırğa|fırtına/iu.test(text))return text;
 const records=paradigms({v:collapsed,p:2,person:2}).az;
 return text.replace(structurePattern,(all,start,noun,space,form)=>{
  const entry=records.get(azKey(form));
  if(!entry||entry.ask||entry.local!==form)return all;
  const tense=entry.tense==='present_continuous'?'present':entry.tense;
  return start+noun+space+azForm(verb('çökmək','collapse'),tense,entry.no,2);
 });
}
root.SozStateReadings={read,clarify};
})(globalThis);
