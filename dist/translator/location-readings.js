// Travel questions and statements. Identify each place by its grammatical
// role before rendering anything. No partial matches or guesses from names.
import {journeyReader} from './journeys.js?v=1492aba03007c9d8';
import * as conjugation from '../conjugation-engine.js?v=0b9fd4e7f72d0b6b';
import '../reading-matches.js?v=5e16978f33ef6149';
import {worldPlaces} from './world-places.js?v=237a30b784bd60fd';
import {azPlaces} from './azerbaijan-places.js?v=674e91d05b90a200';
const verbs=globalThis.ConjugationEngine||conjugation.default;
const cap=(s,lang)=>s[0].toLocaleUpperCase(lang)+s.slice(1);
const join=(...items)=>items.filter(Boolean).join(' ');
const fold=s=>globalThis.SozReadingMatches.azKey(s);
const enKey=s=>s.toLowerCase().replaceAll('’',"'").replace(/\bi'm\b/gu,'i am')
 .replace(/\b(you|we|they)'re\b/gu,'$1 are').replace(/\b(he|she)'s\b/gu,'$1 is')
 .replace(/\b(i|you|we|they)'ve\b/gu,'$1 have').replace(/\b(i|you|we|they|he|she)'ll\b/gu,'$1 will').replace(/\b(are|is)n't\b/gu,'$1 not');
const subjects=['mən','sən','o','biz','siz','onlar'];
const actors=['I','you','they','we','you','they'];
const copulas=['am','are','are','are','are','are'];
// Selected geographic forms from Unicode CLDR 47, common/subdivisions/{az,en}.xml.
// Unicode-3.0, see UNICODE-LICENSE.txt. Keep Georgia distinct from the country.
const regions=[
 ['Kvinslend','Queensland'],['Tasmaniya','Tasmania'],['Viktoriya','Victoria'],
 ['Alberta','Alberta'],['Manitoba','Manitoba'],['Nyu-Brunsvik','New Brunswick'],
 ['Nunavut','Nunavut'],['Ontario','Ontario'],['Kvebek','Quebec'],
 ['Saskaçevan','Saskatchewan'],['Yukon','Yukon'],['Brandenburq','Brandenburg'],
 ['Baden-Vürtemberq','Baden-Württemberg'],['Bavariya','Bavaria'],['Hessen','Hesse'],
 ['Hamburq','Hamburg'],['Reynland-Pfalts','Rhineland-Palatinate'],['Şlezviq-Holşteyn','Schleswig-Holstein'],
 ['Saarland','Saarland'],['Saksoniya','Saxony'],['Saksoniya-Anhalt','Saxony-Anhalt'],
 ['Türingiya','Thuringia'],['Alyaska','Alaska'],['Alabama','Alabama'],
 ['Arkanzas','Arkansas'],['Arizona','Arizona'],['Kaliforniya','California'],
 ['Kolorado','Colorado'],['Konnektikut','Connecticut'],['Delaver','Delaware'],
 ['Florida','Florida'],['Havay','Hawaii'],['Ayova','Iowa'],
 ['Aydaho','Idaho'],['İllinoys','Illinois'],['İndiana','Indiana'],
 ['Kanzas','Kansas'],['Kentukki','Kentucky'],['Luiziana','Louisiana'],
 ['Massaçusets','Massachusetts'],['Merilend','Maryland'],['Miçiqan','Michigan'],
 ['Minnesota','Minnesota'],['Missuri','Missouri'],['Missisipi','Mississippi'],
 ['Montana','Montana'],['Şimali Karolina','North Carolina'],['Şimali Dakota','North Dakota'],
 ['Nebraska','Nebraska'],['Nyu Hempşir','New Hampshire'],['Nyu Cersi','New Jersey'],
 ['Nyu Meksiko','New Mexico'],['Nevada','Nevada'],['Ohayo','Ohio'],
 ['Oklahoma','Oklahoma'],['Oreqon','Oregon'],['Pensilvaniya','Pennsylvania'],
 ['Rod-Aylend','Rhode Island'],['Cənubi Karolina','South Carolina'],['Cənubi Dakota','South Dakota'],
 ['Tennessi','Tennessee'],['Texas','Texas'],['Yuta','Utah'],
 ['Virciniya','Virginia'],['Vermont','Vermont'],['Viskonsin','Wisconsin'],
 ['Qərbi Virciniya','West Virginia'],['Vayominq','Wyoming'],
 ['Corciya ştatı','the state of Georgia'],['Men ştatı','Maine']
];
const extras=[
 ['Məkkə','Mecca'],['Mədinə','Medina'],['Qüds','Jerusalem'],['Dağıstan','Dagestan'],
 ['Qafqaz','the Caucasus'],['Cənubi Qafqaz','the South Caucasus'],['Şimali Qafqaz','the North Caucasus'],
 ['Anadolu','Anatolia'],['Mərkəzi Asiya','Central Asia'],['Şimali Amerika','North America'],
 ['Cənubi Amerika','South America'],['Avropa','Europe'],['Asiya','Asia'],['Afrika','Africa'],
 ['London','London'],['Tbilisi','Tbilisi'],['Berlin','Berlin'],['Paris','Paris'],['Madrid','Madrid'],
 ['Vyana','Vienna'],['Münhen','Munich'],['Tokio','Tokyo'],['Pekin','Beijing'],['Tehran','Tehran'],
 ['İrəvan','Yerevan'],['Cenevrə','Geneva'],['Toronto','Toronto'],['Helsinki','Helsinki'],
 ['Ankara','Ankara'],['Nyu-York','New York'],['Vaşinqton','Washington'],['Barselona','Barcelona'],
 ['ABŞ','the United States'],['İzmir','Izmir'],['Türkiyə','Turkey'],['Qəzza','Gaza'],
 ['Fələstin','Palestine'],['Varşava','Warsaw'],['İngiltərə','England'],
 ['Cənubi Koreya','South Korea'],['Şimali Koreya','North Korea'],
 ['Cənubi Afrika','South Africa'],['Yeni Zelandiya','New Zealand'],
 ['San-Fransisko','San Francisco'],['Sankt-Peterburq','Saint Petersburg']
];
const times=[
 ['bu gün','today'],['sabah','tomorrow'],['dünən','yesterday'],['indi','now'],['bu axşam','tonight'],
 ['sabah səhər','tomorrow morning'],['sabah axşam','tomorrow evening'],['gələn həftə','next week'],
 ['keçən həftə','last week'],['gələn ay','next month'],['keçən ay','last month'],['bu il','this year'],
 ['gələn il','next year'],['keçən il','last year'],['bazar ertəsi','on Monday'],['çərşənbə axşamı','on Tuesday'],
 ['çərşənbə günü','on Wednesday'],['çərşənbə','on Wednesday'],['cümə axşamı','on Thursday'],['cümə günü','on Friday'],['cümə','on Friday'],['şənbə günü','on Saturday'],['şənbə','on Saturday'],['bazar günü','on Sunday']
].map(([az,en])=>({az,en,key:fold(az),eng:enKey(en)})).sort((a,b)=>b.az.length-a.az.length);

function timeAt(text,lang,atEnd){
 for(const t of times){
  const key=lang==='az'?t.key:t.eng;
  if(atEnd?text.endsWith(' '+key):text.startsWith(key+' '))return [t,atEnd?text.slice(0,-key.length-1):text.slice(key.length+1)];
 }
 return [null,text];
}

const places=new Map([...worldPlaces,...azPlaces,...regions,...extras]);
// The CLDR time-zone label Qəza is also the common noun "accident".
// Keep only the unambiguous double-z spelling for the city.
places.delete('Qəza');
// Also used to verify inflected place names in full translations.
export const locationForms=[];
const english=new Map(),declined=new Map(),bare=new Map();
function unique(map,key,value){
 if(!map.has(key))map.set(key,value);
 else if(map.get(key)?.az!==value.az)map.set(key,null);
}
for(const [az,en] of places){
 const A=az==='ABŞ'? 'a':verbs.harmony(az).A;
 // Possessive compounds take a linking n (Men ştatında). Bare Men
 // would also match the first person pronoun in keyboard spelling.
 const compound=az.endsWith(' ştatı');
 const stem=az==='ABŞ'?az+'-':compound?az+'n':az;
 const to=stem+(!compound&&/[aıouəeiöü]$/u.test(az)?'y':'')+A;
 const place={az,en,to,at:stem+'d'+A,from:stem+'d'+A+'n'};
 locationForms.push(place);
 for(const role of ['to','from','at'])unique(declined,fold(place[role]),{...place,role});
 // Accept both Azerbaijani names for Jerusalem. Preserve the original
 // English-to-Azerbaijani choice (Yerusəlim) rather than nulling the key.
 if(az!=='Qüds')unique(english,enKey(en),place);
 unique(bare,fold(compound?stem:az),place);
}
for(const [alias,key] of [['georgia state','the state of georgia'],['makkah','mecca'],
 ['south caucasus','the south caucasus'],['north caucasus','the north caucasus'],['caucasus','the caucasus'],['türkiye','turkey'],['sheki','shaki'],['şəki','shaki'],['sumqayit','sumgait'],['kiev','kyiv'],['the us','the united states'],['the usa','the united states'],['usa','the united states']]){
 if(english.get(key))english.set(alias,english.get(key));
}

const transport=[
 ['avtobusla','by bus'],['qatarla','by train'],['təyyarə ilə','by plane'],['maşınla','by car'],
 ['velosipedlə','by bike'],['piyada','on foot'],['taksi ilə','by taxi'],['metro ilə','by metro']
].map(([az,en])=>({az,en,key:fold(az)}));
const directions=[
 ['bilet neçəyədir','how much is a ticket','bilet'],
 ...['gedə','çata'].flatMap(v=>[['bilərəm','I'],['bilərik','we']].map(([end,person])=>
  ['necə '+v+' '+end,'how can '+person+' get',v==='gedə'?'getmək':'çatmaq']))
];
function directionsReading(path,question){
 if(!path?.to)return;
 const r=wording(path),[az,en,word]=question;
 return {...reply(join(r.az,az),join(en,r.en),word),ask:true};
}
const verbsAz=new Map(),verbsEn=new Map();
function paradigm(word,base,progressive,past,role='route'){
 const stem=word.slice(0,-3);
 const profile={stem,vowelStem:stem==='get'?'ged':stem==='qayıt'?'qayıd':stem};
 for(const p of [0,1,3,4,5,2]){
  const who=actors[p],be=copulas[p];
  const put=(form,en,q,negative=false)=>{
   const v=verbs.make(profile,form,p,negative);
   const entry={p,word,v,role,en,q};
   verbsAz.set(fold(v),entry);
   for(const [line,ask] of [[en,false],[q,true]]){
    const key=enKey(line);
    if(!verbsEn.has(key))verbsEn.set(key,{...entry,ask});
   }
  };
  if(role==='at'){
   put('present',who+' '+base,'do '+who+' '+base);
   put('present',who+" don't "+base,"don't "+who+' '+base,true);
  }else{
   put('present',who+' '+be+' '+progressive,be+' '+who+' '+progressive);
   put('present',who+' '+be+' not '+progressive,be+' '+who+' not '+progressive,true);
  }
  const participle=({go:'gone',come:'come',fly:'flown'})[base]||past;
  put('perfect',who+' have '+participle,'have '+who+' '+participle);
  put('past',who+' '+past,'did '+who+' '+base);
  put('future',who+"'ll "+base,'will '+who+' '+base);
  put('past',who+" didn't "+base,"didn't "+who+' '+base,true);
  put('future',who+" won't "+base,"won't "+who+' '+base,true);
  const want={p,word,role,v:word+' '+verbs.make({stem:'istə'},'present',p,false),
   en:who+' want to '+base,q:'do '+who+' want to '+base};
  verbsAz.set(fold(want.v),want);
  for(const [line,ask] of [[want.en,false],[want.q,true]]){
   if(!verbsEn.has(enKey(line)))verbsEn.set(enKey(line),{...want,ask});
  }
 }
}
paradigm('getmək','go','going','went');
paradigm('gəlmək','come','coming','came');
paradigm('uçmaq','fly','flying','flew');
paradigm('köçmək','move','moving','moved');
paradigm('qayıtmaq','return','returning','returned');
paradigm('yaşamaq','live','living','lived','at');

// Try a complete place first. A space can separate two parts of a name
// or an origin and a destination. Never drop an unrecognized route leg.
function routeAz(key){
 const single=declined.get(key);
 if(single)return {[single.role]:single};
 let match;
 for(const boundary of key.matchAll(/ /gu)){
  const from=declined.get(key.slice(0,boundary.index));
  const to=declined.get(key.slice(boundary.index+1));
  if(from?.role!=='from'||to?.role!=='to'||from.en===to.en)continue;
  if(match)return;
  match={from,to};
 }
 return match;
}
function routeEn(key){
 const parts=/^(?:from (.+?) to (.+)|from (.+)|to (.+)|in (.+))$/u.exec(key);
 if(!parts)return;
 const path={};
 for(const [role,name] of [['from',parts[1]||parts[3]],['to',parts[2]||parts[4]],['at',parts[5]]]){
  if(!name)continue;
  const item=english.get(name);
  if(!item)return;
  path[role]=item;
 }
 if(path.from&&path.from.az===path.to?.az)return;
 return path;
}
function wording(path){
 const {from,to,at}=path;
 return {az:join(from?.from,to?.to,at?.at),en:join(from&&'from '+from.en,to&&'to '+to.en,at&&'in '+at.en)};
}
function reply(az,en,word){return {az,en,word,location:true};}
function travel(v,path,time,asking,subject,mode){
 if(mode&&(!v||!['getmək','gəlmək','qayıtmaq'].includes(v.word)))return;
 if(!path||!v||!!path.at!==(v.role==='at'))return;
 const route=wording(path);
 const az=join(subject,time?.az,route.az,mode?.az,v.v);
 const en=join(asking?v.q:v.en,route.en,mode?.en,time?.en);
 return {...reply(az,en,v.word),p:v.p};
}

function locationState(p,role,place,time,asking,subject){
 if(!place||role==='to')return;
 const base=place[role],{A,I,Q}=verbs.harmony(base);
 const suffix=[(role==='at'?'y':'')+A+'m','s'+A+'n','d'+I+'r',(role==='at'?'y':'')+I+Q,'s'+I+'n'+I+'z','d'+I+'rl'+A+'r'][p];
 const verb=asking?copulas[p]+' '+actors[p]:actors[p]+(p===0?"'m":"'re");
 return {...reply(join(subject,time?.az,base+suffix),join(verb,role==='at'?'in':'from',place.en,time?.en),'olmaq'),p};
}
function stateAz(key,time,asking,subject){
 // Split the copula only after a known place with locative or ablative
 // marking. Verify by regenerating the entire form, including vowel harmony.
 const root=key.match(/^(.+?)(d[ae]n?)(?:y?[ae]m|s[ae]n|y?[iu][qk]|s[iu]n[iu]z|d[iu]r(?:l[ae]r)?)$/u);
 if(!root)return;
 const role=root[2].endsWith('n')?'from':'at';
 const place=bare.get(root[1].replace(/-$/u,''));
 if(!place)return;
 for(let p=0;p<6;p++){
  if(subject&&subjects[p]!==subject)continue;
  const state=locationState(p,role,place,time,asking,subject);
  if(fold(state.az)===join(subject&&fold(subject),time?.key,key))return state;
 }
}
const fromQuestions=new Map();
for(const p of [0,1,3,4,5,2]){
 const suffix=['yam','san','dır','yıq','sınız','dırlar'][p];
 fromQuestions.set(fold('haralı'+suffix),{...reply('haralı'+suffix,'where '+copulas[p]+' '+actors[p]+' from','haralı'),p});
}
// Questions with a locative name have the same structure for every city.
const localQuestions=[
 ['hava necədir',"what's the weather like"],['hava necə olacaq','what will the weather be like'],
 ['hava necə idi','what was the weather like'],['saat neçədir','what time is it']
];
function localQuestion(place,time,question){
 if(!place||!question)return;
 return {...reply(join(time?.az,place.at,question[0]),join(question[1],'in',place.en,time?.en),
  question[0].startsWith('hava')?'hava':'saat'),ask:true};
}
function azReading(key,ask){
 let subject;
 const [leading,rest]=timeAt(key,'az',false);
 const first=rest.split(' ')[0];
 // Keyboard folding maps both mən and Men to men.
 const id=rest.startsWith('men stati')?-1:subjects.findIndex(p=>fold(p)===first);
 if(leading&&id>=0){
  // Preserve the actual token order for the in-place spelling suggestion.
  const row=azReading(join(first,leading.key,rest.slice(first.length+1)),ask);
  if(row)return {...row,az:join(leading.az,subjects[id],row.az.slice(subjects[id].length+leading.az.length+2))};
  return;
 }
 if(id>=0){subject=subjects[id];key=key.slice(first.length+1);}
 if(fromQuestions.has(key)&&(!subject||fromQuestions.get(key).p===id)){
  const q=fromQuestions.get(key);
  return {...q,az:join(subject,q.az),ask:true};
 }
 const [time,body]=timeAt(key,'az',false);
 const state=stateAz(body,time,ask,subject);
 if(state)return state;
 if(!subject){
  for(const q of localQuestions){
   const tail=' '+fold(q[0]);
   if(!body.endsWith(tail))continue;
   const place=declined.get(body.slice(0,-tail.length));
   if(place?.role==='at')return localQuestion(place,time,q);
  }
 }
 if(!time&&body.startsWith('ne vaxt ')&&!body.slice(8).includes('ne vaxt ')){
  const row=azReading(join(subject&&fold(subject),body.slice(8)),true);
  if(row&&!row.ask&&row.p!=null&&row.word!=='olmaq'&&row.word!=='haralı'){
   return {...row,ask:true,az:join(subject,'nə vaxt',subject?row.az.slice(subject.length+1):row.az),en:'when '+row.en};
  }
  return;
 }
 if(!time&&!subject){
  for(const q of directions){
   const ending=' '+fold(q[0]);
   if(body.endsWith(ending))return directionsReading(routeAz(body.slice(0,-ending.length)),q);
  }
 }
 const words=body.split(' ');
 for(let count=Math.min(words.length-1,6);count>0;count--){
  const rest=words.slice(count).join(' ');
  const mode=transport.find(m=>rest.startsWith(m.key+' '));
  const v=verbsAz.get(mode?rest.slice(mode.key.length+1):rest);
  if(!v||subject&&subjects[v.p]!==subject)continue;
  const path=routeAz(words.slice(0,count).join(' '));
  if(!path)continue;
  const row=travel(v,path,time,ask,subject,mode);
  if(row&&fold(row.az)===join(subject&&fold(subject),key))return row;
 }
}
function enReading(key,ask){
 // English supplies gender where the Azerbaijani third person does not.
 // Parse the subject separately from the tense and agreement.
 if(/^(?:he|she) (?:is |lives |wants |will |won't |didn't |went |came |flew |moved |returned |lived )/u.test(key)||/^(?:is|does|did|will|won't|didn't) (?:he|she) /u.test(key)){
  const normalized=key.replace(/^(he|she) /u,'they ').replace(/^they (is|lives|wants) /u,(_,v)=>'they '+({is:'are',lives:'live',wants:'want'})[v]+' ')
   .replace(/^(is|does|did|will|won't|didn't) (he|she) /u,(_,v)=>(({is:'are',does:'do'})[v]||v)+' they ');
  const third=enReading(normalized,ask);
  if(!third||third.p!==5)return;
  const stem=third.az.replace(/l[əa]r$/u,'');
  return {...third,az:'o, '+stem,p:2};
 }
 if(key.startsWith('when ')&&!key.startsWith('when when ')){
  const row=enReading(key.slice(5),true);
  if(row?.ask&&row.p!=null&&row.word!=='olmaq'&&row.word!=='haralı'&&!row.az.startsWith('o, ')){
   return {...row,az:'nə vaxt '+row.az};
  }
  return;
 }
 if(key==='where are you from')return {...fromQuestions.get('haralisan'),ask:true};
 key=key.replace(/\b(come|came|coming) back /u,(_,v)=>({come:'return',came:'returned',coming:'returning'})[v]+' ');
 const [time,rest]=timeAt(key,'en',true);
 const mode=transport.find(m=>rest.endsWith(' '+m.en));
 const body=mode?rest.slice(0,-mode.en.length-1):rest;
 // Take everything up to the first route marker after the main verb.
 const start=body.match(/^(.+? want to \w+|.+?) ((?:to|in|from) .+)$/u);
 if(!start)return;
 const [,predicate,place]=start;
 const path=routeEn(place.replace(/^to (.+) from (.+)$/u,'from $2 to $1'));
 if(!path)return;
 if(!mode&&path.at){
  const local=localQuestions.find(([,en])=>en===predicate.replace(/^what is /u,"what's "));
  if(local)return localQuestion(path.at,time,local);
 }
 const question=directions.find(q=>enKey(q[1])===predicate);
 if(!time&&!mode&&question)return directionsReading(path,question);
 for(const p of [0,1,3,5]){
  const normal=enKey(actors[p]+' '+copulas[p]),question=enKey(copulas[p]+' '+actors[p]);
  if(!mode&&!path.to&&(normal===predicate||question===predicate)){
   if(ask&&normal===predicate)return;
   const role=path.from?'from':'at';
   return {...locationState(p,role,path[role],time,predicate===question),ask:predicate===question};
  }
 }
 const v=verbsEn.get(predicate);
 if(!v||ask&&!v.ask)return;
 const row=travel(v,path,time,v.ask,null,mode);
 if(row)return {...row,ask:v.ask};
}

const journey=journeyReader({fold,enKey,verbs,transport,times,english,declined,subjects,actors,copulas});
function readClause(text,lang,question){
 const key=lang==='en'?enKey(text):fold(text);
 if(!question){
  if(lang==='en'&&/^(?:he|she) is azerbaijani$/u.test(key))return {...reply('o, azərbaycanlıdır',text,'azərbaycanlı'),p:2};
  for(const p of [0,1,3,4,5,2]){
   const az='azərbaycanlı'+['yam','san','dır','yıq','sınız','dırlar'][p];
   const en=actors[p]+(p===0?"'m":"'re")+' Azerbaijani';
   if(lang==='en'&&key===enKey(en))return {...reply(az,en,'azərbaycanlı'),p};
   if(lang==='az'&&(key===fold(az)||key===fold(subjects[p]+' '+az)))
    return {...reply(join(key.includes(' ')&&subjects[p],az),en,'azərbaycanlı'),p};
  }
 }
 const classic=lang==='en'?enReading(key,question):azReading(key,question);
 if(classic)return classic;
 const trip=journey(text,lang,question);
 if(trip)return {...trip,location:true};
}
export function locationReading(input,lang,inline=false){
 if(!input||!['az','en'].includes(lang)||input.length>160||/[\n\r;“”"@/\x60]/u.test(input))return;
 const line=input.trim().normalize('NFC').replace(/[ \t]+/gu,' ');
 const end=line.match(/[.!?…]+$/u)?.[0]||'';
 const raw=line.slice(0,line.length-end.length);
 if(!raw||/[.!?…]/u.test(raw))return;
 const question=end.includes('?');
 const parts=lang==='az'?raw.replace(/^([Oo]), /u,'$1 ').split(/,? amma /iu):raw.split(/,? but /iu);
 let row=readClause(parts[0],lang,question);
 if(parts.length>1){
  if(parts.length!==2||question||!row||row.ask)return;
  const second=readClause(parts[1],lang,false);
  if(!second||second.ask||second.p==null||second.p!==row.p)return;
  row=reply(row.az+', amma '+second.az,row.en+', but '+second.en,second.word);
 }
 if(!row)return;
 const punctuation=row.ask&&!question?'?':end;
 if(lang==='az'&&/^[Oo], /u.test(raw))row={...row,az:row.az.replace(/^o /u,'o, ')};
 return {...row,az:(inline?row.az:cap(row.az,'az'))+punctuation,en:cap(row.en,'en')+punctuation};
}
