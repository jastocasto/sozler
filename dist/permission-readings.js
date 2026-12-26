// Keep the action, the person doing it, and the person granting permission
// separate. A failed operation does not tell us whether it was permitted.
(function(root){
'use strict';
if(root.SozPermissionReadings)return;
const {azKey}=root.SozReadingMatches;
const {make}=root.ConjugationEngine||(typeof require==='function'&&require('./conjugation-engine.js'));
const {declension}=root.SozMorphology||(typeof require==='function'&&require('./morphology.js'));
const join=(...xs)=>xs.filter(Boolean).join(' ');
const cap=(s,lang)=>s[0].toLocaleUpperCase(lang)+s.slice(1);
const inflect=(stem,tense,p,neg=false)=>make({stem,vowelStem:({get:'ged',et:'ed'})[stem]||stem},tense,p,neg);
const people=[
 ['mən','mənə','mənim','I','me','icazəm'],['sən','sənə','sənin','you','you','icazən'],
 ['o','ona','onun','they','them','icazəsi'],['biz','bizə','bizim','we','us','icazəmiz'],
 ['siz','sizə','sizin','you','you','icazəniz'],['onlar','onlara','onların','they','them','icazələri']
].map(([az,dat,gen,en,obj,permission],p)=>({az,dat,gen,en,obj,permission,p}));
const recipients=new Map(),subjects=new Map(),objects=new Map();
function actor(person){
 recipients.set(azKey(person.dat),person);
 subjects.set(person.en.toLowerCase(),person);
 objects.set(person.obj,person);
}
people.forEach(actor);
subjects.set('you',people[1]);objects.set('you',people[1]);
for(const [en,obj] of [['he','him'],['she','her']]){
 subjects.set(en,{...people[2],en,obj});objects.set(obj,people[2]);
}
for(const [az,dat,en,p=2] of [
 ['müəllim','müəllimə','the teacher'],['uşaqlar','uşaqlara','the children',5],
 ['uşaq','uşağa','the child'],['anam','anama','my mother'],['atam','atama','my father'],
 ['valideynlərim','valideynlərimə','my parents',5],['məşqçi','məşqçiyə','the coach'],
 ['həkim','həkimə','the doctor'],['müdir','müdirə','the manager'],
 ['tələbələr','tələbələrə','the students',5],['şagirdlər','şagirdlərə','the pupils',5],
 ['hamı','hamıya','everyone'],['heç kim','heç kimə','no one']
])actor({az,dat,en,obj:en,p});
objects.set('the kids',objects.get('the children'));
const azActions=new Map(),enActions=new Map(),requests=new Map(),permissionVerbs=new Map();
function action(az,en,aliases=[],info={}){
 const parts=az.split(' '),stem=parts.pop(),prefix=parts.join(' ');
 const inf=join(prefix,inflect(stem,'infinitive',0));
 const dat=inf.replace(/maq$/u,'mağa').replace(/mək$/u,'məyə');
 const request=join(prefix,inflect(stem,'imperative',0));
 const row={inf,dat,request,en,stem,prefix,...info};
 for(const form of [inf,dat])azActions.set(azKey(form),row);
 requests.set(azKey(request),row);
 for(const word of [en,...aliases])if(!enActions.has(word))enActions.set(word,row);
 return row;
}
const enStates=new Map(),azStates=new Map();
function state(az,en,word,sense){
 const row={az,en,word,sense};
 azStates.set(azKey(az),row);
 if(!enStates.has(en))enStates.set(en,row);
}
function index(){
 for(const args of [
  ['içəri gir','come in',['enter','go in']],['evə get','go home'],['evə qayıt','return home'],
  ['buraya gəl','come here'],['get','go'],['danış','speak',['talk']],['qal','stay'],
  ['gecə tək çıx','go out alone at night'],['söz de','say a word'],['bir söz de','say something'],
  ['bir sual ver','ask a question'],['sual ver','ask questions'],['sənə bir sual ver','ask you a question'],
  ['kömək et','help'],['sənə kömək et','help you'],['sizə kömək et','help you'],
  ['bunu et','do this'],['onu et','do that'],['bunu de','say this'],
  ['onunla danış','talk to them',['talk to her','talk to him','speak to him','speak to her','speak to them']],
  ['səninlə danış','talk to you',['speak to you']],['onlarla danış','talk to them'],
  ['tək get','go alone'],['tez çıx','leave early'],['evdən işlə','work from home'],
  ['maşın sür','drive'],['telefonla danış','talk on the phone'],['su iç','drink water'],
  ['iclasda iştirak et','attend the meeting'],['məşqə get','go to practice'],
  ['bu otağa gir','enter this room',['go into this room']],['otağa gir','enter the room',['go into the room']],
  ['qapını aç','open the door'],['pəncərəni aç','open the window'],['telefonu işlət','use the phone']
 ])action(...args);
 for(const [loc,place] of [['',''],['burada','here'],['orada','there'],['bu otaqda','in this room'],
  ['məktəbdə','at school'],['ofisdə','in the office'],['evdə','at home'],['parkda','in the park']]){
  for(const [az,en,aliases,gerund] of [
   ['işlə','work',[],'working'],['oyna','play',[],'playing'],['qal','stay',[],'staying'],
   ['gözlə','wait',[],'waiting'],['otur','sit',[],'sitting'],['siqaret çək','smoke',[],'smoking'],
   ['şəkil çək','take pictures',['take photos','take photographs'],'taking pictures'],
   ['foto çək','take photos',[],'taking photos'],['video çək','record video',['film'],'recording video'],
   ['maşın saxla','park',['park the car'],'parking'],['üz','swim',[],'swimming']
  ])action(join(loc,az),join(en,place),aliases.map(a=>join(a,place)),{gerund,place});
 }
 for(const [stem,en] of [['ver','active'],['veril','passive']]){
  for(const tense of ['past','present','future','perfect'])for(const neg of [false,true]){
   for(const p of en==='active'?[0,1,2,3,4,5]:[2]){
    const form=inflect(stem,tense,p,neg);
    permissionVerbs.set(azKey(form),{form,p,tense,neg,voice:en});
   }
  }
 }
}
// Build the relevant noun's forms only when it actually occurs.
const loaded=new Set();
function digital(key,az){
 for(const [noun,english,plural] of [
  ['fayl','file'],['sənəd','document'],['səhifə','page'],['qovluq','folder'],
  ['şəkil','photo'],['mesaj','message'],['hesabat','report'],['ərizə','application'],
  ['dəyişiklik','change'],['dəyişikliklər','changes',true],['parametrlər','settings',true],
  ['fayllar','files',true],['şəkillər','photos',true],['redaktə','edit'],['redaktələr','edits',true]
 ]){
  if(loaded.has(noun)||!key.includes(az?azKey(noun.replace(/[qk]$/u,'')):english))continue;
  loaded.add(noun);
  const cases=declension(noun,/[qk]$/u.test(noun)?'soft':'');
  for(const [owner,det] of [[0,'the'],[0,plural?'these':'this'],[1,'my'],[2,'your'],[5,'your'],[4,'our']]){
   const azCase=id=>join(!owner&&det!=='the'?'bu':'',cases[owner].rows.find(r=>r.id===id).singular);
   const subject=azCase('nom'),acc=azCase('acc'),object=det+' '+english;
   for(const [verb,inf,passive,part,word,sense] of [
    ['yadda saxla','save','yadda saxlanıl','saved','yadda saxlamaq','save'],
    ['aç','open','açıl','opened','açmaq'],['sil','delete','silin','deleted','silmək'],
    ['tap','find','tapıl','found','tapmaq'],['endir','download','endiril','downloaded','endirmək','download'],
    ['yüklə','download','yüklən','downloaded','yükləmək','download'],
    ['dəyiş','change','dəyişdiril','changed','dəyişmək'],['redaktə et','edit','redaktə edil','edited','redaktə etmək'],
    ['göndər','send','göndəril','sent','göndərmək'],['yenilə','update','yenilən','updated','yeniləmək'],
    ['bərpa et','restore','bərpa edil','restored','bərpa etmək']
   ]){
    const az=acc+' '+verb,en=inf+' '+object;
    const row=action(az,en,[],{object,part,word,sense});
    for(const [end,modal] of [['mümkün deyil','cannot'],['mümkün olmadı','could not'],['mümkün deyildi','could not']]){
     state(row.inf+' '+end,object+' '+modal+' be '+part,word,sense);
    }
    const parts=passive.split(' '),stem=parts.pop(),lead=join(subject,...parts);
    for(const neg of [false,true])for(const [tense,aux] of [
     ['past',plural?'were':'was'],['perfect',plural?'have':'has'],['future','will']
    ]){
     const tail=tense==='perfect'?'been':tense==='future'?'be':'';
     const target=join(object,aux,neg?'not':'',tail,part);
     const form=inflect(stem,tense,2,neg);
     if(tense==='perfect'){
      state(join(lead,inflect(stem,'converb_ip',2,neg)),target,word,sense);
      state(join(lead,form.slice(0,-3)),target,word,sense);
     }
     state(join(lead,form),target,word,sense);
    }
   }
  }
 }
}
function be(person,past=false){
 if(person.en==='I')return past?'was':'am';
 if(person.p===2&&person.en!=='they')return past?'was':'is';
 return past?'were':'are';
}
const allow='icazə vermək',passive='icazə verilmək';
function grant(person,target,action,tense,neg){
 const singular=be(person)==='is';
 const aux=tense==='future'?'will':tense==='perfect'?(singular?'has':'have'):
  !neg?'':tense==='past'?'did':singular?'does':'do';
 const verb=tense==='perfect'?'given':tense==='present'&&!neg&&singular?'gives':tense==='past'&&!neg?'gave':'give';
 const en=join(person.en,aux,neg?'not':'',verb,target.obj,'permission to',action.en);
 const az=join(person.az,target.dat,action.dat,'icazə',inflect('ver',tense,person.p,neg));
 return {word:allow,az,en};
}
function fromAz(key,question){
 let m=/^(icaze ver(?:in|sen|seniz)?),? (.+)$/u.exec(key);
 if(m){
  const a=requests.get(m[2]);
  if(!a||question)return;
  const cond=m[1].includes('sen');
  const verb={'icaze ver':'ver','icaze verin':'verin','icaze versen':'versən','icaze verseniz':'versəniz'}[m[1]];
  return {word:allow,az:'icazə '+verb+', '+a.request,en:join(cond?"if you don't mind, I'd like to":'let me',a.en)};
 }
 m=/^(.+) (icazem|icazen|icazesi|icazemiz|icazeniz|icazeleri) (var|yoxdur|var idi|yox idi|varmi|yoxdurmu)$/u.exec(key);
 if(m){
  const p=people.find(row=>azKey(row.permission)===m[2]);
  const owner=m[1].startsWith(azKey(p.gen)+' ')?p.gen:'';
  const form=m[1].slice(owner?owner.length+1:0);
  const a=azActions.get(form);
  if(!a)return;
  const past=m[3].endsWith(' idi'),neg=m[3].startsWith('yox'),q=question||/m[iu]$/u.test(m[3]);
  const aux=past?'did':'do';
  const az=join(owner,form===azKey(a.dat)?a.dat:a.inf,p.permission,m[3].replace(/mi$/u,'mı'));
  const en=join(q?aux:'',p.en,!q&&neg?aux:'',neg?'not':'',past&&!q&&!neg?'had':'have','permission to',a.en);
  return {word:'icazə',az,en,q};
 }
 m=/^(.+) (olmaz|qadagandir)$/u.exec(key);
 if(m&&!question){
  const a=azActions.get(m[1]);
  if(!a||azKey(a.inf)!==m[1])return;
  const ban=m[2]==='qadagandir';
  return {word:ban?'qadağan':'olmaq',az:join(a.inf,ban?'qadağandır':'olmaz'),
   en:ban?'it is forbidden to '+a.en:'you cannot '+a.en};
 }
 m=/^(.+?) (kim )?icaze ([a-z]+)$/u.exec(key);
 if(!m)return;
 const v=permissionVerbs.get(m[3]);
 const command=['ver','verin'].includes(m[3]);
 if(!v&&!command)return;
 const tokens=m[1].split(' ');
 let actor;
 if(v?.voice==='active'&&!m[2]){
  actor=people[v.p];
  for(const row of recipients.values()){
   if(row.p!==v.p||azKey(row.az)!==tokens[0])continue;
   actor=row;
   tokens.shift();
   break;
  }
 }
 const target=recipients.get(tokens[0]);
 if(target)tokens.splice(0,1);
 const noOne=tokens.slice(0,2).join(' ')==='hec kime';
 if(noOne)tokens.splice(0,2);
 const who=noOne?recipients.get('hec kime'):target;
 const body=tokens.join(' '),a=azActions.get(body);
 if(!a||azKey(a.dat)!==body||noOne&&target)return;
 if(m[2]){
  if(!target||v?.voice!=='active'||v.p!==2||v.neg||v.tense!=='past')return;
  return {word:allow,az:join(target.dat,a.dat,'kim icazə verdi'),en:join('who gave',target.obj,'permission to',a.en),q:true};
 }
 if(command){
  if(!who||noOne||question)return;
  return {word:allow,az:join(who.dat,a.dat,'icazə',m[3]),en:join('let',who.obj,a.en)};
 }
 if(v.voice==='active'){
  if(!target||noOne||question)return;
  const row=grant(actor,target,a,v.tense,v.neg);
  if(!m[1].startsWith(azKey(actor.az)+' '))row.az=row.az.slice(actor.az.length+1);
  if(v.tense!=='perfect'&&v.tense!=='future'){
   const aux=v.neg?(v.tense==='past'?'did not':be(actor)==='is'?'does not':'do not'):'';
   const verb=v.tense==='present'&&!v.neg&&be(actor)==='is'?'lets':'let';
   row.en=join(actor.en,aux,verb,target.obj,a.en==='come in'?'in':a.en);
  }
  return row;
 }
 if(noOne&&!v.neg||!['present','past'].includes(v.tense))return;
 const neg=v.neg&&!noOne?'not':'';
 const past=v.tense==='past';
 const az=join(who?.dat,a.dat,'icazə',v.form);
 if(!who){
  if(!a.gerund)return;
  const aux=past?'was':'is';
  return {word:passive,az,en:join(question?aux:'',a.gerund,question?'':aux,neg,'allowed',a.place)};
 }
 const aux=be(who,past);
 return {word:passive,az,en:join(question?aux:'',who.en,question?'':aux,neg,'allowed',a.en==='come in'?'in':'to '+a.en)};
}
const targetNames=[...objects.keys()].sort((a,b)=>b.length-a.length);
function fromEn(key,q){
 const line=key.replace(/\b(can't|cannot)\b/gu,'can not').replace(/(did|does|do|have|has|had|are|is|was|were|could)n't\b/gu,'$1 not')
  .replace(/\bi'm\b/u,'i am').replace(/\b(we|they|you)'re\b/u,'$1 are').replace(/\b(he|she)'s\b/u,'$1 is');
 const stateKey=line.replace(/ can not be /u,' cannot be ');
 if(enStates.has(stateKey)&&!q)return enStates.get(stateKey);
 let m=/^(let me|if you do not mind,? i(?:'d| would) like to) (.+)$/u.exec(line);
 if(m&&!q){
  const a=enActions.get(m[2]);
  if(!a)return;
  return {word:allow,az:join(m[1]==='let me'?'icazə ver,':'icazə versən,',a.request)};
 }
 m=/^(?:who gave) (.+?) permission to (.+)$/u.exec(line);
 if(m){
  const who=objects.get(m[1]),a=enActions.get(m[2]);
  if(!who||!a)return;
  return {word:allow,az:join(who.dat,a.dat,'kim icazə verdi'),q:true};
 }
 m=/^(?:(do|did) )?(i|you|he|she|we|they) (have|has|had|do not have|does not have|did not have) permission to (.+)$/u.exec(line);
 if(m){
  const who=subjects.get(m[2]),action=enActions.get(m[4]);
  if(!action||m[1]&&m[3]!=='have')return;
  if(!m[1]&&m[3]!=='had'&&m[3]!=='did not have'&&(/^(?:has|does)/u.test(m[3])!==(be(who)==='is')))return;
  const neg=m[3].includes('not'),past=m[1]==='did'||/^(?:had|did)/u.test(m[3]);
  const verb=past?(neg?'yox idi':'var idi'):neg?'yoxdur':q||m[1]?'varmı':'var';
  return {word:'icazə',az:join(action.dat,who.permission,verb),q:!!m[1]};
 }
 m=/^(am|are|is|was|were) (.+?) (not )?(?:permitted|allowed) (?:to (.+)|(in))$/u.exec(line);
 const ask=!!m;
 if(!ask)m=/^(.+?) (am|are|is|was|were) (not )?(?:permitted|allowed) (?:to (.+)|(in))$/u.exec(line);
 if(m){
  const who=subjects.get(m[ask?2:1]),aux=m[ask?1:2],past=/^w/u.test(aux),neg=!!m[3],a=enActions.get(m[4]||'come in');
  if(!who||!a||be(who,past)!==aux)return;
  const noOne=who.en==='no one';
  if(noOne&&(neg||ask))return;
  if(ask&&!past&&!neg&&who.permission)return {word:'icazə',az:join(a.dat,who.permission,'varmı'),q:true};
  return {word:passive,az:join(who.dat,a.dat,'icazə',inflect('veril',past?'past':'present',2,neg||noOne)),q:ask};
 }
 m=/^(.+) (is|was) (not )?(?:allowed|permitted|prohibited|forbidden)( here| there| at school| in the office| in this room| in the park)?$/u.exec(line);
 if(m&&!q){
  const prohibition=/ (prohibited|forbidden)\b/u.test(line);
  if(prohibition&&m[3])return;
  const a=[...azActions.values()].find(a=>a.gerund===m[1]&&a.place===(m[4]||'').trim());
  if(!a)return;
  return {word:passive,az:join(a.dat,'icazə',inflect('veril',m[2]==='was'?'past':'present',2,!!m[3]||prohibition))};
 }
 m=/^(.+?) (let|lets|did not let|does not let|do not let|gave|have not given|has not given|have given|has given|will give|will not give) (.+)$/u.exec(line);
 if(m&&!q){
  const giver=subjects.get(m[1]),target=targetNames.find(n=>m[3].startsWith(n+' '));
  if(!giver||!target||target==='no one'||giver.en==='no one')return;
  let form=m[3].slice(target.length+1);
  if((m[2]==='lets'||/^(?:does|has) /u.test(m[2]))&&be(giver)!=='is')return;
  if(/^(?:do|have) /u.test(m[2])&&be(giver)==='is')return;
  const direct=m[2].endsWith('let')||m[2]==='lets';
  if(!direct&&!form.startsWith('permission to '))return;
  if(!direct)form=form.slice('permission to '.length);
  const a=enActions.get(form==='in'?'come in':form);
  if(!a)return;
  // "Let" can be present or past. Leave it to the model without a tense cue.
  if(m[2]==='let'&&be(giver)!=='is')return;
  const tense=m[2].startsWith('will')?'future':m[2].endsWith('given')?'perfect':
   ['let','gave','did not let'].includes(m[2])?'past':'present';
  return grant(giver,objects.get(target),a,tense,m[2].includes('not'));
 }
}
function read(text,lang){
 if(!text||text.length>170||/[\n\r;@/"“”«»]/u.test(text))return;
 const raw=text.normalize('NFC').trim().replace(/[ \t]+/gu,' ');
 const end=raw.match(/[.!?…]+$/u)?.[0]||'';
 const line=raw.slice(0,raw.length-end.length);
 const az=lang==='az',key=az?azKey(line):line.toLowerCase().replaceAll('’',"'");
 if(!(az?/icaze|qadagandir|olmaz|mumkun|saxlan|silin|acil|gonderil|tapil|yuklen|endiril|deyisdiril|berpa edil|redakte edil|yenilen/u:
  /\b(?:allow(?:ed)?|permission|let|lets|permitted|prohibited|forbidden|saved|deleted|opened|sent|found|downloaded|changed|edited|restored|updated|mind)\b/u).test(key))return;
 if(!azActions.size)index();
 digital(key,az);
 const q=end.includes('?');
 const row=az?(!q&&azStates.get(key))||fromAz(key,q):fromEn(key,q);
 if(!row)return;
 const punct=end||(row.q?'?':'');
 return {completeClause:true,word:row.word,...(row.sense?{sense:row.sense}:{}),az:cap(row.az,'az')+punct,en:cap(az?row.en:line,'en')+punct};
}
root.SozPermissionReadings={read};
})(globalThis);
