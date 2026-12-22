// Contextual readings shared by search and translation. Index short, complete
// constructions by their object. No approximate match may change a saved word.
(function(root){
'use strict';
const inflection=root.ConjugationEngine||(typeof require==='function'?require('./conjugation-engine.js'):null);
const azKey=s=>s.toLocaleLowerCase('az').replace(/sh|ch|[wıəöüğşç]/gu,
 c=>({sh:'s',ch:'c',w:'s',ı:'i',ə:'e',ö:'o',ü:'u',ğ:'g',ş:'s',ç:'c'})[c]);
const enKey=s=>s.toLowerCase().replaceAll('’',"'");
const cap=(s,lang)=>s[0].toLocaleUpperCase(lang)+s.slice(1);
const people=['mən','sən','o','biz','siz','onlar'];
const times=[['dünən','yesterday','past'],['sabah','tomorrow','future'],['bu gün','today'],['bu səhər','this morning'],['bu axşam','tonight']];
const pronouns=['I','you','they','we','you','they'];
// The same string may have a different translation with a different object.
// Each row is one sense with its own English verb, past tense and arguments.
// In a compound verb only the final component inflects. The object can
// carry case (sənə) or possession plus case (salamını). Keep the two apart.
const recipients=[
 ['mənə','me',0],['sənə','you',1],['ona','them',2],['bizə','us',3],['sizə','you',4],['onlara','them',5],
 ['qonşuya','my neighbor'],['müəllimə','the teacher'],['hamıya','everyone'],['dostlarıma','my friends']
];
const frames=[
 ['quş qoymaq',null,'tick','ticked',[
  ['xanaya quş','the box'],['bu xanaya quş','this box'],['adımın qarşısına quş','the box next to my name']]],
 ['yox saymaq',null,'ignore','ignored',[
  ['məni yox','me',0],['səni yox','you',1],['bizi yox','us',3],['onları yox','them',5],
  ['xəbərdarlığı yox','the warning'],['bildirişi yox','the notification'],['bildirişləri yox','the notifications']]],
 ['yadda saxlamaq','save','save','saved',[
  ['faylı yadda','the file'],['sənədi yadda','the document'],['dəyişiklikləri yadda','the changes']]],
 ['yadda saxlamaq',null,'remember','remembered',[
  ['bu sözü yadda','this word'],['adını yadda','your name'],['bunu yadda','this']]],
 ['əlaqə saxlamaq',null,'contact','contacted',[
  ['mənimlə əlaqə','me',0],['səninlə əlaqə','you',1],['bizimlə əlaqə','us',3],
  ['tərtibatçı ilə əlaqə','the developer'],['müəllimlə əlaqə','the teacher']]],
 ['ləğv etmək',null,'cancel','canceled',[
  ['görüşü ləğv','the meeting'],['sifarişi ləğv','the order'],['məşqi ləğv','practice']]],
 ['quraşdırmaq',null,'install','installed',[
  ['proqramı','the program'],['tətbiqi','the app'],['yeniləməni','the update']]],
 ['quraşdırmaq','assemble','assemble','assembled',[['masanı','the desk'],['stulu','the chair']]],
 ['yenidən başlatmaq',null,'restart','restarted',[
  ['telefonu yenidən','the phone'],['kompüteri yenidən','the computer'],['proqramı yenidən','the program']]],
 ['yeniləmək','update','update','updated',[['proqramı','the program'],['tətbiqi','the app']]],
 ['yeniləmək',null,'refresh','refreshed',[['səhifəni','the page']]],
 ['yapışdırmaq','paste','paste','pasted',[['mətni','the text'],['mətni bura','the text here']]],
 ['endirmək','download','download','downloaded',[['faylı','the file'],['sənədi','the document'],['şəkli','the photo']]],
 ['endirmək',null,'lower','lowered',[['qiyməti','the price'],['qiymətləri','the prices']]],
 ['yükləmək','download','download','downloaded',[['faylı internetdən','the file from the internet'],['şəkli internetdən','the photo from the internet']]],
 ['yükləmək','upload','upload','uploaded',[['faylı sayta','the file to the website'],['şəkli sayta','the photo to the website'],['sənədi serverə','the document to the server']]],

 ['salam vermək',null,'say','said',[
  ['salam','hello'],...recipients.map(([az,en,i])=>[az+' salam','hello to '+en,i])]],
 ['salamını almaq',null,'return','returned',[
  ['salamımı','my greeting',0],['salamını','your greeting',1],['salamımızı','our greeting',3],
  ['salamınızı','your greeting',4],['onun salamını','their greeting',2],['onların salamını','their greeting',5]]],
 ['salamını almaq',null,'say','said',[['salamı','hello back']]],
 ['salam göndərmək',null,'send','sent',[
  ['salam','regards'],...recipients.map(([az,en,i])=>[az+' salam','regards to '+en,i])]],
 ['qaçırmaq','transport','miss','missed',[
  ['avtobusu','the bus'],['son avtobusu','the last bus'],['qatarı','the train'],
  ['son qatarı','the last train'],['təyyarəni','the plane'],['reysi','the flight']]],
 ['qaçırmaq','opportunity','miss','missed',[
  ['fürsəti','the opportunity'],['bu fürsəti','this opportunity'],['şansı','the chance'],['bu şansı','this chance']]],
 ['qaçırmaq','attention','overlook','overlooked',[
  ['bu detalı gözdən','this detail'],['bunu gözdən','this'],['səhvi gözdən','the mistake']]],
 ['yaymaq','spread','spread','spread',[['xəbəri','the news'],['bu xəbəri','this news'],['şayiəni','the rumor']]],
 ['yaymaq','roll','roll','rolled',[['xəmiri','out the dough']]],
 ['yaymaq','broadcast','broadcast','broadcast',[['oyunu','the game'],['verilişi','the show']]],
 ['yaymaq','lay','spread','spread',[['süfrəni','the tablecloth']]],
 ['darıxmaq',null,'miss','missed',[
  ['sənin üçün','you',1],['mənim üçün','me',0],['bizim üçün','us',3],
  ['onlar üçün','them',5],['onun üçün','them',2],['sizin üçün','you',4],
  ['ailəm üçün','my family'],['dostlarım üçün','my friends']]]
];
const phrases=new Map(),objects=new Map(),forms=new Map();
function put(map,key,value){if(!map.has(key))map.set(key,value);}
// Vowel-initial endings use ed- in etmək compounds, including polite
// commands. The compact translator doesn't load the full conjugation table.
function profile(stem){
 return stem==='et'?{stem,vowelStem:'ed'}:{stem};
}
function prepare(){
 if(forms.size)return;
 const indexed=new Set();
 for(const [word,sense,inf,past,pairs] of frames){
  const verbBase=word.split(' ').at(-1),stem=verbBase.slice(0,-3);
  const negativeCommand=stem+(verbBase.endsWith('mək')?'mə':'ma');
  for(const [az,en,target] of pairs){
   const item={word,sense,az,en,inf,target,verbBase,negativeCommand};
   objects.set(verbBase+'|'+azKey(az),{...item,past});

   if(word!=='darıxmaq'){
    put(phrases,'en:'+inf+' '+en,{...item,imperative:stem});
    const polite=inflection.make(profile(stem),'imperative',4,false);
    put(phrases,'az:'+azKey(az+' '+polite),{...item,imperative:polite,polite:true});
    put(phrases,'en:please '+inf+' '+en,{...item,imperative:polite,polite:true});
    put(phrases,'en:to '+inf+' '+en,item);
    put(phrases,'az:'+azKey(az+' '+verbBase),item);
    put(phrases,'az:'+azKey(az+' '+stem),{...item,imperative:stem});
    put(phrases,'az:'+azKey(az+' '+negativeCommand),{...item,command:true});
    put(phrases,"en:don't "+inf+' '+en,{...item,command:true});
   }
  }
  if(indexed.has(verbBase))continue;
  indexed.add(verbBase);
  for(const [i,subject] of people.entries())for(const tense of ['past','future','present'])for(const negative of [false,true]){
   const verb=inflection.make(profile(stem),tense,i,negative);
   forms.set(azKey(verb),{verbBase,subject,i,tense,negative,verb});
  }
 }
}
function final(item,az,en,end){
 return {az:cap(az,'az')+end,en:cap(en,'en')+end,word:item.word,sense:item.sense};
}
// Keep the marked greeting separate from wishes, and both from the
// participle of əsmək. Only consume a complete known phrase or address.
const completeReadings=[
 ['yeniləmə','update','yeniləmə'],
 ['güncəllənmə','update','güncəllənmə'],
 ['yeniləmək','to update','yeniləmək','update'],
 ['güncəlləmək','to update','güncəlləmək'],
 ['güncəllə','update','güncəlləmək'],
 ['tətbiq','app','tətbiq'],
 ['uyğulama','app','uyğulama'],
 ['quş qoymaq','to tick a box','quş qoymaq'],
 ['yox saymaq','to ignore','yox saymaq'],
 ['bir az əvvəl','a little while ago','bir az əvvəl'],
 ['bir az öncə','a little while ago','bir az əvvəl'],
 ['az qalıb','there’s not much time left','az qalmaq'],
 ['əlçatan deyil','unavailable','əlçatan'],
 ['iş masası','desktop','iş masası','desktop'],
 ['iş sahəsi','workspace','iş sahəsi'],
 ['endirmək','to download','endirmək','download'],
 ['sayta yükləmək','to upload','yükləmək','upload'],
 ['parollar uyğun gəlmir','the passwords do not match','uyğun gəlmək'],
 ['əsənlik','well-being','əsənlik'],
 ['hamıya salam','hello everyone','salam'],
 ['hər kəsə salam','hello everyone','salam'],
 ['qonşuya salam vermək istədim','I wanted to say hello to my neighbor','salam vermək'],
 ['onun salamını almaq istədim','I wanted to say hello back to them','salamını almaq'],
 ['anana salam göndərmək istəyirəm','I’d like to send my regards to your mother','salam göndərmək'],
 ['biri ilə salam-kalamı olmaq hələ dost olmaq demək deyil','being on speaking terms with someone doesn’t make you friends','salam-kalamı olmaq'],
 ['o, mənim salamımı aldı','they returned my greeting','salamını almaq'],
 ['mən onu salamladım','I greeted them','salamlamaq'],
 ['dostumla salamlaşdım','my friend and I exchanged greetings','salamlaşmaq'],
 ['qonşularla salam-kalamımız var','we’re on speaking terms with the neighbors','salam-kalam'],
 ['soyuqdan əsən əllərimi cibimə saldım','I put my hands in my pockets because they were shaking from the cold','əsən','trembling'],
 ['əsənliyiniz','your well-being','əsənlik'],
 ['əsənlik diləmək','to wish someone well','əsənlik'],
 ['sənə əsənlik diləyirəm','I wish you well','əsənlik'],
 ['sizə əsənlik diləyirəm','I wish you well','əsənlik'],
 ['hamınıza əsənlik diləyirəm','I wish you all well','əsənlik'],
 ['xoş gördük','good to see you','xoş gördük'],
 ['xoş gördük, dostlar','good to see you, friends','xoş gördük'],
 ['salamını almaq','to return someone’s greeting','salamını almaq'],
 ['salam almaq','to say hello back','salamını almaq'],
 ['salam göndərmək','to send regards','salam göndərmək'],
 ['salam-kalamı olmaq','to be on speaking terms','salam-kalamı olmaq'],
 ['onunla salam-kalamım var','we’re on speaking terms','salam-kalamı olmaq'],
 ['onunla salam-kalamım yoxdur','we’re not on speaking terms','salam-kalamı olmaq'],
 ['evdəkilərə salam-duamı çatdır','give my regards to everyone at home','salam-dua'],
 ['salam-kalamdan sonra işə başladıq','after exchanging greetings, we got to work','salam-kalam'],
 ['əsən külək','the blowing wind','əsən','blowing'],
 ['dənizdən əsən külək','the wind blowing in from the sea','əsən','blowing'],
 ['dənizdən əsən külək havanı sərinlətdi','the wind blowing in from the sea cooled the air','əsən','blowing'],
 ['əsən əllər','trembling hands','əsən','trembling'],
 ['soyuqdan əsən əllər','hands shaking from the cold','əsən','trembling'],
 ['səhərdən külək əsir','the wind has been blowing since this morning','əsmək'],
 ['bu gün güclü külək əsir','a strong wind is blowing today','əsmək'],
 ['əllərim soyuqdan əsir','my hands are shaking from the cold','əsmək','shake'],
 ['o, sənəti ilə ad-san qazandı','they earned a reputation through their craft','san'],
 ['mən ona salam verdim, o da salamımı aldı','I said hello to them, and they said hello back','salamını almaq'],
 ['sabahınız xeyir, müəllim','good morning, teacher','sabahınız xeyir']
];
const usagePairs={az:new Map(),en:new Map()};
for(const [az,en,word,sense] of completeReadings){
 const row={az,en,word,sense};
 put(usagePairs.az,azKey(az),row);
 put(usagePairs.en,enKey(en),row);
}
const family=[['anam','my mother'],['atam','my father'],['bacım','my sister'],['qardaşım','my brother']];
for(const [who,person] of family)for(const [to,object,i] of recipients){
 if(i!==1&&i!==4)continue;
 const row={az:who+' '+to+' salam göndərir',en:person+' sends '+(who==='anam'||who==='bacım'?'her':'his')+' regards',word:'salam göndərmək'};
 put(usagePairs.az,azKey(row.az),row);
 put(usagePairs.en,row.en,row);
}
function knownReading(body,lang,end){
 const key=lang==='az'?azKey(body):enKey(body);
 if(lang==='az'){
  const match=/^(esenlikler|esenlik|salam)(?:,? +(dostlar|hamiya|her kese|usaqlar|eziz dostlar|necesen|necesiniz|necesiz))?$/u.exec(key);
  if(match&&(match[1]!=='esenlik'||match[2]||end.includes('!'))){
   const [,opening,tail]=match;
   const [az,en]={
    dostlar:['dostlar','friends'],hamiya:['hamıya','everyone'],'her kese':['hər kəsə','everyone'],
    usaqlar:['uşaqlar','everyone'],'eziz dostlar':['əziz dostlar','dear friends'],
    necesen:['necəsən','how are you'],necesiniz:['necəsiniz','how are you'],necesiz:['necəsiniz','how are you']
   }[tail]||[];
   if(tail&&!az)return;
   const ordinary=opening==='salam';
   const punctuation=end||(en==='how are you'?'?':'');
   if(end.includes('?')&&en!=='how are you')return;
   const result=final({word:ordinary?'salam':'əsənlik',sense:ordinary?null:'greeting'},
    (ordinary?'salam':opening==='esenlik'?'əsənlik':'əsənliklər')+(az?', '+az:''),
    (en==='how are you'?'hi':'hello')+(en?', '+en:''),punctuation);
   if(!ordinary)result.phrase='əsənliklər';
   return result;
  }
 }else if(!end.includes('?')&&/^(?:hello|hi|hi there|greetings)(?:,? (?:everyone|friends))?$/u.test(key)){
  const az=key.endsWith(' everyone')?'hamıya salam':key.endsWith(' friends')?'salam, dostlar':'salam';
  return final({word:'salam'},az,body,end);
 }
 if(end.includes('?'))return;
 const row=usagePairs[lang]?.get(key);
 if(row)return final(row,row.az,row.en,end);
}
// The person a time suits takes the dative. Keep the request, question
// and plain statement distinct in each language.
const plans={az:new Map(),en:new Map()};
for(const [azTime,enTime] of [['bu vaxt','this time'],['sabah','tomorrow'],['bu gün','today'],['bu axşam','tonight'],['bazar günü','Sunday'],['şənbə günü','Saturday']]){
 for(const [recipient,person] of recipients.slice(0,6)){
  for(const question of [false,true])for(const negative of [false,true]){
   if(question&&negative)continue;
   const az=azTime+' '+recipient+' uyğun '+(negative?'gəlmir':'gəlir');
   const en=(question?'does '+enTime+' work':enTime+(negative?' doesn’t work':' works'))+' for '+person;
   const row={word:'uyğun gəlmək',sense:'suit',az,en};
   const suffix=question?'?':'';
   put(plans.az,azKey(az)+suffix,row);
   put(plans.en,enKey(en)+suffix,row);
  }
 }
}
function arrangeTime(body,lang,end){
 const key=lang==='az'?azKey(body):enKey(body).replace(' does not work '," doesn't work ");
 const q=end.includes('?')||(lang==='en'&&key.startsWith('does '));
 const row=plans[lang]?.get(key+(q?'?':''));
 if(row)return final(row,row.az,row.en,q?'?':end);
}
// Relative time uses a bare unit after a number in Azerbaijani. In English
// it changes for one vs many. Match the whole clause and leave clock times
// ("saat beşə ... qalıb") to the clock interpreter.
const durations=[['saniyə','second'],['dəqiqə','minute'],['saat','hour'],['gün','day'],['həftə','week'],['ay','month'],['il','year']];
const elapsedActions=[
 ['gəldim','I arrived'],['gəldik','we arrived'],['getdim','I left'],['getdik','we left'],
 ['zəng etdim','I called'],['yazdım','I wrote'],['başladı','it started'],['bitdi','it ended']
];
let amounts;
function numberPair(text,lang){
 if(/^\d{1,4}$/u.test(text))return {az:text,en:text,n:Number(text)};
 if(!amounts){
  const basic='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
  const tens=['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];
  amounts={az:new Map(),en:new Map()};
  for(let n=1;n<100;n++){
   const az=root.SozTimeLanguage.numberWords(n);
   const en=basic[n]||tens[Math.floor(n/10)]+(n%10?'-'+basic[n%10]:'');
   amounts.az.set(azKey(az),{n,az,en});
   amounts.en.set(en,{n,az,en});
  }
 }
 return amounts[lang].get(text);
}
function duration(body,lang,end){
 if(end.includes('?'))return;
 const key=lang==='az'?azKey(body):enKey(body);
 let count,unit,plural,action,ago,marker='əvvəl',aux;
 if(lang==='az'){
  const match=/^([a-z0-9-]+(?: [a-z]+)?) (saniye|deqiqe|saat|gun|hefte|ay|il) (once|evvel|qalib)(?: (.+))?$/u.exec(key);
  if(!match)return;
  count=numberPair(match[1],lang);
  unit=durations.find(([a])=>azKey(a)===match[2]);
  ago=match[3]!=='qalib';
  if(match[3]==='once')marker='öncə';
  if(match[4]){
   action=elapsedActions.find(([a])=>azKey(a)===match[4]);
   if(!action||!ago)return;
  }
 }else{
  const match=/^(?:(.+) )?([a-z0-9-]+) (second|minute|hour|day|week|month|year)(s?) (ago|left|remaining)$/u.exec(key);
  if(!match)return;
  count=numberPair(match[2],lang);
  unit=durations.find(([,e])=>e===match[3]);
  plural=!!match[4];
  ago=match[5]==='ago';
  if(match[1]){
   if(ago){
    action=elapsedActions.find(([,e])=>enKey(e)===match[1]);
    if(!action)return;
   }else{
    aux=plural?'there are':'there is';
    if(match[1]!==aux)return;
   }
  }
 }
 if(!count||!unit||(lang==='en'&&plural!==(count.n!==1)))return;
 const az=count.az+' '+unit[0]+' '+(ago?marker:'qalıb')+(action?' '+action[0]:'');
 const enCount=count.en+' '+unit[1]+(count.n===1?'':'s');
 const en=ago?(action?action[1]+' ':'')+enCount+' ago':
  (count.n===1?'there is ':'there are ')+enCount+' left';
 return final({word:ago?marker:'qalmaq'},az,en,end);
}
function translate(body,lang,end=''){
 const match=knownReading(body,lang,end)||arrangeTime(body,lang,end)||duration(body,lang,end);
 if(match)return match;
 if(!body.includes(' ')||body.length>110)return;
 prepare();
 const key=lang==='az'?azKey(body).replace(/^o, /u,'o '):enKey(body);
 const question=end.includes('?');
 const phrase=phrases.get(lang+':'+key);
 if(phrase&&!question){
  const {az,en,verbBase,inf,command,negativeCommand,imperative}=phrase;
  if(imperative){
   const please=phrase.polite?'please ':'';
   const prefix=phrase.polite&&lang==='en'?'zəhmət olmasa, ':'';
   return final(phrase,prefix+az+' '+imperative,please+inf+' '+en,end);
  }
  return final(phrase,az+' '+(command?negativeCommand:verbBase),(command?'Don’t ':'To ')+inf+' '+en,end);
 }
 if(lang==='az'){
  const parts=key.split(' '),v=forms.get(parts.pop());
  if(!v)return;
  const explicit=parts[0]===azKey(v.subject);
  if(explicit)parts.shift();
  const when=times.find(([az])=>parts.join(' ').startsWith(azKey(az)+' '));
  if(when?.[2]&&when[2]!==v.tense)return;
  if(when)parts.splice(0,when[0].split(' ').length);
  const afterTime=!explicit&&when&&parts[0]===azKey(v.subject);
  if(afterTime)parts.shift();
  const item=objects.get(v.verbBase+'|'+parts.join(' '));
  if(!item||item.target===v.i)return;
  const pronoun=pronouns[v.i],aux={past:'did',future:'will',present:'do'}[v.tense];
  let english;
  if(question)english=aux+' '+pronoun+(v.negative?' not ':' ')+item.inf;
  else if(v.negative||v.tense==='future')english=pronoun+' '+aux+(v.negative?' not ':' ')+item.inf;
  else english=pronoun+' '+(v.tense==='past'?item.past:item.inf);
  const lead=(explicit||afterTime)?v.subject+(v.i===2&&(item.target===undefined||explicit&&when)?', ':' '):'';
  const time=when?when[0]+' ':'';
  return final(item,(afterTime?time+lead:lead+time)+item.az+' '+v.verb,english+' '+item.en+(when?' '+when[1]:''),end);
 }
 let s=key.replace(/ (did|do|does)n't /u,' $1 not ').replace(/ won't /u,' will not ')
  .replace(/^(i|we|you|they|he|she)'ll /u,'$1 will ');
 const when=times.find(([,en])=>s.endsWith(' '+en));
 if(when)s=s.slice(0,-when[1].length-1);
 const m=/^(?:(did|do|does|will) )?(i|we|you|they|he|she) (?:(did not|do not|does not|will not|will|not) )?(.+)$/u.exec(s);
 if(!m)return;
 const [,ask,sub,modal,predicate]=m;
 if(ask&&modal&&modal!=='not'||!ask&&modal==='not'||!ask&&question)return;
 const aux=ask||modal?.split(' ')[0],negative=!!modal?.includes('not');
 const i={i:0,we:3,you:1,they:5,he:2,she:2}[sub];
 if(aux==='does'&&i!==2||aux==='do'&&i===2)return;
 for(const [word,sense,inf,past,pairs] of frames){
  let tense=aux==='will'?'future':aux==='did'?'past':'present';
  if(!aux&&predicate.startsWith(past+' ')&&(past!==inf||i===2||when?.[2]==='past'))tense='past';
  if(when?.[2]&&tense!==when[2])continue;
  const base=aux?inf:tense==='past'?past:i===2?inf+(inf==='miss'?'es':'s'):inf;
  if(!predicate.startsWith(base+' '))continue;
  const arg=predicate.slice(base.length+1);
  const pair=pairs.find(([,en,target])=>en===arg&&target!==i);
  if(!pair||pair[2]===i)continue;
  const verb=inflection.make(profile(word.split(' ').at(-1).slice(0,-3)),tense,i,negative);
  const p=ask&&!question?'?':end;
  const lead=people[i]+(i===2&&(pair[2]===undefined||when)?', ':' ');
  return final({word,sense},lead+(when?when[0]+' ':'')+pair[0]+' '+verb,body,p);
 }
}
let searchIndex;
function buildIndex(){
 const map=new Map([
  ['upload',{word:'yükləmək',sense:'upload'}],
  ['download',{word:'endirmək',sense:'download'}],
  ['desktop',{word:'iş masası',sense:'desktop'}],
  ['turkoman',{word:'türkman'}],['turcoman',{word:'türkman'}]
 ]);
 for(const [word,sense,az,en,gloss] of root.SozReadingExamples){
  const reading={word,sense};
  for(const text of [azKey(az),enKey(en)])put(map,text.replace(/[.!?…]+$/u,''),reading);
  // Only whole, short English glosses qualify. Parentheses qualify the gloss,
  // so their contents must never become independent translation equivalents.
  for(const term of gloss.toLowerCase().replace(/\s*\([^()]*\)/gu,'').split(/,\s*/u)){
   const key=term.replace(/^(?:a|an|the|to) /u,'');
   if(/^[a-z]{4,}(?: [a-z]+){0,2}$/u.test(key))put(map,key,reading);
  }
 }
 return map;
}
function search(query){
 const raw=query.normalize('NFC').trim().replace(/[ \t]+/gu,' ');
 if(raw.length<4||raw.length>110||/[\n\r]/u.test(raw))return;
 const end=raw.match(/[.!?…]+$/u)?.[0]||'',body=raw.slice(0,raw.length-end.length);
 searchIndex??=buildIndex();
 return searchIndex.get(enKey(body))||searchIndex.get(azKey(body))||translate(body,'az',end)||translate(body,'en',end);
}
root.SozReadingMatches={azKey,translate,search};
})(globalThis);
