// An action can encode the mode ("walk"), transport ("take the train")
// or a passenger ("drive me"). Accept only routes we can read in full.
// Locations with possessive endings need e.g. limanına, not limana.
const ordinary=[
 ['home','evə','evdən'],['work','işə','işdən'],['school','məktəbə','məktəbdən'],
 ['class','dərsə','dərsdən'],['practice','məşqə','məşqdən'],['university','universitetə','universitetdən'],
 ['the office','ofisə','ofisdən'],['the library','kitabxanaya','kitabxanadan'],
 ['the train station','vağzala','vağzaldan'],['the station','stansiyaya','stansiyadan'],
 ['the hotel','otelə','oteldən'],['the beach','çimərliyə','çimərlikdən'],
 ['the airport','hava limanına','hava limanından'],['the post office','poçt şöbəsinə','poçt şöbəsindən'],
 ['the bus stop','dayanacağa','dayanacaqdan'],['the bridge','körpüyə','körpüdən'],
 ['the park','parka','parkdan'],['the market','bazara','bazardan'],
 ['the bank','banka','bankdan'],['the shop','mağazaya','mağazadan'],
 ['the stadium','stadiona','stadiondan'],['the museum','muzeyə','muzeydən'],
 ['the restaurant','restorana','restorandan'],['the supermarket','supermarketə','supermarketdən'],
 ['the gym','idman zalına','idman zalından'],['the pool','hovuza','hovuzdan'],
 ['the old town','köhnə şəhərə','köhnə şəhərdən'],['the village','kəndə','kənddən'],['the city','şəhərə','şəhərdən'],
 ['the city center','şəhərin mərkəzinə','şəhərin mərkəzindən'],
 ['the hospital','xəstəxanaya','xəstəxanadan'],['the garden','bağa','bağdan'],
 ['the sea','dənizə','dənizdən'],['the coast','sahilə','sahildən'],
 ['the car','maşına','maşından'],['the concert','konsertə','konsertdən'],
 ['the game','oyuna','oyundan'],['the meeting','görüşə','görüşdən'],
 ['here','bura','buradan'],['there','ora','oradan']
];
const extras=[
 ['hər gün','every day'],['hər səhər','every morning'],['hər axşam','every evening'],
 ['hər həftə','every week'],['günaşırı səhərlər','every other morning'],['günaşırı axşamlar','every other evening'],['iki aydan bir','every two months'],['iki ildən bir','every two years'],['günaşırı','every other day'],['iki gündən bir','every two days'],
 ['həftəaşırı','every other week'],['iki həftədən bir','every two weeks'],
 ['dünən axşam','last night'],['bu səhər','this morning'],['səhər tezdən','early in the morning'],
 ['səhər','in the morning'],['axşam','in the evening'],
 ['məktəbdən sonra','after school'],['işdən sonra','after work'],['oyundan sonra','after the game'],
 ['hər bazar günü','every Sunday'],['həftədə iki dəfə','twice a week'],['həftədə üç dəfə','three times a week']
];
const modeName={bus:'avtobusla',train:'qatarla',plane:'təyyarə ilə',car:'maşınla',bike:'velosipedlə',
 bicycle:'velosipedlə',taxi:'taksi ilə',subway:'metro ilə',metro:'metro ilə',foot:'piyada'};
const stems={
 'getmək':{stem:'get',vowelStem:'ged'},'gəlmək':{stem:'gəl'},'qayıtmaq':{stem:'qayıt',vowelStem:'qayıd'},
 'aparmaq':{stem:'apar'}
};
const passengers=new Map([['me','məni'],['you','səni'],['him','onu'],['her','onu'],['us','bizi'],
 ['them','onları'],['the children','uşaqları'],['my children','uşaqlarımı']]);
const riders=new Map([...passengers].map(([en,az])=>[az,en]));
riders.set('onu','them');
riders.set('sizi','you');
const people=new Map([['i',0],['you',1],['he',2],['she',2],['we',3],['they',5]]);
const adverbs=new Map([['usually','adətən'],['normally','adətən'],['often','tez-tez'],['always','həmişə'],['never','heç vaxt']]);
const groupNames=new Map([['the children','uşaqlar'],['my friends','dostlarım'],['the guests','qonaqlar'],
 ['the tourists','turistlər'],['the students','tələbələr'],['the passengers','sərnişinlər']]);
const motion=[
 ['walk','walked','walking','foot'],['drive','drove','driving','car'],
 ['cycle','cycled','cycling','bike'],['bike','biked','biking','bike'],
 ['ride','rode','riding','bike'],['take','took','taking'],['travel','traveled','traveling'],
 ['go','went','going'],['return','returned','returning'],['come','came','coming']
];
const join=(...parts)=>parts.filter(Boolean).join(' ');
const direction=p=>/^(?:home|here|there)$/u.test(p.en)?p.en:'to '+p.en;
const pathEn=({from,to})=>{
 const origin=from&&'from '+from.en;
 return to&&direction(to)===to.en?join(to.en,origin):join(origin,to&&direction(to));
};
const routeAz=({from,to})=>join(from?.from,to?.to);
const accepted=(from,to)=>from&&to&&from.to===to.to?null:{from,to};

export function journeyReader({fold,enKey,verbs,transport,times,english,declined,subjects,actors,copulas}){
 const places=new Map(),forms=new Map();
 for(const [en,to,from] of ordinary){
  const item={en,to,from};
  places.set(en,item);
  for(const role of ['to','from'])forms.set(fold(item[role]),{...item,role});
 }
 for(const [other,original] of [['the store','the shop'],['the school','school'],['the university','university'],
  ['the city centre','the city center'],['the center of town','the city center'],['the centre of town','the city center'],['the railway station','the train station']])places.set(other,places.get(original));
 const enPlace=key=>places.get(key)||english.get(key);
 const azPlace=key=>forms.get(key)||declined.get(key);
 const when=times.concat(extras.map(([az,en])=>({az,en,key:fold(az),eng:enKey(en)})));
 const endings=when.slice().sort((a,b)=>b.eng.length-a.eng.length);
 const starts=when.slice().sort((a,b)=>b.key.length-a.key.length);
 const modes=transport.concat([['avtomobillə','by car'],['velosiped ilə','by bike'],
  ['taksiylə','by taxi'],['maşın ilə','by car']].map(([az,en])=>({az,en,key:fold(az)})));
 const motions=new Map(),compound=new Map();
 const hadTo=(stem,p)=>verbs.make(stem,'necessity',2,false).replace(/d[ıiuü]r$/u,'')+' '+verbs.make({stem:'ol'},'past',p,false);
 for(const [word,stem] of Object.entries(stems)){
  for(let p=0;p<6;p++){
   const add=(tense,form)=>compound.set(fold(form),{p,tense,form,word,negative:false});
   add('had_to',hadTo(stem,p));
   add('can',verbs.make(stem,'converb_a',p,false)+' '+verbs.make({stem:'bil'},'aorist',p,false));
   add('want',word+' '+verbs.make({stem:'istə'},'present',p,false));
  }
  for(let p=0;p<6;p++)for(const tense of ['present','past','future','perfect','past_continuous','past_necessity','necessity'])
   for(const negative of [false,true]){
    const form=verbs.make(stem,tense,p,negative);
    motions.set(fold(form),{p,tense,negative,form,word});
   }
 }
 function readRouteEn(body){
  const direct=/^(home|here|there)(?: from (.+))?$/u.exec(body);
  const parts=direct||/^(?:from (.+?) to (.+)|to (.+?) from (.+)|from (.+)|to (.+))$/u.exec(body);
  if(!parts)return;
  const start=direct?direct[2]:parts[1]||parts[4]||parts[5];
  const end=direct?direct[1]:parts[2]||parts[3]||parts[6];
  const from=start&&enPlace(start),to=end&&enPlace(end);
  if(start&&!from||end&&!to||!direct&&to&&direction(to)===to.en)return;
  return accepted(from,to);
 }
 function readRouteAz(body){
  const item=azPlace(body);
  if(item)return {[item.role]:item};
  for(let i=body.indexOf(' ');i>0;i=body.indexOf(' ',i+1)){
   const from=azPlace(body.slice(0,i)),to=azPlace(body.slice(i+1));
   if(from?.role==='from'&&to?.role==='to')return accepted(from,to);
  }
 }
 function readEn(key,question){
  key=key.replace(/ every other (day|week|month|year)$/u,' every two $1s');
  const time=endings.find(t=>key.endsWith(' '+t.eng));
  if(time)key=key.slice(0,-time.eng.length-1);
  key=key.replace(/\b(did|do|does)n't\b/gu,'$1 not').replace(/\bwon't\b/gu,'will not').replace(/\bcan(?:not|'t)\b/gu,'can not')
   .replace(/\b(do|does|did) not (usually|normally|often) /u,'$2 $1 not ');
  const polite=key.startsWith('could you ');
  if(polite)key='can you '+key.slice(10);
  const group=[...groupNames.keys()].find(name=>key.startsWith(name+' '));
  if(group)key='they'+key.slice(group.length);
  const m=/^(?:(did|do|does|am|is|are|can|will) )?(i|you|we|they|she|he) (?:(usually|normally|often|always|never) )?(?:(did|do|does|am|is|are|can|will|had to|have to|has to|want to|wants to) )?(not )?([a-z]+) (.+)$/u.exec(key);
  if(!m)return;
  let [,front,who,adverb,aux,not,verb,body]=m;
  if(front&&aux||question&&!front||not&&(!front&&!aux||adverb==='never'||adverb==='always'))return;
  aux=front||aux;
  const p=polite?4:people.get(who),third=p===2;
  if((aux==='does'||aux==='has to'||aux==='wants to')&&!third||
   (aux==='do'||aux==='have to'||aux==='want to')&&third)return;
  const action=motion.find(([base,past,ing])=>[base,past,ing,base+(base==='go'?'es':'s')].includes(verb));
  if(!action)return;
  const [base,past,ing,kind]=action;
  let tense='present';
  if(['am','is','are'].includes(aux)){
   if(verb!==ing||aux!==(third?'is':copulas[p]))return;
  }else if(aux){
   if(verb!==base||not&&aux.endsWith(' to'))return;
   if(aux==='did'||aux==='had to')tense='past';
   if(aux==='will')tense='future';
  }else if(verb===past)tense='past';
  else if(verb!==base+(third?(base==='go'?'es':'s'):''))return;

  let mode=kind,passenger,bike;
  if(base==='take'){
   const ride=/^(?:the (bus|train|subway|metro)|a (taxi|bus|train)) (.+)$/u.exec(body);
   if(!ride)return;
   mode=ride[1]||ride[2];body=ride[3];
  }else if(base==='ride'){
   const rider=/^(my|your|his|her|our|their|a|the) (?:bike|bicycle) (.+)$/u.exec(body);
   if(!rider||!['a','the',({i:'my',you:'your',she:'her',he:'his',we:'our',they:'their'})[who]].includes(rider[1]))return;
   bike=({my:'velosipedimlə',your:'velosipedinlə',his:'velosipedi ilə',her:'velosipedi ilə',our:'velosipedimizlə',their:'velosipedləri ilə'})[rider[1]];
   body=rider[2];
  }else if(base==='drive'){
   const object=[...passengers.keys()].find(x=>body.startsWith(x+' '));
   if(object){
    passenger=passengers.get(object);
    body=body.slice(object.length+1);
   }
  }else if(!mode){
   const suffix=/ (?:by (bus|train|plane|car|bike|bicycle|taxi|subway|metro)|on (foot))$/u.exec(body);
   if(!suffix)return;
   mode=suffix[1]||suffix[2];body=body.slice(0,suffix.index);
  }
  const back=body.startsWith('back ');
  const path=readRouteEn(back?body.slice(5):body);
  if(!path||back&&passenger||polite&&(!passenger||not))return;
  const word=passenger?'aparmaq':back||base==='return'?'qayıtmaq':base==='come'?'gəlmək':'getmək';
  const neg=!!not||adverb==='never';
  if(neg&&adverb&&aux?.endsWith(' to'))return;
  let v;
  if(aux==='can'){
   v=verbs.make(stems[word],'converb_a',p,false)+' '+verbs.make({stem:'bil'},neg?'present':'aorist',p,neg);
  }else if(aux?.endsWith(' to')){
   v=aux.startsWith('want')?word+' '+verbs.make({stem:'istə'},'present',p,false):
    tense==='past'?hadTo(stems[word],p):
     verbs.make(stems[word],'necessity',p,false);
  }else v=verbs.make(stems[word],tense,p,neg);
  return {az:join(groupNames.get(group),third&&'o,',time?.az,adverbs.get(adverb),passenger,routeAz(path),bike||modeName[mode],v),word,p,ask:!!front};
 }

 function readAz(key,ask){
  const last=key.lastIndexOf(' ');
  const v=compound.get(key.slice(key.lastIndexOf(' ',last-1)+1))||motions.get(key.slice(last+1));
  if(!v)return;
  let body=key.slice(0,-fold(v.form).length-1);
  const group=v.p===5&&[...groupNames].find(([,az])=>body.startsWith(fold(az)+' '));
  const who=group?group[1]:subjects[v.p],explicit=fold(who);
  const before=body.startsWith(explicit+' ');
  if(before)body=body.slice(explicit.length+1);
  const time=starts.find(t=>body.startsWith(t.key+' '));
  if(time)body=body.slice(time.key.length+1);
  const after=!before&&body.startsWith(explicit+' ');
  if(after)body=body.slice(explicit.length+1);
  let passenger;
  if(v.word==='aparmaq'){
   passenger=[...riders.keys()].find(w=>body.startsWith(fold(w)+' '));
   if(!passenger)return;
   body=body.slice(fold(passenger).length+1);
  }
  // A contrast in front of the verb has the opposite order in English.
  const contrast=/^(.*?)(?:^| )(\p{L}+(?: ile)?) yox, (\p{L}+(?: ile)?)$/u.exec(body);
  let excluded;
  if(contrast){
   excluded=modes.find(m=>m.key===contrast[2]);
   if(!excluded||excluded.key===contrast[3])return;
   body=join(contrast[1],contrast[3]);
  }
  const modesHere=modes.filter(m=>body.startsWith(m.key+' ')||body.endsWith(' '+m.key)||body===m.key);
  if(modesHere.length!==1)return;
  const mode=modesHere[0],first=body.startsWith(mode.key+' ');
  const path=body===mode.key?{}:readRouteAz(first?body.slice(mode.key.length+1):body.slice(0,-mode.key.length-1));
  if(!path||passenger&&(!path.to||mode.en!=='by car'||excluded))return;
  const route=routeAz(path);
  if(excluded&&(v.negative||ask||first||mode.en===excluded.en))return;
  const az=join(before&&who,time?.az,after&&who,passenger,first&&mode.az,route,excluded&&excluded.az+' yox,',!first&&mode.az,v.form);
  if(fold(az)!==key)return;
  const {p,negative,tense,word}=v;
  const walk=!excluded&&mode.en==='on foot'&&word==='getmək';
  const [base,past,part,ing]=passenger?['drive','drove','driven','driving']:walk?['walk','walked','walked','walking']:
   word==='gəlmək'?['come','came','come','coming']:word==='getmək'?['go','went','gone','going']:['return','returned','returned','returning'];
  const habitual=time&&/^(?:hər |günaşırı|iki |həftə)/u.test(time.az);
  const actor=group?group[0]:actors[p];
  let aux,main;
  if(tense==='can'){aux='can';main=base;}
  else if(tense==='want'){aux=ask?'do':'';main='want to '+base;}
  else if(['necessity','past_necessity','had_to'].includes(tense)){
   if(negative||ask)return;
   const obligation=tense==='necessity'?'have to':tense==='had_to'?'had to':(p===0?'was':'were')+' supposed to';
   main=join(obligation,base);
  }
  else if(tense==='present'&&!habitual){aux=copulas[p];main=ing;}
  else if(tense==='past_continuous'){aux=p===0?'was':'were';main=ing;}
  else if(tense==='future'){aux='will';main=base;}
  else if(tense==='perfect'){aux='have';main=part;}
  else if(ask||negative){aux=tense==='past'?'did':'do';main=base;}
  else main=tense==='past'?past:base;
  const lead=ask?join(aux,actor):join(actor,aux);
  const en=join(lead,negative&&'not',main,riders.get(passenger),pathEn(path),!walk&&!passenger&&mode.en,time?.en)+(excluded?', not '+excluded.en:'');
  return {az,en,word,p,ask,mode,tense,negative,route,actor,time,passenger,excluded,path};
 }
 // A missed departure has an actor. Verify the possessive ending
 // independently, even when the person taking the next trip is different.
 const lost=['avtobusu','qatarı','təyyarəni'];
 const lostEn=['the bus','the train','the plane'];
 const missed=new Map(subjects.map((subject,p)=>{
  const form=verbs.make({stem:'qaçır'},'possessive_past',p,false);
  return [fold(form),{form,p}];
 }));
 function withReasonAz(key){
  const m=/^(\p{L}+) (\p{L}+) ucun (.+)$/u.exec(key);
  if(!m)return;
  const vehicle=lost.findIndex(w=>fold(w)===m[1]),owner=missed.get(m[2]);
  const absent=['avtobus','qatar','teyyare'].indexOf(m[1]);
  const trip=readAz(m[3],false);
  if(!trip)return;
  let az,en;
  if(vehicle>=0&&owner){
   az=lost[vehicle]+' '+owner.form;
   en=actors[owner.p]+' missed '+lostEn[vehicle];
  }else if(absent>=0&&m[2]==='gelmediyi'){
   az=['avtobus','qatar','təyyarə'][absent]+' gəlmədiyi';
   en=lostEn[absent]+" didn't come";
  }else return;
  return {...trip,az:az+' üçün '+trip.az,en:trip.en+' because '+en};
 }
 function withReasonEn(key){
  const m=/^(i|you|he|she|we|they) missed the (train|bus|plane) and (had to .+)$/u.exec(key);
  if(!m)return;
  const trip=readEn(m[1]+' '+m[3],false);
  if(!trip)return;
  const obj=lost[lostEn.indexOf('the '+m[2])];
  const verb=verbs.make({stem:'qaçır'},'past',trip.p,false);
  return {...trip,az:join(trip.p===2&&'o,',obj,verb,'və',trip.az.replace(/^o, /u,''))};
 }
 // In a chain such as “... çıxıb ... getdik”, the final past form
 // supplies the subject for both actions. Never infer it from a name.
 function departureAz(key){
  const parts=key.split(' cixib ');
  if(parts.length!==2)return;
  const trip=readAz(parts[1],false);
  if(!trip||trip.tense!=='past'||trip.negative||!trip.path.to||trip.path.from||
    trip.time||trip.actor!==actors[trip.p]||trip.excluded)return;
  const who=subjects[trip.p];
  const explicit=parts[0].startsWith(fold(who)+' ');
  const first=explicit?parts[0].slice(who.length+1):parts[0];
  const time=starts.find(t=>first.startsWith(t.key+' '));
  const from=azPlace(time?first.slice(time.key.length+1):first);
  if(from?.role!=='from'||from.to===trip.path.to.to)return;
  const az=join(explicit&&who,time?.az,from.from,'çıxıb',trip.az);
  if(fold(az)!==key)return;
  const en=join(trip.actor,'left',from.en,'and',trip.en.slice(trip.actor.length+1),time?.en);
  return {...trip,az,en};
 }
 function contrastAz(key){
  const pair=key.split(', ');
  if(pair.length!==2)return;
  const a=readAz(pair[0],false),b=readAz(pair[1],false);
  if(!a?.negative||!b||b.negative||a.p!==b.p||a.tense!==b.tense||
    a.word!==b.word||a.mode.en===b.mode.en)return;
  if(a.passenger||b.passenger||b.excluded||a.actor!==b.actor)return;
  const simple=a.route===b.route&&a.time===b.time&&a.word!=='getmək';
  return {...b,az:a.az+', '+b.az,en:simple?b.en+', not '+a.mode.en:a.en+', but '+b.en};
 }
 // The ablative names an event in "dərsdən sonra", while the dative
 // names a destination. Keep both when the trip is reported indirectly.
 const activities=[['class','dərsdən'],['work','işdən'],['school','məktəbdən'],
  ['practice','məşqdən'],['the game','oyundan'],['the meeting','görüşdən'],
  ['lunch','nahardan'],['dinner','şam yeməyindən'],['breakfast','səhər yeməyindən']];
 const sequence=[];
 for(const [activity,ablative] of activities){
  for(const [en,az] of [['before','əvvəl'],['after','sonra']]){
   const time=ablative+' '+az;
   sequence.push({en:en+' '+activity,az:time,key:fold(time)});
  }
 }
 const statements=subjects.map((subject,p)=>{
  const participle=verbs.make(stems['getmək'],'possessive_past',p,false);
  const object=participle+(/[ıiuü]$/u.test(participle)?'n':'')+verbs.harmony(participle).I;
  const say=verbs.make({stem:'de'},'past',p,false);
  return {p,subject,object,say,ending:fold(object+' '+say)};
 });
 function reported(key,lang){
  if(lang==='az'){
   for(const {subject,p,ending} of statements){
    if(!key.endsWith(' '+ending))continue;
    const base=key.slice(0,-ending.length-1);
    const phrase=base.startsWith(fold(subject)+' ')?base.slice(subject.length+1):base;
    const time=sequence.find(t=>phrase.startsWith(t.key+' '));
    if(!time)continue;
    const place=azPlace(phrase.slice(time.key.length+1));
    if(place?.role!=='to')continue;
    return {p,az:key,en:join(actors[p],'said',actors[p],'went',direction(place),time.en)};
   }
  }else{
   const m=/^(i|we|you|he|she|they) said (?:that )?\1 (?:went|had gone) (.+) ((?:after|before) .+)$/u.exec(key);
   if(!m)return;
   const place=enPlace(m[2].replace(/^to /u,''));
   const time=sequence.find(t=>t.en===m[3]);
   if(!place||!time)return;
   const {p,subject,object,say}=statements[people.get(m[1])];
   return {p,en:key,az:join(subject+(p===2?',':''),time.az,place.to,object,say)};
  }
 }
 return (text,lang,ask)=>{
  if(!ask&&/(?:sonra|əvvəl|\bsaid\b)/iu.test(text)){
   const trip=reported(lang==='az'?fold(text):enKey(text),lang);
   if(trip)return {...trip,[lang]:text};
  }
  if(lang==='az'){
   const key=fold(text);
   if(!modes.some(m=>key.includes(m.key)))return;
   return readAz(key,ask)||(!ask&&(withReasonAz(key)||contrastAz(key)||departureAz(key)))||undefined;
  }
  const key=enKey(text);
  if(!/\b(?:walk\w*|drove|driv\w*|cycl\w*|bik\w*|rid\w*|rode|taken?|takes|taking|took|by|on foot)\b/u.test(key))return;
  if(!ask&&key.includes(' and ')){
   // Only coordinate independently understood actions with an inherited
   // subject. Never assume that an omitted auxiliary has changed tense.
   const pair=key.split(' and '),subject=/^(i|we|you|he|she|they) /u.exec(key)?.[1];
   if(pair.length===2&&subject){
    const a=readEn(pair[0],false),b=readEn(subject+' '+pair[1],false);
    const past=/^(?:walked|drove|cycled|biked|rode|took|went|came|returned|traveled) /u;
    if(a&&b&&past.test(pair[0].slice(subject.length+1))&&past.test(pair[1]))
     return {...b,az:a.az+' və '+b.az.replace(/^o, /u,''),en:text};
   }
  }
  const match=readEn(key,ask)||(!ask&&withReasonEn(key));
  if(match)return {...match,en:text};
 };
}

// Longer sentences keep their original wording and topic. Restore only
// a missing mode at the same destination, without moving a verb or changing
// its person, tense or polarity. Avoid quotations and ambiguous attachments.
const unsafe=/[\n\r@#\x60“”"«»<>]|https?:\/\/|\bwww\./iu;
const azMovement='(?:get(?:di|mə|mi|mı|mək)|ged(?:i|ə|ər)|qayıt(?:dı|ma|mı)|qayıd(?:ı|a))\\p{L}*';
const destinations=new Map(ordinary.map(([en,to])=>[to,/^(home|here|there)$/u.test(en)?en:'to '+en]));
export function journeyDestinations(){return destinations.entries()}
const englishDestinations=new Map([...destinations].map(([az,en])=>[en,az]));
englishDestinations.set('to the store','mağazaya');
englishDestinations.set('to the city centre','şəhərin mərkəzinə');
const enSteps=new RegExp('\\b(walk(?:s|ed|ing)?|driv(?:e|es|ing)|drove|cycl(?:e|es|ed|ing)|bik(?:e|es|ed|ing)) (?:back )?(?:from (?:the )?[a-z]{2,24} )?('+
 [...englishDestinations.keys()].map(d=>d.replace('to the ','to (?:the|a) ')).join('|')+')\\b(?![-’\x27]| (?:office|page|team|from home|harder|together on|out|on a|for a living)\\b)','giu');
const azSteps=new RegExp('(?<!\\p{L})('+[...destinations.keys()].join('|')+') (piyada|maşınla|avtobusla|velosipedlə|qatarla|taksi ilə|metro ilə) '+azMovement+'(?!\\p{L})','gu');
// The locative is the ablative minus its final n, including possessor
// compounds (hava limanından → hava limanında). Only an explicit route
// licenses turning this into a destination (hava limanına).
const locatives=new Map(ordinary.map(([,to,from])=>[to,from.slice(0,-1)]));
const travelTerms=/\b(?:by (?:bus|bike|bicycle|car|train|taxi|metro)|on foot|walk\w*|driv\w*|drove|cycl\w*|bik\w*)\b/iu;
const how={piyada:'on foot',maşınla:'by car',avtobusla:'by bus',velosipedlə:'by bike',qatarla:'by train','taksi ilə':'by taxi','metro ilə':'by metro'};
const modesAz=/(?:^|\s)(?:piyada|ayaqla|maşınla|avtomobillə|velosipedlə|sür\p{L}*|qatarla|avtobusla|metro ilə|taksi ilə|velosiped ilə)(?!\p{L})/iu;
export function restoreJourneyMode(input,answer,lang){
 if(input.length>550||!answer||unsafe.test(input)||unsafe.test(answer))return answer;
 if(lang==='en'){
  if(!travelTerms.test(input)||modesAz.test(answer))return answer;
  const trips=[...input.matchAll(enSteps)];
  if(!trips.length||trips.length>2)return answer;
  const target=answer.toLocaleLowerCase('az');
  if(target.length!==answer.length)return answer;
  const used=new Set(),edits=[];
  for(const [,verb,route] of trips){
   const to=englishDestinations.get(route.toLowerCase().replace(/^to a /u,'to the '));
   if(!to||used.has(to)||input.toLowerCase().split(route.toLowerCase()).length!==2)return answer;
   used.add(to);
   // When the pack supplied “at” or “towards” for a destination,
   // require a single final movement with no competing clause.
   const direct=trips.length===1&&!/[,;:\n]|\b(?:and|but|while|before|after|towards?|via)\b/iu.test(input)&&
    !/[;:\n]|[.!?]\s|\s(?:və|amma|sonra|lakin)\s/u.test(target);
   const place=direct?'(?:'+to+'|'+locatives.get(to)+')':to;
   const exact=new RegExp('(?<!\\p{L})('+to+') ((?:tək |təkbaşına |birlikdə )?)(?='+azMovement+'(?!\\p{L}))','gu');
   let matches=[...target.matchAll(exact)];
   if(!matches.length&&direct){
    const loose=new RegExp('(?<!\\p{L})('+place+') (?:tərəf |doğru )?((?:tək |təkbaşına |birlikdə )?)(?='+azMovement+'[.!?…]*\\s*$)','gu');
    matches=[...target.matchAll(loose)];
   }
   if(matches.length!==1)return answer;
   const [{index,0:span,1:found,2:modifier}]=matches;
   if(direct&&[...target.matchAll(new RegExp('(?<!\\p{L})'+place+'(?!\\p{L})','gu'))].length!==1)return answer;
   const mode=/^walk/iu.test(verb)?'piyada':/^dr/iu.test(verb)?'maşınla':'velosipedlə';
   const stem=answer.slice(index,index+found.length);
   const destination=found===to?stem:/^\p{Lu}/u.test(stem)?to[0].toLocaleUpperCase('az')+to.slice(1):to;
   edits.push({index,length:span.length,phrase:destination+' '+modifier+mode+' '});
  }
  for(const {index,length,phrase} of edits.sort((a,b)=>b.index-a.index)){
   answer=answer.slice(0,index)+phrase+answer.slice(index+length);
  }
  return answer;
 }
 if(!modesAz.test(input)||travelTerms.test(answer)||/\b(?:ride|rode|rides|taking|take|took|bus|train|car|vehicle|foot|taxi|subway|metro|bicycle)\b/iu.test(answer))return answer;
 const steps=[...input.toLocaleLowerCase('az').matchAll(azSteps)];
 if(steps.length!==1)return answer;
 const [,to,mode]=steps[0];
 if(input.toLocaleLowerCase('az').split(to).length!==2)return answer;
 const movement=new RegExp('\\b(go|goes|gone|going|went|return(?:s|ed|ing)?) (?:back )?'+destinations.get(to)+'\\b','giu');
 const matches=[...answer.matchAll(movement)];
 if(matches.length!==1)return answer;
 const [{0:span,1:verb,index}]=matches;
 if(/^(?:[-’']| (?:office|page|team|out|on a|for a living)\b)/iu.test(answer.slice(index+span.length)))return answer;
 const map={go:'walk',goes:'walks',going:'walking',went:'walked',gone:'walked'};
 const walk=mode==='piyada'&&map[verb.toLowerCase()];
 const fixed=walk?(/^[A-Z]/u.test(verb)?'W'+walk.slice(1):walk)+span.slice(verb.length):span+' '+how[mode];
 return answer.slice(0,index)+fixed+answer.slice(index+span.length);
}
