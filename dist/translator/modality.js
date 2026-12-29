// Gəlməyə bilər, gələ bilməz, gəlməməlidir and gəlməli deyil put the
// negative on different parts of a predicate. Keep the whole predicate
// together, including a passive stem and any required complement.
import {azPerson,englishPerson,people} from './participants.js?v=dd800adc464fede5';
import {actions} from './requests.js?v=e3209c20cefb047f';
import {times,pastTime} from './completed.js?v=c5d54a1de2de5ac7';
import {forms} from './concessions.js?v=6c4227c7f976bea2';
import {initial,verbs} from './transfer-lexicon.js?v=3198bdf977e6defc';

const {azKey}=globalThis.SozReadingMatches;
const join=(...parts)=>parts.filter(Boolean).join(' ');
const when=[...times.filter(t=>!pastTime(t)),['əvvəlcədən','in advance'],['bu həftə','this week'],
 ['gələn həftə','next week'],['gələn ay','next month'],['gələn il','next year']];
const no=['deyiləm','deyilsən','deyil','deyilik','deyilsiniz','deyillər'];
const operators=[
 ['will have to','requiredLater'],['had to','requiredBefore'],
 ['will not be able to','future'],['do not have to','optional'],['does not have to','optional'],
 ['do not need to','optional'],['does not need to','optional'],['might not','chance'],
 ['must not','forbid'],['should not','advise'],['cannot','unable'],['can not','unable'],
 ['must','need'],['should','should'],['might','possible'],['may','possible']
];
function predicate(stem,p,kind){
 const head=forms(stem,'converb_a',p,kind==='chance');
 switch(kind){
  case 'chance':case 'possible':case 'unable':
   return head+' '+forms('bil','aorist',p,kind==='unable');
  case 'present':case 'future':return forms(stem,'ability_'+kind,p,true);
  // -malı olmaq carries the time and person on olmaq.
  case 'requiredLater':case 'requiredBefore':
   return forms(stem,'necessity',2).slice(0,-3)+' '+forms('ol',kind==='requiredLater'?'future':'past',p);
  case 'optional':return forms(stem,'necessity',2).slice(0,-3)+' '+no[p];
  case 'need':case 'should':case 'forbid':case 'advise':
   return forms(stem,'necessity',p,kind==='forbid'||kind==='advise');
 }
}
// Azerbaijani inanimate plurals normally take a singular predicate.
// Keep states (bağlı olmaq) distinct from changes (bağlanmaq).
const things=new Map(),subjects=new Map();
for(const [az,en] of [
 ['sənəd','document'],['məktub','letter'],['mesaj','message'],['fayl','file'],['hesabat','report'],
 ['bilet','ticket'],['kitab','book'],['məqalə','article'],['sifariş','order'],['ödəniş','payment'],
 ['görüş','meeting'],['iclas','meeting'],['oyun','game'],['məşq','practice'],['dərs','lesson'],
 ['uçuş','flight'],['imtahan','exam'],['tədbir','event'],['yol','road'],['körpü','bridge'],
 ['məktəb','school'],['mağaza','store'],['qapı','door'],['pəncərə','window'],['ofis','office']
]){
 for(const plural of [false,true]){
  if(plural&&en==='practice')continue;
  const word=plural?az+'l'+verbs.harmony(az).A+'r':az;
  const subject='the '+en+(plural?'s':'');
  const actor={az:word,subject,plural,p:2,passive:true};
  things.set(azKey(word),actor);
  if(!subjects.has(subject))subjects.set(subject,actor);
 }
}
const passive=[
 ['göndəril','sent'],['imzalan','signed'],['yoxlan','checked'],['hazırlan','prepared'],
 ['qaytarıl','returned'],['gətiril','brought'],['çatdırıl','delivered'],['silin','deleted'],
 ['dəyişdiril','changed'],['dərc edil','published'],['təsdiq edil','confirmed'],['oxun','read'],
 ['yazıl','written'],['ləğv olun','canceled'],['ləğv edil','canceled'],['təxirə salın','postponed'],
 ['alın','bought'],['satıl','sold'],['ödənil','paid'],['bağlan','closed'],['açıl','opened'],
 ['bağlı ol','closed'],['açıq ol','open'],['hazır ol','ready']
].map(([az,en])=>{
 const words=az.split(' '),stem=words.pop();
 return {stem,object:words.join(' '),verb:'be '+en};
});
// A person's availability at a specified time is different from an
// empty container, a free ticket or a vacant seat.
const availability=new Map([['boş','free'],['məşğul','busy'],['hazır','ready']]);
function scheduled(time){
 return time&&!['in advance','on time','again'].includes(time[1]);
}
function shortDative(stem,p){
 const base=forms(stem,'verbal_noun',p),{A,I}=verbs.harmony(base);
 return base+['m','n','s'+I+'n','m'+I+'z','n'+I+'z','l'+A+'r'+I+'n'][p]+A;
}
function english(body){
 const words=body.replaceAll('İ','i').toLowerCase().replaceAll('’',"'")
  .replace(/\bwon't\b/gu,'will not').replace(/\bcan't\b/gu,'cannot')
  .replace(/\b(do|does|should|must|might)n't\b/gu,'$1 not').replace(/\bcancelled\b/gu,'canceled').split(' ');
 // "I don't think we need to ..." gives an opinion about necessity.
 // Avoid extending this reading to "I don't think we can/must ...".
 const opinion=words.slice(0,4).join(' ')==='i do not think';
 if(opinion)words.splice(0,4);
 const subject=words.splice(0,['my','your','the'].includes(words[0])?2:1).join(' ');
 const actor=subjects.get(subject)||englishPerson(subject,body,true);
 if(!actor)return;
 if(opinion){
  if(actor.passive||words[0]!== (actor.p===2?'needs':'need')||words[1]!=='to')return;
  words.splice(0,1,actor.p===2?'does':'do','not','need');
 }
 const rest=words.join(' ');
 const op=operators.find(([prefix])=>rest.startsWith(prefix+' '));
 if(!op)return;
 const [prefix,kind]=op;
 if(kind==='optional'&&prefix.startsWith('does')!==(actor.p===2&&!actor.plural))return;
 let verb=rest.slice(prefix.length+1);
 const time=(kind==='requiredBefore'?times.filter(pastTime):when).find(([,en])=>verb.endsWith(' '+en));
 if(time)verb=verb.slice(0,-time[1].length-1);
 let action;
 if(actor.passive){
  const state=verb==='be closed'&&/^(?:məktəb|mağaza|ofis)/u.test(actor.az)&&/^(?:chance|possible)$/u.test(kind);
  action=passive.find(r=>r.verb===verb&&(!state||r.object==='bağlı'));
 }else{
  action=actions(actor.p).en.get(verb);
  if(!action&&scheduled(time)&&['possible','chance'].includes(kind)){
   const state=[...availability].find(([,en])=>verb==='be '+en);
   if(state)action={stem:'ol',object:state[0]};
  }
 }
 if(!action)return;
 if(opinion){
  const form=[2,5].includes(actor.p)?shortDative(action.stem,actor.p):forms(action.stem,'owned_inf_dat',actor.p);
  return join('məncə,',actor.gen,action.object,time?.[0],form,'ehtiyac yoxdur');
 }
 const who=actor.az==='o'?'o,':actor.az;
 return join(who,time?.[0],action.object,predicate(action.stem,actor.p,kind));
}

function az(body){
 const words=body.replace(/^([Oo]), /u,'$1 ').split(' ');
 const needs=azKey(body).endsWith(' ehtiyac yoxdur');
 const opinion=needs&&/^mence,?$/u.test(azKey(words[0]))&&words.shift();
 const timing=/m[ae]li oldu\w*$/u.test(azKey(body))?times.filter(pastTime):when;
 const takeTime=()=>{
  const key=azKey(words.join(' '));
  const time=timing.find(([az])=>key.startsWith(azKey(az)+' '));
  if(time)words.splice(0,time[0].split(' ').length);
  return time;
 };
 const first=takeTime();
 const subject=needs?azPerson(words[0],'gen'):things.get(azKey(words[0]))||azPerson(words[0]);
 if(subject)words.shift();
 let time=first||takeTime();
 if(needs)words.splice(-2);
 if(!words.length)return;
 const tail=azKey(words.at(-1));
 const n=needs?1:/^(?:bil|deyil|olacaq|olacag|oldu)/u.test(tail)?2:1;
 if(words.length<n)return;
 const ending=azKey(words.splice(-n).join(' '));
 // A fronted object may precede the time, e.g. sənədi bu gün ...
 if(!time){
  const phrase=azKey(words.join(' '));
  time=timing.find(([az])=>phrase.endsWith(' '+azKey(az)));
  if(time)words.splice(-time[0].split(' ').length);
 }
 const key=azKey(words.join(' '));
 const results=[];
 const persons=subject?[subject.p]:[0,1,2,3,4,5];
 if(subject?.p===5&&subject!==people[5])persons.push(2);
 for(const p of persons){
  const actor=subject||people[p];
  const state=!actor.passive&&n===2&&scheduled(time)&&[...availability].find(([az])=>azKey(az)===key);
  const events=state?[{stem:'ol',object:state[0],verb:'be '+state[1]}]:
   actor.passive?passive.filter(e=>azKey(e.object)===key):actions(p).az.get(key)?.values();
  if(!events)continue;
  const singular=actor.p===2&&!actor.plural&&actor.subject!=='they';
  for(const {stem,object,verb} of events){
   function accept(form,op,anonymous=false){
    if(azKey(form)!==ending)return;
    const who=anonymous?'':needs?actor.gen:actor.az==='o'?'o,':actor.az;
    const englishOp=opinion?(anonymous?"there's any need to":singular?'needs to':'need to'):op;
    results.push({
     az:join(opinion&&'məncə,',who,time?.[0],object,form,needs?'ehtiyac yoxdur':''),
     en:join(opinion&&"I don't think",anonymous?'':actor.subject,englishOp,verb,time?.[1])
    });
   }
   if(needs){
    if(!subject&&p===2)accept(forms(stem,'inf_dative',p),"there's no need to",true);
    for(const form of [shortDative(stem,p),forms(stem,'owned_inf_dat',p)])accept(form,singular?"doesn't need to":"don't need to");
   }else if(n===1){
    accept(predicate(stem,p,'need'),'must');
    accept(predicate(stem,p,'forbid'),'must not');
   }else{
    accept(predicate(stem,p,'requiredLater'),'will have to');
    accept(predicate(stem,p,'requiredBefore'),'had to');
    accept(predicate(stem,p,'optional'),singular?"doesn't have to":"don't have to");
    accept(predicate(stem,p,'chance'),'might not');
    accept(predicate(stem,p,'unable'),"can't");
    accept(predicate(stem,p,'present'),"can't");
    accept(predicate(stem,p,'future'),"won't be able to");
    if(actor.passive||state)accept(predicate(stem,p,'possible'),state?'might':'may');
   }
  }
 }
 if(results.length===1)return results[0];
}
// In troubleshooting, the English "won't" commonly describes a current
// failure. Keep the Azerbaijani present for a file that won't open.
function failure(body,lang,end){
 const key=lang==='az'?azKey(body):body.toLowerCase().replaceAll('’',"'");
 let who,form;
 if(lang==='az'){
  const words=key.split(' ');
  form=words.pop();
  who=words.length?things.get(words.join(' ')):{az:'',subject:'it'};
 }else{
  const match=/^(it|the \w+) (won't|doesn't|don't|isn't|aren't) (open|load|opening|loading)$/u.exec(key);
  if(!match)return;
  who=match[1]==='it'?{az:'',subject:'it'}:subjects.get(match[1]);
  if(!who||match[2]!=="won't"&&!!who.plural!==/^(?:don't|aren't)$/u.test(match[2]))return;
  if(match[3].endsWith('ing')!==/^(?:isn't|aren't)$/u.test(match[2]))return;
  form=match[3].startsWith('open')?'acilmir':'yuklenmir';
 }
 if(!who||!['acilmir','yuklenmir'].includes(form))return;
 if(who.az&&!/^(?:fayl|sənəd|mesaj|hesabat|məktub|məqalə)/u.test(who.az))return;
 const open=form==='acilmir';
 return {az:initial(join(who.az,open?'açılmır':'yüklənmir'),'az')+end,
  en:initial(who.subject,'en')+" won't "+(open?'open':'load')+end,completeClause:true};
}
export function modality(body,lang,end){
 if(end.includes('?')||/[^\p{L} ,’'-]/u.test(body))return;
 if(lang==='en'?/ (?:open|load)(?:ing)?$/iu.test(body):/(?:acilmir|yuklenmir)$/u.test(azKey(body))){
  const problem=failure(body,lang,end);
  if(problem)return problem;
 }
 if(lang==='en'){
  if(!/\b(?:must|might|may|should|can|cannot|won|will|had|does|do)/iu.test(body))return;
  const text=english(body);
  if(text)return {az:initial(text,'az')+end,en:body+end,completeClause:true};
 }else if(/(?:m[ae]li(?: (?:olacaq|olacag|oldu))?\w*|deyil\w*|bil\w*|ehtiyac yoxdur)$/u.test(azKey(body))){
  const pair=az(body);
  if(pair)return {az:initial(pair.az,'az')+end,en:initial(pair.en,'en')+end,completeClause:true};
 }
}
