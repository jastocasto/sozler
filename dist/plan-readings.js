// -acaqdım/-əcəkdim places a future action in the past. Keep it distinct
// from a present intention (fikrindəyəm), an imminent event (üzrəyəm)
// and motion to a destination. Only consume a complete, known action.
(function(root){
'use strict';
if(root.SozPlanReadings)return;
const {actionFrames,azKey}=root.SozReadingMatches;
const {make}=root.ConjugationEngine||require('./conjugation-engine.js');
const join=(...parts)=>parts.filter(Boolean).join(' ');
const cap=(s,l)=>s[0].toLocaleUpperCase(l)+s.slice(1);
const subjects=['mən','sən','o','biz','siz','onlar'];
const actors=['I','you','they','we','you','they'];
const when=[
 ['dünən axşam','last night'],['bu axşam','tonight'],['bu gün','today'],['bu səhər','this morning'],
 ['dünən','yesterday'],['sabah','tomorrow'],['sabah səhər','tomorrow morning'],['axşam','in the evening'],
 ['səhər','in the morning'],['keçən həftə','last week'],['gələn həftə','next week'],
 ['bu həftə','this week'],['sonra','later'],['bir az sonra','a little later'],['indi','now']
].sort((a,b)=>b[0].length-a[0].length);
const turns=[
 ['unutdum','I forgot'],['unutduq','we forgot'],['vaxtım olmadı',"I didn't have time"],
 ['vaxtımız olmadı',"we didn't have time"],['fikrimi dəyişdim','I changed my mind'],
 ['fikrimizi dəyişdik','we changed our minds'],['yağış başladı','it started raining'],
 ['yağış yağmağa başladı','it started to rain'],['alınmadı',"it didn't work out"],
 ['bacarmadım',"I couldn't"],['bacarmadıq',"we couldn't"],['gec idi','it was late'],
 ['telefonum söndü','my phone died'],['o xəstələndi','they got sick']
];
// Keep competing inflections until the object has been checked. With a
// Latin keyboard, dəyəcəkdin (touch) and deyəcəkdin (say) look identical.
function ending(v,row){
 const k=azKey(v);
 if(!tails.has(k))tails.set(k,[]);
 tails.get(k).push(row);
}
const tails=new Map(),openings=new Map(),azActions=new Map(),enActions=new Map(),verbs=new Map();
const add=(map,key,value)=>{if(!map.has(key))map.set(key,value)};
const travelVerbs=['getmək','gəlmək','qayıtmaq','çatmaq'];
function action(word,object,english,target,sense){
 const inf=word.split(' ').at(-1),stem=inf.slice(0,-3);
 const item={word,object,inf,english,target,sense};
 add(azActions,azKey(join(object,inf)),item);
 add(enActions,english.toLowerCase(),item);
 if(verbs.has(inf))return;
 const vowelStem=({get:'ged',et:'ed',qayıt:'qayıd',azalt:'azald'})[stem];
 verbs.set(inf,{stem,vowelStem});
 for(let p=0;p<6;p++)for(const neg of [false,true]){
  const v=make(verbs.get(inf),'future_past',p,neg);
  ending(v,{kind:'pastPlan',past:true,p,neg,v,inf});
  if(travelVerbs.includes(inf)){
   const next=make(verbs.get(inf),'future',p,neg);
   ending(next,{kind:'will',p,neg,v:next,inf});
  }
 }
}
function prepare(){
 if(tails.size)return;
 for(const [word,object,english,target,sense] of actionFrames())action(word,object,english,target,sense);
 for(const [word,english] of [
  ['gəlmək','come'],['getmək','go'],['çatmaq','arrive'],['işləmək','work'],
  ['görüşmək','meet'],['başlamaq','start'],['bitirmək','finish'],['danışmaq','speak'],
  ['qayıtmaq','come back'],['qalmaq','stay'],['gözləmək','wait'],['yazmaq','write'],
  ['oxumaq','read'],['yatmaq','go to bed'],['oynamaq','play'],['qaçmaq','run']
 ])action(word,'',english);
 for(const [word,object,en] of [
  ['getmək','evə','go home'],['getmək','ora','go there'],['getmək','işə','go to work'],
  ['getmək','məktəbə','go to school'],['getmək','Bakıya','go to Baku'],['getmək','məşqə','go to practice'],
  ['gəlmək','evə','come home'],['gəlmək','bura','come here'],['gəlmək','Bakıya','come to Baku'],
  ['qayıtmaq','evə','return home'],['qayıtmaq','işə','return to work'],['qayıtmaq','Bakıya','return to Baku'],
  ['yola düşmək','yola','leave'],['yola düşmək','yola','depart'],['çıxmaq','evdən','leave the house'],
  ['çıxmaq','çölə','go out'],['çıxmaq','','go out'],['çıxmaq','işdən','quit my job'],
  ['almaq','yeni ev','buy a new house'],['almaq','ev','buy a house'],['almaq','bilet','buy a ticket'],
  ['etmək','bunu','do this'],['razılaşmaq','bununla','agree to this'],
  ['göndərmək','məktubu','send the letter'],['yazmaq','məktub','write a letter'],
  ['zəng etmək','zəng','call'],
  ['demək','','say'],['etmək','','do'],['kömək etmək','kömək','help'],['danışmaq','bu barədə','talk about this']
 ])action(word,object,en);
 for(const [i,who] of ['me','you','them','us','you','them'].entries()){
  const dat=['mənə','sənə','ona','bizə','sizə','onlara'][i],acc=['məni','səni','onu','bizi','sizi','onları'][i];
  for(const [word,object,en] of [
   ['demək',dat,'tell '+who],['yazmaq',dat,'write to '+who],['kömək etmək',dat+' kömək','help '+who],
   ['gözləmək',acc,'wait for '+who],['görmək',acc,'see '+who],
   ['qarşılamaq',acc+' stansiyada','meet '+who+' at the station'],
   ['görüşmək',['mənimlə','səninlə','onunla','bizimlə','sizinlə','onlarla'][i],'meet '+who]
  ])action(word,object,en,i);
 }
 // Both plural and polite singular use the siz endings. An unmarked
 // English "you" takes the informal singular, as in the study tables.
 for(const p of [0,1,3,5,4,2])for(const past of [true,false])for(const neg of [false,true]){
  for(const kind of ['pastPlan','plan','about']){
   if(kind==='pastPlan'&&!past||kind==='about'&&neg)continue;
   let v;
   if(kind!=='pastPlan'){
    const base=kind==='about'?'üzrə':'fikrində';
    const suffix=past?['idim','idin','idi','idik','idiniz','idilər'][p]:['yəm','sən','dir','yik','siniz','dirlər'][p];
    const negative=past?['deyildim','deyildin','deyildi','deyildik','deyildiniz','deyildilər'][p]:
     ['deyiləm','deyilsən','deyil','deyilik','deyilsiniz','deyillər'][p];
    v=neg?base+' '+negative:base+(past?' ':'')+suffix;
    ending(v,{p,neg,past,kind,v});
   }
   if(kind==='about'&&past){
    const imminent=make({stem:'istə'},'past_continuous',p,false);
    ending(imminent,{p,neg,past,kind,v:imminent,imminent:true});
   }
   const marker=kind==='pastPlan'?'going to':kind==='plan'?'planning to':'about to';
   for(const who of p===2?['he','she']:[actors[p].toLowerCase()]){
    const be=past?(p===0||p===2?'was':'were'):p===0?'am':p===2?'is':'are';
    for(const ask of [true,false]){
     const head=ask?be+' '+who:who+' '+be;
     for(const just of [false,true]){
      if(just&&(neg||kind!=='about'))continue;
      const key=join(head,neg&&'not',just&&'just',marker);
      add(openings,key,{p,neg,past,kind,ask,v,just});
     }
    }
   }
  }
 }
}
const labels={will:'',pastPlan:'going to',plan:'planning to',about:'about to'};
const questionWords={when:'nə vaxt',why:'niyə',where:'hara',what:'nə'};
function validAction(item,row,ask){
 if(!item||item.target===row.p)return false;
 if(ask==='where'&&(item.object||!['getmək','gəlmək','qayıtmaq'].includes(item.word)))return false;
 if(ask==='what'&&item.word!=='demək'&&!(item.word==='etmək'&&!item.object))return false;
 if(ask!=='what'&&item.word==='etmək'&&!item.object)return false;
 if(item.object==='işdən'&&(row.kind!=='plan'||row.p!==0))return false;
 return true;
}
function readAz(raw,question){
 const key=azKey(raw.replace(/^o, /iu,'o ')),tokens=key.split(' ');
 const options=tails.get(tokens.slice(-2).join(' '))||tails.get(tokens.at(-1));
 if(!options)return;
 // Respect an explicitly typed Azerbaijani vowel even if another verb
 // would fit the object. Only infer the vowel for a keyboard spelling.
 const lower=raw.toLocaleLowerCase('az');
 const spelled=options.filter(row=>lower===row.v||lower.endsWith(' '+row.v));
 const readings=(spelled.length?spelled:options).map(row=>azClause([...tokens],row,question)).filter(Boolean);
 const exact=readings.filter(r=>r.az.toLocaleLowerCase('az')===lower);
 if(exact.length===1)return exact[0];
 if(readings.length===1)return readings[0];
}
function azClause(words,row,question){
 words.splice(-row.v.split(' ').length);
 const actor=subjects[row.p],explicit=words[0]===azKey(actor);
 if(explicit)words.shift();
 const just=words[0]==='ele'&&row.kind==='about';
 if(just)words.shift();
 if(row.imminent&&(!just||words.shift()!=='indice'))return;
 // Bare gələcək can be the noun “future”.
 if(row.kind==='will'&&row.p===2&&!explicit&&!words.length)return;
 const inf=row.inf||words.pop();
 if(!inf)return;
 let body=words.join(' '),time,position=0,ask='',never=false;
 for(const [a,e] of when){
  const w=azKey(a);
  if(body===w||body.startsWith(w+' ')){
   time=[a,e];body=body.slice(w.length).trim();break;
  }
  if(body.endsWith(' '+w)){
   time=[a,e];position=1;body=body.slice(0,-w.length-1);break;
  }
 }
 if(row.neg&&/^hec vaxt(?: |$)/u.test(body)){
  never=true;body=body.slice(8).trim();
 }
 for(const [word,az] of Object.entries(questionWords)){
  const w=azKey(az);
  if(body.startsWith(w+' ')&&['why','when'].includes(word)){
   ask=word;body=body.slice(w.length+1);break;
  }
  if(body===w||body.endsWith(' '+w)){
   ask=word;body=body.slice(0,-w.length).trim();break;
  }
 }
 const item=azActions.get(azKey(join(body,inf)));
 if(!validAction(item,row,ask))return;
 if(row.kind==='will'&&!travelVerbs.includes(item.word))return;
 const head=actors[row.p],be=row.kind==='will'?'will':row.p===0?(row.past?'was':'am'):(row.past?'were':'are');
 const starter=question||ask?join(ask,be,head):join(head,be);
 const en=join(starter,never?'never':row.neg&&'not',just&&'just',labels[row.kind],item.english,time?.[1]);
 const az=join(explicit&&actor,just&&'elə',row.imminent&&'indicə',!position&&time?.[0],never&&'heç vaxt',
  ask!=='what'&&questionWords[ask],item.object,position&&time?.[0],ask==='what'&&'nə',!row.inf&&item.inf,row.v);
 return {az,en,item,ask:question||ask};
}
function nextTrip(key,q){
 const question=/^(?:(when|why|where) )?will (i|you|he|she|we|they) (not )?(.+)$/u.exec(key);
 const statement=/^(i|you|he|she|we|they)( will not| won't| will|'ll) (.+)$/u.exec(key);
 if(!question&&(!statement||q))return;
 const actor=question?question[2]:statement[1],rest=question?question[4]:statement[3];
 const wh=question?.[1],negative=question?!!question[3]:[" won't",' will not'].includes(statement[2]);
 const p={i:0,you:1,he:2,she:2,we:3,they:5}[actor];
 const time=when.find(([,en])=>rest.endsWith(' '+en));
 const body=time?rest.slice(0,-time[1].length-1):rest;
 const item=enActions.get(body);
 if(!validAction(item,{p,kind:'will'},wh)||!travelVerbs.includes(item.word))return;
 const v=make(verbs.get(item.inf),'future',p,negative);
 const who=subjects[p]+(p===2&&(item.object||time||wh)?',':'');
 return {az:join(who,time?.[0],questionWords[wh],item.object,v),en:key,item,ask:!!question};
}
function readEnglish(text,q){
 let key=text.toLowerCase().replaceAll('’',"'").replace(/^i'm /u,'i am ')
  .replace(/^(we|they|you)'re /u,'$1 are ').replace(/^(he|she)'s /u,'$1 is ')
  .replace(/^(was|were|is|are)n't (i|we|you|they|he|she) /u,'$1 $2 not ')
  .replace(/\b(was|were|is|are)n't /u,'$1 not ');
 if(/\b(?:will|won't)\b|'ll\b/u.test(key))return nextTrip(key,q);
 const wh=/^(when|why|what|where) /u.exec(key)?.[1];
 if(wh)key=key.slice(wh.length+1);
 const idx=key.indexOf(' to ');
 if(idx<0)return;
 const lead=key.slice(0,idx+3),never=lead.includes(' never ');
 const row=openings.get(lead.replace(' never ',' not '));
 if(!row||!row.ask&&(wh||q))return;
 let body=key.slice(idx+4);
 const time=when.find(([,en])=>body.endsWith(' '+en));
 if(time)body=body.slice(0,-time[1].length-1);
 const item=enActions.get(body);
 if(!validAction(item,row,wh))return;
 // "Going to work" can describe a journey. Avoid rewriting it into
 // a work commitment unless an unambiguous planning verb is present.
 if(row.kind==='pastPlan'&&body==='work')return;
 const v=row.kind==='pastPlan'?make(verbs.get(item.inf),'future_past',row.p,row.neg):join(item.inf,row.v);
 const actor=subjects[row.p]+(row.p===2&&(item.object||time||never||wh||row.just)?',':'');
 const az=join(actor,row.just&&'elə',time?.[0],never&&'heç vaxt',wh!=='what'&&questionWords[wh],item.object,wh==='what'&&'nə',v);
 return {az,en:text,item,ask:row.ask};
}
// A destination and an overlapping event place the speaker in transit.
// "I was going to work" on its own has no such evidence.
const trips=[
 ['işə','to work'],['məktəbə','to school'],['ofisə','to the office'],['məşqə','to practice'],
 ['hava limanına','to the airport'],['vağzala','to the station'],['evə','home'],['Bakıya','to Baku']
];
const events=[
 ['sən zəng edəndə','you called'],['siz zəng edəndə','you called'],['mən zəng edəndə','I called'],
 ['biz görüşəndə','we met'],['yağış başlayanda','it started raining'],['yağış yağmağa başlayanda','it started to rain'],
 ['mən səni görəndə','I saw you'],['sən məni görəndə','you saw me'],['sən mesaj yazanda','you texted']
];
function journey(raw,az){
 const key=az?azKey(raw):raw.toLowerCase();
 for(const [a,e] of events){
  const cue=az?azKey(a):'when '+e.toLowerCase();
  const front=key.startsWith(cue+' ')||key.startsWith(cue+', ');
  if(!front&&!key.endsWith(' '+cue))continue;
  const clause=front?key.slice(cue.length).replace(/^,? /u,''):key.slice(0,-cue.length-1);
  for(const [place,to] of trips){
   const ending=azKey(place)+' ';
   for(const p of [0,1,3,5,4,2]){
    const who=subjects[p],v=make(verbs.get('getmək'),'past_continuous',p,false);
    if(az){
     const verb=ending+azKey(v);
     if(clause!==verb&&clause!==azKey(who)+' '+verb)continue;
    }else{
     const be=p===0||p===2?'was':'were';
     const starts=p===2?['she','he']:[actors[p].toLowerCase()];
     if(!starts.some(s=>['going ','on '+({i:'my',you:'your',he:'his',she:'her',we:'our',they:'their'})[s]+' way ']
      .some(m=>clause===s+' '+be+' '+m+to.toLowerCase())))continue;
    }
    const movement=join(actors[p],p===0?'was':'were','on',['my','your','their','our','your','their'][p],'way',to);
    return {az:join(a,who,place,v),en:join(movement,'when',e),item:{word:'getmək'}};
   }
  }
 }
}
function read(text,lang){
 if(!text||text.length>190||/[\n\r]/u.test(text))return;
 const az=lang==='az';
 if(az?!/(?:g[əe]l|ge[dt]|qay[ıi][dt]|[çc]at)(?:m[əea])?y?[əea]c[əea][yğgqk]|acaqd|[əe]c[əe]kd|[üu]zr[əe]|f[iİ]kr[iİ]nd|ged[iİ]rd|[iİ]nd[iİ]c[əe]/iu.test(text):
  lang!=='en'||!/\b(?:(?:going|planning|about) to |going home|on \w+ way |will |won['’]t |['’]ll )/iu.test(text))return;
 const hit=/^([\p{L} ,'’]+?)([.!?…]*)$/u.exec(text.trim().normalize('NFC'));
 if(!hit)return;
 prepare();
 const clean=hit[1].replace(/ +/gu,' '),end=hit[2];
 const parts=clean.split(az?/,? (?:amma|lakin) /u:/,? but /iu);
 if(parts.length>2)return;
 const tail=parts.length===2&&turns.find(([a,e])=>az?azKey(a)===azKey(parts[1]):
  e.toLowerCase()===parts[1].toLowerCase().replaceAll('’',"'"));
 if(parts.length===2&&!tail)return;
 const question=end.includes('?');
 const travel=!question&&!tail&&(az?/ged[iİ]rd/iu:/\bwhen /iu).test(clean)&&journey(clean,az);
 const result=travel||(az?readAz(parts[0],question):readEnglish(parts[0],question));
 if(!result||result.ask&&tail)return;
 const punct=end||(result.ask?'?':'');
 return {az:cap(result.az,'az')+(tail?', amma '+tail[0]:'')+punct,
  en:cap(az?result.en:parts[0],'en')+(tail?', but '+tail[1]:'')+punct,
  word:result.item.word,sense:result.item.sense};
}
root.SozPlanReadings={read};
})(globalThis);
