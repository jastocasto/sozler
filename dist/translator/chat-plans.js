// Permission questions, suggestions and pending actions share an action
// inventory, but the subject and the position of the negative differ.
// Require the whole predicate, including its complements, in either language.
import {actions} from './requests.js?v=e3209c20cefb047f';
import {forms} from './concessions.js?v=6c4227c7f976bea2';
import {people} from './participants.js?v=dd800adc464fede5';
import {english,initial} from './transfer-lexicon.js?v=3198bdf977e6defc';

const {azKey}=globalThis.SozReadingMatches;
const join=(...items)=>items.filter(Boolean).join(' ');
const periods=[
 ['sabah səhər','tomorrow morning'],['sabah axşam','tomorrow evening'],
 ['bu gün','today'],['bu axşam','tonight'],['sabah','tomorrow'],
 ['indi','now'],['bir azdan','in a bit'],['sonra','later'],['gələn həftə','next week']
];
const intervals=[
 ['işdən sonra','after work'],['dərsdən sonra','after class'],
 ['məktəbdən sonra','after school'],['məşqdən sonra','after practice'],
 ['oyundan sonra','after the game'],['iclasdan sonra','after the meeting'],
 ['nahardan sonra','after lunch'],['işdən əvvəl','before work'],
 ['dərsdən əvvəl','before class'],['məşqdən əvvəl','before practice']
];
const extra=[
 ['görüş','','meet'],['gəl','birlikdə','come together'],['get','birlikdə','go together'],
 ['soruş','bir şey','ask you something'],['ver','bir sual','ask a question'],
 ['çat','','arrive'],['çat','evə','get home'],['çat','işə','get to work'],
 ['çat','ora','get there'],['çıx','evdən','leave home'],['çıx','işdən','leave work'],
 ['et','sifariş','order'],['et','məşq','practice'],['başla','','start'],
 ['bitir','','finish'],['danış','bir az','talk for a bit'],['gəl','bura','come here']
];
const cache=new Map();
function choices(p){
 if(cache.has(p))return cache.get(p);
 const az=new Map(),en=new Map(),perfect=new Map();
 function add({stem,object,verb}){
  const row={stem,object,verb};
  const key=azKey(object);
  if(!az.has(key))az.set(key,new Map());
  if(!az.get(key).has(stem))az.get(key).set(stem,row);
  if(!en.has(verb))en.set(verb,row);
  const past=english.principal(verb)?.participle;
  if(past&&!perfect.has(past))perfect.set(past,row);
 }
 for(const [stem,object,verb] of extra)add({stem,object,verb});
 for(const actor of people.slice(0,6)){
  if(actor.p%3===p%3)continue;
  add({stem:'soruş',object:actor.abl+' bir şey',verb:'ask '+actor.object+' something'});
  add({stem:'yaz',object:actor.dat+' mesaj',verb:'text '+actor.object});
 }
 for(const group of actions(p).az.values())for(const row of group.values())add(row);
 const result={az,en,perfect};
 cache.set(p,result);
 return result;
}
function finish(az,en,end,ask){
 if(ask&&end&&!end.includes('?'))return;
 const mark=end||(ask?'?':'');
 return {az:initial(az,'az')+mark,en:initial(en,'en')+mark,completeClause:true};
}
function timeSlots(body,lang){
 const take=rows=>rows.find(([az,en])=>{
  if(lang==='az'){
   if(!body.startsWith(azKey(az)+' '))return false;
   body=body.slice(az.length+1);
  }else{
   if(!body.endsWith(' '+en))return false;
   body=body.slice(0,-en.length-1);
  }
  return true;
 });
 const time=take(periods),interval=take(intervals);
 return {body,az:join(time?.[0],interval?.[0]),en:join(interval?.[1],time?.[1])};
}
function plan(body,end){
 const lead=/^(olar(?: ki)?|gelin|gel|mence|deyirsen|deyirsiniz),? /u.exec(body);
 const permit=lead?.[1].startsWith('olar'),ask=end.includes('?');
 if(!lead&&!ask)return;
 const rest=lead?body.slice(lead[0].length):body;
 const actor=permit&&people.slice(0,4).find(a=>rest.startsWith(azKey(a.az)+' '));
 const time=timeSlots(actor?rest.slice(actor.az.length+1):rest,'az');
 const words=time.body.split(' '),verb=words.pop(),object=words.join(' ');
 if(!verb||!/(?:[ae][kq]|[iu]m)$/u.test(verb))return;
 const results=[];
 for(const p of permit?[0,3]:[3]){
  if(actor&&actor.p!==p)continue;
  for(const event of choices(p).az.get(object)?.values()||[]){
   for(const negative of [false,true]){
    const form=forms(event.stem,'imperative',p,negative);
    if(azKey(form)!==verb)continue;
    const subject=p===0?'I':'we';
    const say=lead?.[1].startsWith('deyir'),opinion=lead?.[1]==='mence';
    const intro=permit?'can '+subject:say?'are you saying we':opinion?'I think we':
     ask?'shall we':"let's";
    const mood=opinion||say?(negative?"shouldn't":'should'):negative?'not':'';
    const phrase=join(intro,mood,event.verb,time.en);
    const start=({mence:'məncə',gel:'gəl',gelin:'gəlin',deyirsen:'deyirsən',deyirsiniz:'deyirsiniz'})[lead?.[1]]||lead?.[1];
    const az=join(start&&(start+(lead[0].includes(',')?',':'')),actor?.az,time.az,event.object,form);
    results.push(finish(az,phrase,end,ask||permit||say));
   }
  }
 }
 if(results.length===1)return results[0];
}

function pending(body,end){
 const words=body.split(' ');
 const subject=people.slice(0,6).find(a=>azKey(a.az)===words[0]);
 if(subject)words.shift();
 if(words.shift()!=='hele')return;
 const again=words[0]==='de'&&words.shift();
 const verb=words.pop(),object=words.join(' ');
 if(!verb)return;
 for(const p of subject?[subject.p]:[0,1,3,4]){
  if(p===2||p===5)continue;
  for(const event of choices(p).az.get(object)?.values()||[]){
   const form=forms(event.stem,'perfect',p,true);
   if(azKey(form)!==verb)continue;
   const who=people[p].subject,ask=end.includes('?');
   const phrase=join(ask&&"haven't",who,again&&'still',!ask&&"haven't",
    english.principal(event.verb).participle,!again&&'yet');
   return finish(join(subject?.az,'hələ',again&&'də',event.object,form),phrase,end,ask);
  }
 }
}

function fromEnglish(body,end){
 const key=body.toLowerCase().replaceAll('’',"'");
 const still=/^(i|we|you) still (?:haven't|have not) (.+)$/u.exec(key);
 if(still){
  const p=({i:0,we:3,you:1})[still[1]],event=choices(p).perfect.get(still[2]);
  if(event)return finish(join('hələ də',event.object,forms(event.stem,'perfect',p,true)),body,end,false);
  return;
 }
 const waiting=/^(?:(i|we|you) (?:haven't|have not)|haven't (i|we|you)) (.+) yet$/u.exec(key);
 if(waiting){
  const p=({i:0,we:3,you:1})[waiting[1]||waiting[2]];
  const event=choices(p).perfect.get(waiting[3]);
  if(event)return finish(join('hələ',event.object,forms(event.stem,'perfect',p,true)),body,end,!!waiting[2]);
  return;
 }
 const advice=/^(i think we should|i don't think we should|are you saying we should)(n't| not)? (.+)$/u.exec(key);
 if(advice&&!key.startsWith("i don't think we shouldn't")&&!key.startsWith("i don't think we should not")){
  const time=timeSlots(advice[3],'en'),event=choices(3).en.get(time.body);
  const asking=key.startsWith('are');
  if(event)return finish(join(asking?'deyirsən':'məncə,',time.az,event.object,
   forms(event.stem,'imperative',3,!!advice[2]||key.startsWith("i don't"))),body,end,asking);
  return;
 }
 const m=/^(let's|shall we|may i|may we|can i|can we) (not )?(.+)$/u.exec(key);
 if(!m)return;
 const time=timeSlots(m[3],'en');
 const p=m[1].endsWith(' i')?0:3;
 const event=choices(p).en.get(time.body);
 if(!event)return;
 const suggest=m[1]==="let's",permit=!suggest&&m[1]!=='shall we';
 // "Can I swim?" may ask about ability. Only use olar with clear
 // permission requests. Leave other readings to the modal translator.
 if(m[1].startsWith('can ')&&!/^(?:ask |come in|use |sit |open |close |borrow )/u.test(event.verb))return;
 return finish(join(permit?'olar':suggest?'gəl':'',time.az,event.object,
  forms(event.stem,'imperative',p,!!m[2])),body,end,!suggest);
}

// A comma and a complete motion clause distinguish a request to wait
// from a stray noun (gözlüyün). Never infer an actor from a name or a
// mismatched ending. Movement is toward the listener in these replies.
function waitRequest(key,end){
 const object=/^(meni|bizi) (gozle|gozleyin|gozluyun)$/u.exec(key);
 if(object&&!end.includes('?')){
  const me=object[1]==='meni';
  return finish(join(me?'məni':'bizi',object[2]==='gozle'?'gözlə':'gözləyin'),
   me?'wait for me':'wait for us',end,false);
 }
 const m=/^(gozle|gozleyin|gozluyun), *(?:(men|biz) (de )?)?(gelirem|gelirik|catiram|catiriq)$/u.exec(key);
 if(!m||end.includes('?'))return;
 const one=m[4].endsWith('m');
 if(m[2]&&one!==(m[2]==='men'))return;
 const pronoun=one?'mən':'biz',arriving=m[4].startsWith('cat');
 const verb=arriving?(one?'çatıram':'çatırıq'):(one?'gəlirəm':'gəlirik');
 const az=join(m[1]==='gozle'?'gözlə,':'gözləyin,',m[2]&&pronoun,m[3]&&'də',verb);
 const en=join('wait,',one?"I'm":"we're",arriving?'almost there':'coming',m[3]&&'too');
 return finish(az,en,end,false);
}

export function chatPlan(body,lang,end){
 if(!body||body.length>110||!/^[\p{L} '’,-]+$/u.test(body))return;
 if(lang==='en')return fromEnglish(body,end);
 const key=azKey(body);
 if(/^(?:(?:meni|bizi) )?gozl/u.test(key))return waitRequest(key,end);
 if(/^(?:(?:men|sen|biz|siz) )?hele /u.test(key)){
  const split=body.indexOf(', ');
  if(split===-1)return pending(key,end);
  // A status update followed by a complete promise. Parse each actor
  // separately. Do not split arbitrary sentences on a comma.
  const state=pending(azKey(body.slice(0,split)),'');
  const promise=state&&globalThis.SozEventReadings.read(body.slice(split+2)+end,'az');
  if(promise){
   const lower=s=>s[0].toLocaleLowerCase('az')+s.slice(1);
   return {az:state.az+', '+lower(promise.az),en:state.en+'. '+promise.en,completeClause:true};
  }
  return;
 }
 return plan(key,end);
}
