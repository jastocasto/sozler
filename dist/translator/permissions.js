// In “Müəllim bizim danışmağımıza icazə verdi”, the teacher grants
// permission but we speak. The inner action agrees with its owner and
// takes the dative. Only the outer predicate carries tense.
import {actions,shortForm,times} from './requests.js?v=e3209c20cefb047f';
import {people,azPerson,englishPerson} from './participants.js?v=dd800adc464fede5';
import {forms} from './concessions.js?v=6c4227c7f976bea2';
import {initial,english,verbs} from './transfer-lexicon.js?v=3198bdf977e6defc';
const {azKey}=globalThis.SozReadingMatches;
const join=(...words)=>words.filter(Boolean).join(' ');
const predicates=[
 ['icazə','ver','allow'],['imkan','ver','allow'],['mane','ol','prevent']
];
const endings=new Map();
function lookup(key){
 if(!endings.size){
  for(const [noun,stem,verb] of predicates){
   for(const tense of ['past','present','future','imperative']){
    for(const p of tense==='imperative'?[1,4]:[0,1,2,3,4,5]){
     for(const negative of [false,true]){
      const az=join(noun,forms(stem,tense,p,negative));
      endings.set(azKey(az),{az,verb,tense,p,negative,word:join(noun,stem==='ol'?'olmaq':'vermək')});
     }
    }
   }
  }
 }
 return endings.get(key);
}
function datives(stem,p){
 const short=shortForm(stem,p,false).slice(0,-1);
 const alternatives=[forms(stem,'owned_inf_dat',p),short+verbs.harmony(short).A];
 return p===2||p===5?alternatives.reverse():alternatives;
}
function distinct(main,inner){
 return main&&inner&&(main.p!==inner.p||main.p===2&&(main.az!==inner.az||main===people[2])||main.p===5&&main.az!==inner.az);
}
function fromAz(body,question){
 const words=body.replace(/^([Oo]), /u,'$1 ').split(' ');
 const outer=lookup(azKey(words.splice(-2).join(' ')));
 if(!outer||!words.length)return;
 const {verb,p,tense,negative,az,word}=outer;
 const command=tense==='imperative';
 const main=azPerson(words[0],'gen')||azPerson(words[0],'dat')?null:azPerson(words[0]);
 if((main&&main.p!==p)||(command&&(main||question)))return;
 if(main)words.shift();
 // “Mənə getməyə icazə verdi” has an explicit dative listener.
 // Don't consume the dative of an embedded verb in “mənə zəng
 // etməsinə icazə verdi”. Only a bare infinitive licenses this path.
 const bare=verb==='allow'&&/m(?:eye|aga)$/u.test(azKey(words.at(-1)||''));
 const role=bare?'dat':'gen';
 const owner=azPerson(words[0],role);
 if(bare&&!owner)return;
 if(owner)words.shift();
 const ending=azKey(words.pop()||'');
 if(!ending)return;
 const key=azKey(words.join(' '));
 const readings=[];
 for(const actor of owner?[owner]:people.slice(0,6)){
  for(const [when,time]of [['',''],...times]){
   const start=azKey(when);
   if(start&&key!==start&&!key.startsWith(start+' '))continue;
   const options=actions(actor.p).az.get(start?key.slice(start.length+1):key);
   if(!options)continue;
   for(const action of options.values()){
    const possible=bare?[forms(action.stem,'inf_dative',actor.p)]:datives(action.stem,actor.p);
    if(!bare&&owner?.p===5)possible.push(...datives(action.stem,2));
    const form=possible.find(x=>azKey(x)===ending);
    if(form)readings.push({actor,action,form,when,time});
   }
  }
 }
 // In isolation -mağına can be either “your” or “their”.
 if(readings.length!==1)return;
 const {actor,action,form,when,time}=readings[0];
 if(!distinct(main||people[p],actor))return;
 const subject=(main||people[p]).subject;
 const aux=tense==='future'?'will':tense==='past'?'did':p===2&&subject!=='they'?'does':'do';
 const head=command?join(negative?'do not':'',verb):
  question?join(aux,subject,negative?'not':'',verb):
  negative||aux==='will'?join(subject,aux,negative?'not':'',verb):
  join(subject,aux==='did'?verb+'ed':aux==='does'?verb+'s':verb);
 const event=verb==='prevent'?'from '+english.principal(action.verb).ing:'to '+action.verb;
 return {en:join(head,actor.object,event,time),az:join(main?.az==='o'?'o,':main?.az,owner?.[role],when,action.object,form,az),word};
}
const gerunds=[];
function fromEn(body,question){
 const key=body.replaceAll('İ','i').toLowerCase().replaceAll('’',"'")
  .replace(/\b(do|does|did)n't\b/u,'$1 not').replace(/\bwon't\b/u,'will not');
 const parts=/^(?:(do|does|did|will) )?(?:((?:(?:my|your|the) )?\p{L}+) )?(?:(do not|does not|did not|will not|will) )?(allow|allows|allowed|let|lets|prevent|prevents|prevented) ((?:(?:my|your|the) )?\p{L}+) (.+)$/u.exec(key);
 if(!parts)return;
 let [,front,subject,aux,verb,who,rest]=parts;
 // “Do not allow …” is a command, unlike “Do you allow …?”.
 if(front==='do'&&subject==='not'&&!aux){front=subject='';aux='do not'}
 const main=englishPerson(subject,body,true),actor=englishPerson(who,body);
 const command=!subject;
 if(!actor||subject&&!main||!distinct(main||people[1],actor))return;
 if(verb==='let'&&!command&&!front&&!aux)return; // Past or present with no tense marker.
 const third=main?.p===2,past=verb.endsWith('ed');
 if(command){
  if(question||front||aux&&aux!=='do not')return;
 }else if(front&&aux||question&&!front)return;
 if(front||aux||command){
  if(past||verb.endsWith('s'))return;
  if(!command&&/^do(?:es)?\b/u.test(front||aux)&&third!==(front||aux).startsWith('does'))return;
 }else if(!past&&third!==verb.endsWith('s'))return;
 const negative=!!aux?.endsWith('not');
 const tense=command?'imperative':past||(front||aux)?.startsWith('did')?'past':
  (front||aux)?.startsWith('will')?'future':'present';
 const block=verb.startsWith('prevent'),letGo=verb.startsWith('let');
 const prefix=block?'from ':letGo?'':'to ';
 if(!rest.startsWith(prefix))return;
 rest=rest.slice(prefix.length);
 const time=times.find(([,en])=>rest.endsWith(' '+en));
 if(time)rest=rest.slice(0,-time[1].length-1);
 const table=actions(actor.p).en;
 if(block&&!gerunds[actor.p]){
  gerunds[actor.p]=new Map([...table].map(([inf,row])=>[english.principal(inf).ing,row]));
 }
 const action=(block?gerunds[actor.p]:table).get(rest);
 if(!action)return;
 const [noun,stem]=predicates[block?2:letGo?1:0];
 const event=datives(action.stem,actor.p===5?2:actor.p)[0];
 const az=join(main?.az==='o'?'o,':main?.az,actor.gen,time?.[0],action.object,event,noun,
  forms(stem,tense,main?.p??1,negative));
 return {az,en:body,word:join(noun,block?'olmaq':'vermək'),question:!!front};
}
export function permissionReading(body,lang,end){
 if(!/^[\p{L} ,’']{6,110}$/u.test(body))return;
 if(lang==='az'?!/ (?:icaz[eə]|imkan|mane) \p{L}+$/iu.test(body):!/\b(?:allow|let|prevent)(?:s|ed)? /iu.test(body))return;
 const result=(lang==='az'?fromAz:fromEn)(body,end.includes('?'));
 if(!result||result.question&&end&&!end.includes('?'))return;
 const mark=end||(result.question?'?':'');
 return {en:initial(result.en,'en')+mark,az:initial(result.az,'az')+mark,word:result.word,completeClause:true};
}
