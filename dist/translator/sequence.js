// In a chain like “sənədi oxuyub imzaladım” the last verb supplies
// the person and tense. An English object may need to appear twice.
// Parse complete actions before carrying anything across a boundary.
import {azPerson,englishPerson,people} from './participants.js?v=136c3fa9784d064c';
import {actions} from './requests.js?v=3970cdf563a92e71';
import {objects,actions as transitive} from './relative-readings.js?v=cb9c3895f13e2bb4';
import {forms} from './concessions.js?v=6c4227c7f976bea2';
import {times,pastTime} from './completed.js?v=74dcd07bf97722b8';
import {english,initial,nounForm} from './transfer-lexicon.js?v=3198bdf977e6defc';
const {azKey}=globalThis.SozReadingMatches;
const join=(...items)=>items.filter(Boolean).join(' ');
const canonical=s=>s.toLowerCase().replaceAll('’',"'");
const extra=[
 ['yat','','go to bed','went to bed'],['ye','yemək','eat','ate'],['oyan','','wake up','woke up'],
 ['dur','','get up','got up'],['qalx','ayağa','stand up','stood up'],['otur','','sit down','sat down'],
 ['gül','','laugh'],['gülümsə','','smile'],['gir','içəri','go inside','went inside'],
 ['çıx','çölə','go outside','went outside'],['düş','','get out','got out','vehicle'],
 ['qayıt','evə','go back home','went back home'],['danış','','talk'],
 ['bitir','dərsi','finish the lesson'],['istə','kömək','ask for help'],
 ['istə','üzr','apologize'],['bax','','have a look','had a look'],
 ['bax','üzümə','look at my face'],['gör','dostumu','see my friend','saw my friend'],['ver','xəbər','let @ know','let @ know'],
 ['danış','hər şeyi','tell @ everything','told @ everything']
];
const sharedVerbs=new Map([...transitive,['ver','give'],['götür','take'],['bağla','close']]);
const recipients=new Set(['göndər','ver','qaytar','gətir','göstər']);
const tangible=new Set(['book','key','ticket','gift','phone','bag','pen','door','window','car']);
const surfaces=new Set(['window','door','car','phone']);
const stems=new Map(),englishForms=new Map(),endings=new Map();
const declinable=new Map();
function add(stem,object,base,past,needs=''){
 const row={stem,object,base,past:past||english.principal(base).past,needs};
 const key=azKey(object);
 if(!stems.has(stem))stems.set(stem,new Map());
 const table=stems.get(stem);
 if(!table.has(key))table.set(key,row);
 for(const [form,text] of [['base',row.base],['past',row.past]]){
  const id=form+' '+canonical(text);
  if(/^(?:ona|onu|onunla)(?: |$)/u.test(object)){
   // The English display is gender neutral. When the English input
   // specifies one person, keep a singular object in Azerbaijani.
   englishForms.set(id.replace(/\bthem\b/u,'him'),row);
   englishForms.set(id.replace(/\bthem\b/u,'her'),row);
  }else if(!englishForms.has(id))englishForms.set(id,row);
 }
}
function realize(stem,kind,p){
 if(kind==='can')return forms(stem,'converb_a',p)+' '+forms('bil','aorist',p);
 return forms(stem,kind,p);
}
function build(){
 for(const [stem,obj,base,past,needs] of extra)add(stem,obj,base,past,base.includes('@')?'listener':needs);
 // The two tables together include both "me" and "you". Agreement
 // with the actual actor is checked after parsing the final verb.
 for(const p of [0,1])for(const table of actions(p).az.values())for(const a of table.values()){
  if(a.verb.startsWith('be ')||a.verb==='forget')continue;
  add(a.stem,a.object,a.verb,a.past);
 }
 // Bare getmək before another verb means "go and ...". At the end
 // of a sequence (e.g. ayağa qalxıb getdi) it commonly means "leave".
 add('get','','leave','left');
 add('apar','evə','take it home','took it home','thing');
 add('gətir','evə','bring it home','brought it home','thing');
 add('çək','şəkil','take a photo','took a photo');
 add('çək','şəkil','take a picture','took a picture');
 for(const [noun,en,shape] of [...objects,['müqavilə','contract'],['ərizə','application'],
  ['forma','form'],['mətn','text'],['siyahı','list'],['pəncərə','window'],['qapı','door']]){
  for(const number of ['singular','plural']){
   const plural=number==='plural';
   declinable.set(nounForm([noun,null,null,shape],0,number,'acc'),{en,plural});
  }
 }
 for(const [stem,verb] of sharedVerbs){
  for(const [object,{en,plural}] of declinable){
   if(stem==='saxla'&&en==='car')continue;
   const what=' the '+en+(plural?'s':'');
   if(stem==='götür'&&en==='photo')add('çək',object,'take'+what,'took'+what);
   if(stem==='saxla'&&tangible.has(en))add(stem,object,'keep'+what,'kept'+what);
   else if(stem==='sil'&&surfaces.has(en))add(stem,object,'wipe'+what,'wiped'+what);
   else if(stem==='sil'&&tangible.has(en))continue;
   else add(stem,object,verb+what);
   if(stem==='götür')add(stem,object,'pick up'+what,'picked up'+what);
  }
  add(stem,'',verb+' it',null,'thing');
  if(recipients.has(stem))for(const person of people.slice(0,6)){
   add(stem,person.dat,verb+' it to '+person.object,null,'thing');
  }
 }
 add('saxla','','keep it','kept it','thing');
 add('sil','','wipe it','wiped it','thing');
 // Bare and definite objects can both be referred to by the next verb.
 for(const [object,en] of [['şəkil','photo'],['kitab','book'],['bilet','ticket'],['işi','work'],['bu işi','work']]){
  declinable.set(object,{en,plural:false});
 }
 for(const person of people.slice(0,6)){
  const acc=['məni','səni','onu','bizi','sizi','onları'][person.p];
  add('götür',acc,'pick '+person.object+' up','picked '+person.object+' up');
  add('tap',acc,'find '+person.object);
  add('qoşul',person.dat,'join '+person.object);
  add('bax',person.dat,'look at '+person.object);
  add('görüş',['mənimlə','səninlə','onunla','bizimlə','sizinlə','onlarla'][person.p],'meet '+person.object);
 }
 for(const stem of stems.keys()){
  for(const kind of ['past','future','can','imperative','converb_ip','aorist']){
   const persons=kind==='converb_ip'?[0]:kind==='imperative'?[1,3,4]:kind==='aorist'?[1,4]:[0,1,2,3,4,5];
   for(const p of persons){
    const az=realize(stem,kind,p),last=azKey(az.split(' ').at(-1));
    if(!endings.has(last))endings.set(last,[]);
    endings.get(last).push({stem,kind,p,az});
   }
  }
 }
}
function listener(a){
 return a?.base.match(/^call (me|you|them|us)$/u)?.[1];
}
function carry(a,prev){
 if(a?.needs!=='thing')return a;
 const noun=prev?.noun||declinable.get(prev?.object);
 if(!noun)return;
 // "Saxlamaq" can mean stopping a car, retaining an item or saving
 // digital content. Only supply a reading supported by the object.
 if(a.stem==='saxla'&&noun.en==='car')return;
 if(a.stem==='sil'&&tangible.has(noun.en)&&!surfaces.has(noun.en))return;
 return {...a,noun};
}
function accepts(a,prev,p){
 if(!a)return false;
 if(a.needs==='thing'&&!a.noun)return false;
 if(a.needs==='vehicle'&&prev?.base!=='stop the car')return false;
 if(a.needs==='listener'&&!listener(prev))return false;
 // Reflexives and negative scope are separate constructions.
 return !(p===0&&/\bme\b/u.test(a.base)||p===3&&/\bus\b/u.test(a.base)||
  (p===1||p===4)&&/\byou\b/u.test(a.base));
}
function readAction(words,kind,prev){
 const last=azKey(words.at(-1)||'');
 for(const item of endings.get(last)||[]){
  if(kind&&item.kind!==kind||!kind&&item.kind==='converb_ip')continue;
  const size=item.az.split(' ').length;
  if(azKey(words.slice(-size).join(' '))!==azKey(item.az))continue;
  const obj=azKey(words.slice(0,-size).join(' '));
  const action=carry(stems.get(item.stem).get(obj),prev);
  if(action&&accepts(action,prev))return {...item,action};
 }
}
function fromAz(body){
 const words=body.replace(/^([Oo]), /u,'$1 ').split(' ');
 const who=times.some(([az])=>azKey(az)===azKey(words[0]))?null:azPerson(words[0]);
 // A capitalized noun that is also a name ("Şəkil") belongs to
 // the predicate when the entire object and verb sequence fits.
 if(who&&declinable.has(words[0].toLocaleLowerCase('az'))){
  const reading=parseAz(words.slice(),null);
  if(reading)return reading;
 }
 if(who)words.shift();
 return parseAz(words,who);
}
function parseAz(words,who){
 const time=times.find(([az])=>azKey(words.slice(0,az.split(' ').length).join(' '))===azKey(az));
 if(time)words.splice(0,time[0].split(' ').length);
 if(words.length<2||words.length>24)return;
 const chain=[];
 let start=0;
 for(let i=0;i<words.length-1;i++){
  if(!/[ıiuü]b$/iu.test(words[i]))continue;
  const step=readAction(words.slice(start,i+1),'converb_ip',chain.at(-1));
  if(!step)continue;
  chain.push(step.action);start=i+1;
 }
 if(!chain.length||chain.length>3)return;
 const end=readAction(words.slice(start),null,chain.at(-1));
 if(!end||who&&who.p!==end.p)return;
 chain.push(end.action);
 return {chain,time,who:who||people[end.p],explicit:!!who,kind:end.kind};
}
function enAction(text,form,prev){
 const a=englishForms.get(form+' '+text);
 const target=listener(prev);
 if(target&&text.includes(' '+target+' ')){
  const shared=englishForms.get(form+' '+text.replace(' '+target+' ',' @ '));
  if(shared?.needs==='listener')return shared;
 }
 // Only resolve "them" to an earlier object if that object is plural.
 // A different listener ("send it to them") keeps its own pronoun.
 if(!a&&/\bthem\b/u.test(text)){
  const plural=carry(englishForms.get(form+' '+text.replace(/\bthem\b/u,'it')),prev);
  if(plural?.needs==='thing'&&plural.noun.plural)return plural;
  return;
 }
 const action=carry(a,prev);
 if(!action?.noun?.plural)return action;
}
function fromEn(body,question){
 const words=canonical(body.replaceAll('İ','i')).replace(/^(i|you|she|he|we|they)'ll /u,'$1 will ').split(' ');
 const time=times.find(([,en])=>words.slice(-en.split(' ').length).join(' ')===en);
 if(time)words.splice(-time[1].split(' ').length);
 const leading=/^(can|will|did)$/u.test(words[0])&&words.shift();
 if(!leading&&question)return;
 let who=englishPerson(words.slice(0,['my','the'].includes(words[0])?2:1).join(' '),body,true);
 let kind=({can:'can',will:'future',did:'past'})[leading];
 if(who){
  words.splice(0,who.subject.split(' ').length);
  if(!kind&&['can','will'].includes(words[0]))kind=words.shift()==='can'?'can':'future';
  if(!kind)kind='past';
 }else{
  if(kind)return;
  kind='imperative';
  if(words[0]==="let's"){words.shift();who=people[3];}
  else who=people[1];
 }
 const chunks=words.join(' ').split(/,? and /u);
 if(chunks.length!==2)return;
 const pieces=[...chunks[0].split(', '),chunks[1]];
 if(pieces.length>4)return;
 const form=kind==='past'&&!leading?'past':'base',chain=[];
 for(const chunk of pieces){
  const action=enAction(chunk,form,chain.at(-1));
  if(!action)return;
  if(action.noun&&action.stem==='sil'&&surfaces.has(action.noun.en)!==action.base.startsWith('wipe '))return;
  if(action.noun&&action.stem==='saxla'&&tangible.has(action.noun.en)!==action.base.startsWith('keep '))return;
  chain.push(action);
 }
 // “I read and write” can be a habit. Require an unambiguous past.
 if(form==='past'&&chain.every(a=>a.base===a.past))return;
 return {who,chain,kind,time,explicit:who!==people[who.p]||who.p===2||who.p===5,ask:!!leading};
}
function render(row,lang,body,end){
 const {who,chain,time,kind,explicit}=row,p=who.p;
 const ask=row.ask||end.includes('?');
 // With a second-person question the aorist can be a request, as in
 // “Gəlib mənə kömək edərsən?” Other readings may be habitual.
 if(kind==='aorist'&&!ask)return;
 if(row.ask&&end&&end!=='?'||kind==='imperative'&&ask||kind==='past'&&time?.[1].startsWith('tomorrow')||
    time&&pastTime(time)&&kind!=='past')return;
 if(chain.some((a,i)=>!accepts(a,chain[i-1],p)))return;
 const acts=chain.map((item,i)=>{
  const form=i+1===chain.length?kind:'converb_ip';
  return join(item.object,realize(item.stem,form,p));
 });
 const subject=explicit?(who.az==='o'?'o,':who.az):'';
 const az=initial(join(subject,time?.[0],...acts),'az');
 const aux=kind==='future'||kind==='aorist'?'will':kind==='can'?'can':kind==='past'&&ask?'did':'';
 const actor=kind==='imperative'?(p===3?"let's":''):who.subject;
 const start=ask?join(aux,actor):aux==='will'&&who===people[p]?actor+"'ll":join(actor,aux);
 const items=chain.map((a,i)=>{
  const done=kind==='past'&&!ask;
  if(a.stem==='get'&&!a.object&&i+1===chain.length)return done?'left':'leave';
  if(a.stem==='götür'&&a.base.startsWith('take the ')&&chain[i+1]?.needs==='thing')
   return (done?'picked up':'pick up')+a.base.slice(4);
  if(a.stem==='saxla'&&tangible.has(a.noun?.en))
   return join(done?'kept':'keep',a.noun.plural?'them':'it');
  if(a.stem==='sil'&&surfaces.has(a.noun?.en))
   return join(done?'wiped':'wipe',a.noun.plural?'them':'it');
  const phrase=done?a.past:a.base;
  if(a.noun?.plural)return phrase.replace(/\bit\b/u,'them');
  return phrase.replace('@',listener(chain[i-1]));
 });
 const last=items.pop();
 const en=initial(join(start,items.join(', '),'and',last,time?.[1]),'en');
 const mark=end||(ask?'?':'');
 return {az:az+mark,en:(lang==='en'?body:en)+mark,completeClause:true};
}
export function sequenceReading(text,lang){
 if(text.length>210||/[\n\r"“”«»;…@#]|[.?!](?!$)/u.test(text))return;
 if(lang==='az'?!/[ıiuü]b /iu.test(text):!/ and /iu.test(text))return;
 const end=text.match(/[.?!]$/u)?.[0]||'';
 const body=text.slice(0,text.length-end.length).replace(/[ \t]+/gu,' ');
 if(!stems.size)build();
 const row=lang==='az'?fromAz(body):fromEn(body,end==='?');
 if(row)return render(row,lang,body,end);
}
