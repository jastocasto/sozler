import {directSpeech,speechTurns} from './direct-speech.js?v=0c74d03c32cb62dc';
import {printedLines} from './printed-lines.js?v=66161b50dbea429a';
import '../acronyms.js?v=ce92d331c9bb3130';
import '../conjugation-engine.js?v=0b9fd4e7f72d0b6b';
import * as lookupModule from '../sentence-lookup.js?v=34a744e42f5a5e2f';
import {spelling,nativeCodeSwitch} from './text-normalization.js?v=7e048a594939ec31';
import {remembered} from './transfer-lexicon.js?v=3198bdf977e6defc';
import {readMessage,hasConversationalGrammar,familyDialogue} from './conversation.js?v=e3948fa679636a7f';

const lookup=globalThis.SozSentenceLookup||lookupModule.default;
const rules=()=>import('./rule-engine.js?v=6d4f3ad993cde05a');
const neural=()=>import('./device.js?v=3842dc8af6902bf6');
const supportsModel=()=>typeof Worker==='function'&&typeof WebAssembly==='object'&&!!globalThis.crypto?.subtle;

// Share productive action readings with the on-device, batch and reader
// paths. Ordinary prose should not wait on the optional rule module.
async function actionAnswer(text,source){
 if(text.length>180)return null;
 const cue=source==='en'?/\b(?:by (?:not )?\w+ing|learn(?:s|t|ed|ing)? (?:how )?(?:not )?to)\b/iu:
  /(?:maqla|məklə) |(?:mağı|məyi) öyrən/iu;
 if(!cue.test(text))return null;
 try{return (await rules()).actionTranslation(text.trim(),source);}
 catch{return null;}
}

function validate(text,source){
 lookup.checkLength(text);
 if(source!=='en'&&source!=='az')throw new RangeError('Choose English or Azerbaijani.');
}
function reading(text,source,reviewed){
 const term=globalThis.SozAcronyms.translate(text,source);
 if(term)return {answer:term,method:'rules'};
 const exact=reviewed?.(text,source)||lookup.exactTranslation(text,source);
 // Example memory can have a different pronoun, emphasis or sense. Check
 // the complete construction first, just as we do in the clause translator.
 const pattern=exact?null:readMessage(text,source);
 if(pattern)return {answer:pattern[source==='az'?'en':'az'],method:'rules'};
 const result=exact||remembered(text,source);
 const valid=result&&(!text.endsWith('?')||result.endsWith('?'));
 const answer=valid?(/[.!?]$/u.test(text)&&!/[.!?]$/u.test(result)?result+text.at(-1):result):'';
 return {answer,method:'reviewed'};
}
export async function translateDetailed(text,source,progress=()=>{},reviewed,beam){
 validate(text,source);
 let unavailable=supportsModel()?null:'unsupported-device',fallbackReason;
 const parts=[],methods=new Set(),unresolved=[];
 const saved=(part,lang)=>reading(part,lang,reviewed).answer;
 // Keep the original length check and intentional separators. A failing paragraph must not discard the
 // successful translations on either side or retry a failed download for each line.
 const dialogue=source==='en'&&text.includes('\n')&&familyDialogue(text,source);
 if(dialogue&&!reviewed?.(text.trim(),source)){
  return {text:text.replace(text.trim(),()=>dialogue.az),method:'rules',complete:true,unresolved:[]};
 }
 const lines=printedLines(text,source).split(/([\r\n]+)/u).flatMap(paragraph=>{
  const turns=speechTurns(paragraph,source);
  return turns.length>1&&reviewed?.(paragraph.trim(),source)?[paragraph]:turns;
 });
 for(const line of lines){
  if(!/\p{L}/u.test(line)){parts.push(line);continue;}
  const whole=line.trim();
  const speech=directSpeech(whole,source);
  const body=speech?.body??whole;
  const checked=speech&&reviewed?.(whole,source);
  if(checked){parts.push(line.replace(whole,()=>checked));methods.add('reviewed');continue;}
  let {answer,method}=reading(body,source,reviewed);
  if(!answer){
   answer=await actionAnswer(body,source);
   if(answer)method='rules';
  }
  let fallback;
  if(!answer&&!unavailable&&hasConversationalGrammar(body,source)){
   fallback=await (await rules()).translateDetailed(body,source,progress,reviewed);
   if(fallback.complete){answer=fallback.text;method='rules';}
  }
  if(!answer&&!unavailable){
   try{
    const model=await neural();
    answer=await model.translate(body,source,progress,beam,saved);
    if(!answer?.trim())throw new Error('Empty translation result');
    method='device';
   }catch(error){
    if(error.stage==='incomplete')fallbackReason='incomplete-output';
    else unavailable='model-unavailable';
   }
  }
  if(!answer){
   fallback??=await (await rules()).translateDetailed(body,source,progress,reviewed);
   answer=fallback.text;unresolved.push(...fallback.unresolved);
   fallbackReason=unavailable||fallbackReason;method='rules';
  }
  parts.push(line.replace(whole,()=>speech?speech.render(answer):answer));
  methods.add(method);
 }
 let method='literal';
 for(const candidate of ['reviewed','rules','device'])if(methods.has(candidate))method=candidate;
 if(methods.has('rules')&&methods.has('device'))method='mixed';
 return {text:parts.join(''),method,complete:!unresolved.length,unresolved,...(fallbackReason&&{fallbackReason})};
}
export async function translate(text,source,progress,beam,reviewed){
 return (await translateDetailed(text,source,progress,reviewed,beam)).text;
}
export async function translateParts(texts,source,progress,beam){
 if(!Array.isArray(texts)||texts.some(text=>typeof text!=='string'))throw new TypeError('Expected text segments.');
 validate(texts.join(''),source);
 texts=texts.map(text=>printedLines(text,source));
 const answers=texts.slice(),pending=[];
 for(const [i,text] of texts.entries()){
  if(!/\p{L}/u.test(text))continue;
  if(directSpeech(text,source)||speechTurns(text,source).length>1){answers[i]=await translate(text,source,progress,beam);continue;}
  const saved=reading(text,source).answer||await actionAnswer(text,source);
  if(saved)answers[i]=saved;
  else pending.push(i);
 }
 if(!pending.length)return answers;
 if(supportsModel()){
  try{
   const normalized=await Promise.all(pending.map(i=>spelling(texts[i],source)));
   const inputs=normalized.map(s=>globalThis.SozAcronyms.expand(source==='az'?nativeCodeSwitch(s):s,source));
   const results=await (await neural()).translateParts(inputs,source,progress,beam);
   pending.forEach((i,j)=>{answers[i]=results[j];});
   return answers;
  }catch{ /* Resolve the original segments with the bundled dictionary. */ }
 }
 const fallback=await (await rules()).translateParts(pending.map(i=>texts[i]),source,progress);
 pending.forEach((i,j)=>{answers[i]=fallback[j];});
 return answers;
}
export async function translateSelection(text,span,progress){
 validate(text,'az');
 text=printedLines(text,'az');
 if(directSpeech(text,'az')||speechTurns(text,'az').length>1)return translate(text,'az',progress);
 const term=globalThis.SozAcronyms.translate(text,'az');
 if(term)return term;
 // Complete two-clause sentences have their own participants. A selection
 // of part of a sentence still needs projection from its surrounding text.
 const matched=readMessage(text,'az');
 if(matched?.event||matched?.location||matched?.recall||matched?.obligation||matched?.completeClause||matched?.sense==='method')return matched.en;
 const action=await actionAnswer(text,'az');
 if(action)return action;
 if(span&&text.trim()&&supportsModel()){
  const before=span.before||'',after=span.after||'';
  if(lookup.characterCount(before+text+after)<=lookup.maxLength){
   try{
    const projected=await (await neural()).translateSelection(text,{before,after},progress);
    if(projected)return projected;
   }catch{ /* The reader can still resolve a selection without the pack. */ }
  }
 }
 return (await rules()).translateSelection(text,span,progress);
}
export async function available(source){
 if(!supportsModel()||!['en','az'].includes(source))return false;
 try{return await (await neural()).available(source);}catch{return false;}
}
export {spelling};
