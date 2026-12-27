// A wish, a missed obligation and a hypothetical result all contain a
// past ending in Azerbaijani. Resolve the construction before the tense.
import '../reading-matches.js?v=2c73a8da3b9bb9c6';
import {verbs,english,initial,lower} from './transfer-lexicon.js?v=ad6a77b2e15a58f1';
import {forms} from './concessions.js?v=314789423a4f2e45';
import {personal,activities,recipients} from './reasons.js?v=760b4ec53063d1c1';
import {journeyDestinations} from './journeys.js?v=1492aba03007c9d8';

const {azKey}=globalThis.SozReadingMatches;
const join=(...words)=>words.filter(Boolean).join(' ');
const az=['mən','sən','o','biz','siz','onlar'];
const en=['I','you','they','we','you','they'];
const times=['vaxtım','vaxtın','vaxtı','vaxtımız','vaxtınız','vaxtları'];
const pastBe=['idim','idin','idi','idik','idiniz','idilər'];
const person=s=>s==='he'||s==='she'?2:['i','you','','we','','they'].indexOf(s);
const when=[
 ['dünən','yesterday'],['dünən axşam','last night'],['daha tez','earlier'],['daha tez','sooner'],
 ['daha əvvəl','earlier'],['əvvəl','earlier'],['vaxtında','on time'],
 ['sabah','tomorrow'],['bu gün','today'],['bu axşam','tonight'],['indi','now']
];
const extra=[
 ['çıx','','leave'],['çıx','evdən','leave home'],['qal','','stay'],['qal','daha çox','stay longer'],
 ['qal','bir az da','stay a little longer'],['oyna','','play'],['oxu','daha çox','read more'],
 ['ödə','','pay'],['et','ödəniş','make a payment'],['al','biletləri','buy the tickets'],
 ['al','bileti','buy the ticket'],['al','kitabı','buy the book'],['oxu','kitabı','read the book'],
 ['bil','','know'],['bil','bunu','know this'],['de','bunu','say that'],['et','bunu','do that'],
 ['ol','burada','be here'],['ol','burda','be here'],['ol','orada','be there'],
 ['gecik','','be late'],['qayıt','','return'],['qayıt','evə','return home'],
 ['oyan','','wake up'],['görüş','','meet'],['danış','','talk'],['bitir','işi','finish the work']
];
const readings=[];
function tables(p){
 if(readings[p])return readings[p];
 const base=new Map(),perfect=new Map(),byAz=new Map();
 function add(stem,object,verb){
  const pp=english.principal(verb)?.participle;
  if(!pp)return;
  const action={stem,object,verb,pp};
  for(const [map,key] of [[base,verb],[perfect,pp]]){
   const word=key.toLowerCase();
   if(!map.has(word))map.set(word,action);
   if(word.includes(' him'))map.set(word.replace(' him',' her'),action);
  }
  const key=azKey(join(object,stem));
  if(!byAz.has(key))byAz.set(key,action);
 }
 for(const row of extra)add(...row);
 for(const [noun,acc,dat,index] of recipients){
  if(index===p&&p!==2&&p!==5)continue;
  add('de',dat,'tell '+noun);
  add('et',acc+' xəbərdar','warn '+noun);
  add('as',dat+' qulaq','listen to '+noun);
 }
 for(const row of activities)add(...row);
 for(const row of personal(p))add(...row);
 for(const [to,destination] of journeyDestinations()){
  add('get',to,'go '+destination);
  add('gəl',to,'come '+destination);
 }
 for(const [other,ordinary] of [['do this','do that'],['say this','say that'],['say it','say that'],
  ['do it','do that'],['know that','know this'],['go to training','go to practice']]){
  base.set(other,base.get(ordinary));
  perfect.set(english.principal(other).participle,base.get(ordinary));
 }
 return readings[p]={base,perfect,byAz};
}
const endings=new Map();
function ending(stem,type,p,negative){
 const key=[stem,type,p,negative].join(' ');
 if(endings.has(key))return endings.get(key);
 const inf=kind=>forms(stem,kind,p,negative);
 let form;
 if(type==='condition')form=inf('past_conditional');
 if(type==='result')form=inf('aorist_past');
 if(type==='ability')form=forms(stem,'converb_a',2)+' '+forms('bil','past_conditional',p,negative);
 if(type==='bound')form=inf('past_necessity');
 if(type==='should')form=inf('past_necessity').replace(/yd[ıi].*$/u,'')+' '+pastBe[p];
 if(type==='free'){
  // A negative obligation is not an obligation to avoid the action.
  const noun=inf('infinitive');
  form=noun.slice(0,-1)+(noun.endsWith('q')?'ğa':'yə')+' məcbur deyild'+pastBe[p].slice(2);
 }
 if(type==='wish'||type==='could'){
  const opt=type==='wish'?forms(stem,'optative',2,negative):forms(stem,'converb_a',2)+' '+forms('bil','optative',2,negative);
  const {I,Q}=verbs.harmony(opt);
  form=opt+'yd'+I+['m','n','',Q,'n'+I+'z','l'+verbs.harmony(opt).A+'r'][p];
 }
 endings.set(key,form);
 return form;
}

function verbPhrase(p,body,type,negative){
 const useParticiple=['should','wish','condition','pastResult','pastAbility'].includes(type);
 const index=tables(p)[useParticiple?'perfect':'base'];
 let action=index.get(body),time='';
 if(!action){
  for(const [a,b] of when){
   if(!body.endsWith(' '+b))continue;
   action=index.get(body.slice(0,-b.length-1));
   if(action){time=a;break;}
  }
 }
 if(!action)return;
 const tense=type==='pastResult'?'result':type==='pastAbility'?'could':type;
 const {stem,object}=action;
 const adverbFirst=/^(?:dünən|sabah|bu |indi)/u.test(time);
 return join(adverbFirst&&time,object,!adverbFirst&&time,ending(stem,tense,p,negative));
}
function enWish(s){
 const m=/^(?:i wish(?: that)?|if only) (i|you|we|they|she|he) (.+)$/u.exec(s);
 if(!m)return;
 const p=person(m[1]);
 let phrase=m[2];
 if(phrase==='had more time')return join('kaş','daha çox',times[p],'olaydı');
 if(phrase==='had time')return join('kaş',times[p],'olaydı');
 const too=phrase.endsWith(' too');
 if(too)phrase=phrase.slice(0,-4);
 const what=/^(were|was|could|had) (not )?(.+)$/u.exec(phrase);
 if(!what)return;
 const ability=what[1]==='could',place=what[1]==='were'||what[1]==='was';
 const perfect=ability&&what[3].startsWith('have ');
 const object=perfect?what[3].slice(5):(place?'been ':'')+what[3];
 const action=verbPhrase(p,object,perfect?'pastAbility':ability?'could':'wish',!!what[2]);
 if(!action)return;
 return join('kaş',too&&az[p],too&&'d'+verbs.harmony(az[p]).A,action);
}
function enIf(s){
 const leading=/^if (.+?)(?:, | (?=(?:i|you|we|they|he|she) would ))(.+)$/u.exec(s);
 const trailing=!leading&&/^(.+?) if (.+)$/u.exec(s);
 if(!leading&&!trailing)return;
 const [left,right]=leading?leading.slice(1):[trailing[2],trailing[1]];
 const event=/^(i|you|we|they|he|she) would (not )?(have )?(.+)$/u.exec(right);
 if(!event)return;
 const q=person(event[1]);
 const action=verbPhrase(q,event[4],event[3]?'pastResult':'result',!!event[2]);
 if(!action)return;
 let condition,p=-1;
 const actor=/^(i|you|we|they|he|she) (.+)$/u.exec(left);
 if(actor){
  p=person(actor[1]);
  if(p===q&&actor[1]!==event[1])return;
  const rest=actor[2],time=/^had (?:had )?(more )?time( yesterday)?$/u.exec(rest);
  if(time)condition=join(time[2]&&'dünən',time[1]&&'daha çox',times[p],'olsaydı');
  else if(rest==='were you'&&p===0&&q===0)condition='sənin yerində olsaydım';
  else if(rest==='could')condition=forms('bacar','past_conditional',p);
  else if(rest==='knew')condition=forms('bil','past_conditional',p);
  else{
   const m=/^had (not )?(.+)$/u.exec(rest);
   if(m)condition=verbPhrase(p,m[2],'condition',!!m[1]);
  }
 }else if(left==='it had not rained')condition='yağış yağmasaydı';
 else if(left==='it had rained')condition='yağış yağsaydı';
 if(!condition)return;
 return join(condition+',',p>=0&&p!==q&&az[q],action);
}
function fromEnglish(s){
 s=s.replace(/\b(had|did|could|would|should|was|were)n't\b/gu,'$1 not')
 ;
 s=s.replace(/\b(i|we|you|she|he|they)'d /gu,(all,actor,at)=>
   actor+(/(?:^| )(?:if(?: only)?|i wish(?: that)?) $/u.test(s.slice(0,at))?' had ':' would '))
  .replace(/\b(should|would)'ve\b/gu,'$1 have');
 if(/^(?:i wish|if only) /u.test(s))return enWish(s);
 if(/^if | if /u.test(s))return enIf(s);
 const advice=/^(i|we|you|he|she|they) (should (not )?have|did not have to) (.+)$/u.exec(s);
 if(!advice)return;
 return verbPhrase(person(advice[1]),advice[4],advice[2].startsWith('did')?'free':'should',!!advice[3]);
}

// Index endings separately from complements. Only a complete match of
// both halves can take precedence over the general translation model.
const endingsByType=new Map();
function endingIndex(type){
 if(endingsByType.has(type))return endingsByType.get(type);
 const index=new Map();
 const stems=new Set(Array.from(tables(0).byAz.values(),action=>action.stem));
 for(const stem of stems)for(let p=0;p<6;p++){
  for(const neg of type==='free'?[false]:[false,true]){
   const word=ending(stem,type,p,neg),key=azKey(word);
   if(!index.has(key))index.set(key,[]);
   index.get(key).push({stem,p,neg,word,type});
  }
 }
 endingsByType.set(type,index);
 return index;
}
function* modifiers(prefix){
 yield [prefix,'','',''];
 for(const [a,b] of when){
  const key=azKey(a);
  if(prefix===key||prefix.startsWith(key+' '))yield [prefix.slice(key.length).trim(),a,'',b];
  else if(prefix.endsWith(' '+key))yield [prefix.slice(0,-key.length-1),'',a,b];
  else if(prefix.includes(' '+key+' ')){
   const at=prefix.indexOf(' '+key+' ');
   yield [prefix.replace(' '+key+' ',' '),'','',b,[prefix.slice(0,at).split(' ').length,a]];
  }
 }
}
function readAction(key,types,allowToo=false){
 const parts=key.split(' ');
 for(const type of types){
  const index=endingIndex(type);
  for(let n=Math.min(parts.length,4);n>0;n--){
   const matches=index.get(parts.slice(-n).join(' '));
   if(!matches)continue;
   for(const {stem,p,neg,word} of matches){
    const before=parts.slice(0,-n);
    let actor='',also='';
    if(before[0]===azKey(az[p])||(p===2&&before[0]==='o,')){
     actor=before.shift()==='o,'?'o,':az[p];
     const particle='d'+verbs.harmony(az[p]).A;
     if(allowToo&&before[0]===azKey(particle)){
      also=particle;
      before.shift();
     }
    }
    for(const [rest,front,back,time,infix] of modifiers(before.join(' '))){
     const action=tables(p).byAz.get(join(rest,azKey(stem)));
     if(!action)continue;
     const words=action.object.split(' ');
     if(infix)words.splice(infix[0],0,infix[1]);
     const body=join(actor,also,front,...words,back,word);
     return {body,verb:action.verb,pp:action.pp,p,neg,type,time,too:also?'too':''};
    }
   }
  }
 }
}
function readTime(key,wish){
 for(const [rest,front,back,time,infix] of modifiers(key)){
  // The possessor of vaxt supplies the English subject, while ol stays
  // singular regardless of how many people would have had time.
  if(back||infix)continue;
  for(const [p,noun] of times.entries()){
   for(const tail of wish?['olaydı','olsaydı']:['olsaydı']){
    for(const [a,amount] of [[noun,'time'],['daha çox '+noun,'more time'],[noun+' daha çox','more time']]){
     const phrase=join(a,tail);
     if(azKey(phrase)!==rest)continue;
     const past=time==='yesterday'||time==='last night';
     return {body:join(front,phrase),text:join(en[p],past?'had had':'had',amount,time),past};
    }
   }
  }
 }
}
function readWish(key){
 const available=readTime(key,true);
 if(available)return available;
 const row=readAction(key,['could','ability','wish','condition'],true);
 if(!row)return;
 const {p,neg,type,verb,pp,time,too,body}=row;
 let target;
 const past=['yesterday','last night','earlier','sooner'].includes(time);
 if(type==='could'||type==='ability')target=join(neg?"couldn't":'could',past?'have '+pp:verb);
 else if(verb.startsWith('be ')&&!past){
  target=join(neg?"weren't":'were',verb.slice(3));
 }else if(['tomorrow','tonight','now'].includes(time)){
  target=join(neg?"wouldn't":'would',verb);
 }else target=join(neg?"hadn't":'had',pp);
 return {body,text:join(en[p],target,time,too)};
}
function readCondition(key){
 const available=readTime(key,false);
 if(available)return available;
 for(const phrase of ['sənin yerində olsaydım','sizin yerinizdə olsaydım']){
  if(key===azKey(phrase))return {body:phrase,text:'I were you',past:false};
 }
 for(let p=0;p<6;p++){
  const body=forms('bacar','past_conditional',p);
  if(key===azKey(body))return {body,text:join(en[p],'could'),past:false};
 }
 if(key==='yagis yagmasaydi')return {body:'yağış yağmasaydı',text:"it hadn't rained",past:true};
 if(key==='yagis yagsaydi')return {body:'yağış yağsaydı',text:'it had rained',past:true};
 const row=readAction(key,['condition']);
 if(!row)return;
 const {p,body,verb,neg,pp,time}=row;
 if(verb.startsWith('be ')&&!['yesterday','last night'].includes(time))
  return {body,text:join(en[p],neg?"weren't":'were',verb.slice(3),time),past:false};
 if(['tomorrow','tonight','now'].includes(time))return;
 return {body,text:join(en[p],neg?"hadn't":'had',pp,time),past:true};
}
function fromAzerbaijani(key){
 const wish=/^(kas(?: ki,?)?) (.+)$/u.exec(key);
 if(wish){
  const row=readWish(wish[2]);
  if(row)return [join(wish[1].replace('kas','kaş'),row.body),join('I wish',row.text)];
  return;
 }
 const pair=/^(eger )?(.+s[ae]ydi(?:m|n|q|k|niz|lar|ler)?),? (.+)$/u.exec(key);
 if(pair){
  const cond=readCondition(pair[2]),result=readAction(pair[3],['result']);
  if(!cond||!result)return;
  const {p,body,neg,verb,pp,time}=result;
  const past=['yesterday','last night'].includes(time)||
   cond.past&&!['tomorrow','tonight','now'].includes(time);
  return [join(pair[1]&&'əgər',cond.body+',',body),
   join('if',cond.text+',',en[p],neg?"wouldn't":'would',past?'have '+pp:verb,time)];
 }
 const advice=key.startsWith('gerek ');
 if(!advice&&!/m[ae]li(?:y| i)di|mecbur deyildi/u.test(key))return;
 const row=advice?readAction(key.slice(6),['wish']):readAction(key,['should','bound','free']);
 if(!row)return;
 const {body,p,neg,type,verb,pp,time}=row;
 const target=type==='free'?join("didn't have to",verb):join(neg?"shouldn't have":'should have',pp);
 return [join(advice&&'gərək',body),join(en[p],target,time)];
}

export function hypothetical(text,lang){
 if(text.length>210||/[\n\r;:?"“”]/u.test(text))return;
 const end=text.match(/[.!]$/u)?.[0]||'';
 const body=lower(text.slice(0,text.length-end.length),lang).replace(/[ \t]+/gu,' ').trim();
 if(lang==='en'){
  if(!/^(?:i wish |if )| if | (?:should|did)/u.test(body))return;
  const answer=fromEnglish(body);
  if(answer)return {az:initial(answer,'az')+end,en:text,completeClause:true};
 }else if(lang==='az'){
  const pair=fromAzerbaijani(azKey(body));
  if(pair)return {az:initial(pair[0],'az')+end,en:initial(pair[1].replace(/\bhim\b/gu,'them'),'en')+end,completeClause:true};
 }
}
