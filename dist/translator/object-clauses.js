// A shared object separates the two actions in "mənə verdiyin kitabı
// ona qaytardım". Attach each dative to its own verb before translating.
import {azPerson,englishPerson,people} from './participants.js?v=02e4d7a71b418437';
import {objects,actions,received} from './relative-readings.js?v=0cf8cc1bdfe44e4d';
import {times,pastTime} from './completed.js?v=690798efc00f707d';
import {initial,english,nounForm,verbs} from './transfer-lexicon.js?v=3198bdf977e6defc';
const {azKey}=globalThis.SozReadingMatches;
const join=(...terms)=>terms.filter(Boolean).join(' ');
const earlier=times.filter(pastTime);
const takesPerson=new Set(['send','give','show','bring','return','sell']);
const finite=new Map(),relative=new Map(),items=new Map(),byName=new Map();
const plain=new Map(),past=new Map();
let built=false;
function build(){
 for(const [az,en,shape] of objects){
  for(const number of ['singular','plural']){
   const row={az:nounForm([az,null,null,shape],0,number,'acc'),en:en+(number==='plural'?'s':'')};
   items.set(azKey(row.az),row);
   byName.set(row.en,row);
  }
 }
 for(const [stem,verb] of [...actions,['ver','give'],['gör','see']]){
  const event={stem,verb,past:english.principal(verb).past};
  plain.set(verb,event);
  past.set(event.past,event);
  for(let p=0;p<6;p++){
   const part=make(event,p,'possessive_past');
   relative.set(azKey(part),{event,p,form:part});
   for(const kind of ['past','negative','unable','failed']){
    const form=make(event,p,kind);
    finite.set(azKey(form),{event,p,form,kind});
   }
   if(p===1||p===4){
    const form=make(event,p,'request');
    for(const ending of [form,form+'mi'])finite.set(azKey(ending),{event,p,form:ending,kind:'request'});
   }
  }
 }
 built=true;
}
function make({stem},p,kind){
 const profile={stem,vowelStem:stem==='unut'?'unud':undefined};
 if(kind==='possessive_past')return verbs.make(profile,kind,p,false);
 if(kind==='request')return verbs.make(profile,'converb_a',p,false)+' '+verbs.make({stem:'bil'},'aorist',p,false);
 if(kind==='unable'||kind==='failed')return verbs.make(profile,kind==='unable'?'ability_present':'ability_past',p,true);
 return verbs.make(profile,'past',p,kind==='negative');
}
function eventWord(event,item,base){
 if(event.verb==='buy'&&received.test(item.en))return base?'receive':'received';
 return base?event.verb:event.past;
}
function toEnglish(body,end){
 const words=body.replace(/^([Oo]), /u,'$1 ').split(' ');
 const i=words.findIndex(w=>relative.has(azKey(w)));
 if(i<0||i+2>=words.length)return;
 const inner=relative.get(azKey(words[i])),item=items.get(azKey(words[i+1]));
 if(!item)return;
 const before=words.slice(0,i),after=words.slice(i+2);
 const count=/^bil(?:m[ei]|er)/u.test(azKey(after.at(-1)))?2:1;
 const outer=finite.get(azKey(after.splice(-count).join(' ')));
 if(!outer)return;
 const request=outer.kind==='request';
 if(request&&!end.includes('?')&&!outer.form.endsWith('mi'))return;
 const first=azPerson(before[0]);
 const actor=first||azPerson(after[0]);
 if(actor){
  if(actor.p!==outer.p)return;
  if(first)before.shift();else after.shift();
 }
 const repeat=request&&outer.event.verb==='send'&&['yeniden','tekrar'].includes(azKey(after.at(-1)||''))&&after.pop();
 const by=azPerson(before[0],'gen');
 if(by&&by.p!==inner.p)return;
 if(by)before.shift();
 const time=earlier.find(([az])=>azKey(before.join(' '))===azKey(az)||azKey(before.join(' ')).startsWith(azKey(az)+' '));
 if(time)before.splice(0,time[0].split(' ').length);
 const owner=by||azPerson(before[0],'gen');
 if(owner&&owner.p!==inner.p)return;
 if(owner&&!by)before.shift();
 const listener=azPerson(before[0],'dat'),to=azPerson(after[0],'dat');
 if(listener&&(!takesPerson.has(inner.event.verb)||inner.event.verb==='return'))return;
 if(to&&!takesPerson.has(outer.event.verb))return;
 if(before.length!==Number(!!listener)||after.length!==Number(!!to))return;
 // A final "to X" must attach unambiguously to the main verb.
 if(to&&takesPerson.has(inner.event.verb)&&!listener)return;
 const who=(actor||people[outer.p]).subject,subject=(owner||people[inner.p]).subject;
 const ask=request||end.includes('?');
 const aux=({past:ask?'did':'',negative:"didn't",unable:"can't",failed:"couldn't",request:'could'})[outer.kind];
 const obj=join('the',item.en,subject,eventWord(inner.event,item,false),listener?.object,time?.[1]);
 const en=join(ask?aux:'',who,ask?'':aux,repeat?'resend':eventWord(outer.event,item,!!aux),obj,to&&'to '+to.object);
 const az=join(actor?.az==='o'?'o,':actor?.az,owner?.gen,time?.[0],listener?.dat,inner.form,item.az,to?.dat,
  repeat&&(azKey(repeat)==='tekrar'?'təkrar':'yenidən'),outer.form);
 return {en:initial(en,'en')+(end||(ask?'?':'')),az:initial(az,'az')+end,completeClause:true};
}
function toAz(body,end){
 const text=body.replaceAll('İ','i').toLowerCase().replaceAll('’',"'")
  .replace(/\bdid not\b/gu,"didn't").replace(/\bcannot\b/gu,"can't").replace(/\bcould not\b/gu,"couldn't");
 const match=/^(?:(did|didn't|can't|couldn't|can|could) )?((?:my |the )?\p{L}+) (?:(didn't|can't|couldn't) )?([a-z]+) the ([a-z]+) (?:that |which )?((?:my |the )?\p{L}+) ([a-z]+)(?: (.+))?$/u.exec(text);
 if(!match)return;
 const [,front,a,aux,verb,noun,b,part,tail='']=match;
 if(front&&aux||!front&&end.includes('?'))return;
 const actor=englishPerson(a,body,true),owner=englishPerson(b,body,true),item=byName.get(noun);
 if(!actor||!owner||!item||a!==b&&actor.az===owner.az)return;
 const op=front||aux;
 const request=op==='can'||op==='could';
 if(request&&a!=='you')return;
 if(!op&&verb==='read')return; // present or past
 function event(word,base){
  const receive=word===(base?'receive':'received')&&received.test(noun);
  if(received.test(noun)&&word===(base?'buy':'bought'))return;
  return receive?plain.get('buy'):(base?plain:past).get(word);
 }
 const repeat=request&&verb==='resend';
 const outer=event(repeat?'send':verb,!!op),inner=event(part,false);
 if(!outer||!inner)return;
 const dest=/(?:^| )to ((?:my |the )?\p{L}+)$/u.exec(tail);
 const to=dest&&englishPerson(dest[1],body);
 if(dest&&(!to||!takesPerson.has(outer.verb)))return;
 let rest=dest?tail.slice(0,dest.index):tail;
 const time=earlier.find(([,t])=>rest===t||rest.endsWith(' '+t));
 if(time)rest=rest.slice(0,-time[1].length).trim();
 const listener=rest&&englishPerson(rest,body);
 if(rest&&(!listener||!takesPerson.has(inner.verb)||inner.verb==='return'))return;
 if(to&&takesPerson.has(inner.verb)&&!listener)return;
 // Don't move a single ambiguous date between two past events.
 if(time&&op!=="can't")return;
 const kind=request?'request':({"didn't":'negative',"can't":'unable',"couldn't":'failed'})[op]||'past';
 const subject=request?'':actor.az==='o'?'o,':actor.az;
 const az=join(subject,owner===actor&&request?'':owner.gen,time?.[0],listener?.dat,
  make(inner,owner.p,'possessive_past'),item.az,to?.dat,repeat&&'yenidən',make(outer,actor.p,kind));
 return {az:initial(az,'az')+(end||(front?'?':'')),en:body+end,completeClause:true};
}
export function objectClause(body,lang,end){
 if(/[^\p{L} ,’']/u.test(body))return;
 if(lang==='az'?!/d[iıuü](?:[ğyg]|[qk]l)/iu.test(body):!/ the [a-z]+ /iu.test(body))return;
 if(!built)build();
 return lang==='az'?toEnglish(body,end):toAz(body,end);
}
