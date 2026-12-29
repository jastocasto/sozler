// Manat amounts in everyday payments. In "taksiyə pul verdim" the
// dative names the expense. With a person it is often just the recipient.
// Keep those readings distinct and require a match for the whole clause.
import {numberNames} from './clock-readings.js?v=8e222b5bd698832b';

import '../reading-matches.js?v=5e16978f33ef6149';
import {people,azPerson,englishPerson} from './participants.js?v=02e4d7a71b418437';
import {nominal,verbs,initial} from './transfer-lexicon.js?v=3198bdf977e6defc';
const {azKey}=globalThis.SozReadingMatches;

const spelling={az:new Map(),en:new Map()};
for(const [n,pair] of numberNames.entries()){
 if(!n)continue;
 for(const lang of ['en','az'])spelling[lang].set(pair[lang].replace('-',' '),String(n));
}
function number(raw,lang){
 const word=spelling[lang].get(raw.replace('-',' '));
 if(word)return word;
 // Reject malformed grouping, leading zeroes, and fractions of a qəpik.
 const valid=lang==='az'?/^(?:0|[1-9]\d{0,8}|[1-9]\d{0,2}(?: \d{3}){1,2})(?:[.,]\d{1,2})?$/u:
  /^(?:0|[1-9]\d{0,8}|[1-9]\d{0,2}(?:,\d{3}){1,2})(?:\.\d{1,2})?$/u;
 if(!valid.test(raw))return;
 return lang==='az'?raw.replaceAll(' ','').replace(',','.'):raw.replaceAll(',','');
}
function amount(raw,lang){
 const numeric=raw.match(/^(?:azn|₼) *(.+)$/u);
 const match=raw.match(lang==='az'?/^(.+?) *(?:manat|azn|₼)(?: (?:və )?(.+) qəpik)?$/u:
  /^(.+?) *(?:manats?|azn|₼)(?: (?:and )?(.+) (?:qəpik|qapik|gapik)s?)?$/u);
 const coin=raw.match(lang==='az'?/^(.+) qəpik$/u:/^(.+) (?:qəpik|gapik|qapik)s?$/u);
 let n=number(numeric?.[1]||match?.[1]||'0',lang);
 if(n===undefined)return;
 const fraction=match?.[2]||(!match&&coin?.[1]);
 if(fraction){
  const f=number(fraction,lang);
  if(!f||n.includes('.')||f.includes('.')||f.length>2)return;
  n+='.'+f.padStart(2,'0');
 }else if(!numeric&&!match)return;
 const [major,minor]=n.split('.');
 if(!Number(major)&&Number(minor)){
  const count=Number(minor.padEnd(2,'0'));
  return {az:count+' qəpik',en:count+' qəpik',coin:true};
 }
 return {az:n.replace('.',',')+' manat',en:n+(Number(n)===1?' manat':' manats')};
}

// In a comparison each quantity belongs to its own finite verb.
// Inflect the two verbs independently, even if the second was left
// implicit. Only inherit an omitted verb with a compatible unit.
const quantities=[
 ['money','ödə','paid'],['money','xərclə','spent'],['money','qazan','earned'],
 ['money','itir','lost'],['money','yığ','saved'],
 ['duration','işlə','worked'],['duration','gözlə','waited'],['duration','yat','slept'],
 ['distance','qaç','ran'],['text','oxu','read'],['text','yaz','wrote'],
 ['goods','al','bought'],['goods','sat','sold']
];
const measures=[
 ['duration','saat','hour'],['duration','dəqiqə','minute'],['duration','gün','day'],
 ['duration','həftə','week'],['duration','ay','month'],
 ['distance','kilometr','kilometer'],['distance','metr','meter'],
 ['text','səhifə','page'],['text','məktub','letter'],['text','məqalə','article'],
 ['text','mesaj','message'],['text','kitab','book'],
 ['goods','kitab','book'],['goods','bilet','ticket']
];
function measured(raw,lang,kind){
 const only=lang==='az'?/^(?:cəmi|yalnız|cəmi-cümlətanı) /u:/^only /u;
 const limited=only.test(raw);
 raw=raw.replace(only,'');
 let unit;
 if(kind==='money')unit=amount(raw,lang);
 else{
  const i=raw.lastIndexOf(' ');
  if(i<=0)return;
  const n=number(raw.slice(0,i),lang);
  if(!n||n.includes('.'))return;
  const row=measures.find(([group,az,en])=>group===kind&&raw.slice(i+1)===
    (lang==='az'?az:en+(n==='1'?'':'s')));
  if(!row)return;
  unit={az:n+' '+row[1],en:n+' '+row[2]+(n==='1'?'':'s')};
 }
 if(unit)return {az:(limited?'cəmi ':'')+unit.az,en:(limited?'only ':'')+unit.en};
}
function comparisonEn(text,previous){
 const data=text.replaceAll('İ','i').toLowerCase().split(' ');
 const key=data.splice(0,['the','my'].includes(data[0])?2:1).join(' ');
 const who=englishPerson(key,text,true);
 if(!who)return;
 const before=data[0]==='only'&&data.shift();
 const verb=quantities.find(([,,past])=>past===data[0]);
 if(verb)data.shift();
 const item=verb||previous;
 if(!item)return;
 if(item[0]==='duration'&&data[0]==='for')data.shift();
 if(before)data.unshift('only');
 const value=measured(data.join(' '),'en',item[0]);
 if(value)return {who,item,value};
}
function comparisonAz(text,previous){
 const data=text.replace(/^[Oo], /u,'O ').split(' ');
 const subject=azPerson(data[0]);
 if(subject)data.shift();
 const contrast=/^is[əe]$/iu.test(data[0])&&data.shift();
 if(contrast&&!subject)return;
 const end=azKey(data.at(-1)||'');
 for(const who of subject?[subject]:people.slice(0,6)){
  for(const item of quantities){
   if(azKey(verbs.make({stem:item[1]},'past',who.p,false))!==end)continue;
   const value=measured(data.slice(0,-1).join(' ').toLocaleLowerCase('az'),'az',item[0]);
   if(value)return {who,item,value,contrast};
  }
 }
 if(subject&&previous&&contrast){
  const value=measured(data.join(' ').toLocaleLowerCase('az'),'az',previous[0]);
  if(value)return {who:subject,item:previous,value,contrast};
 }
}
export function quantityContrast(raw,lang){
 if(raw.length>190||/[\n;?!@#]/u.test(raw))return;
 if(lang==='az'?!/, (?:amma |lakin |\p{L}+ is[əe] )/iu.test(raw):!/ (?:but|whereas|while) /iu.test(raw))return;
 const mark=raw.endsWith('.')?'.':'';
 const s=raw.slice(0,raw.length-mark.length);
 const cuts=[...s.matchAll(lang==='en'?/,? (but|whereas|while) /giu:/, (?:(amma|lakin) )?/giu)];
 if(cuts.length!==1)return;
 const [cut]=cuts,read=lang==='az'?comparisonAz:comparisonEn;
 const a=read(s.slice(0,cut.index)),b=a&&read(s.slice(cut.index+cut[0].length),a.item);
 if(!b||a.who.az===b.who.az||a.contrast||(!cut[1]&&!b.contrast))return;
 function render({who,item,value},second){
  const az=[second?who.az+' isə':who.az==='o'?'o,':who.az,value.az,verbs.make({stem:item[1]},'past',who.p,false)].join(' ');
  const en=who.subject+' '+item[2]+(item[0]==='duration'?' for ':' ')+value.en;
  return {az,en};
 }
 const first=render(a,false),last=render(b,true);
 return {az:initial(first.az+', '+last.az,'az')+mark,
  en:lang==='en'?raw:initial(first.en+', but '+last.en,'en')+mark,completeClause:true};
}

const payers=[
 ['I','mən','ödədim','verdim','borcum','ım'],
 ['we','biz','ödədik','verdik','borcumuz','ımız'],
 ['you','sən','ödədin','verdin','borcun','ın'],
 ['you','siz','ödədiniz','verdiniz','borcunuz','ınız'],
 ['they','onlar','ödədilər','verdilər','borcları','ları']
];
const recipients=[['me','mənə'],['us','bizə'],['you','sənə'],['you','sizə'],['them','onlara']];
const items=[
 // English description, AZ nominative and dative
 ['the taxi','taksi','taksiyə'],['the tickets','biletlər','biletlərə'],
 ['the ticket','bilet','biletə'],['the bus','avtobus','avtobusa'],
 ['the hotel','otel','otelə'],['the room','otaq','otağa'],
 ['the book','kitab','kitaba'],['the books','kitablar','kitablara'],
 ['the car','maşın','maşına'],['the repairs','təmir','təmirə'],
 ['the delivery','çatdırılma','çatdırılmaya'],['the food','yemək','yeməyə'],
 ['dinner','axşam yeməyi','axşam yeməyinə'],['lunch','nahar','nahara'],
 ['breakfast','səhər yeməyi','səhər yeməyinə'],['rent','kirayə','kirayəyə'],
 ['the electricity','işıq','işığa'],['the internet','internet','internetə']
];
// A banknote is a denomination, not a decimal amount. Preserve that
// distinction in both directions, including manatlıq → manatlığı / -a.
function banknote(raw,lang,have){
 const match=lang==='en'?/^(?:(?:a|the) )?(.+?)[ -]manat (?:banknote|note|bill)$/u.exec(raw):
  (have?/^(.+) (?:manatlığa|manatlıq əskinasa)$/u:/^(.+) (?:manatlığı|manatlıq əskinası)$/u).exec(raw);
 if(!match)return;
 const n=number(match[1],lang);
 if(!n||!Number(n)||n.includes('.'))return;
 const article=/^(?:8|11|18|80)$/u.test(n)?'an':'a';
 return {az:n+' manatlığ'+(have?'a':'ı'),en:article+' '+n+'-manat note'};
}
function change(s,lang){
 const request=lang==='az'?s.match(/^(.+) x[ıi]rdalaya bil[əe]r(?:s[əe]n|si(?:ni)?z)$/u):
  s.match(/^(?:can|could) you (?:please )?(?:give me change for|break|change) (.+?)$/u);
 const have=lang==='az'?s.match(/^(.+) x[ıi]rdan(?:[ıi]z)? var$/u):
  s.match(/^do you have change for (.+)$/u);
 if(!request&&!have)return;
 const raw=request?.[1]||have[1];
 const note=banknote(raw,lang,!!have);
 if(note){
  if(lang==='en')return note.az+(have?' xırdanız var':' xırdalaya bilərsiniz');
  return (have?'Do you have change for ':'Can you break ')+note.en;
 }
 if(lang==='az'&&have&&!raw.endsWith(' manata'))return;
 const price=amount(lang==='az'&&have?raw.slice(0,-1):raw,lang);
 if(!price||price.coin)return;
 if(lang==='en')return price.az+(have?'a xırdanız var':' xırdalaya bilərsiniz');
 return (have?'Do you have change for ':'Can you give me change for ')+price.en;
}
function fromEnglish(s,question){
 const request=change(s,'en');
 if(request)return request+'?';
 const back=s.match(/^how much change (?:should|will) (i|we|they) get back$/u);
 if(back)return ({i:'Mənə',we:'Bizə',they:'Onlara'})[back[1]]+' nə qədər pul qaytarmalısınız?';
 if(question)return;
 const fare=s.match(/^the (bus|metro|train|taxi) fare is (.+)$/u);
 if(fare){
  const price=amount(fare[2],'en');
  const vehicle={bus:'avtobusda',metro:'metroda',train:'qatarda',taxi:'taksidə'}[fare[1]];
  if(price)return vehicle+' gediş haqqı '+price.az+(price.coin?'dir':'dır');
 }
 const paid=s.match(/^(i|we|you|they) paid (.+?)(?: for (.+))?$/u);
 if(paid){
  const who=payers.find(p=>p[0].toLowerCase()===paid[1]);
  const price=amount(paid[2],'en'),item=items.find(row=>row[0]===paid[3]);
  if(price&&(!paid[3]||item))return (item?item[2]+' ':'')+price.az+' '+who[2];
 }
 const cost=s.match(/^(.+) cost (me|you|us|them) (.+)$/u);
 if(cost){
  const item=items.find(row=>row[0]===cost[1]),price=amount(cost[3],'en');
  const to=recipients.find(row=>row[0]===cost[2]);
  if(item&&price)return item[1]+' '+to[1]+' '+(price.coin?price.az.slice(0,-1)+'yə':price.az+'a')+' başa gəldi';
 }
 const debt=s.match(/^(i|we|you|they) (still )?owe (me|us|you|them) (.+)$/u);
 if(debt){
  const price=amount(debt[4],'en'),to=recipients.find(p=>p[0]===debt[3]);
  const who=payers.find(p=>p[0].toLowerCase()===debt[1]);
  if(price)return to[1]+(debt[2]?' hələ ':' ')+price.az+' '+who[4]+' var';
 }
 const left=s.match(/^(i|we|you|they) (only )?have (.+) left$/u);
 if(left){
  const price=amount(left[3],'en'),who=payers.find(p=>p[0].toLowerCase()===left[1]);
  if(price&&!price.coin)return (left[2]?'cəmi ':'')+price.az+who[5]+' qalıb';
 }
}
function fromAz(s,question){
 const request=change(s,'az');
 if(request)return request+'?';
 const back=s.match(/^(mənə|bizə|onlara) nə qədər pul qaytarmalıs(?:an|ınız)$/u);
 if(back)return 'How much money should you give '+recipients.find(row=>row[1]===back[1])[0]+' back?';
 if(question)return;
 const fare=s.match(/^(avtobusda|metroda|qatarda|taksidə) gediş haqqı (.+?)(?:dir|dır)?$/u);
 if(fare){
  const price=amount(fare[2],'az');
  const vehicle={avtobusda:'bus',metroda:'metro',qatarda:'train',taksidə:'taxi'}[fare[1]];
  if(price)return 'The '+vehicle+' fare is '+price.en;
 }
 const subject=payers.find(p=>s.startsWith(p[1]+' '));
 if(subject)s=s.slice(subject[1].length+1);
 for(const payer of payers){
  if(subject&&subject!==payer)continue;
  const [who,,pay,give,debt,ending]=payer;
  if(s.endsWith(' '+pay)||s.endsWith(' '+give)){
   const gave=s.endsWith(' '+give);
   const rest=s.slice(0,-(gave?give:pay).length-1);
   const item=items.find(row=>rest.startsWith(row[2]+' '));
   if(gave&&!item)return; // Without an expense, pul verdim can mean gave.
   const price=amount(item?rest.slice(item[2].length+1):rest,'az');
   if(price)return who+' paid '+price.en+(item?' for '+item[0]:'');
  }
  const to=recipients.find(row=>s.startsWith(row[1]+' '));
  if(to&&s.endsWith(' '+debt+' var')){
   const rest=s.slice(to[1].length+1,-debt.length-5);
   const price=amount(rest.replace(/^hələ /u,''),'az');
   if(price)return who+(rest.startsWith('hələ ')?' still':'')+' owe '+to[0]+' '+price.en;
  }
  if(!subject&&s.endsWith('manat'+ending+' qalıb')){
   const price=amount(s.slice(0,-ending.length-6).replace(/^(?:cəmi|cəmi-cümlətanı|yalnız) /u,''),'az');
   if(price)return who+(/^(?:cəmi|yalnız)/u.test(s)?' only':'')+' have '+price.en+' left';
  }
 }
 if(subject)return;
 const item=items.find(row=>s.startsWith(row[1]+' '));
 if(item&&/(?:manata|qəpiyə) başa gəldi$/u.test(s)){
  const rest=s.slice(item[1].length+1,-' başa gəldi'.length).replace(/manata$/u,'manat').replace(/qəpiyə$/u,'qəpik');
  const to=recipients.find(row=>rest.startsWith(row[1]+' '));
  const price=to&&amount(rest.slice(to[1].length+1),'az');
  if(price)return item[0]+' cost '+to[0]+' '+price.en;
 }
}
// Use the same nominatives, plurals and genitives as word lookup. Only
// handle complete price questions. In particular, neçə and neçədə alone
// ask about a count and a time, respectively.
const goods=[
 ['gödəkçə','jacket'],['köynək','shirt'],['çanta','bag'],['palto','coat'],
 ['don','dress'],['papaq','hat'],['ayaqqabı','shoe'],['şərf','scarf'],
 ['telefon','phone'],['kompüter','computer'],['noutbuk','laptop'],['saat','watch'],
 ['stul','chair'],['masa','table'],['qələm','pen'],['dəftər','notebook'],
 ['top','ball'],['disk','disc'],['velosiped','bicycle'],['oyuncaq','toy'],
 ['kitab','book'],['bilet','ticket'],['otaq','room'],['maşın','car'],
 ['alma','apple'],['portağal','orange'],['nar','pomegranate'],['banan','banana'],
 ['qəhvə','coffee'],['çay','tea'],['çörək','bread',true],['süd','milk',true],
 ['su','water',true],['düyü','rice',true],['pendir','cheese',true],['ət','meat',true]
];
let prices;
function priceIndex(){
 const az=new Map(),en=new Map();
 function add(subject,owner,item,many){
  const copula=many?'are':'is',verb=many?'do':'does';
  const question='how much '+copula+' '+item,answer=subject+' neçəyədir?';
  az.set(azKey(subject),question+'?');
  az.set(azKey(owner+' qiyməti'),question+'?');
  en.set(question,answer);
  en.set('how much '+verb+' '+item+' cost',answer);
  en.set('what is the price of '+item,answer);
 }
 for(const [a,b,mass] of goods){
  const rows=nominal.declension(a,['köynək','oyuncaq','otaq','çörək'].includes(a)?'soft':'')[0].rows;
  const nom=rows.find(r=>r.id==='nom'),gen=rows.find(r=>r.id==='gen');
  for(const many of mass?[false]:[false,true]){
   const n=many?'plural':'singular',word=many?nominal.pluralize(b):b;
   for(const [prefix,det] of [['','the '],['bu ',many?'these ':'this '],['o ',many?'those ':'that ']]){
    add(prefix+nom[n],prefix+gen[n],det+word,many);
   }
   if(!many&&!mass){
    const article=/^[aeiou]/u.test(b)?'an ':'a ';
    add('bir '+a,'bir '+gen.singular,article+b,false);
   }
  }
 }
 add('bu','bunun','this',false);
 add('o','onun','that',false);
 add('bunlar','bunların','these',true);
 add('onlar','onların','those',true);
 return {az,en};
}
function priceQuestion(s,lang){
 if(lang==='en'){
  if(!/^(?:how much (?:is|are|does|do) |what(?:'s| is) the price of )/u.test(s))return;
  return (prices??=priceIndex()).en.get(s.replace(/^what's /u,'what is '));
 }
 const m=/^(.+?) (nec[ei]ye(?:dir?)?|nece manat(?:dir?)?|ne qeder(?:dir?)?)$/u.exec(azKey(s));
 if(!m||m[2].startsWith('ne qeder')&&!m[1].endsWith(' qiymeti'))return;
 return (prices??=priceIndex()).az.get(m[1]);
}
export function moneyReading(text,lang){
 if(text.length>160)return;
 const end=text.match(/[.?!]$/u)?.[0];
 const s=(end?text.slice(0,-1):text).trim().toLocaleLowerCase(lang).replace(/\s+/gu,' ');
 const price=priceQuestion(s,lang);
 if(!price&&!/manat|azn|₼|qəpi[ky]|[qg]apik|how much change|pul qaytarmalı/u.test(s))return;
 const t=price||(lang==='az'?fromAz:fromEnglish)(s,end==='?');
 if(!t)return;
 return t[0].toLocaleUpperCase(lang==='az'?'en':'az')+t.slice(1)+(t.endsWith('?')?'':end||'.');
}

// Borc vermək (lend to) needs a dative recipient. Borc almaq (borrow
// from) needs an ablative source. Pul vermək alone is not a loan.
const join=(...words)=>words.filter(Boolean).join(' ');
const transfers=[
 {stem:'ver',role:'dat',base:'lend',past:'lent'},
 {stem:'al',role:'abl',base:'borrow',past:'borrowed'},
 {stem:'qaytar',role:'dat',base:'pay',past:'paid'}
];
const days=[['dünən','yesterday'],['bu gün','today'],['sabah','tomorrow']];
const loanForms=new Map();
function transferVerb(item,p,tense,negative){
 const v={stem:item.stem};
 if(tense==='can')return verbs.make(v,'converb_a',p)+' '+verbs.make({stem:'bil'},'aorist',p);
 return verbs.make(v,tense,p,negative);
}
function indexTransfers(){
 for(const item of transfers)for(const p of [0,1,2,3,4,5]){
  for(const tense of ['past','future','perfect','can','imperative'])for(const negative of [false,true]){
   if(negative&&tense==='can')continue;
   if(tense==='imperative'&&p!==1&&p!==4)continue;
   const verb=transferVerb(item,p,tense,negative);
   const entry={item,verb,p,tense,negative};
   loanForms.set(azKey(verb),entry);
   if(tense==='imperative')continue;
   const marked=verb+'m'+verbs.harmony(verb).I;
   loanForms.set(azKey(marked),{...entry,verb:marked,marked:true});
  }
 }
}
const numberWords=new Map();
for(const {az} of numberNames.slice(1))for(const word of az.split(' '))numberWords.set(azKey(word),word);
function loanAmount(raw,lang){
 if(lang==='en')return amount(raw,lang);
 const literal=raw.replace(/qepik$/u,'qəpik').replace(/ ve /u,' və ');
 const spelled=literal.replace(/\p{L}+/gu,w=>numberWords.get(w)||w);
 const value=amount(spelled,lang);
 if(value)return {...value,az:spelled};
}
function loanFromAz(body,question){
 if(!loanForms.size)indexTransfers();
 const words=body.split(' ');
 const verbKey=azKey(words.slice(-2).join(' '));
 const result=loanForms.get(verbKey)||loanForms.get(azKey(words.at(-1)));
 if(!result)return;
 const {item,p,tense,negative,verb,marked}=result;
 words.splice(tense==='can'?-2:-1);
 const repaid=item.base==='pay';
 if(!repaid&&azKey(words.pop()||'')!=='borc')return;
 function takeDay(){
  const day=days.find(([az])=>azKey(words.slice(0,az.split(' ').length).join(' '))===azKey(az));
  if(day)words.splice(0,day[0].split(' ').length);
  return day;
 }
 const first=takeDay();
 const actor=azPerson(words[1],item.role)||!azPerson(words[0],item.role)?azPerson(words[0]):null;
 if(actor){
  if(actor.p!==p)return;
  words.shift();
 }
 const second=!first&&takeDay();
 const person=azPerson(words.shift(),item.role);
 if(!person)return;
 const raw=azKey(words.join(' ')),how=raw==='ne qeder';
 const value=how?{az:'nə qədər'}:loanAmount(raw,'az');
 if(!value||value.coin)return;
 const ask=how||marked||question;
 const command=tense==='imperative';
 if(command&&(actor||ask))return;
 const subject=(actor||people[p]).subject;
 const aux=tense==='future'?'will':tense==='perfect'?(p===2&&subject!=='they'?'has':'have'):tense==='can'?'can':'did';
 const plain=tense==='past'&&!ask&&!negative;
 const prefix=command?(negative?'do':''):ask?join(how?'how much':'',aux,subject):join(subject,plain?'':aux);
 const action=plain||tense==='perfect'?item.past:item.base;
 const to=person.object;
 const complement=repaid?join(to,'back',value.en):item.role==='dat'?join(to,value.en):join(value.en,'from',to);
 const day=first||second;
 const en=join(prefix,negative?'not':'',action,complement,day?.[1]);
 // Keep the original word order and numeric spelling for the suggestion.
 const az=join(first?.[0],actor?.az,second?.[0],person[item.role],value.az,repaid?'':'borc',verb);
 return {az,en,ask};
}
function loanFromEn(key,question,body){
 const time=days.find(([,en])=>key.startsWith(en+' ')||key.endsWith(' '+en));
 if(time)key=key.startsWith(time[1]+' ')?key.slice(time[1].length+1):key.slice(0,-time[1].length-1);
 const match=/^(how much )?(?:(did|can|could|will|have|has) )?(?:((?:(?:my|the) )?\p{L}+) )?(?:(do not|did not|will not|will|have not|has not|have|has) )?(lend|lent|borrow|borrowed|paid|pay) (.+)$/u.exec(key);
 if(!match)return;
 const [,how,front,who,after,verb,rest]=match;
 const actor=englishPerson(who,body,true);
 const command=!who;
 if((who&&!actor)||(question&&!front)||(how&&!front)||(front&&after))return;
 if(command&&(front||(after&&after!=='do not'))||actor&&after==='do not')return;
 const aux=front||after||'',negative=aux.endsWith('not');
 const tense=command?'imperative':/^will/u.test(aux)?'future':/^(?:can|could)$/u.test(aux)?'can':/^ha/u.test(aux)?'perfect':'past';
 if(tense==='perfect'&&aux.startsWith('has')!==(actor.p===2))return;
 if(tense==='can'&&(how||![0,1,3].includes(actor.p)))return;
 const item=transfers.find(t=>((!command&&!aux)||tense==='perfect'?t.past:t.base)===verb);
 if(!item)return;
 let to,money;
 if(item.role==='abl'){
  const m=/^(?:(.+) )?from (.+)$/u.exec(rest);
  if(!m)return;
  [,money,to]=m;
 }else{
  const m=/^((?:(?:my|the) )?\p{L}+)( back)?(?: (.+))?$/u.exec(rest);
  if(!m||!!m[2]!==(item.base==='pay'))return;
  to=m[1];money=m[3];
 }
 const person=englishPerson(to,body);
 if(!person||!!how===!!money)return;
 const value=how?{az:'nə qədər'}:loanAmount(money,'en');
 if(!value||value.coin)return;
 const polite=front==='could'&&who==='you';
 const form=transferVerb(item,polite?4:actor?.p??1,tense,negative);
 const az=join(time?.[0],polite?'siz':actor?.az,person[item.role],value.az,item.base==='pay'?'':'borc',form);
 return {az,ask:!!front};
}
export function loanReading(body,lang,end){
 if(body.length>110)return;
 const key=lang==='az'?azKey(body):body.replaceAll('İ','i').toLowerCase().replaceAll('’',"'")
  .replace(/\bdidn't\b/u,'did not').replace(/\bdon't\b/u,'do not').replace(/\bwon't\b/u,'will not')
  .replace(/\b(have|has)n't\b/u,'$1 not').replace(/\b(i|you|we|they|she|he)'ll\b/u,'$1 will');
 if(lang==='az'?!/ (?:borc |qaytar)/u.test(key):!/\b(?:lend|lent|borrow(?:ed)?|pay|paid) /u.test(key))return;
 const row=lang==='az'?loanFromAz(body,end.includes('?')):loanFromEn(key,end.includes('?'),body);
 if(!row)return;
 const mark=end||(row.ask?'?':'');
 return {az:initial(row.az,'az')+mark,en:lang==='en'?body+end:initial(row.en,'en')+mark,completeClause:true};
}
