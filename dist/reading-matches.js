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
// Derive object forms from the lesson itself, so a new subject or tense
// keeps the same case in Kainat, Tərcümə and Cümləni dəyiş.
const personReadings=[
 ['bənzəmək','resemble','resembled',''],
 ['fərqlənmək','differ','differed','from '],
 ['qarşılaşmaq','run','ran','into '],
 ['görüşmək','meet','met',''],
 ['yaxınlaşmaq','approach','approached',''],
 ['ayrılmaq','part','parted','ways with '],
 ['gizlənmək','hide','hid','from '],
 ['xatırlamaq','remember','remembered',''],
 ['dəstəkləmək','support','supported','']
];
const events=[
 ['məşqə','məşqdə','practice'],['oyuna','oyunda','the game'],
 ['görüşə','görüşdə','the meeting'],['yarışa','yarışda','the competition'],
 ['söhbətə','söhbətdə','the conversation'],['müzakirəyə','müzakirədə','the discussion']
];
// Same English participants, different Azerbaijani cases. The final verb
// inflects. Keep the whole argument together when translating in reverse.
// Aligned dative, source and direct-object forms for the same participant.
// Possessive forms need an extra buffer before the case ending.
const participants=[
 ['mənə','məndən','məni','me',0],['sənə','səndən','səni','you',1],
 ['ona','ondan','onu','them',2],['bizə','bizdən','bizi','us',3],
 ['sizə','sizdən','sizi','you',4],['onlara','onlardan','onları','them',5],
 ['qonşuya','qonşudan','qonşunu','my neighbor'],['müəllimə','müəllimdən','müəllimi','the teacher'],
 ['uşağa','uşaqdan','uşağı','the child'],['uşaqlara','uşaqlardan','uşaqları','the children'],
 ['anama','anamdan','anamı','my mother'],['atama','atamdan','atamı','my father'],
 ['bacıma','bacımdan','bacımı','my sister'],['qardaşıma','qardaşımdan','qardaşımı','my brother'],
 ['dostuma','dostumdan','dostumu','my friend'],['dostlarıma','dostlarımdan','dostlarımı','my friends'],
 ['hamıya','hamıdan','hamını','everyone']
];
const toPerson=(object,enObject)=>participants.map(([dat,,,en,i])=>[dat+' '+object,enObject(en),i]);
const fromPerson=(object,enObject)=>participants.map(([,abl,,en,i])=>[abl+' '+object,enObject(en),i]);
const personObject=object=>participants.map(([,,acc,en,i])=>[acc+' '+object,en,i]);
const frames=[
 ['sual vermək',null,'ask','asked',[['sual','a question'],['bir sual','a question'],
  ...toPerson('sual',p=>p+' a question'),...toPerson('bir sual',p=>p+' a question')]],
 ['xəbər vermək',null,'let','let',toPerson('xəbər',p=>p+' know')],
 ['xəbər eləmək',null,'let','let',toPerson('xəbər',p=>p+' know')],
 ['xəbərdar etmək',null,'warn','warned',personObject('xəbərdar')],
 ['məsləhət vermək',null,'give','gave',toPerson('məsləhət',p=>p+' advice')],
 ['vaxt ayırmaq',null,'make','made',[['ailəmə vaxt','time for my family'],['məşqə vaxt','time for practice'],...toPerson('vaxt',p=>'time for '+p)]],
 ['vaxt tapmaq',null,'find','found',[['məşqə vaxt','time for practice'],...toPerson('vaxt',p=>'time for '+p)]],
 ['vaxt vermək',null,'give','gave',toPerson('vaxt',p=>p+' time')],
 ['vaxt itirmək',null,'waste','wasted',[['vaxt','time']]],
 ['işə götürmək',null,'hire','hired',personObject('işə')],
 ['işə qəbul etmək',null,'hire','hired',personObject('işə qəbul')],
 ['borc almaq',null,'borrow','borrowed',[['pul borc','money'],...fromPerson('pul borc',p=>'money from '+p)]],
 ['borc vermək',null,'lend','lent',toPerson('pul borc',p=>p+' money')],
 ['dərs almaq',null,'take','took',fromPerson('dərs',p=>'lessons from '+p)],
 ['dərs vermək',null,'teach','taught',toPerson('dərs',p=>p)],
 ['çay süzmək',null,'pour','poured',[['çay','tea'],...toPerson('çay',p=>p+' some tea'),...toPerson('bir stəkan çay',p=>p+' a glass of tea')]],
 ['çay dəmləmək',null,'brew','brewed',[['çay','tea'],...toPerson('çay',p=>'tea for '+p)]],
 ['şəkil çəkmək','draw','draw','drew',[['qələmlə şəkil','a picture with a pencil']]],
 ['şəkil çəkmək',null,'take','took',[['telefonla şəkil','a photo with a phone']]],
 ['söz vermək','floor','give','gave',participants.flatMap(([az,,,en,i])=>['iclasda '+az+' söz',az+' iclasda söz'].map(object=>[object,en+' the floor at the meeting',i]))],
 ['söz vermək',null,'promise','promised',toPerson('söz',p=>p)],
 ['ərizə vermək',null,'submit','submitted',[['ərizə','an application']]],
 ['misal gətirmək',null,'give','gave',[['misal','an example'],['bir misal','an example']]],
 ['əl çalmaq',null,'applaud','applauded',toPerson('əl',p=>p)],
 ['iştirak etmək',null,'take','took',events.map(([,loc,en])=>[loc+' iştirak','part in '+en])],
 ['hazırlaşmaq',null,'prepare','prepared',events.map(([dat,,en])=>[dat,'for '+en])],
 ['rast gəlmək',null,'bump','bumped',recipients.slice(0,6).map(([dat,en,i])=>[dat+' rast','into '+en,i])],
 ['udmaq','win','win','won',[['oyunu','the game'],['yarışı','the competition'],['matçı','the match']]],
 ['udmaq',null,'swallow','swallowed',[['həbi','the pill'],['suyu','the water'],['dərmanı','the medicine']]],
 ['yandırmaq',null,'turn','turned',[['işığı','on the light'],['işıqları','on the lights']]],
 ['söndürmək',null,'turn','turned',[['işığı','off the light'],['işıqları','off the lights']]],
 ['yığmaq',null,'dial','dialed',[['nömrəni','the number'],['səhv nömrəni','the wrong number']]],
 ['yığmaq',null,'collect','collected',[['kitabları','the books'],['pulu','the money'],['topları','the balls']]],
 ['zəng etmək',null,'call','called',recipients.map(([az,en,i])=>[az+' zəng',en,i])],
 ['hesaba daxil olmaq',null,'log','logged',[
  ['hesaba daxil','in'],['hesabıma daxil','in to my account'],['hesabına daxil','in to your account'],
  ['hesabımıza daxil','in to our account'],['hesabınıza daxil','in to your account']]],
 ['hesabdan çıxmaq',null,'log','logged',[
  ['hesabdan','out'],['hesabımdan','out of my account'],['hesabından','out of your account'],
  ['hesabımızdan','out of our account'],['hesabınızdan','out of your account']]],
 ['oturumdan çıxmaq',null,'log','logged',[['oturumdan','out of the session']]],
 ['şəbəkəyə qoşulmaq',null,'connect','connected',[
  ['şəbəkəyə','to the network'],['simsiz şəbəkəyə','to the wireless network'],['bu şəbəkəyə','to this network']]],
 ['qoşulmaq','connect','connect','connected',[
  ['internetə','to the internet'],['serverə','to the server'],['yenidən','again']]],
 ['qoşulmaq',null,'join','joined',[
  ['bizə','us',3],['mənə','me',0],['sizə','you',4],['sənə','you',1],['onlara','them',5],
  ['söhbətə','the conversation'],['görüşə','the meeting'],['oyuna','the game']]],
 // Keep the established English defaults above for shared objects such
 // as meetings. Both Azerbaijani verbs retain their own inflected forms.
 ['qatılmaq',null,'join','joined',events.map(([dat,,en])=>[dat,en])],
 ['bağlantı qurmaq',null,'establish','established',[
  ['serverlə bağlantı','a connection to the server'],['cihazla bağlantı','a connection to the device']]],
 ['yenidən cəhd etmək',null,'try','tried',[['yenidən cəhd','again'],['bir daha cəhd','once more']]],
 ['yoxlamaq',null,'check','checked',[['səsi','the sound'],['mikrofonu','the microphone'],
  ['bir də','again'],['bağlantını','the connection'],['şifrəni','the password']]],
 ['gözdən keçirmək',null,'look','looked',[
  ['mesajı gözdən','over the message'],['mesajları gözdən','through the messages'],
  ['siyahını gözdən','over the list'],['məktubu gözdən','over the letter']]],
 ['gözdən keçirmək','inspect','review','reviewed',[
  ['sənədi gözdən','the document'],['sənədləri gözdən','the documents'],['hesabatı gözdən','the report']]],
 ['səsi kəsmək',null,'mute','muted',[
  ['səsi','the sound'],['videonun səsini','the video'],['televizorun səsini','the TV'],
  ['mikrofonun səsini','the microphone'],['mikrofonu','the microphone'],['telefonun səsini','the phone']]],
 ['səsi açmaq',null,'unmute','unmuted',[
  ['səsi','the sound'],['videonun səsini','the video'],['televizorun səsini','the TV'],
  ['mikrofonu','the microphone'],['mikrofonun səsini','the microphone'],['telefonun səsini','the phone']]],
 ['səsi artırmaq',null,'turn','turned',[['səsi','up the volume'],['səsi bir az','up the volume a little'],['bir az səsi','up the volume a little']]],
 ['səsi azaltmaq',null,'turn','turned',[
  ['səsi','down the volume'],['səsi bir az','down the volume a little'],['bir az səsi','down the volume a little'],['musiqinin səsini','down the music'],
  ['televizorun səsini','down the TV'],['videonun səsini','down the video volume']]],
 ['səsi qaldırmaq',null,'turn','turned',[
  ['səsi','up the sound'],['səsi bir az','up the sound a little'],['bir az səsi','up the sound a little'],['musiqinin səsini','up the music'],
  ['televizorun səsini','up the TV'],['videonun səsini','up the video volume']]],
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
 ['yükləmək','download','download','downloaded',[['faylı','the file'],['faylı internetdən','the file from the internet'],['şəkli internetdən','the photo from the internet']]],
 ['yükləmək','upload','upload','uploaded',[['faylı sayta','the file to the website'],['şəkli sayta','the photo to the website'],['sənədi serverə','the document to the server']]],

 ['açmaq',null,'open','opened',[
  ['faylı','the file'],['sənədi','the document'],['qovluğu','the folder']]],
 ['göndərmək',null,'send','sent',[
  ['faylı','the file'],['faylı mənə','me the file',0],['videonu','the video'],['videonu mənə','me the video',0],
  ['şəkli','the photo'],['sənədi','the document'],['mesajı','the message'],
  ['mesaj','a message'],['bir mesaj','a message'],...toPerson('mesaj',p=>p+' a message')]],
 ['silmək',null,'delete','deleted',[
  ['videonu','the video'],['faylı','the file'],['mesajı','the message'],['şəkli','the photo']]],
 ['silmək',null,'wipe','wiped',[['masanı','the table'],['lövhəni','the board'],['pəncərəni','the window']]],
 ['çəkmək',null,'record','recorded',[['video','a video'],['videonu','the video']]],
 ['çəkmək',null,'take','took',[['şəkil','a photo'],['şəkli','the photo']]],
 ['yararlanmaq',null,'benefit','benefited',[
  ['bu imkandan','from this opportunity'],['bu xidmətdən','from this service'],['təcrübəndən','from your experience']]],
 ['salam vermək',null,'say','said',[
  ['salam','hello'],...recipients.map(([az,en,i])=>[az+' salam','hello to '+en,i])]],
 // The interrupted person owns the word in Azerbaijani. The English
 // object is the speaker, not the literal word. Likewise with xətrinə.
 ['sözünü kəsmək',null,'interrupt','interrupted',[
  ['sözümü','me',0],['sözünü','you',1],['sözümüzü','us',3],['sözünüzü','you',4],
  ['onun sözünü','them',2],['onların sözünü','them',5],
  ['müəllimin sözünü','the teacher'],['uşağın sözünü','the child'],
  ['mənim sözümü','me',0],['sənin sözünü','you',1],['bizim sözümüzü','us',3],['sizin sözünüzü','you',4]]],
 ['xətrinə dəymək',null,'hurt','hurt',[
  ['xətrimə','my feelings',0],['xətrinə','your feelings',1],['xətrimizə','our feelings',3],
  ['xətrinizə','your feelings',4],['onun xətrinə','their feelings',2],['onların xətrinə','their feelings',5],
  ['mənim xətrimə','my feelings',0],['sənin xətrinə','your feelings',1],['bizim xətrimizə','our feelings',3],
  ['sizin xətrinizə','your feelings',4]]],
 ['qırmaq','hurt','hurt','hurt',[
  ['xətrimi','my feelings',0],['xətrini','your feelings',1],['xətrimizi','our feelings',3],
  ['xətrinizi','your feelings',4],['onun xətrini','their feelings',2],['onların xətrini','their feelings',5]]],
 ['salamını almaq',null,'return','returned',[
  ['salamımı','my greeting',0],['salamını','your greeting',1],['salamımızı','our greeting',3],
  ['salamınızı','your greeting',4],['onun salamını','their greeting',2],['onların salamını','their greeting',5]]],
 ['salamını almaq',null,'say','said',[['salamı','hello back']]],
 ['salam göndərmək',null,'send','sent',[
  ['salam','regards'],...recipients.map(([az,en,i])=>[az+' salam','regards to '+en,i]),
  ...recipients.map(([az,en,i])=>[az+' salamımı','my regards to '+en,i])]],
 ['qaçırmaq','transport','miss','missed',[
  ['avtobusu','the bus'],['son avtobusu','the last bus'],['qatarı','the train'],
  ['son qatarı','the last train'],['təyyarəni','the plane'],['reysi','the flight'],
  ['səhər qatarını','the morning train'],['son reysi','the last flight'],
  ['reysimi','my flight'],['reysini','your flight'],['reysimizi','our flight'],['reyslərini','their flight'],
  ['reysinizi','your flight'],['avtobusunuzu','your bus'],['qatarınızı','your train'],
  ['avtobusumu','my bus'],['avtobusunu','your bus'],['avtobusumuzu','our bus'],['avtobuslarını','their bus'],
  ['qatarımı','my train'],['qatarını','your train'],['qatarımızı','our train'],['qatarlarını','their train']]],
 ['qaçırmaq','opportunity','miss','missed',[
  ['fürsəti','the opportunity'],['bu fürsəti','this opportunity'],['şansı','the chance'],['bu şansı','this chance'],
  ['imkanı','the opportunity'],['bu imkanı','this opportunity'],['şansımı','my chance'],['şansımızı','our chance']]],
 ['qaçırmaq','attention','overlook','overlooked',[
  ['bu detalı gözdən','this detail'],['bunu gözdən','this'],['səhvi gözdən','the mistake'],['bir detalı gözdən','a detail'],['vacib bir detalı gözdən','an important detail']]],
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
 const vowelStem={et:'ed',azalt:'azald'}[stem];
 return vowelStem?{stem,vowelStem}:{stem};
}
// A request normally uses bilərsən / bilərsiniz, even though the same
// verb in a statement of ability often has bilirsən / bilirsiniz.
function conjugate(stem,tense,i,negative){
 if(tense!=='ability_aorist')return inflection.make(profile(stem),tense,i,negative);
 const act=inflection.make(profile(stem),'ability_present',i,false).replace(/ bil\p{L}+$/u,'');
 return act+' '+inflection.make({stem:'bil'},'aorist',i,negative);
}
function prepare(){
 if(forms.size)return;
 const cases=root.SozCaseSentences;
 if(cases){
  for(const [verb,inf,past,prefix] of personReadings){
   const pairs=cases.objects.map(base=>{
    const i=people.indexOf(base);
    const subject=cases.allowed('mən',base)?'mən':'sən';
    const example=cases.build(verb,subject,base);
    return [example.answer,prefix+example.objectEn,i<0?undefined:i];
   });
   frames.push([verb,null,inf,past,pairs]);
  }
 }
 const indexed=new Set();
 for(const [word,sense,inf,past,pairs] of frames){
  const verbBase=word.split(' ').at(-1),stem=verbBase.slice(0,-3);
  const negativeCommand=stem+(verbBase.endsWith('mək')?'mə':'ma');
  for(const [az,en,target] of pairs){
   const item={word,sense,az,en,inf,target,verbBase,negativeCommand};
   objects.set(verbBase+'|'+azKey(az),{...item,past});

   if(!['darıxmaq','bənzəmək','fərqlənmək','qarşılaşmaq','rast gəlmək'].includes(word)){
    put(phrases,'en:'+inf+' '+en,{...item,imperative:stem});
    const polite=inflection.make(profile(stem),'imperative',4,false);
    const politeNegative=inflection.make(profile(stem),'imperative',4,true);
    put(phrases,'az:'+azKey(az+' '+politeNegative),{...item,command:true,polite:true,negativeCommand:politeNegative});
    put(phrases,"en:please don't "+inf+' '+en,{...item,command:true,polite:true,negativeCommand:politeNegative});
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
  for(const [i,subject] of people.entries())for(const tense of ['past','future','present','ability_present','ability_past','ability_aorist','ability_future'])for(const negative of [false,true]){
   const verb=conjugate(stem,tense,i,negative);
   forms.set(azKey(verb),{verbBase,subject,i,tense,negative,verb});
  }
 }
}
// A dependent construction can reuse the reviewed object, case and
// dictionary sense without constructing its own copies of the tables.
function* actionFrames(){
 prepare();
 for(const [word,sense,verb,,pairs] of frames){
  if(['darıxmaq','bənzəmək','fərqlənmək'].includes(word))continue;
  for(const [object,gloss,target] of pairs)yield [word,object,verb+' '+gloss,target,sense];
 }
}
function final(item,az,en,end){
 return {az:cap(az,'az')+end,en:cap(en,'en')+end,word:item.word,sense:item.sense};
}
// Keep the marked greeting separate from wishes, and both from the
// participle of əsmək. Only consume a complete known phrase or address.
const completeReadings=[
 ['bəli','yes','bəli'],
 ['alınmadı','it didn’t work out','alınmaq'],
 ['bu dəfə alınmadı','this time it didn’t work out','alınmaq'],
 ['bağlantı uğursuz oldu','the connection failed','uğursuz olmaq'],
 ['bağlantı uğursuz oldu','connection failed','uğursuz olmaq'],
 ['bağlantı kəsildi','the connection dropped','bağlantı'],
 ['bağlantı kəsildi','connection lost','bağlantı'],
 ['bağlantı kəsildi','the connection was lost','bağlantı'],
 ['bağlantı yoxdur','no connection','bağlantı'],
 ['internet yoxdur','there’s no internet connection','internet'],
 ['şəbəkə yoxdur','there’s no network','şəbəkə'],
 ['simsiz şəbəkə','wireless network','simsiz şəbəkə'],
 ['simsiz','wireless','simsiz'],
 ['ötürücüsüz','wireless','ötürücüsüz'],
 ['sistem məlumatı','system information','sistem məlumatı'],
 ['qurmaca bilgisi','system information','sistem məlumatı'],
 ['hesabdan çıx','log out','hesabdan çıxmaq'],
 ['oturumdan çıx','log out','oturumdan çıxmaq'],
 ['hesaba daxil ol','sign in','hesaba daxil olmaq'],
 ['yenidən cəhd et','try again','yenidən cəhd etmək'],
 ['yenidən cəhd et','retry','yenidən cəhd etmək'],
 ['səsi yoxla','check the sound','yoxlamaq'],
 ['səsi kəs','mute the sound','səsi kəsmək'],
 ['səsi kəs','mute','səsi kəsmək'],
 ['səsi aç','unmute','səsi açmaq'],
 ['səsi artır','volume up','səsi artırmaq'],
 ['səsi azalt','turn down the volume','səsi azaltmaq'],
 ['səsi azalt','volume down','səsi azaltmaq'],
 ['bir də yoxla','try again','yoxlamaq'],
 ['alınmır','it’s not working','alınmaq'],
 ['bu dəfə alındı','it worked this time','alınmaq'],
 ['sözümdən alındın','you took offence at what I said','alınmaq','offence'],
 ['hesab bərabərdir','the score is tied','hesab','score'],
 ['hesabı gətirin','please bring the bill','hesab','bill'],
 ['hesabı gətir','bring the bill','hesab','bill'],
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
// For calls, Azerbaijani often names the voice and its owner where English
// names the listener. Keep the owner, point of view and polarity together.
const calls={az:new Map(),en:new Map()};
function callPair(az,en,word,sense,phrase){
 const row={az,en,word,sense,phrase};
 put(calls.az,azKey(az),row);
 put(calls.en,enKey(en),row);
}
for(const [voice,owner,question,object] of [
 ['səsim','mənim','can you hear me','me'],
 ['səsimiz','bizim','can you hear us','us'],
 ['səsin','sənin',null,'you'],['səsiniz','sizin',null,'you']
]){
 for(const [lead,tail] of [['',''],['indi ',' now'],['hələ də ',' still']]){
  for(const possessive of ['',owner+' ']){
   const base=lead+possessive+voice;
   if(question){
    const en=tail===' still'?question.replace(' hear',' still hear'):question+tail;
    callPair(base+' gəlir?',en+'?','səsi gəlmək',null,object==='me'?'səsim gəlir':undefined);
    callPair(base+' eşidilir?',en+'?','eşidilmək');
    continue;
   }
   for(const negative of [true,false]){
    const en='I '+(tail===' still'?'still ':'')+(negative?'can’t':'can')+' hear you'+(tail===' now'?tail:'');
    const phrase=negative?'səsin gəlmir':undefined;
    callPair(base+(negative?' gəlmir':' gəlir'),en,'səsi gəlmək',null,phrase);
    callPair(base+(negative?' eşidilmir':' eşidilir'),en,'eşidilmək');
   }
   callPair(base+' kəsilir','you’re '+(tail===' still'?'still ':'')+'breaking up'+(tail===' now'?tail:''),'səsi kəsilmək','call','səsin kəsilir');
  }
 }
}
for(const [az,en,word,sense,phrase] of [
 ['səsin kəsildi','you cut out','səsi kəsilmək','call'],
 ['səsiniz kəsildi','you cut out','səsi kəsilmək','call'],
 ['səs gəlmir','there’s no sound','səs'],
 ['səs yoxdur','there’s no sound','səs'],
 ['səsin zəif gəlir','I can barely hear you','səsi gəlmək'],
 ['səsiniz zəif gəlir','I can barely hear you','səsi gəlmək'],
 ['səsin çox zəif gəlir','I can barely hear you','səsi gəlmək'],
 ['məni eşidirsən?','can you hear me?','eşitmək'],
 ['məni eşidirsiniz?','can you hear me?','eşitmək'],
 ['səni eşitmirəm','I can’t hear you','eşitmək'],
 ['sizi eşitmirəm','I can’t hear you','eşitmək'],
 ['səsin gəlib-gedir','your sound keeps cutting in and out','səsi kəsilmək','call'],
 ['səsi kəsildi','the sound cut out','səsi kəsilmək','call'],
 ['səsim gəlmir?','can’t you hear me?','səsi gəlmək'],
 ['səsin yaxşı gəlir','I can hear you clearly','səsi gəlmək'],
 ['səsini qaldırma','don’t raise your voice','səsini qaldırmaq',null,'səsini qaldırma'],
 ['səsinizi qaldırmayın','please don’t raise your voice','səsini qaldırmaq'],
 ['səsini kəs','shut up','səsini kəsmək'],
 ['səsini kəsdi','they fell silent','səsini kəsmək'],
 ['mikrofonu söndür','mute the microphone','səsi kəsmək'],
 ['səsi artır','turn the volume up','səsi artırmaq'],
 ['səsi azalt','turn the volume down','səsi azaltmaq'],
 ['səsi aç','turn the sound back on','səsi açmaq'],
 ['səsimi qaldırdım','I raised my voice','səsini qaldırmaq'],
 ['səsini qaldırdı','they raised their voice','səsini qaldırmaq']
])callPair(az,en,word,sense,phrase);
function onCall(body,lang,end){
 const key=lang==='az'?azKey(body):enKey(body).replace(/^you are /u,"you're ").replace(/^i cannot /u,"i can't ");
 const opening=lang==='az'?/^alo,? /u:/^hello,? /u;
 const greeting=opening.test(key),rest=key.replace(opening,'');
 const ask=end.includes('?');
 const row=calls[lang].get(rest+(ask?'?':''))||(!end&&calls[lang].get(rest+'?'));
 if(!row)return;
 const result=final(row,(greeting?'alo, ':'')+row.az.replace(/\?$/u,''),(greeting?'hello, ':'')+row.en.replace(/\?$/u,''),end||(row.az.endsWith('?')?'?':''));
 if(row.phrase)result.phrase=row.phrase;
 return result;
}
// Hər vaxtınız xeyir is a greeting at any hour. Preserve the addressee
// and keep this reading separate from expressions of duration.
const listeners=new Map([
 ['dostlar','friends'],['uşaqlar','everyone'],['hamı','everyone'],['hər kəs','everyone'],
 ['həmkarlar','colleagues'],['müəllimlər','teachers'],['izləyicilər','viewers'],
 ['tamaşaçılar','viewers'],['dinləyicilər','listeners'],['qonaqlar','guests'],
 ['xanımlar və cənablar','ladies and gentlemen'],['cənab Prezident','Mr. President']
].map(([az,en])=>[azKey(az),[az,en]]));
function daytimeGreeting(key,body,end){
 const parts=/^her (vaxtin|vaxtiniz) xeyir( olsun)?(?:,? (.+))?$/u.exec(key);
 if(!parts||end.includes('?'))return;
 const [,who,opt,rest]=parts,word='hər vaxtınız xeyir olsun';
 const az=(who==='vaxtin'?'hər vaxtın':'hər vaxtınız')+' xeyir'+(opt||'');
 let azTail='',enTail='';
 if(rest){
  const mod=/^(eziz|hormetli|deyerli) /u.exec(rest);
  const chosen=listeners.get(mod?rest.slice(mod[0].length):rest);
  if(chosen){
   const prefix=mod?({eziz:'əziz ',hormetli:'hörmətli ',deyerli:'dəyərli '})[mod[1]]:'';
   azTail=', '+prefix+chosen[0];
   enTail=', '+(mod&&chosen[1]!=='Mr. President'?'dear ':'')+chosen[1];
  }else if(rest==='xos gelmisiniz'||rest==='xos gelmisen'){
   azTail=', '+(rest==='xos gelmisiniz'?'xoş gəlmisiniz':'xoş gəlmisən');
   enTail=' and welcome';
  }else{
   const name=/, (\p{Lu}\p{Ll}{1,30})$/u.exec(body)?.[1];
   if(!name||azKey(name)!==rest)return;
   azTail=enTail=', '+name;
  }
 }
 const result=final({word},az+azTail,(rest?'hello':who==='vaxtiniz'?'good day, everyone':'hello')+enTail,end);
 result.phrase=word;
 return result;
}
function knownReading(body,lang,end){
 const key=lang==='az'?azKey(body):enKey(body);
 if(lang==='az'){
  if(key.startsWith('her vaxt'))return daytimeGreeting(key,body,end);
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
// Haradasa marks an estimate immediately before a quantity. Don't let
// "about" in "talk about ..." displace its normal topic reading.
function approximateTime(body,lang,end){
 if(end.includes('?'))return;
 const key=lang==='az'?azKey(body):enKey(body);
 const match=lang==='az'
  ?/^haradasa ([a-z0-9-]+(?: [a-z]+)?) (saniye|deqiqe|saat|gun|hefte|ay|il)( evvel| qalib)?$/u.exec(key)
  :/^(?:about|approximately|around) ([a-z0-9-]+) (seconds?|minutes?|hours?|days?|weeks?|months?|years?)( ago| left)?$/u.exec(key);
 if(!match)return;
 const count=numberPair(match[1],lang);
 if(!count||count.n<1)return;
 const unit=durations.find(([az,en])=>match[2]===(lang==='az'?azKey(az):en+(count.n===1?'':'s')));
 if(!unit)return;
 const ago=[' evvel',' ago'].includes(match[3]),left=[' qalib',' left'].includes(match[3]);
 const az='haradasa '+count.az+' '+unit[0]+(ago?' əvvəl':left?' qalıb':'');
 const en='about '+count.en+' '+unit[1]+(count.n===1?'':'s')+(ago?' ago':left?' left':'');
 return final({word:'haradasa',sense:'approx'},az,en,end);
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
function subjectPrefix(i,additive,comma){
 if(additive)return people[i]+(i===2||i===5?' da ':' də ');
 return people[i]+(i===2&&comma?', ':' ');
}
// Only correct an interior typing slip in one token of a complete taught
// phrase. An unchanged context is required. Never edit a name, number,
// speaker, ending, negation or question into a different lesson.
function slip(input,target){
 if(target.length<5||input[0]!==target[0]||input.at(-1)!==target.at(-1)||
    !/^[a-z]+$/u.test(input)||!/^[a-z]+$/u.test(target))return false;
 let i=1;
 while(i<target.length&&input[i]===target[i])i++;
 if(input.length===target.length){
  return i<target.length-2&&input[i]===target[i+1]&&input[i+1]===target[i]&&input.slice(i+2)===target.slice(i+2);
 }
 if(Math.abs(input.length-target.length)!==1)return false;
 const [long,short]=input.length>target.length?[input,target]:[target,input];
 return i<long.length-1&&long[i]===long[i-1]&&long.slice(i+1)===short.slice(i);
}
const stripEnd=text=>text.replace(/[.?!…]+$/u,'');
// English noun chunks have no subject agreement. Within a short reviewed
// pair allow one missing or extra interior letter, or a final transposition.
// The looser rule does not run on isolated words or complete sentences.
function englishSlip(input,target){
 if(!/^[a-z]{4,}$/u.test(input)||!/^[a-z]{5,}$/u.test(target)||input[0]!==target[0])return false;
 if(input.length===target.length)
  return input===target.slice(0,-2)+target.at(-1)+target.at(-2);
 if(Math.abs(input.length-target.length)!==1)return false;
 const [long,short]=input.length>target.length?[input,target]:[target,input];
 let i=1;
 while(i<short.length&&long[i]===short[i])i++;
 return (i<short.length||long[i]==='e')&&short.slice(i)===long.slice(i+1);
}
// In an Azerbaijani phrase the other words can distinguish competing
// headwords. Limit repairs to a missing consonant inside the dictionary
// stem or a neighboring key. Preserve the ending and never supply a vowel.
function stemSlip(input,target,word){
 if(input.length<4||target.length<5||input[0]!==target[0]||input.slice(-2)!==target.slice(-2)||
    !/^[a-z]+$/u.test(input)||!/^[a-z]+$/u.test(target))return false;
 const stem=azKey(word.replace(/m(?:aq|ək)$/u,''));
 if(!target.startsWith(stem))return false;
 let i=1;
 while(i<input.length&&input[i]===target[i])i++;
 if(i>=stem.length||i>=target.length-2)return false;
 if(input.length+1===target.length)
  return !/[aeiou]/.test(target[i])&&input.slice(i)===target.slice(i+1);
 if(input.length!==target.length||input.slice(i+1)!==target.slice(i+1))return false;
 return ['qwertyuiop','asdfghjkl','zxcvbnm'].some(keys=>keys.includes(input[i]+target[i])||keys.includes(target[i]+input[i]));
}
function phraseIndex(lang){
 const key=lang==='az'?azKey:enKey,exact=new Map(),contexts=new Map(),known=new Set(),shortGlosses=[],joined=new Map(),shortCompounds=new Map(),optionalQuestion=new Map();
 const context=(parts,i,q)=>parts.slice(0,i).join(' ')+' * '+parts.slice(i+1).join(' ')+q;
 function add([word,sense,az,en],phrase){
  const item={word,sense,az:stripEnd(az),en:stripEnd(en)};
  const text=item[lang],q=(lang==='az'?az:en).endsWith('?')?'?':'';
  const parts=key(text).split(' ');
  for(const part of parts)known.add(part);
  if(parts.length===1){
   // Do not turn acı into açı, or the fish osman into the name Osman.
   if(phrase){
    const literal=lang==='az'?text.toLocaleLowerCase('az'):key(text);
    put(exact,'='+literal,item);
    if(text!==literal)put(exact,'='+text,item);
    if(lang==='en'&&text.length>=5&&text===literal)shortGlosses.push({item,target:literal});
   }
   return;
  }
  if(phrase)put(exact,parts.join(' ')+q,item);
  // A bare first-person invitation (şəkil çəkim) is often typed
  // without the question mark. An existing statement always wins.
  if(phrase&&q&&lang==='az'&&/(?:im|üm|ım|um|ək|aq)$/u.test(text))
   optionalQuestion.set(parts.join(' '),item);
  if(phrase&&lang==='az'&&!q&&/^[a-z ]+-[a-z ]+$/u.test(parts.join(' '))){
   const spaced=parts.join(' ').replace('-',' ');
   joined.set(spaced,joined.has(spaced)?null:item);
  }
  // One missed space in a reviewed expression. Only repair a unique
  // boundary between long enough tokens, never a name or a number.
  if(phrase&&parts.length<=5&&!q&&parts.every(p=>/^[a-z]+$/u.test(p))&&!/\p{Lu}/u.test(text)){
   // A two-letter component needs a distinctive spelling cue. The folded
   // siyagi may be siyağı (manner), whereas şiyağı and shiyagi signal şi yağı.
   if(lang==='az'&&parts.length===2&&parts[0].length===2&&parts[1].length>=4&&
      /^[şçəığöü]/u.test(text)){
    const glued=parts.join('');
    shortCompounds.set(glued,shortCompounds.has(glued)?null:item);
   }
   for(let i=1;i<parts.length;i++){
    if(Math.min(parts[i-1].length,parts[i].length)<3||parts[i-1].length+parts[i].length<(lang==='az'?7:9))continue;
    const copy=parts.slice();
    copy.splice(i-1,2,parts[i-1]+parts[i]);
    const token=copy.join(' ');
    joined.set(token,joined.has(token)?null:item);
   }
  }
  if(parts.length>12||text.length>110)return;
  const original=text.split(' ');
  parts.forEach((target,i)=>{
   if(target.length<5||!/^[a-z]+$/u.test(target)||i&&/^\p{Lu}/u.test(original[i]))return;
   const slot=context(parts,i,q);
   if(!contexts.has(slot))contexts.set(slot,[]);
   contexts.get(slot).push({item,target,phrase,chunk:phrase&&lang==='en'&&parts.length===2});
  });
 }
 for(const row of root.SozReadingPhrases||[])if(row[4]===lang||row[4]==='both')add(row,true);
 for(const row of root.SozReadingExamples||[])add(row,false);
 return (body,end,correct)=>{
  if(correct&&!end.includes('?')&&!/[0-9]/u.test(body)){
   const token=key(body);
   if(!exact.has(token)&&!exact.has('='+token)&&!known.has(token)){
    let value=joined.get(token);
    if(lang==='az'&&shortCompounds.has(token)){
     const short=shortCompounds.get(token);
     const raw=body.toLocaleLowerCase('az');
     if(short&&(raw.startsWith(short.az[0])||
         short.az[0]==='ş'&&/^(?:sh|w)/u.test(raw)||short.az[0]==='ç'&&raw.startsWith('ch'))){
      if(value!==undefined)return;
      value=short;
     }
    }
    // In tuncheykəl, c ends tunc and h starts heykəl. Treat ch or sh
    // as two letters only at a boundary licensed by a reviewed phrase.
    if(lang==='az'&&value!==null){
     for(const match of body.matchAll(/[cs]h/giu)){
      const i=match.index+1;
      const alternative=joined.get(key(body.slice(0,i))+key(body.slice(i)));
      if(alternative===undefined)continue;
      if(!alternative||value&&value!==alternative){value=null;break;}
      value=alternative;
     }
    }
    if(value)return {...value,joined:true,suggestion:value[lang]+end};
   }
  }
  if(!body.includes(' ')){
   const literal=lang==='az'?body.toLocaleLowerCase('az'):key(body);
   const item=exact.get('='+body)||exact.get('='+literal);
   if(item||correct!=='suggest'||lang!=='en'||known.has(literal))return item;
   const hits=shortGlosses.filter(({target})=>slip(literal,target)||englishSlip(literal,target));
   if(hits.length===1)return {...hits[0].item,suggestion:hits[0].target+end};
   return;
  }
  const text=key(body),q=end.includes('?')?'?':'';
  const hit=exact.get(text+q);
  if(hit||!correct)return hit;
  if(!end&&optionalQuestion.has(text))return {...optionalQuestion.get(text),question:true};
  const parts=text.split(' ');
  if(parts.length>12)return;
  let candidate;
  for(let i=0;i<parts.length;i++){
   const input=parts[i];
   if(input.length<4||known.has(input)||i&&/^\p{Lu}/u.test(body.split(' ')[i]))continue;
   for(const {item,target,chunk,phrase} of contexts.get(context(parts,i,q))||[]){
    if(!slip(input,target)&&!(chunk&&englishSlip(input,target))&&
       !(phrase&&lang==='az'&&stemSlip(input,target,item.word)))continue;
    if(candidate&&(candidate.az!==item.az||candidate.en!==item.en||candidate.word!==item.word||candidate.sense!==item.sense))return;
    candidate=item;
   }
  }
  if(candidate)return {...candidate,suggestion:candidate[lang]+end};
 };
}
// A singular Azerbaijani predicate can follow a plural inanimate subject.
// The English auxiliary agrees with the noun, including in questions. Index
// just the subjects and inflections, not every combination of time and polarity.
const reports=[
 ['dəyərləndirilmək',null,'evaluated',[['təklif','the proposal'],['təkliflər','the proposals',true],['nəticələr','the results',true]]],
 ['sənədləşdirilmək',null,'documented',[['hadisə','the incident'],['hadisələr','the incidents',true],['dəyişikliklər','the changes',true]]],
 ['proqnozlaşdırılmaq',null,'forecast',[['yağış','rain'],['qar','snow'],['xərclər','the costs',true]]],
 ['optimallaşdırılmaq','optimize','optimized',[['sistem','the system'],['xərclər','the costs',true],['proses','the process'],['proseslər','the processes',true]]],
 ['balanslaşdırılmaq','balance','balanced',[['büdcə','the budget'],['hesablar','the accounts',true]]],
 ['açıqlanmaq','announce','announced',[
  ['nəticə','the result'],['nəticələr','the results',true],['imtahanın nəticələri','the exam results',true],
  ['qalib','the winner'],['qaliblər','the winners',true],['qərar','the decision'],['tarix','the date']]],
 ['hesablanmaq','calculate','calculated',[
  ['vergi','the tax'],['maaş','the salary'],['məbləğ','the amount'],['xərclər','the costs',true],['faiz','the interest']]],
 ['aşkarlanmaq','detect','detected',[
  ['səhv','the error'],['səhvlər','the errors',true],['problem','the problem'],['xəta','the error'],['virus','the virus']]],
 ['sərgilənmək','display','exhibited',[
  ['şəkillər','the pictures',true],['əsərlər','the works',true],['rəsm','the painting'],['rəsmlər','the paintings',true]]],
 ['maliyyələşdirilmək',null,'funded',[['layihə','the project'],['layihələr','the projects',true],['proqram','the program']]],
 ['sığortalanmaq',null,'insured',[['avtomobil','the car'],['ev','the house'],['əmanətlər','the deposits',true]]]
];
const reportForms=new Map();
function report(body,lang,end,repair=false){
 const az=lang==='az',key=az?azKey:enKey;
 const text=key(body).replace(/^(.*\b(?:rain|snow)\b.*\bforecast) for tomorrow$/u,'$1 tomorrow').replace(/ (is|are|was|were)n['’]t /u,' $1 not ').replace(/ won['’]t be /u,' will not be ');
 const q=end.includes('?');
 if(!reportForms.size){
  for(const row of reports)for(const tense of ['past','present','future'])for(const neg of [false,true]){
   const verb=conjugate(row[0].slice(0,-3),tense,2,neg);
   reportForms.set(azKey(verb),{row,tense,neg,verb});
  }
 }
 // Time words are optional. Keep contradictory tenses out of the matcher.
 const time=times.find(t=>az?text.startsWith(azKey(t[0])+' ')||text.endsWith(' '+azKey(t[0])+' '+text.split(' ').at(-1)):text.endsWith(' '+t[1]));
 const leading=az&&time&&text.startsWith(azKey(time[0])+' ');
 const timeText=time?key(time[az?0:1]):'';
 const part=leading?text.slice(timeText.length+1):!az&&time?text.slice(0,-timeText.length-1):text;
 let match;
 const take=(data,pair,asked,changed)=>{
  const {row,tense,neg,verb}=data,[subject,name,plural]=pair;
  const forecast=(name==='rain'||name==='snow')&&time?.[2]==='future'&&tense==='present';
  if(time?.[2]&&time[2]!==tense&&!forecast)return;
  const aux=tense==='future'?'will':tense==='past'?(plural?'were':'was'):(plural?'are':'is');
  const prefix=asked?aux+' '+name:name+' '+aux;
  const en=prefix+(neg?' not':'')+(tense==='future'?' be ':' ')+row[2]+(time?(forecast?' for ':' ')+time[1]:'');
  const when=time?time[0]+' ':'';
  const azText=(leading||forecast&&!az?when+subject+' ':subject+' '+when)+verb;
  const value=final({word:row[0],sense:row[1]},azText,en,asked&&!q?'?':end);
  if(changed)value.suggestion=value[lang];
  return value;
 };
 if(az){
  const i=part.lastIndexOf(' ');
  if(i<0)return;
  const pred=part.slice(i+1),subject=part.slice(0,i);
  const noun=time&&!leading?subject.slice(0,-timeText.length-1):subject;
  const exact=reportForms.get(pred);
  if(!exact&&!repair)return;
  for(const [v,data] of exact?[[pred,exact]]:reportForms){
   if(v!==pred){
    const stem=azKey(data.row[0].slice(0,-3));
    if(!slip(pred.slice(0,stem.length),stem)||pred.slice(stem.length)!==v.slice(stem.length))continue;
   }
   for(const pair of data.row[3]){
    const target=azKey(pair[0]);
    if(repair&&target===noun&&v===pred)continue;
    if(target!==noun&&(!repair||v!==pred||noun.includes(' ')||noun.slice(-2)!==target.slice(-2)||!slip(noun,target)))continue;
    const result=take(data,pair,q,repair);
    if(result&&match)return;
    if(result)match=result;
   }
  }
  return match;
 }
 if(repair)return;
 const m=/^(?:(is|are|was|were|will) )?(the [a-z ]+?|rain|snow) (?:(is|are|was|were|will) )?(not )?(be )?([a-z]+)$/u.exec(part);
 if(!m)return;
 const [,front,noun,mid,negative,be,participle]=m,aux=front||mid;
 if(!aux||front&&mid||q&&!front||!!be!==(aux==='will'))return;
 const tense=be?'future':/^(was|were)$/u.test(aux)?'past':'present';
 for(const data of reportForms.values()){
  if(data.row[2]!==participle||data.tense!==tense||data.neg!==!!negative)continue;
  const pair=data.row[3].find(([,s])=>s===noun);
  if(!pair||!be&&!!pair[2]!==/^(were|are)$/u.test(aux))continue;
  return take(data,pair,!!front,false);
 }
}
// Counted expressions keep the Azerbaijani noun singular. Only parse
// whole sequences, so a time span alone never gains "in a row".
const sequenceUnits=[['dəfə','times'],['gün','days'],['həftə','weeks'],['ay','months'],
 ['il','years'],['oyun','games'],['matç','matches'],['saat','hours'],['gecə','nights']];
function sequence(body,lang,end){
 if(end.includes('?'))return;
 const az=lang==='az',raw=az?azKey(body):enKey(body);
 if(az?!/^(?:ard[- ]?arda |dalbadal )/u.test(raw):!raw.endsWith(' in a row'))return;
 const prefix=az&&raw.match(/^(ard[- ]?arda|dalbadal) /u)[1];
 const text=az?raw.slice(prefix.length+1):raw.slice(0,-9);
 const twice=!az&&text==='twice';
 const split=text.lastIndexOf(' ');
 if(!twice&&split<0)return;
 const pair=twice?sequenceUnits[0]:sequenceUnits.find(([a,e])=>(az?azKey(a):e)===text.slice(split+1));
 if(!pair)return;
 const count=numberPair(twice?'two':text.slice(0,split),lang);
 if(!count||count.n<2)return;
 const a=(prefix==='dalbadal'?'dalbadal':'ard-arda')+' '+count.az+' '+pair[0];
 const e=(count.en==='two'&&pair[1]==='times'?'twice':count.en+' '+pair[1])+' in a row';
 const result={az:a+end,en:e+end,word:prefix==='dalbadal'?'dalbadal':'ard-arda',sense:null};
 if(az&&prefix!=='dalbadal'&&prefix!=='ard-arda'){
  result.suggestion=result.az;
  result.joined=true;
 }
 return result;
}

// With-me expressions refer back to the subject. Never turn "with you"
// into "with me", even if the rest is a plausible single-edit match.
const alongPeople=['özümlə','özünlə','özü ilə','özümüzlə','özünüzlə','özləri ilə'];
const alongObjects=[
 ['su','water'],['yemək','food'],['bir az su','some water'],['çörək','bread'],
 ['çətir','an umbrella'],['kitab','a book'],['kitabı','the book'],['açarı','the key'],
 ['sənədləri','the documents'],['çantanı','the bag'],['topu','the ball'],['diski','the disc'],
 ['pasportu','the passport'],['pulu','the money'],['bir dost','a friend'],['bir dostumu','a friend of mine',0],
 ...['telefon','pasport','çanta','çətir','kitab','açar','bilet','disk'].flatMap(noun=>{
  const en={telefon:'phone',pasport:'passport',çanta:'bag',çətir:'umbrella',kitab:'book',açar:'key',bilet:'ticket',disk:'disc'}[noun];
  const suffix=['telefon','pasport'].includes(noun)?['umu','unu','unu','umuzu','unuzu','larını']:
   noun==='çanta'?['mı','nı','sını','mızı','nızı','larını']:
   ['çətir','bilet','disk'].includes(noun)?['imi','ini','ini','imizi','inizi','lərini']:
   ['ımı','ını','ını','ımızı','ınızı','larını'];
  return suffix.map((s,i)=>[noun+s,['my','your','their','our','your','their'][i]+' '+en,i]);
 })
];
const alongVerbs=[['götürmək','take','took'],['gətirmək','bring','brought'],['aparmaq','take','took']];
const alongForms=new Map();
function along(body,lang,end,repair=false){
 const az=lang==='az';
 const raw=az?azKey(body):enKey(body);
 if(az?!/\boz/u.test(raw):!raw.includes(' with '))return;
 const asked=end.includes('?');
 const objects=['me','you','them','us','you','them'];
 const render=(i,verb,tense,negative,item,{time,subject,objectFirst,question,corrected,polite}={})=>{
  if(time?.[2]&&time[2]!==tense&&!(time[2]==='future'&&tense==='imperative'))return;
  const [word,inf,past]=verb;
  const pred=conjugate(word.slice(0,-3),tense,i,negative);
  const pair=[alongPeople[i],item[0]];
  if(objectFirst)pair.reverse();
  const a=[polite?'zəhmət olmasa,':'',subject?people[i]:'',time?.[0],...pair,pred];
  const aux=tense==='future'?'will':tense==='past'?'did':'do';
  let prefix,action=inf;
  if(tense==='imperative'){
   if(question)return;
   prefix=(polite?'please ':'')+(negative?'do not ':'');
  }else{
   const who=pronouns[i];
   prefix=question?aux+' '+who+' ':who+' '+(tense==='future'||negative?aux+' ':'');
   if(negative)prefix+='not ';
   if(tense==='past'&&!question&&!negative)action=past;
  }
  const e=prefix+action+' '+item[1]+' with '+objects[i]+(time?' '+time[1]:'');
  const pronoun=[0,3,4].includes(i);
  const result=final({word:pronoun?alongPeople[i]:word,sense:pronoun?'along':null},a.filter(Boolean).join(' '),e,question&&!asked?'?':end);
  if(corrected)result.suggestion=result[lang];
  return result;
 };
 if(az){
  if(!alongForms.size)for(const verb of alongVerbs)for(const tense of ['past','present','future','imperative']){
   for(const i of [0,1,2,3,4,5])for(const neg of [false,true]){
    if(tense==='imperative'&&i!==1&&i!==4)continue;
    const pred=conjugate(verb[0].slice(0,-3),tense,i,neg);
    const form=[i,verb,tense,neg];
    alongForms.set(azKey(pred),form);
    if(tense==='future'&&i===0){
     // Spoken götürəcəm, aparacam. Only allow the contraction with
     // a matching subject, with-phrase and object.
     alongForms.set(azKey(pred.replace(/acağam$/u,'acam').replace(/əcəyəm$/u,'əcəm')),[...form,true]);
    }
   }
  }
  const parts=raw.split(' '),pred=parts.pop(),data=alongForms.get(pred);
  if(!data)return;
  const [i,verb,tense,neg,shortFuture]=data;
  let rest=parts.join(' ').replace(/^o, /u,'o ');
  const polite=rest.startsWith('zehmet olmasa, ');
  if(polite){
   if(tense!=='imperative')return;
   rest=rest.slice('zehmet olmasa, '.length);
  }
  const who=azKey(people[i])+' ',subject=rest.startsWith(who);
  if(subject)rest=rest.slice(who.length);
  const time=times.find(([a])=>rest.startsWith(azKey(a)+' '));
  if(time)rest=rest.slice(time[0].length+1);
  const reflexive=azKey(alongPeople[i]);
  // In chat the comitative can be written -nən, -nan or -ynən.
  // Match the full token and its person before attempting any typo repair.
  // In particular özümə (for myself) does not mean özümlə (with me).
  const colloquial=['ozumn','ozunn','ozuyn','ozumuzn','ozunuzn','ozleriyn'][i];
  const tokens=rest.split(' ');
  let spoken=false;
  for(const index of [0,tokens.length-1]){
   const t=tokens[index];
   if(t===colloquial+'en'||t===colloquial+'an'){
    tokens[index]=reflexive;
    spoken=true;
    break;
   }
  }
  if(spoken)rest=tokens.join(' ');
  const objectFirst=rest.endsWith(' '+reflexive);
  const split=objectFirst?rest.lastIndexOf(' '+reflexive):rest.indexOf(' ');
  if(split<0)return;
  const actual=objectFirst?reflexive:rest.slice(0,split);
  const direct=rest.startsWith(reflexive+' ');
  if(!direct&&!objectFirst&&(!repair||alongPeople.some(p=>azKey(p)===actual)||!slip(actual,reflexive)))return;
  const noun=objectFirst?rest.slice(0,split):rest.slice(direct?reflexive.length+1:split+1);
  const options=alongObjects.filter(([, ,who])=>who==null||i===who);
  const item=options.find(([a])=>azKey(a)===noun);
  const flags={time,subject,objectFirst,question:asked,polite};
  if(item)return render(i,verb,tense,neg,item,{...flags,corrected:spoken||shortFuture||!direct&&!objectFirst});
  if(!repair||shortFuture||spoken||!direct&&!objectFirst||alongObjects.some(([a])=>azKey(a)===noun))return;
  const hits=options.filter(([a])=>noun.slice(-2)===azKey(a).slice(-2)&&slip(noun,azKey(a)));
  if(hits.length===1)return render(i,verb,tense,neg,hits[0],{...flags,corrected:true});
  return;
 }
 if(repair)return;
 const text=raw.replace(/\b(did|do)n't\b/u,'$1 not').replace(/\bwon't\b/u,'will not').replace(/\b(i|you|we|they)'ll\b/u,'$1 will');
 const time=times.find(([,e])=>text.endsWith(' '+e));
 const clause=time?text.slice(0,-time[1].length-1):text;
 const m=/^(?:(please) )?(?:(do|did|will) )?(?:(i|you|we|they) )?(?:(do|did|will) )?(not )?(take|took|bring|brought) (.+) with (me|us|you|them)$/u.exec(clause);
 if(!m)return;
 const [,polite,first,who,second,neg,action,obj,person]=m;
 const i=who?{i:0,you:4,we:3,they:5}[who]:4;
 const question=!!(first&&who);
 if(objects[i]!==person||asked&&!question||first&&second||who&&polite||neg&&!first&&!second)return;
 if(!who&&(first||second)&&((first||second)!=='do'||!neg))return;
 if(second&&second!=='will'&&!neg)return;
 const verb=alongVerbs.find(([,inf,past])=>inf===action||past===action);
 const past=action===verb[2];
 if(past&&(!who||first||second))return;
 const aux=first||second;
 const tense=!who?'imperative':past||aux==='did'?'past':aux==='will'?'future':'present';
 const item=alongObjects.find(([,e,p])=>obj===e&&(p==null||p===i));
 if(item)return render(i,verb,tense,!!neg,item,{time,question,polite});
}

// An explicit agent distinguishes hijacking from missing a departure.
// Do not infer a violent event from a bare passenger sentence.
function transportAgent(body,lang,end){
 const az=lang==='az',raw=az?azKey(body):enKey(body);
 if(end.includes('?'))return;
 const when=times.find(([a,e,t])=>t!=='future'&&(az?raw.startsWith(azKey(a)+' '):raw.endsWith(' '+e)));
 const text=!when?raw:az?raw.slice(when[0].length+1):raw.slice(0,-when[1].length-1);
 for(const [who,actor,person] of [['silahlı şəxs','an armed person',2],['silahlı şəxslər','armed people',5],['silahlı adamlar','armed men',5]]){
  const lead=az?azKey(who):actor;
  if(!text.startsWith(lead+' '))continue;
  for(const [object,article] of [['təyyarəni','the plane'],['qatarı','the train'],['avtobusu','the bus']]){
   for(const neg of [false,true]){
    const azText=who+' '+object+' '+conjugate('qaçır','past',person,neg);
    const enText=actor+(neg?' did not hijack ':' hijacked ')+article;
    if(text===(az?azKey(azText):enText))return final({word:'qaçırmaq',sense:'hijack'},(when?when[0]+' ':'')+azText,enText+(when?' '+when[1]:''),end);
   }
  }
 }
}

// Use the productive grammar to validate a repair, without enumerating every
// combination of tense, person and object. Alter one interior spelling only.
// Never edit the agreement or negation on a conjugated verb. The surrounding
// words must still form an entire sentence in the original order.
const repairIndex={};
function frameRepair(body,lang,end){
 const withObject=along(body,lang,end,true);
 if(withObject?.suggestion)return withObject;
 const passive=report(body,lang,end,true);
 if(passive?.suggestion)return passive;
 const parts=body.split(' ');
 if(parts.length<2||parts.length>10)return;
 prepare();
 const fold=lang==='az'?azKey:enKey;
 if(!repairIndex[lang]){
  const byInitial=new Map(),known=new Set();
  function register(text,stem=false){
   for(const word of fold(text).split(' ')){
    known.add(word);
    if(!/^[a-z]{5,}$/u.test(word))continue;
    if(!byInitial.has(word[0]))byInitial.set(word[0],new Map());
    byInitial.get(word[0]).set(word,{word,stem});
   }
  }
  for(const [verb,,inf,past,pairs] of frames){
   for(const [az,en] of pairs)register(lang==='az'?az:en);
   if(lang==='az')register(verb.split(' ').at(-1).slice(0,-3),true);
   else{register(inf);register(past);}
  }
  repairIndex[lang]={byInitial,known};
 }
 const {byInitial,known}=repairIndex[lang];
 let answer;
 for(const [i,part] of parts.entries()){
  const token=fold(part);
  if(!/^[a-z]{5,}$/u.test(token)||known.has(token)||forms.has(token)||i&&/^\p{Lu}/u.test(part))continue;
  const options=byInitial.get(token[0]);
  if(!options)continue;
  for(const {word,stem} of options.values()){
   // Only the stem of an Azerbaijani predicate is eligible, with its whole
   // ending carried through verbatim. Object forms keep their last two letters.
   const base=stem?token.slice(0,word.length):token;
   const finalSwap=stem&&token.length>base.length&&base===word.slice(0,-2)+word.at(-1)+word.at(-2);
   if(!finalSwap&&!slip(base,word)||lang==='az'&&!stem&&token.slice(-2)!==word.slice(-2))continue;
   const fixed=word+token.slice(base.length);
   if(stem&&!forms.has(fixed))continue;
   const corrected=parts.slice();
   corrected[i]=fixed;
   const item=translate(corrected.join(' '),lang,end);
   if(!item||!item.word)continue;
   if(answer&&(item.az!==answer.az||item.en!==answer.en||item.sense!==answer.sense))return;
   answer={...item,suggestion:item[lang]};
  }
 }
 return answer;
}
const phraseIndexes={};
function phraseMatch(body,lang,end,correct){
 if(body.length>110||!['az','en'].includes(lang))return;
 const find=phraseIndexes[lang]??=phraseIndex(lang);
 const item=find(body,end,correct);
 if(item){
  const mark=item.question?'?':end;
  return {...item,az:item.az+mark,en:item.en+mark};
 }
 if(correct)return frameRepair(body,lang,end);
}
// An intention takes the whole infinitive. Only istəmək agrees with
// the speaker. Keep the idiom, its object case and the owner together.
const intentions={az:new Map(),en:new Map()};
function intention(key,lang,end){
 if(lang==='az'?!/m(?:aq|ek) iste/u.test(key):!/\b(?:wants?|wanted|mean) to /u.test(key))return;
 if(!intentions.az.size){
  for(const i of [0,1,3,5,4,2]){
   const actor=pronouns[i],who=actor.toLowerCase();
   for(const tense of ['present','past','past_continuous'])for(const negative of [false,true]){
    const v=conjugate('istə',tense,i,negative),past=tense!=='present';
    const verb=negative?(past?"didn't want":"don't want"):past?'wanted':'want';
    const entry={i,v,statement:actor+' '+verb,question:(past?'did ':'do ')+actor+(negative?' not':'')+' want'};
    intentions.az.set(azKey(v),entry);
    if(tense==='past_continuous'){
     if(negative)for(const subject of i===2?['he','she']:[who])put(intentions.en,subject+" didn't mean",entry);
     continue;
    }
    const actors=i===2?['he','she']:[who];
    for(const subject of actors){
     const aux=past?'did':i===2?'does':'do';
     const action=negative?aux+"n't want":past?'wanted':i===2?'wants':'want';
     put(intentions.en,subject+' '+action,entry);
     put(intentions.en,aux+(negative?"n't":'')+' '+subject+' want',{...entry,ask:true});
     if(negative)put(intentions.en,subject+' '+aux+' not want',entry);
    }
   }
  }
 }
 const words=key.split(' '),q=end.includes('?');
 if(lang==='az'){
  const row=intentions.az.get(words.pop());
  if(!row)return;
  const explicit=words[0]===azKey(people[row.i]);
  if(explicit)words.shift();
  const item=phrases.get('az:'+words.join(' '));
  if(!item||item.command||item.imperative||item.target===row.i)return;
  const lead=explicit?subjectPrefix(row.i,false,item.target===undefined):'';
  const predicate=q?row.question:row.statement;
  return final(item,lead+item.az+' '+item.verbBase+' '+row.v,predicate+' to '+item.inf+' '+item.en,end);
 }
 const split=key.indexOf(' to ');
 const head=key.slice(0,split).replace(' did not mean'," didn't mean");
 const row=intentions.en.get(head);
 if(!row||q&&!row.ask)return;
 const item=phrases.get('en:'+key.slice(split+1));
 if(!item||item.target===row.i)return;
 // "Didn't mean to" marks an unintended event. Avoid flattening an
 // unrelated negative intention or "what did you mean to say?".
 if(head.endsWith(' mean')&&!['interrupt','hurt','offend'].includes(item.inf))return;
 const lead=subjectPrefix(row.i,false,item.target===undefined);
 return final(item,lead+item.az+' '+item.verbBase+' '+row.v,key.replace(/^i /u,'I '),end||(row.ask?'?':''));
}
function translate(body,lang,end=''){
 const match=phraseMatch(body,lang,end,false)||onCall(body,lang,end)||knownReading(body,lang,end)||arrangeTime(body,lang,end)||approximateTime(body,lang,end)||duration(body,lang,end)||sequence(body,lang,end)||along(body,lang,end)||report(body,lang,end)||transportAgent(body,lang,end);
 if(match)return match;
 if(!body.includes(' ')||body.length>110)return;
 prepare();
 // Canonicalize the predicate only inside a supported complete reading.
 const key=lang==='az'?azKey(body).replace(/^o, /u,'o '):
  enKey(body).replace(/^(can|could) you please /u,'$1 you ').replace(/\bsign(ed|s)? (in|out)\b/u,(_,suffix,dir)=>(suffix==='ed'?'logged':suffix?'logs':'log')+' '+dir)
   .replace(/\blog(ged|s)? into /u,(_,suffix)=>'log'+(suffix||'')+' in to ')
   .replace(/\bturn(ed|s)? the (lights?) (on|off)\b/u,(_,suffix,light,dir)=>'turn'+(suffix||'')+' '+dir+' the '+light)
   .replace(/\bturn(ed|s)? the (?:volume|sound) (up|down)\b/u,(_,suffix,dir)=>'turn'+(suffix||'')+' '+dir+' the volume');
 const question=end.includes('?');
 const intent=intention(key,lang,end);
 if(intent)return intent;
 const politeRequest=lang==='az'&&key.match(/^(zehmet olmasa|xahis edirem),? /u);
 const phrase=phrases.get(lang+':'+(politeRequest?key.slice(politeRequest[0].length):key));
 if(phrase&&!question&&(!politeRequest||phrase.command||phrase.imperative)){
  const {az,en,verbBase,inf,command,negativeCommand,imperative}=phrase;
  const polite=phrase.polite||politeRequest;
  let prefix='';
  if(politeRequest||polite&&lang==='en')prefix=politeRequest?.[1]==='xahis edirem'?'xahiş edirəm, ':'zəhmət olmasa, ';
  if(imperative){
   const please=polite?'please ':'';
   return final(phrase,prefix+az+' '+imperative,please+inf+' '+en,end);
  }
  return final(phrase,prefix+az+' '+(command?negativeCommand:verbBase),(command?(polite?'Please don’t ':'Don’t '):'To ')+inf+' '+en,end);
 }
 if(lang==='az'){
  const parts=key.split(' ');
  // In qoşula bilmirəm the auxiliary carries negation and agreement.
  const ability=forms.get(parts.slice(-2).join(' '));
  const v=ability||forms.get(parts.at(-1));
  parts.splice(ability?-2:-1);
  if(!v)return;
  const explicit=parts[0]===azKey(v.subject);
  if(explicit)parts.shift();
  const additive=explicit&&parts[0]===azKey(v.i===2||v.i===5?'da':'də');
  if(additive)parts.shift();
  const when=times.find(([az])=>parts.join(' ').startsWith(azKey(az)+' '));
  const eventTense=v.tense==='ability_aorist'?'future':v.tense.replace('ability_','');
  if(when?.[2]&&when[2]!==eventTense)return;
  if(when)parts.splice(0,when[0].split(' ').length);
  const afterTime=!explicit&&when&&parts[0]===azKey(v.subject);
  if(afterTime)parts.shift();
  const item=objects.get(v.verbBase+'|'+parts.join(' '));
  if(!item||item.target===v.i)return;
  const pronoun=pronouns[v.i],aux={past:'did',future:'will',present:'do'}[v.tense];
  let english;
  if(ability){
   if(v.tense==='ability_future'){
    const aux=v.negative?'won’t':'will';
    english=(question?aux+' '+pronoun:pronoun+' '+aux)+' be able to '+item.inf;
   }else{
    const past=v.tense==='ability_past';
    const modal=v.negative?(past?'couldn’t':'can’t'):(past?'could':'can');
    english=(question?modal+' '+pronoun:pronoun+' '+modal)+' '+item.inf;
   }
  }else if(question)english=aux+' '+pronoun+(v.negative?' not ':' ')+item.inf;
  else if(v.negative||v.tense==='future')english=pronoun+' '+aux+(v.negative?' not ':' ')+item.inf;
  else english=pronoun+' '+(v.tense==='past'?item.past:item.inf);
  const lead=(explicit||afterTime)?subjectPrefix(v.i,additive,item.target===undefined||explicit&&when):'';
  const time=when?when[0]+' ':'';
  // The possessive and accusative in reysini / qatarını / avtobusunu
  // can refer to the listener or a third person. Prefer the subject's trip.
  const object=v.i===2&&item.sense==='transport'?item.en.replace(/^your /u,'their '):item.en;
  return final(item,(afterTime?time+lead:lead+time)+item.az+' '+v.verb,english+' '+object+(additive?' too':'')+(when?' '+when[1]:''),end);
 }
 let s=key.replace(/ (did|do|does|could)n't /u,' $1 not ').replace(/ can(?:not|'t) /u,' can not ').replace(/ won't /u,' will not ')
  .replace(/^(i|we|you|they|he|she)'ll /u,'$1 will ');
 const additive=s.endsWith(' too');
 if(additive)s=s.slice(0,-4);
 const when=times.find(([,en])=>s.endsWith(' '+en));
 if(when)s=s.slice(0,-when[1].length-1);
 const m=/^(?:(did|do|does|will|can|could) )?(i|we|you|they|he|she) (?:(did not|do not|does not|will not|will|can not|could not|can|could|not) )?(.+)$/u.exec(s);
 if(!m)return;
 const [,ask,sub,modal,rest]=m;
 if(ask&&modal&&modal!=='not'||!ask&&modal==='not'||!ask&&question)return;
 const aux=ask||modal?.split(' ')[0],negative=!!modal?.includes('not');
 const i={i:0,we:3,you:1,they:5,he:2,she:2}[sub];
 if(aux==='does'&&i!==2||aux==='do'&&i===2)return;
 const futureAbility=aux==='will'&&rest.startsWith('be able to ');
 const predicate=futureAbility?rest.slice('be able to '.length):rest;
 const request=(ask==='can'||ask==='could')&&i===1&&when?.[2]!=='past';
 const polite=request&&/^(?:could you|can you please) /u.test(enKey(body));
 const ability=aux==='can'||aux==='could'||futureAbility;
 for(const [word,sense,inf,past,pairs] of frames){
  let tense='present';
  if(aux==='will'||request&&when?.[2]==='future')tense='future';
  else if(aux==='did'||aux==='could'&&!request)tense='past';
  if(!aux&&predicate.startsWith(past+' ')&&(past!==inf||i===2||when?.[2]==='past'||inf==='hurt'&&!when))tense='past';
  if(when?.[2]&&tense!==when[2])continue;
  const third=inf==='try'?'tries':inf+(/(?:ss|sh|ch|x)$/u.test(inf)?'es':'s');
  const base=aux?inf:tense==='past'?past:i===2?third:inf;
  if(!predicate.startsWith(base+' '))continue;
  const arg=predicate.slice(base.length+1);
  const object=i===2&&sense==='transport'?arg.replace(/^(?:his|her|their) /u,'your '):arg;
  const pair=pairs.find(([,en,target])=>en===object&&target!==i);
  if(!pair||pair[2]===i)continue;
  const form=request?'ability_aorist':ability?'ability_'+tense:tense;
  const verb=conjugate(word.split(' ').at(-1).slice(0,-3),form,polite?4:i,negative);
  const p=ask&&!question?'?':end;
  const lead=request&&!additive?'':subjectPrefix(polite?4:i,additive,pair[2]===undefined||when);
  return final({word,sense},lead+(when?when[0]+' ':'')+pair[0]+' '+verb,body,p);
 }
}
// -maqla/-məklə indicates the means. The finite verb supplies the person
// and the time. Keep those two predicates separate. "By the door" and
// "by Friday" have neither a gerund nor a recognized method.
const methods=[
 ['basmaq','pressing',['',''],['düyməni','the button'],['bu düyməni','this button'],['düyməyə','the button'],['bu düyməyə','this button']],
 ['toxunmaq','touching',['ekrana','the screen'],['bu işarəyə','this icon']],
 ['daxil etmək','entering',['kodu','the code'],['şifrəni','the password'],['nömrəni','the number']],
 ['yazmaq','writing',['',''],['sözləri','the words'],['hər gün','',true]],
 ['yazmaq','typing',['şifrəni','the password'],['kodu','the code']],
 ['göndərmək','sending',['mesaj','a message'],['sorğu','a request']],
 ['seçmək','selecting',['faylı','the file'],['bu seçimi','this option']],
 ['oxumaq','reading',['',''],['kitab','books'],['təlimatı','the instructions'],['hər gün','',true],['hər gün kitab','books',true]],
 ['danışmaq','speaking',['',''],['hər gün','',true],['azərbaycanca','Azerbaijani'],['hər gün azərbaycanca','Azerbaijani',true]],
 ['təkrarlamaq','repeating',['sözləri','the words'],['hər gün sözləri','the words',true]],
 ['məşq etmək','practicing',['',''],['hər gün','',true]],
 ['almaq','buying',['bileti əvvəlcədən','the ticket in advance'],['biletləri əvvəlcədən','the tickets in advance']],
 ['getmək','taking',['avtobusla','the bus'],['metro ilə','the subway']],
 ['getmək','walking',['piyada','']],
 ['işləmək','working',['',''],['evdən','from home'],['birlikdə','together']],
 ['etmək','doing',['bunu','this'],['belə','so']],
 ['öyrənmək','learning',['',''],['yeni sözlər','new words']],
 ['dinləmək','listening',['',''],['podkastlara','to podcasts']]
];
const outcomes=[
 ['qapını','aç','open the door','opened the door'],['menyunu','aç','open the menu','opened the menu'],
 ['faylı','aç','open the file','opened the file'],['faylı','saxla','save the file','saved the file'],
 ['sənədi','saxla','save the document','saved the document'],['faylı','endir','download the file','downloaded the file'],
 ['qapını','bağla','close the door','closed the door'],['məlumatı','yoxla','check the information','checked the information'],
 ['vaxta qənaət','et','save time','saved time'],['pula qənaət','et','save money','saved money'],
 ['problemi həll','et','solve the problem','solved the problem'],['azərbaycanca','öyrən','learn Azerbaijani','learned Azerbaijani'],
 ['yeni sözlər','öyrən','learn new words','learned new words'],['sözləri','yadda saxla','remember the words','remembered the words'],
 ['tələffüz','yaxşılaşdır','improve # pronunciation','improved # pronunciation',['ümü','ünü','ünü','ümüzü','ünüzü','lərini']],
 ['söz ehtiyat','genişləndir','expand # vocabulary','expanded # vocabulary',['ımı','ını','ını','ımızı','ınızı','larını']]
];
let meansIndex;
function buildMeans(){
 const index={az:new Map(),en:new Map(),azActions:new Map(),enActions:new Map()};
 const join=(...s)=>s.filter(Boolean).join(' ');
 for(const [word,ing,...pairs] of methods){
  const stem=word.slice(0,-3);
  for(const [object,thing,daily] of pairs)for(const neg of [false,true]){
   const az=join(object,inflection.make({stem},'by_doing',0,neg));
   const en=join('by',neg&&'not',ing,thing,daily&&'every day');
   const method={word,az,en,sense:'method'};
   put(index.az,azKey(az),method);
   put(index.en,enKey(en),method);
  }
 }
 for(const p of [0,1,3,4,5,2]){
  const who=pronouns[p],owner=['my','your','their','our','your','their'][p];
  for(const [noun,stem,verb,past,suffix] of outcomes){
   const obj=noun+(suffix?suffix[p]:'');
   for(const [row,aux] of [['ability_present','can'],['ability_aorist','can'],['past','did'],['future','will']]){
    for(const negative of [false,true]){
     const az=join(obj,conjugate(stem,row,p,negative));
     const v=verb.replace('#',owner);
     const helper=negative?({can:"can't",did:"didn't",will:"won't"})[aux]:aux;
     const statement=row==='past'&&!negative?join(who,past.replace('#',owner)):join(who,helper,v);
     const question=join(helper,who,v);
     const action={p,az,statement,question};
     put(index.azActions,azKey(az),action);
     put(index.enActions,enKey(statement),{action,ask:false});
     put(index.enActions,enKey(question),{action,ask:true});
    }
   }
  }
 }
 return index;
}
function meansReading(text,lang){
 if(!text||text.length>180||/[\n\r]/u.test(text))return;
 if(lang==='az'?!/maqla|m[əe]kl[əe]/iu.test(text):!/\bby\b/iu.test(text))return;
 const raw=text.trim().normalize('NFC').replace(/[ \t]+/gu,' ');
 const end=raw.match(/[.!?…]+$/u)?.[0]||'',body=raw.slice(0,raw.length-end.length);
 const index=meansIndex??=buildMeans();
 let method,action,ask=end.includes('?'),subject;
 if(lang==='az'){
  const words=body.toLocaleLowerCase('az').split(' ');
  const actor=people.find(w=>azKey(w)===azKey(words[0]));
  if(actor){subject=actor;words.shift();}
  const i=words.findIndex(w=>/(?:maqla|m[əe]kl[əe])$/u.test(w));
  if(i<0)return;
  const phrase=words.splice(0,i+1).join(' ');
  method=index.az.get(azKey(phrase));
  // Never turn explicitly typed başmaqla (with a slipper) into basmaqla.
  if(!method||/[əıöüğçş]/u.test(phrase)&&[...phrase].some((c,j)=>'əıöüğçş'.includes(c)&&method.az[j]!==c))return;
  if(!words.length)return subject?undefined:final(method,method.az,method.en,end);
  action=index.azActions.get(azKey(words.join(' ')));
  if(!action||subject&&subject!==people[action.p])return;
 }else{
  const en=enKey(body).replace(/\bcan(?:not| not)\b/gu,"can't").replace(/\bdid not\b/gu,"didn't").replace(/\bwill not\b/gu,"won't");
  const i=en.indexOf('by ');
  if(i<0||i&&en[i-1]!==' ')return;
  const comma=i===0?en.indexOf(', '):-1;
  const how=comma<0?en.slice(i):en.slice(0,comma);
  method=index.en.get(how.replace(/\bpractising\b/gu,'practicing'));
  if(!method)return;
  if(!i&&comma<0)return final(method,method.az,method.en,end);
  const entry=index.enActions.get(comma<0?en.slice(0,i-1):en.slice(comma+2));
  if(!entry||ask&&!entry.ask)return;
  ({action,ask}=entry);
 }
 return final(method,(subject?subject+' ':'')+method.az+' '+action.az,
  (ask?action.question:action.statement)+' '+method.en,end||(ask?'?':''));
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
 // Index the complete exercise once. Rank an already reviewed reading
 // above a generated example, including when English loses a distinction.
 const cases=root.SozCaseSentences;
 if(cases)for(const verb of cases.verbs)for(const subject of cases.subjects)for(const object of cases.objects){
  const item=cases.build(verb,subject,object);
  if(!item)continue;
  const readings=item.slot==='action'?cases.actions.map(action=>cases.build(verb,subject,object,action)):[item];
  for(const reading of readings){
   const hit={word:verb};
   put(map,azKey(reading.az),hit);
   put(map,enKey(reading.en),hit);
  }
 }
 return map;
}
function search(query){
 const raw=query.normalize('NFC').trim().replace(/[ \t]+/gu,' ');
 const lesson=root.SozLessonLinks?.match(raw,'az')||root.SozLessonLinks?.match(raw,'en');
 if(lesson)return lesson;
 const event=()=>meansReading(raw,'az')||meansReading(raw,'en')||
  root.SozPermissionReadings?.read(raw,'az')||root.SozPermissionReadings?.read(raw,'en')||
  root.SozPlanReadings?.read(raw,'az')||root.SozPlanReadings?.read(raw,'en')||
  root.SozStateReadings?.read(raw,'az')||root.SozStateReadings?.read(raw,'en')||
  root.SozFeelingReadings?.read(raw,'az')||root.SozFeelingReadings?.read(raw,'en')||
  root.SozOutcomeReadings?.read(raw,'az')||root.SozOutcomeReadings?.read(raw,'en')||
  root.SozEventReadings?.read(raw,'az')||root.SozEventReadings?.read(raw,'en')||
  root.SozRecallReadings?.recallReading(raw,'az')||root.SozRecallReadings?.recallReading(raw,'en')||
  root.SozObligationReadings?.obligationReading(raw,'az')||root.SozObligationReadings?.obligationReading(raw,'en');
 if(raw.length>110)return event();
 if(raw.length<2||/[\n\r]/u.test(raw))return;
 const end=raw.match(/[.!?…]+$/u)?.[0]||'',body=raw.slice(0,raw.length-end.length);
 // Retain both directions for homographs such as file (fillet) and
 // English file (fayl). The menu keeps the literal headword first.
 const literal=phraseMatch(body,'az',end,false);
 const english=phraseMatch(body,'en',end,false);
 if(literal&&english&&literal.word!==english.word)return {...literal,alternateReading:english};
 const phrase=literal||english;
 if(phrase||body.length<4)return phrase;
 searchIndex??=buildIndex();
 return searchIndex.get(enKey(body))||searchIndex.get(azKey(body))||translate(body,'az',end)||translate(body,'en',end)||event()||
  phraseMatch(body,'az',end,true)||phraseMatch(body,'en',end,'suggest');
}
root.SozReadingMatches={azKey,translate,search,phraseMatch,meansReading,actionFrames};
})(globalThis);
