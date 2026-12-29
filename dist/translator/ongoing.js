// "İki ildir ki, işləyirəm" describes a span continuing to the present.
// A simple past event or an ordinary future use of "in two hours" does not.
import '../acronyms.js?v=ce92d331c9bb3130';
import '../reading-matches.js?v=5e16978f33ef6149';
import {numberNames} from './clock-readings.js?v=8e222b5bd698832b';
import {verbs,initial} from './transfer-lexicon.js?v=3198bdf977e6defc';
const {azKey}=globalThis.SozReadingMatches;
const {hourForm,months,weekdays,numberWords}=globalThis.SozTimeLanguage;
const join=(...items)=>items.filter(Boolean).join(' ');
const azPeople=['mən','sən','o','biz','siz','onlar'];
const enPeople=['I','you','they','we','you','they'];
const subjects={i:0,you:1,he:2,she:2,we:3,they:5,it:2};
const units=[['second','saniyədir'],['minute','dəqiqədir'],['hour','saatdır'],
 ['day','gündür'],['week','həftədir'],['month','aydır'],['year','ildir']];
const since=[
 ['this morning','səhərdən'],['yesterday','dünəndən'],['last night','dünən axşamdan'],
 ['then','o vaxtdan'],['childhood','uşaqlıqdan'],['last week','keçən həftədən'],
 ['last month','keçən aydan'],['last year','keçən ildən'],['Monday','bazar ertəsindən'],
 ['Tuesday','çərşənbə axşamından'],['Wednesday','çərşənbədən'],['Thursday','cümə axşamından'],
 ['Friday','cümədən'],['Saturday','şənbədən'],['Sunday','bazar günündən']
];
// Calendar weekday indices start at Sunday.
for(const [i,day] of ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'].entries()){
 since.push([day,weekdays[i]+' günündən']);
}
const monthNames=['January','February','March','April','May','June','July','August',
 'September','October','November','December'];
for(const [i,month] of months.entries())since.push([monthNames[i],month+'d'+verbs.harmony(month).A+'n']);
const questions=[['how long','nə qədər vaxtdır'],['since when','nə vaxtdan bəri'],['how long','nə vaxtdan'],['how long','neçə vaxtdır'],['how long','nə qədərdir'],
 ...units.map(([en,az])=>['how many '+en+'s','neçə '+az])];
// In digits, only the final harmonic -cı/-ci/-cu/-cü is written.
const year=n=>n+'-'+hourForm(+n,'ordinal',true).slice(-2)+' ildən';
const digitYear=n=>n+'-d'+verbs.harmony(numberWords(+n)).A+'n';
function count(text,lang){
 if(/^[1-9]\d{0,2}$/u.test(text))return {az:text,en:text,n:+text};
 const n=numberNames.findIndex((row,i)=>i&&(lang==='az'?azKey(row.az)===text:row.en===text.replace(' ','-')));
 if(n>0)return {...numberNames[n],n};
}
const plurals=units.map(([en,unit])=>{
 const base=unit.slice(0,-3),h=verbs.harmony(base);
 return [en+'s',base+'l'+h.A+'rd'+(h.front?'i':'ı')+'r'];
});
// Informal "üç ildi" often drops the final r. Only restore it inside a
// recognized span with a present predicate, never in a standalone past.
const shortUnits=new Set([...units,...plurals].map(u=>azKey(u[1])).concat(['vaxtdir','qederdir','coxdandir','muddetdir'])
 .map(s=>s.slice(0,-1)));
function span(raw,lang,negative){
 const az=lang==='az';
 let s=az?azKey(raw):raw;
 if(az&&shortUnits.has(s.split(' ').at(-1)))s+='r';
 const question=questions.find(([e,a])=>az?azKey(a)===s:e===s);
 if(question)return {az:question[1],en:question[0],question:true};
 for(const [en,plural] of plurals){
  if(az?s===azKey(plural):s==='for '+en||negative&&s==='in '+en)
   return {az:plural,en:(negative?'in ':'for ')+en};
 }
 if(az?s==='coxdandir'||s==='uzun muddetdir':/^(?:for|in) a long time$/u.test(s)){
  if(!az&&s.startsWith('in ')&&!negative)return;
  return {az:s==='uzun muddetdir'?'uzun müddətdir':'çoxdandır',en:negative?'in a long time':'for a long time'};
 }
 if(az||s.startsWith('since ')){
  const t=az?s.replace(/ beri$/u,''):s.slice(6);
  const item=since.find(([e,a])=>az?azKey(a)===t:e.toLowerCase()===t);
  const n=t.match(/^[12]\d{3}/u)?.[0];
  if(az&&n&&t===azKey(digitYear(n)))
   return {az:digitYear(n)+(s.endsWith(' beri')?' bəri':''),en:'since '+n};
  const pair=item||(n&&t===(az?azKey(year(n)):n)&&[n,year(n)]);
  if(pair)return {az:pair[1]+(!az||s.endsWith(' beri')?' bəri':''),en:'since '+pair[0]};
  if(!az)return;
 }
 if(!az&&!(s.startsWith('for ')||negative&&s.startsWith('in ')))return;
 const rest=az?s:s.replace(/^(?:for|in) /u,'');
 const last=az?rest.startsWith('son '):/^the (?:last|past) /u.test(rest);
 const value=last?rest.replace(/^(?:son|the last|the past) /u,''):rest;
 const i=value.lastIndexOf(' ');
 if(i<1)return;
 const unit=value.slice(i+1),number=value.slice(0,i);
 const item=units.find(([e,a])=>az?azKey(a)===unit:e===unit||e+'s'===unit);
 if(!item)return;
 const [enUnit,azUnit]=item,article=enUnit==='hour'?'an':'a';
 if(!last&&(az?number==='bir nece':number==='a few'&&unit===enUnit+'s'))
  return {az:'bir neçə '+azUnit,en:(negative?'in ':'for ')+'a few '+enUnit+'s'};
 const amount=count(!az&&number===article&&!last?'one':number,lang);
 if(!amount||!az&&(amount.n===1)!==(unit===enUnit))return;
 return {az:join(last&&'son',amount.az,azUnit),en:join(negative&&!last?'in':'for',last&&'the last',
  amount.en==='one'&&!last?article:amount.en,enUnit+(amount.n===1?'':'s'))};
}

// Complements stay attached to their lexical verb. In particular, waiting
// takes the accusative and hearing from someone takes the ablative.
const actions=[];
function add(stem,prefix,en,negative=false,kind='person',aliases=[]){
 actions.push({stem,prefix,en,negative,kind,aliases});
}
for(const [place,where] of [['burada','here'],['orada','there'],['Bakıda','in Baku'],['Azərbaycanda','in Azerbaijan'],
 ['İstanbulda','in Istanbul'],['Gəncədə','in Ganja'],['Türkiyədə','in Turkey'],['Londonda','in London']]){
 add(place,'','been '+where,false,'state');
 add('yaşa',place,'lived '+where,false,'person',['been living '+where]);
 add('işlə',place,'been working '+where,false,'person',['worked '+where]);
 add('oxu',place,'been studying '+where);
}
// A degree or job can be ongoing at BDU-da as well as at Bakı Dövlət
// Universitetində. Keep the writer's form. The short and expanded
// names take different endings. Use the same names as Kainat.
for(const {word,az,en} of globalThis.SozAcronyms.terms){
 if(!az.endsWith(' Universiteti'))continue;
 const campus=word+(word.endsWith('U')?'-da':'-də');
 for(const [stem,activity] of [['oxu','studying'],['işlə','working']]){
  const phrase='been '+activity+' at ';
  add(stem,az+'ndə',phrase+en);
  add(stem,campus,phrase+en,false,'person',[phrase+word]);
 }
}
for(const [place,en] of [['evdə','at home'],['işdə','at work'],['məktəbdə','at school'],
 ['yolda','on the road'],['xəstə','sick'],['məşğul','busy'],['oyaq','awake']])add(place,'','been '+en,false,'state');
for(const [stem,prefix,en] of [
 ['işlə','','working'],['çalış','','working'],['işlə','evdən','working from home'],
 ['danış','','talking'],['yat','','sleeping'],['sür','maşın','driving'],['oxu','','studying'],
 ['oxu','kitab','reading a book'],['et','məşq','training'],['oyna','futbol','playing football'],
 ['gözlə','','waiting'],['gözlə','burada','waiting here'],['hazırlaş','imtahana','preparing for the exam'],
 ['axtar','iş','looking for a job'],['oxu','bu kitabı','reading this book']
])add(stem,prefix,'been '+en);
for(const [az,en] of [['Azərbaycan','Azerbaijani'],['ingilis','English'],['rus','Russian'],['türk','Turkish'],['alman','German']]){
 add('öyrən',az+' dilini','been learning '+en,false,'person',['been studying '+en]);
}
for(const [az,en] of [['avtobusu','the bus'],['qatarı','the train'],['taksini','the taxi'],['cavabı','the answer']])
 add('gözlə',az,'been waiting for '+en);
for(const [en,acc,abl] of [['me','məni','məndən'],['you','səni','səndən'],['you','sizi','sizdən'],
 ['us','bizi','bizdən'],['them','onları','onlardan'],['them','onu','ondan']]){
 const aliases=acc==='onu'?['him','her']:[];
 for(const [stem,prefix,verb,neg] of [['gözlə',acc,'been waiting for',false],['tanı',acc,'known',false],
  ['gör',acc,'seen',true],['al',abl+' xəbər','heard from',true]])
  add(stem,prefix,verb+' '+en,neg,'person',aliases.map(a=>verb+' '+a));
}
add('tanı','bir-birimizi','known each other',false,'group');
add('gör','bir-birimizi','seen each other',true,'group');
add('görüş','','seen each other',true,'group',['met']);
add('danış','','spoken',true,'person',['talked']);
add('yat','yaxşı','slept well',true,'person',['been sleeping well']);
add('yat','','slept',true);
add('ye','heç nə','eaten anything',true,'perfect');
add('iç','heç nə','drunk anything',true,'perfect');
add('yağ','qar','been snowing',false,'weather');
add('yağ','yağış','been raining',false,'weather');
function complement(row,p){
 return row.prefix==='bir-birimizi'?['bir-birimizi','bir-birinizi','bir-birini'][p-3]:row.prefix;
}
function form(row,p,tense){
 if(row.kind==='state'){
  const {A,I,Q}=verbs.harmony(row.stem),bridge=/[aıouəeiöü]$/u.test(row.stem)?'y':'';
  return row.stem+[bridge+A+'m','s'+A+'n','d'+I+'r',bridge+I+Q,'s'+I+'n'+I+'z','d'+I+'rl'+A+'r'][p];
 }
 const stem=row.stem,vowelStem=({et:'ed',ye:'yey'})[stem];
 return verbs.make({stem,vowelStem},tense,p,row.negative);
}
function valid(row,p){
 return row.kind==='weather'?p===2:row.kind!=='group'||p>=3;
}

function fromEnglish(s,end){
 const q=questions.find(([en])=>s.startsWith(en+' '));
 const text=(q?s.slice(q[0].length+1):s).replace(/['’]ve /u,' have ').replace(/['’]s /u,' has ')
  .replace(/n['’]t /u,' not ');
 const m=q?/^(have|has) (i|we|you|they|he|she|it) (.+)$/u.exec(text):
  /^(i|we|you|they|he|she|it) (have|has) (not )?(.+)$/u.exec(text);
 if(!m||!q&&end==='?')return;
 const who=m[q?2:1],negative=!q&&!!m[3],action=m[q?3:4];
 if((m[q?1:2]==='has')!==(subjects[who]===2))return;
 for(const row of actions){
  const p=row.kind==='group'&&who==='you'?4:subjects[who];
  if(!valid(row,p)||row.negative!==negative||(row.kind==='weather')!==(who==='it'))continue;
  const key=[row.en,...row.aliases].map(t=>t.toLowerCase()).find(k=>q?action===k:action.startsWith(k+' '));
  if(!key)continue;
  const when=span(q?q[0]:action.slice(key.length+1),'en',negative);
  if(!when||!!q!==!!when.question)continue;
  const finite=form(row,p,row.kind==='perfect'?'perfect':'present');
  const az=join(p===2&&who!=='it'?'o,':'',when.az,complement(row,p),finite);
  return initial(az,'az')+(q?'?':end);
 }
}

let endings;
function azEndings(){
 if(endings)return endings;
 endings=new Map();
 for(const row of actions)for(let p=0;p<6;p++){
  if(!valid(row,p))continue;
  for(const tense of row.negative?['present','perfect']:['present']){
   const verb=form(row,p,tense),key=azKey(verb);
   if(!endings.has(key))endings.set(key,[]);
   endings.get(key).push({row,p,verb});
  }
 }
 return endings;
}
function fromAz(s,end){
 // Folding an unaccented keyboard spelling is useful, but an explicit
 // ş in şəhərdən (from the city) rules out səhərdən (since morning).
 if(/(?:^| )(?:ş|sh|w)[əe]h[əe]rd[əe]n(?: |$)/u.test(s))return;
 const words=azKey(s).split(' ');
 const choices=azEndings().get(words.pop());
 if(!choices)return;
 const isSubject=(word,i)=>azPeople.some(x=>azKey(x)===word.replace(/,$/u,''))&&
  !(word==='o'&&words[i+1]==='vaxtdan');
 const index=words.findIndex(isSubject);
 const comma=index>=0&&words[index].endsWith(',')?',':'';
 const explicit=index<0?-1:azPeople.findIndex(x=>azKey(x)===words[index].replace(/,$/u,''));
 if(index>=0)words.splice(index,1);
 for(const {row,p,verb} of choices){
  if(explicit>=0&&(p!==explicit||row.kind==='weather'))continue;
  const object=complement(row,p),prefix=azKey(object);
  const body=words.join(' ');
  const first=prefix&&body.startsWith(prefix+' ');
  if(prefix&&!first&&!body.endsWith(' '+prefix))continue;
  const raw=first?body.slice(prefix.length+1):prefix?body.slice(0,-prefix.length-1):body;
  if(index>0&&index!==raw.split(' ').length&&index!==words.length)continue;
  const marker=raw.match(/ ki,?$/u)?.[0]||'';
  const interval=raw.slice(0,raw.length-marker.length);
  const when=span(interval,'az',row.negative);
  if(!when||!when.question&&end==='?')continue;
  // Negation belongs to the predicate even in an inverted question.
  const weather=row.kind==='weather',who=weather?'it':enPeople[p];
  const en=when.question?join(when.en,weather?'has':'have',who,row.negative&&'not',row.en)+'?':
   join(who,weather?'has':row.negative?"haven't":'have',row.en,when.en)+end;
  // Keep spoken -dı/-di in spelling suggestions, as the chat editor
  // does elsewhere. It is the translation that uses the expanded form.
  const spoken=shortUnits.has(interval.split(' ').at(-1));
  const time=spoken?when.az.slice(0,-1):when.az;
  const corrected=join(first&&object,time+marker,!first&&object,verb).split(' ');
  if(explicit>=0)corrected.splice(index,0,azPeople[p]+comma);
  return {az:initial(corrected.join(' '),'az')+end,en:initial(en,'en')};
 }
}
export function ongoing(text,source){
 if(text.length>150||/[\n\r;:"“”]/u.test(text))return;
 const end=text.match(/[.!?]$/u)?.[0]||'';
 const s=text.slice(0,text.length-end.length).trim().replace(/[ \t]+/gu,' ').toLocaleLowerCase(source);
 if(source==='en'){
  if(!/\b(?:have|has|how|since|haven|hasn)\b|['’](?:ve|s) /u.test(s))return;
  const az=fromEnglish(s,end);
  if(az)return {en:text,az,completeClause:true};
 }else if(/(?:dir?|dur?|dan|den|beri),? /u.test(azKey(s))){
  const match=fromAz(s,end);
  if(match)return {...match,completeClause:true};
 }
}
