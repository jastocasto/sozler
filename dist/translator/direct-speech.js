// Keep the speaker outside the quoted clause. The two can have different
// people, tenses and addressees, even when the quote is only one word.
import {initial,lower,nominal,personalNames,verbs} from './transfer-lexicon.js?v=822326fba0f30bad';

const subjects=[
 ['I','mən',0],['you','sən',1],['he','o',2],['she','o',2],['we','biz',3],
 ['you','siz',4],['they','onlar',5]
];
const people=[
 ['the teacher','müəllim'],['the doctor','həkim'],['the driver','sürücü'],
 ['the child','uşaq'],['the man','kişi'],['the woman','qadın'],['the coach','məşqçi'],
 ['my mother','anam'],['my father','atam'],['my brother','qardaşım'],['my sister','bacım'],
 ['my friend','dostum'],['my son','oğlum'],['my daughter','qızım']
];
const listeners=[
 ['me','mənə','məndən'],['you','sənə','səndən'],['you','sizə','sizdən'],
 ['us','bizə','bizdən'],['them','onlara','onlardan'],['them','ona','ondan'],
 ['him','ona','ondan'],['her','ona','ondan']
];
// English verb, Azerbaijani stem, recipient syntax. Reuse the study grammar
// for subject agreement, including an implicit subject in "soruşdum".
const speechVerbs=[
 ['said','de','to'],['told','de','object'],['asked','soruş','object'],
 ['replied','cavab ver','to'],['answered','cavab ver','object'],
 ['wrote','yaz','to'],['whispered','pıçılda','to'],['shouted','qışqır','to'],
 ['added','əlavə et',''],['explained','izah et','to']
];
function past(stem,p){
 const i=stem.lastIndexOf(' ')+1;
 return stem.slice(0,i)+verbs.make({stem:stem.slice(i)},'past',p,false);
}
const forms=new Map();
for(const [verb,stem,mode] of speechVerbs){
 for(let p=0;p<6;p++){
  const form=past(stem,p);
  if(!forms.has(form))forms.set(form,{verb,mode,p});
 }
}

function named(word){
 return /^\p{Lu}\p{Ll}{1,24}$/u.test(word)&&personalNames.has(lower(word,'az'));
}
function fullName(text){
 const [first,last,extra]=text.split(' ');
 return !extra&&last&&named(first)&&/^\p{Lu}\p{Ll}+(?:ov|ova|yev|yeva|zadə|oğlu|qızı)$/u.test(last);
}
function person(word,source){
 const s=lower(word,source);
 const pair=people.find(row=>row[source==='az'?1:0]===s);
 return pair|| (named(word)?[word,word]:null);
}
function recipientForm(name,ask){
 const row=nominal.declension(name,name==='uşaq'?'soft':undefined)[0].rows.find(item=>item.id===(ask?'abl':'dat'));
 return /^\p{Lu}/u.test(name)?initial(row.singular,'az'):row.singular;
}
function fromEnglish(text,inverted){
 const match=/^(?:(.+?) )?(said|told|asked|replied|answered|wrote|whispered|shouted|added|explained)(?: (.+))?$/iu.exec(text);
 if(!match)return;
 const verb=lower(match[2],'en');
 const [,stem,mode]=speechVerbs.find(row=>row[0]===verb);
 let who=match[1],to=match[3];
 if(!who&&inverted){who=to;to='';}
 if(!who||(!to&&verb==='told'))return;
 const subject=subjects.find(row=>lower(row[0],'en')===lower(who,'en'))||person(who,'en')||
  (fullName(who)?[who,who]:null);
 if(!subject)return;
 const [,speaker,p=2]=subject;
 let listener='';
 if(to){
  if(!mode||(mode==='to')!==/^to /iu.test(to))return;
  const word=to.replace(/^to /iu,'');
  const obj=listeners.find(row=>row[0]===lower(word,'en'));
  const ask=verb==='asked';
  if(obj)listener=obj[ask?2:1];
  else{
   const target=person(word,'en');
   if(!target)return;
   listener=recipientForm(target[1],ask);
  }
 }
 return initial([speaker,listener,past(stem,p)].filter(Boolean).join(' '),'az')+': ';
}

function fromAzerbaijani(text,inverted){
 const words=text.split(' ');
 const find=(i,j)=>forms.get(lower(words.slice(i,j).join(' '),'az'));
 let count=find(-2)?2:1,form=find(-count);
 if(form)words.splice(-count);
 else if(inverted){
  count=find(0,2)?2:1;form=find(0,count);
  if(form)words.splice(0,count);
 }
 if(!form||words.length>3)return;
 const {p,verb,mode}=form;
 // "O" does not specify a gender. Do not invent one in English.
 let speaker=['I','you','they','we','you','they'][p];
 if(p===2&&words.length>=2&&fullName(words.slice(0,2).join(' '))){
  speaker=words.splice(0,2).join(' ');
 }else if(words.length){
  const who=lower(words[0],'az');
  const explicit=subjects.find(row=>row[1]===who);
  if(explicit){
   if(explicit[2]!==p&&!(who==='onlar'&&p===2))return;
   words.shift();
  }else if(p===2&&person(words[0],'az')&&!listeners.some(row=>row.slice(1).includes(who))){
   speaker=person(words.shift(),'az')[0];
  }
 }
 if(words.length>1||(!mode&&words.length))return;
 let listener='';
 if(words.length){
  const word=words[0],key=lower(word,'az'),ask=verb==='asked';
  listener=listeners.find(row=>row[ask?2:1]===key)?.[0]||
   people.find(row=>recipientForm(row[1],ask)===key)?.[0];
  if(!listener){
   // A name ending with a vowel can take a buffer y. Require a unique
   // dictionary name that generates exactly the observed case.
   const names=[1,2,3].map(n=>word.slice(0,-n)).filter(s=>named(s)&&recipientForm(s,ask)===word);
   if(names.length!==1)return;
   listener=names[0];
  }
 }
 const action=listener&&verb==='said'?'told':verb;
 const link=listener&&mode==='to'&&action!=='told'?'to':'';
 return initial([speaker,action,link,listener].filter(Boolean).join(' '),'en')+', ';
}

const pairs={'“':'”','«':'»','"':'"'};
export function directSpeech(text,source){
 // Only a complete, balanced quotation with one fully understood reporting
 // clause. Leave titles, embedded fragments and interrupted speech intact.
 if(!/["“«]/u.test(text)||/[\r\n]/u.test(text))return;
 const m=/^([^"“”«»]*)(["“«])([^"“”«»]+)(["”»])([^"“”«»]*)$/u.exec(text.trim());
 if(!m||pairs[m[2]]!==m[4]||!/[\p{L}]/u.test(m[3]))return;
 const before=m[1].trim(),after=m[5].trim();
 if(before&&(!/[:,]$/u.test(before)||!/^\.?$/u.test(after)))return;
 const tag=(before?before.slice(0,-1):after.replace(/^[, ]*[-–—]?\s*/u,'').replace(/\.$/u,''))
  .trim().replace(/[ \t]+/gu,' ');
 if(!tag||tag.length>90||!/^[\p{L} ]+$/u.test(tag))return;
 const prefix=source==='en'?fromEnglish(tag,!before):
  fromAzerbaijani(before?tag:tag.replace(/^deyə /iu,''),!before);
 if(!prefix)return;
 const body=m[3].trim().replace(/,$/u,'.');
 const end=body.match(/[.!?…]+$/u)?.[0]||'.';
 return {body,render(answer){
  const content=answer.trim().replace(/[.!?…]+$/u,'');
  return prefix+'“'+content+end+'”';
 }};
}

// Several speakers can share a paragraph. A period inside a quotation
// never ends a turn. Require every piece to pass the same attribution
// checks as an isolated quote, including text after the closing mark.
export function speechTurns(line,source){
 if(!/["”»].+["“«]/u.test(line)||/[\r\n]/u.test(line))return [line];
 const quotes=[...line.matchAll(/["“«][^"“”«»]+["”»]/gu)];
 if(quotes.length<2||quotes.length>12)return [line];
 const turns=[];
 let start=0;
 for(const [i,quote] of quotes.entries()){
  let end=line.length;
  if(i<quotes.length-1){
   end=quote.index+quote[0].length;
   if(line.slice(start,quote.index).trim()){
    if(line[end]==='.')end++;
    else if(!/[.!?…]["”»]$/u.test(quote[0]))return [line];
   }else{
    const stop=line.indexOf('.',end);
    if(stop<0||stop>=quotes[i+1].index)return [line];
    end=stop+1;
   }
   if(!/[ \t]/u.test(line[end]))return [line];
  }
  const turn=line.slice(start,end);
  if(!directSpeech(turn,source))return [line];
  turns.push(turn);
  start=end;
 }
 return turns;
}
