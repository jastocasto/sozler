import {speechFrame} from './mixed-speech.js?v=80124499e5e3be66';
import {directSpeech,speechTurns} from './direct-speech.js?v=0c74d03c32cb62dc';
import {printedLines} from './printed-lines.js?v=66161b50dbea429a';
import '../acronyms.js?v=ce92d331c9bb3130';
import {predicateReading} from './predicates.js?v=65d4b9e6ed843b66';
import {locationReading} from './location-readings.js?v=587a3d9c6c058ab9';
// Static resources only. Each successful rule accounts for its entire source span.
import '../conjugation-engine.js?v=0b9fd4e7f72d0b6b';
import * as lookupModule from '../sentence-lookup.js?v=34a744e42f5a5e2f';
import * as context from './context.js?v=a8849ffd6dc242d5';
import {exampleReading} from './example-transfer.js?v=c53c069ae8cd83fb';
import {spelling,nativeCodeSwitch} from './text-normalization.js?v=a680f7ba60ad760e';
import {remembered,lower,initial} from './transfer-lexicon.js?v=3198bdf977e6defc';
export {actionTranslation};
import {actionTranslation,transfer,nounPhrase,partialGroups,singleMeaning,timeComposition,conversationalGrammar,reportingFrame,relativeReading,unfold} from './transfer.js?v=0ee49cc679b3043a';
const lookup=globalThis.SozSentenceLookup||lookupModule.default;
const target=lang=>lang==='az'?'en':'az';
const unresolved=text=>({text:'⟦'+text+'⟧',unresolved:[text]});
const understood=text=>({text,unresolved:[]});
const noPeriod=s=>s.replace(/[.!?…]+$/u,'');
const firstLower=(s,lang)=>s.replace(lang==='en'?/^(?:The|A|An|We|They|You|It|My|Our|This|That|There|Do|Will|Can|Did|Is|Are|Come|Let|Send|Go|Help|Wait|Give|Please|She|He)\b/u:/^(?:Mən|Mənim|Biz|Bizim|Sən|Siz|O|Onlar|Bu|Bir|İndi|Sabah)(?!\p{L})/u,w=>w.toLocaleLowerCase(lang));
const keepEnd=(value,end)=>end?noPeriod(value)+end:value;
const standalone={az:{'sağ ol':'Thank you','çox sağ ol':'Thank you very much','dəyməz':"You're welcome",'bilmirəm':"I don't know",'əlbəttə':'Of course','hələlik':'Bye','problem yoxdur':'No problem','salam':'Hello','yaxşı':'Okay','necəsən':'How are you?','danışarıq':"We'll talk later",'gəl':'Come','yeri gəlmişkən':'By the way'},en:{'hello':'Salam','hi':'Salam','thank you':'Sağ olun','no problem':'Problem yoxdur','of course':'Əlbəttə','see you later':'Sonra görüşərik','goodbye':'Hələlik'}};
function validate(text,source){
 lookup.checkLength(text);
 if(source!=='en'&&source!=='az')throw new RangeError('Choose English or Azerbaijani.');
}
function exact(text,lang,reviewed){
 let known=lookup.exactTranslation(text,lang);
 if(known && text.endsWith('?') && !known.endsWith('?'))known=null;
 return known||(reviewed&&text.length<=160?reviewed(text,lang):null)||null;
}
function splitSentences(text,lang){
 const safe=context.sentenceBoundaries(text);
 if(typeof Intl.Segmenter==='function'){
  return Array.from(new Intl.Segmenter(lang,{granularity:'sentence'}).segment(safe),m=>text.slice(m.index,m.index+m.segment.length));
 }
 return Array.from(safe.matchAll(/[^.!?…]*[.!?…]+[”"']*\s*|[^.!?…]+$/gu),m=>text.slice(m.index,m.index+m[0].length));
}
async function frameFor(s,lang,conversation){
 if(conversation?.input)return conversation;
 const recurring=context.intervalFrame(s,lang);
 if(recurring)return recurring;
 const habit=await context.habitGrammarFor(s,lang);
 const timed=await context.timeFrame(s,lang);
 if(timed?.input)return timed;
 const habitFrame=habit?.(s,lang);if(habitFrame)return habitFrame;
 let forms;
 if(lang==='az'&&context.needsModalForms(s))forms=await (await import('./modal-forms.js?v=418c213a47a25d16')).modalForms();
 return context.clauseReading(s,lang,forms);
}
const joins={en:{but:'amma',because:'çünki',and:'və',or:'yaxud',so:'ona görə də'},az:{amma:'but',lakin:'but',çünki:'because',və:'and',yaxud:'or',ona_görə_də:'so'}};
async function clause(text,lang,reviewed,depth=0,joinClauses=true){
 if(depth>8)return null;
 const term=globalThis.SozAcronyms.translate(text,lang);
 if(term)return term;
 const end=text.match(/[.!?…]+$/u)?.[0]||'',body=end?text.slice(0,-end.length).trim():text.trim();
 if(!body)return text;
 const known=exact(text,lang,reviewed);if(known)return keepEnd(known,end);
 const event=globalThis.SozEventReadings.read(text,lang);
 if(event)return event[target(lang)];
 const reading=locationReading(text,lang)||predicateReading(text,lang);
 if(reading)return reading[target(lang)];
 const conversation=context.chatClause(text,lang);
 if(conversation?.answer)return conversation.answer;
 const canonical=lang==='az'?nativeCodeSwitch(text):text;
 if(canonical!==text)return clause(canonical,lang,reviewed,depth+1);
 if(lang==='az'&&/^gəl(?:in)?,\s+/iu.test(text)){
  const proposal=await clause(text.replace(/^gəl(?:in)?,\s+/iu,''),lang,reviewed,depth+1);
  if(proposal&&/^let['’]s\b/iu.test(proposal))return proposal;
 }
 const utterance=lang==='az'&&speechFrame(text);
 if(utterance?.answer)return utterance.answer;
 if(utterance?.input){
  const core=await clause(utterance.input,lang,reviewed,depth+1);
  if(core)return utterance.render(core);
 }
 const reply=lang==='az'&&context.chatReply(text);
 if(reply)return reply;
 // A spoken particle closing the clause adds emphasis, not content:
 // “atmışıq a” (we have, you see), “bilirəm axı” (I do know, after all).
 const emphatic=lang==='az'&&/^(.*\S)[ \t]*,?[ \t]+(a|ha|ey|axı)$/iu.exec(body);
 if(emphatic){
  const inner=await clause(emphatic[1]+end,lang,reviewed,depth+1);
  if(inner)return lower(emphatic[2],'az')==='axı'?keepEnd(noPeriod(inner)+', after all',end||'.'):inner;
 }
 const order=await context.earlierEvent(text,lang);if(order)return order;
 const schedule=context.scheduleReading(text,lang);if(schedule)return schedule;
 const saved=remembered(text,lang)||exampleReading(text,lang);if(saved)return saved;
 const phrase=Object.hasOwn(standalone[lang],lower(body,lang))&&standalone[lang][lower(body,lang)];
 if(phrase)return keepEnd(phrase,end);
 if(/^(?:https?:\/\/\S+|www\.\S+|\S+@\S+\.\S+|[@#][\p{L}\p{N}_]+|`[^`]*`|[\d.,:/+-]+)$/u.test(body))return text;
 const wrapped=/^(["“«(])([\s\S]+)(["”»)])$/u.exec(body);
 if(wrapped&&({'"':'"','“':'”','«':'»','(':')'})[wrapped[1]]===wrapped[3]){
  const inner=await clause(wrapped[2],lang,reviewed,depth+1);if(inner)return wrapped[1]+inner+wrapped[3]+end;
 }
 const frame=await frameFor(text,lang,conversation);
 if(frame?.input&&frame.render&&lower(frame.input,lang)!==lower(text,lang)){
  const inner=await clause(frame.input,lang,reviewed,depth+1);
  if(inner){const value=frame.render(inner);if(value)return value;}
 }
 if(lang==='en'){
  const steps=context.instructionSteps(text);
  if(steps){const answers=[];for(const step of steps)answers.push(await clause(step,lang,reviewed,depth+1));if(answers.every(Boolean))return answers.join(' ');}
 }
 const conversational=lang==='az'&&conversationalGrammar(body,end.includes('?'));
 if(conversational?.answer)return keepEnd(conversational.answer,end==='..'?'.':end);
 if(conversational?.main){
  const inner=await clause(conversational.main,lang,reviewed,depth+1);
  if(inner)return keepEnd(conversational.render(inner),end==='..'?'.':end);
 }
 const report=reportingFrame(body,lang);
 if(report?.answer)return keepEnd(report.answer,end);
 if(report?.main){
  const nested=await clause(report.main+end,lang,reviewed,depth+1);
  if(nested)return report.render(nested);
 }
 const relative=relativeReading(body,lang);if(relative)return keepEnd(relative,end);
 const timed=timeComposition(body,lang);
 if(timed){
  const main=await clause(timed.main+end,lang,reviewed,depth+1);
  if(main)return timed.render(main);
 }
 const restText=lower(body,lang);
 for(const [prefix,label] of Object.entries(unfold[lang])){
  if(!restText.startsWith(prefix+' ')&&!restText.startsWith(prefix+','))continue;
  const child=body.slice(prefix.length).replace(/^[,\s]+/u,'');
  if(!child)continue;
  const inner=await clause(child+end,lang,reviewed,depth+1);
  if(inner)return initial(label,target(lang))+' '+firstLower(inner,target(lang));
 }
 // Try the whole clause before splitting: “the teacher and my sister” belongs together.
 const protectedInput=/(?:https?:\/\/|www\.|[@#]\w|[\x60]|\S@\S)/iu.test(text);
 if(!protectedInput){
  const clarified=context.clarify(text,lang,{inferQuestion:false});
  if(clarified!==text){
   const reading=await clause(clarified,lang,reviewed,depth+1,joinClauses);
   if(reading)return context.restoreTerms(text,reading,lang);
  }
 }
 const parsed=transfer(body,lang,end.includes('?'));
 if(parsed)return keepEnd(parsed,end);
 const conjunction=lang==='en'?/[, ]+\b(but|because|and|or|so)\s+/giu:/[, ]+(amma|lakin|çünki|və|yaxud|ona görə də)\s+/giu;
 if(joinClauses){
  const matches=Array.from(body.matchAll(conjunction));
  if(matches.length){
   let cursor=0,output='';
   for(const match of matches){
    const left=await clause(body.slice(cursor,match.index),lang,reviewed,depth+1,false);
    if(!left){output='';break;}
    output+=(output?firstLower(noPeriod(left),target(lang)):noPeriod(left))+' '+joins[lang][lower(match[1],lang).replaceAll(' ','_')]+' ';
    cursor=match.index+match[0].length;
   }
   if(output){const last=await clause(body.slice(cursor)+end,lang,reviewed,depth+1,false);if(last)return output+firstLower(last,target(lang));}
  }
 }
 if(!end.includes('?')){
  const phrase=nounPhrase(body,lang);
  if(phrase)return keepEnd(phrase,end);
 }
 if(!body.includes(' ')||body.split(/\s+/u).length<=3){
  const gloss=singleMeaning(body,lang);if(gloss)return keepEnd(gloss,end);
 }
 return null;
}
// A clause outside the grammar stays visible verbatim. Around punctuation we can
// still render complete clauses on either side, retaining the original line layout.
async function cover(original,lang,reviewed){
 if(!original.trim())return understood(original);
 const term=globalThis.SozAcronyms.translate(original,lang);
 if(term)return understood(term);
 const opening=lang==='az'&&/^bir d[əe],[ \t]+/iu.exec(original);
 if(opening){
  const rest=await cover(original.slice(opening[0].length),lang,reviewed);
  return {...rest,text:'Also, '+firstLower(rest.text,'en').replace(/^For some reason\b/u,'for some reason')};
 }
 const repaired=await spelling(original,lang);
 const inner=await clause(repaired,lang,reviewed);
 if(inner){
  const plans=await context.sensesFor(repaired,lang);
  if(plans.length){
   for(let attempt=0;attempt<2;attempt++){
    const retry=context.senseRetry(repaired,plans,inner,attempt);
    if(!retry)break;
    const candidate=await clause(retry.rewrite(),lang,reviewed);
    if(candidate){const resolved=retry.restore(candidate);if(resolved)return understood(resolved);}
   }
  }
  return understood(inner);
 }
 const chunks=original.split(/([,;:][ \t]+|[ \t]+[—–][ \t]+|[ \t]*[()][ \t]*)/u);
 if(chunks.length>1){
  const parts=[];
  for(let i=0;i<chunks.length;i++){
   if(i%2){parts.push(understood(chunks[i]));continue;}
   if(lang==='az'&&chunks[i+1]?.startsWith(',')&&/^qalan(?:[ıiI]| vaxt(?:[ıiI]|da))(?=\s|$)/iu.test(chunks[i+2]||'')){
    const grouped=await clause(await spelling(chunks.slice(i,i+3).join(''),lang),lang,reviewed);
    if(grouped){parts.push(understood(grouped));i+=2;continue;}
   }
   parts.push(await cover(chunks[i],lang,reviewed));
  }
  if(parts.some((p,i)=>i%2===0&&!p.unresolved.length)){
   if(lang==='az')for(let i=1;i<parts.length;i+=2){
    const left=parts[i-1],right=parts[i+1];
    if(!parts[i].text.startsWith(',')||left.unresolved.length||right.unresolved.length)continue;
    if(/^Please excuse\b/u.test(left.text))parts[i].text=parts[i].text.slice(1);
    else if(/^Please excuse\b|^(?:I|We|You|They) (?:don't|didn't) know whether\b/u.test(right.text))parts[i].text='.'+parts[i].text.slice(1);
    else right.text=right.text.replace(/^(But|And|Later|Then)\b/u,w=>w.toLowerCase());
   }
   return {text:parts.map(p=>p.text).join(''),unresolved:parts.flatMap(p=>p.unresolved)};
  }
 }
 const groups=partialGroups(original,lang);
 if(groups){
  const unresolvedParts=[];
  const text=groups.map(p=>{
   if(p.text)return p.text;
   const raw=p.source.trim();
   if(!/[\p{L}\p{N}]/u.test(raw))return p.source;
   unresolvedParts.push(raw);
   return p.source.replace(raw,()=>unresolved(raw).text);
  }).join('');
  return {text,unresolved:unresolvedParts};
 }
 return unresolved(original);
}
export async function translateDetailed(text,source,progress=()=>{},reviewed){
 validate(text,source);
 text=printedLines(text,source);
 const speech=directSpeech(text,source);
 if(speech){
  const result=await translateDetailed(speech.body,source,progress,reviewed);
  return {...result,text:text.replace(text.trim(),()=>speech.render(result.text))};
 }
 const parts=[];
 const turns=speechTurns(text,source);
 if(turns.length>1){
  const checked=reviewed?.(text.trim(),source);
  if(checked)return {...understood(text.replace(text.trim(),()=>checked)),complete:true};
  for(const turn of turns)parts.push(await translateDetailed(turn,source,progress,reviewed));
 }else for(const span of context.messageSpans(text,source)){
  if(span.literal!==undefined){parts.push(understood(span.literal));continue;}
  for(const segment of splitSentences(span.text,source)){
   const body=segment.trim();
   if(!body){parts.push(understood(segment));continue;}
   const start=segment.indexOf(body);
   const p=await cover(body,source,reviewed);
   parts.push({...p,text:segment.slice(0,start)+p.text+segment.slice(start+body.length)});
  }
 }
 const gaps=parts.flatMap(p=>p.unresolved);
 return {text:parts.map(p=>p.text).join(''),complete:gaps.length===0,unresolved:gaps};
}
export async function translate(text,source,progress,legacyBeam,reviewed){
 return (await translateDetailed(text,source,progress,reviewed)).text;
}
export async function translateParts(texts,source,progress){
 if(!Array.isArray(texts))throw new TypeError('Expected text segments.');
 validate(texts.join(''),source);
 const outputs=[];for(const text of texts)outputs.push((await translateDetailed(text,source,progress)).text);
 return outputs;
}
export async function translateSelection(text,span,progress){
 validate(text,'az');
 const term=globalThis.SozAcronyms.translate(text,'az');
 if(term)return term;
 if(span&&text.trim()&&lookup.characterCount((span.before||'')+text+(span.after||''))<=lookup.maxLength){
  const full=(span.before||'')+text+(span.after||''),start=(span.before||'').length;
  const plans=(await context.sensesFor(full,'az')).filter(p=>p.token.start>=start&&p.token.end<=start+text.length);
  const plan=plans.find(p=>p.token.start===start&&p.token.end===start+text.length);
  if(plan?.plainNoun){
   const meaning=lower(text.trim(),'az')===plan.entry.word?plan.entry.singular:plan.entry.plural;
   return context.formatSenseSelection(meaning,plans,text,span.before||'');
  }
 }
 const reading=await translateDetailed(text,'az',progress);
 return reading.complete?reading.text:null;
}
export function available(source){return Promise.resolve(source==='az'||source==='en');}
export {spelling,clause as translateClause};
