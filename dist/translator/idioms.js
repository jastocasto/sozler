// Read idioms and slang as plainer wording in the source language before translation.
// An Azerbaijani idiom is found in any tense, person and possessor (başımı itirdim,
// ürəyin yanmasın), and the plain wording takes the same tense, person and possessor.
import * as conjugation from '../conjugation-engine.js?v=0b9fd4e7f72d0b6b';
import {azerbaijaniIdioms,englishIdioms} from './idioms-data.js?v=1513b9080a7e5ae6';

const engine=globalThis.ConjugationEngine||conjugation.default;
const ROWS=engine.rows.map(row=>row.id);
const letter=/[\p{L}\p{M}]/u;
const azLower=s=>s.toLocaleLowerCase('az');

// Spoken future endings (gedəcəm, alacam) read as their written forms.
const SPOKEN=[[/([aə])cam$/u,(m,a)=>a==='a'?'acağam':'əcəyəm'],[/əcəm$/u,()=>'əcəyəm'],
 [/(ır|ir|ur|ür)sız$/u,(m,a)=>a+'sınız'],[/(ır|ir|ur|ür)siz$/u,(m,a)=>a+'siniz'],[/(ır|ir|ur|ür)suz$/u,(m,a)=>a+'sunuz'],[/(ır|ir|ur|ür)süz$/u,(m,a)=>a+'sünüz']];
const written=word=>SPOKEN.reduce((w,[pattern,to])=>w.replace(pattern,to),word);

const FINITE=new Set(['present','past','perfect','future','aorist','past_continuous']);
const INVARIANT=new Set(engine.rows.map(r=>r.id).filter(id=>{try{return engine.make({stem:'gəl',vowelStem:'gəl'},id,0,false)===engine.make({stem:'gəl',vowelStem:'gəl'},id,2,false);}catch{return false;}}));
const formCache=new WeakMap();
function verbForms(profile){
 let forms=formCache.get(profile);
 if(forms)return forms;
 forms=new Map();
 for(const id of ROWS)for(const negative of [false,true])for(let person=0;person<6;person++){
  let form;try{form=engine.make(profile,id,person,negative);}catch{continue;}
  if(form&&!forms.has(form))forms.set(form,{id,person:INVARIANT.has(id)?2:person,negative});
 }
 formCache.set(profile,forms);
 return forms;
}
function readVerb(profile,word){
 const forms=verbForms(profile),lower=azLower(word);
 for(const candidate of [lower,written(lower)]){
  if(forms.has(candidate))return {...forms.get(candidate),question:false};
  const bare=candidate.replace(/m[ıiuü]$/u,'');
  if(bare!==candidate&&forms.has(bare))return {...forms.get(bare),question:true};
  // Sıxılırsa, gəldisə: a finite verb with the conditional particle.
  const plain=candidate.replace(/s[aə]$/u,'');
  if(plain!==candidate&&forms.has(plain)&&FINITE.has(forms.get(plain).id))return {...forms.get(plain),question:false,condition:true};
 }
 return null;
}

const PRONOUNS={acc:['onu','məni','səni','onu','bizi','sizi','onları'],dat:['ona','mənə','sənə','ona','bizə','sizə','onlara'],
 nom:['o','mən','sən','o','biz','siz','onlar']};
const GENITIVE_PRONOUNS={mənim:1,sənin:2,onun:3,bizim:4,sizin:5,onların:6};

function tokenize(text){
 const tokens=[];
 for(const match of text.matchAll(/[\p{L}\p{M}]+(?:-[\p{L}\p{M}]+)*/gu))tokens.push({word:match[0],start:match.index,end:match.index+match[0].length});
 return tokens;
}
// Every owner a word can have: başına is both 'your head' and 'his head'.
function matchOwners(part,word){
 const lower=azLower(word),owners=[];
 if(lower===part.plural||lower===part.alsoPlural)owners.push(6);
 for(const forms of [part.forms,part.also||[]])forms.forEach((form,owner)=>{if(form===lower&&!owners.includes(owner)&&!(owner===0&&forms===part.also))owners.push(owner);});
 return owners;
}

// Subject genitives (onun da üzü güldü, ananın ciyəri yandı) become plain subjects.
const NOMINATIVE={mənim:'mən',sənin:'sən',onun:'o',bizim:'biz',sizin:'siz',onların:'onlar'};
function render(rule,owner,verb,before,between='',{predicate=null,intensifier=''}={}){
 const out=[];let replacedBefore=false;
 const effectiveOwner=owner||3;
 for(const part of rule.plain){
  if(typeof part==='string'){out.push(part);continue;}
  if(part.pron){
   // A genitive possessor before the idiom (Əlinin başına, onun qulağını) becomes the object itself.
   const previous=before&&azLower(before.word);
   if(previous&&GENITIVE_PRONOUNS[previous]){out.push(PRONOUNS[part.pron][GENITIVE_PRONOUNS[previous]]);replacedBefore=true;continue;}
   if(previous&&effectiveOwner===3&&/[ıiuü]n$/u.test(previous)&&previous.length>3){
    if(part.pron!=='acc')return null;
    out.push(before.word.slice(0,-1));replacedBefore=true;continue;
   }
   out.push(PRONOUNS[part.pron][effectiveOwner]);continue;
  }
  out.push(part.forms[effectiveOwner]);
 }
 if(rule.plainVerb){
  if(!verb)return null;
  const negative=(verb.negative!==Boolean(rule.verb?.inverted))!==Boolean(rule.plainVerb.inverted);
  const person=rule.ownerIsSubject&&owner?owner-1:verb.person;
  // Spoken gəlib (he has come) is a converb in the tables; another person needs the written perfect.
  const id=verb.id==='converb_ip'&&person!==verb.person?'perfect':verb.id;
  let form;try{form=engine.make(rule.plainVerb,id,person,negative);}catch{return null;}
  if(!form)return null;
  // Words between a subject idiom and its verb come first (başım çox qarışıb: çox məşğul olmuşam).
  if(between&&rule.ownerIsSubject)out.unshift(between);
  else if(between)out.push(between);
  out.push(verb.question?form+'m'+engine.harmony(form).I:verb.condition?form+'s'+engine.harmony(form).A:form);
 }
 if(!rule.plainVerb&&out.length){
  const lastWord=out.pop();
  let word=lastWord;
  if(predicate){
   const person=rule.ownerIsSubject&&owner&&predicate.person===3?owner:predicate.person;
   word+=predicateEnding(lastWord.split(' ').pop(),{past:predicate.past,person});
  }
  if(intensifier)out.push(intensifier);
  out.push(word);
 }
 return {text:out.join(' '),replacedBefore};
}

// A predicate ending on the last word of an adjective idiom (dili uzundur, başım qarışıqdı, yorğunam).
const PREDICATE=[
 [/^d[ıiuü]r(l[aə]r)?$/u,m=>({past:false,person:m[1]?6:3})],
 [/^y?[aə]m$/u,()=>({past:false,person:1})],[/^s[aə]n$/u,()=>({past:false,person:2})],
 [/^y?[ıiuü][qk]$/u,()=>({past:false,person:4})],[/^s[ıiuü]n[ıiuü]z$/u,()=>({past:false,person:5})],
 [/^y?[dt][ıiuü](m|n|q|k|n[ıiuü]z|l[aə]r)?$/u,m=>({past:true,person:{m:1,n:2,q:4,k:4,l:6}[m[1]?.[0]]||(m[1]?5:3)})]
];
function predicateOf(word,base){
 const lower=azLower(word);
 if(!lower.startsWith(base)||lower===base)return null;
 const rest=lower.slice(base.length);
 // After a vowel the past needs a buffer y (nitoydu). Bare -du is the spoken present (nitodur).
 if(/[aəıioöuü]$/u.test(base)&&/^d[ıiuü]$/u.test(rest))return {past:false,person:3};
 for(const [pattern,read] of PREDICATE){const m=pattern.exec(rest);if(m)return read(m);}
 return null;
}
function predicateEnding(word,{past,person}){
 const h=engine.harmony(word),vowel=/[aəıioöuüe]$/u.test(word);
 if(past)return (vowel?'yd':'d')+h.I+['m','n','','q','n'+h.I+'z','l'+h.A+'r'][person-1].replace(/^q$/u,h.Q);
 return [(vowel?'y':'')+h.A+'m','s'+h.A+'n','d'+h.I+'r',(vowel?'y':'')+h.I+h.Q,'s'+h.I+'n'+h.I+'z','d'+h.I+'r'+'l'+h.A+'r'][person-1];
}
const INTENSIFIERS=new Set(['çox','lap','bərk','yaman','tamam','həddən','elə','bir','az','də','da']);

function atEnd(text,index){return /^\s*(?:[.!?…]+\s*)?$/u.test(text.slice(index));}

const azerbaijaniRules=[...azerbaijaniIdioms].sort((a,b)=>(b.parts.length+(b.verb?1:0))-(a.parts.length+(a.verb?1:0)));
export function readAzerbaijaniIdioms(text){
 const tokens=tokenize(text);
 if(!tokens.length)return {text,found:[]};
 const found=[],edits=[];
 for(const rule of azerbaijaniRules){
  const width=rule.parts.length+(rule.verb?1:0);
  for(let i=0;i+width<=tokens.length;i++){
   let owners=null,ok=true;
   let predicate=null,shift=0,intensifier='';
   for(let k=0;k<rule.parts.length&&ok;k++){
    // A subject idiom without a verb lets one intensifier in (başım çox qarışıqdır).
    if(k===1&&!rule.verb&&rule.ownerIsSubject&&i+k+1<tokens.length&&INTENSIFIERS.has(azLower(tokens[i+k].word))&&azLower(tokens[i+k].word)!==rule.parts[1]){intensifier=tokens[i+k].word;shift=1;}
    if(i+k+shift>=tokens.length){ok=false;break;}
    const part=rule.parts[k],word=tokens[i+k+shift].word;
    if(typeof part==='string'){
     ok=azLower(word)===part;
     if(!ok&&!rule.verb&&k===rule.parts.length-1&&rule.plain.length){predicate=predicateOf(word,part);ok=Boolean(predicate);}
     continue;
    }
    const o=matchOwners(part,word);
    // Owner 0 is the bare noun (baş), which goes with any owner.
    if(!o.length)ok=false;
    else if(!o.includes(0))owners=owners?owners.filter(x=>o.includes(x)):o;
    if(owners&&!owners.length)ok=false;
   }
   if(!ok)continue;
   const owner=owners?(owners.includes(3)?3:owners[0]):null;
   // Words must be adjacent: only spaces between them.
   const spaced=(a,b)=>/^\s+$/u.test(text.slice(tokens[a].end,tokens[b].start));
   for(let k=1;k<rule.parts.length+shift&&ok;k++)if(!spaced(i+k-1,i+k))ok=false;
   if(!ok)continue;
   let verb=null,verbAt=i+rule.parts.length+shift;
   if(rule.verb){
    for(let skip=0;skip<=(rule.gap||0)&&verbAt+skip<tokens.length;skip++){
     if(verbAt+skip>i&&!spaced(verbAt+skip-1,verbAt+skip))break;
     const word=tokens[verbAt+skip].word;
     verb=readVerb(rule.verb,word)||(rule.verbAlt&&readVerb(rule.verbAlt,word));
     if(verb){verbAt+=skip;break;}
    }
    if(!verb)continue;
   }else verbAt-=1;
   let last=rule.verb?verbAt:i+rule.parts.length-1+shift;
   // In a possessed state the auxiliary agrees with the noun (başım
   // qarışıq idi). After rewriting the idiom, its owner is the subject
   // (məşğuldum). Leaving idi separate silently changes I to he/she.
   if(rule.ownerIsSubject&&owner&&!rule.verb&&!predicate&&rule.plain.length&&
      last+1<tokens.length&&tokens[last+1].word==='idi'&&spaced(last,last+1)&&
      !/[\n\r]/u.test(text.slice(tokens[last].end,tokens[last+1].start))){
    predicate={past:true,person:3};
    last++;
   }
   if(edits.some(e=>i<e.to&&last+1>e.from))continue;
   if(rule.where==='end'&&!atEnd(text,tokens[last].end))continue;
   found.push({phrase:rule.phrase,start:tokens[i].start,end:tokens[last].end});
   if(!rule.plain.length&&!rule.plainVerb)continue;
   const before=i>0&&spaced(i-1,i)&&!edits.some(e=>e.to===i)?tokens[i-1]:null;
   const between=rule.verb&&verbAt>i+rule.parts.length?text.slice(tokens[i+rule.parts.length].start,tokens[verbAt-1].end):'';
   const reading=render(rule,owner,verb,before,between,{predicate,intensifier});
   if(!reading)continue;
   const from=reading.replacedBefore?i-1:i;
   if(rule.ownerIsSubject&&owner&&!reading.replacedBefore){
    let j=i-1;
    if(j>0&&/^(da|də|isə)$/u.test(azLower(tokens[j].word))&&spaced(j-1,j))j--;
    if(j>=0&&spaced(j,j+1)&&!edits.some(e=>j>=e.from&&j<e.to)){
     const word=tokens[j].word,lower=azLower(word);
     const subject=GENITIVE_PRONOUNS[lower]===owner?NOMINATIVE[lower]:owner===3&&lower.length>4&&/[aəıioöuüe]n[ıiuü]n$/u.test(lower)?word.slice(0,-3):null;
     if(subject)edits.push({from:j,to:j+1,start:tokens[j].start,end:tokens[j].end,text:subject,phrase:rule.phrase});
    }
   }
   edits.push({from,to:last+1,start:tokens[from].start,end:tokens[last].end,text:reading.text,phrase:rule.phrase});
  }
 }
 edits.sort((a,b)=>b.start-a.start);
 for(const edit of edits){
  const original=text.slice(edit.start,edit.end);
  let value=edit.text;
  // A capital starts the sentence only there; a name inside it (Adəmdən qalma) gives no capital.
  const opens=/(?:^|[.!?…:;]\s*|["“«(—–-]\s*)$/u.test(text.slice(0,edit.start).trimEnd()+(edit.start&&/\s/u.test(text[edit.start-1])?' ':''))||!text.slice(0,edit.start).trim();
  if(original[0]!==azLower(original[0])&&opens)value=value[0].toLocaleUpperCase('az')+value.slice(1);
  text=text.slice(0,edit.start)+value+text.slice(edit.end);
 }
 return {text,found:found.sort((a,b)=>a.start-b.start)};
}

const OBJECT={my:'me',your:'you',his:'him',her:'her',our:'us',their:'them'};
const englishRules=englishIdioms.map(rule=>{
 const verbAt=rule.pattern.search(/\{(?!obj\}|poss\})\w+\}/u);
 const source=rule.pattern.replace(/[.*+?^$()[\]\\]/gu,'\\$&').replace(/'/gu,"['’]")
  .replace(/\\?\{obj\}/gu,'(me|you|him|her|us|them)').replace(/\\?\{poss\}/gu,'(my|your|his|her|our|their)')
  .replace(/\{(\w+)\}/u,()=>'('+rule.forms.flat().join('|')+')');
 const tail=rule.where==='end'||rule.where==='alone'?'(?=\\s*[.!?…]*\\s*$)':'(?![\\p{L}\\p{M}])';
 const head=rule.where==='alone'?'(^\\s*)':'(^|[^\\p{L}\\p{M}\'’])';
 return {...rule,verbAt,regex:new RegExp(head+'('+source+')'+tail,'giu')};
});
function englishReplacement(rule,match,groups,context){
 let plain=rule.plain,index=0;
 const caps=[...groups];
 let verbForm=null;
 if(rule.forms){
  // The first captured group in pattern order is the verb when the pattern starts with it.
  const order=[...rule.pattern.matchAll(/\{(\w+)\}/gu)].map(m=>m[1]);
  for(const name of order){
   const value=caps[index++];
   if(name==='obj'||name==='poss'){plain=plain.replace('{'+name+'}',value).replace(name==='poss'?'{obj}':'{poss}',name==='poss'?OBJECT[value.toLowerCase()]||value:value);continue;}
   verbForm=value.toLowerCase();
  }
  let slot=rule.forms.findIndex(forms=>forms.includes(verbForm));
  // Hit, cut, let: the same word is the base and the past. After a subject it is the past.
  const past=rule.forms[2]?.includes(verbForm);
  if(slot===0&&past&&rule.verbAt===0){
   const lead=(context||'').trim().split(/\s+/u).pop()?.toLowerCase().replace(/[’]/gu,"'")||'';
   if(lead&&!/^(to|will|'ll|can|could|should|would|must|might|may|do|does|did|don't|doesn't|didn't|let's|gonna|wanna|gotta|please|and|or|not)$/u.test(lead)&&!/'ll$/u.test(lead)&&!/[.!?]$/u.test(lead))slot=2;
  }
  if(rule.baseOnly&&slot!==0)return null;
  if(rule.plainForms){
   const plainVerb=/\{(\w+)\}/u.exec(plain.replace(/\{(?:obj|poss)\}/gu,''))[1];
   const sameBe=plainVerb==='be'&&rule.forms.length===5&&rule.forms[0].includes('am');
   const choice=sameBe?verbForm:plainVerb==='be'?['be','is','was','been','being'][slot]:englishFormsFor(rule,slot);
   plain=plain.replace('{'+plainVerb+'}',choice);
  }
 }
 return plain;
}
function englishFormsFor(rule,slot){return rule.plainForms[slot];}

// Local physical evidence outranks the figurative sense. Inspect only the
// words next to this occurrence, since the same sentence may use both senses.
const literalUses=new Map([
 ['{spill} the beans',[null,/^(?:all )?(?:on(?:to)?|in(?:to)?|over|across|under|out of|from) (?:the |a |my |your |his |her |our |their )?(?:kitchen |dining |wooden |clean )?(?:floor|stove|plate|ground|counter|table|carpet|pan|pot|bowl|bag|tin|can|sink|tray|shirt|shoes?)\b/u]],
 ['a piece of cake',[/\b(?:ate|eat|eating|cut|slice|buy|bought|bake|baked|offer(?:ed)?|serve[d]?|want(?:ed)?|order(?:ed)?|take|took|give|gave|bring|brought)(?: (?:me|him|her|them|us|you))?$/u,
  /^(?:with (?:cream|icing|frosting|chocolate)|(?:on|from|onto) (?:a|the|my|your|his|her) (?:plate|tray|table))\b/u]],
 ['in hot water',[/\b(?:boil|wash|rinse|dissolve|soak|steep|cook|brew|bathe|melt)\w*(?: \w+){0,4}$/u,null]],
 ['{break} the ice',[null,/^(?:on (?:the|a) (?:pond|lake|river)|with (?:an? |the )?(?:axe?|hammer|pick|shovel))\b/u]],
 ['{break} a leg',[null,/^(?:in (?:a|the) (?:crash|accident|fall)|while (?:skiing|skating|running|playing))\b/u]],
 ['on the same page',[/\b(?:print(?:ed)?|appear(?:s|ed)?|write|written|read|illustrated|listed)(?: \w+){0,4}$/u,
  /^of (?:a |the |this |that )?(?:book|report|document|newspaper|magazine|manual|website)\b/u]],
 ['{cut} corners',[null,/^(?:off|out of|from) (?:a |the |some )?(?:paper|cardboard|fabric|sheet|card|cloth)\b/u]]
]);
function physical(rule,whole,start,end){
 const guards=literalUses.get(rule.pattern);
 if(!guards)return false;
 const [before,after]=guards;
 return before?.test(whole.slice(Math.max(0,start-80),start).trimEnd().toLowerCase())||
  after?.test(whole.slice(end,end+80).trimStart().toLowerCase());
}

export function readEnglishIdioms(text){
 for(const rule of englishRules){
  text=text.replace(rule.regex,(...args)=>{
   const [all,prefix,match,...rest]=args;
   const groups=rest.slice(0,-2).filter(v=>v!==undefined);
   const offset=args[args.length-2],whole=args[args.length-1];
   if(physical(rule,whole,offset+prefix.length,offset+all.length))return all;
   const value=englishReplacement(rule,match,groups,whole.slice(0,offset)+prefix);
   if(value===null)return all;
   const first=match[0];
   return prefix+(first!==first.toLowerCase()&&value[0]!=='I'?value[0].toUpperCase()+value.slice(1):value);
  });
 }
 return text;
}
