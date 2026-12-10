import '../conjugation-engine.js?v=6c8a3da80ae90327';
import * as lookupModule from '../sentence-lookup.js?v=34a744e42f5a5e2f';
import {spelling,nativeCodeSwitch} from './text-normalization.js?v=c088b40a41fd4541';
import {remembered} from './transfer-lexicon.js?v=26d81890fdefc553';
import {hasConversationalGrammar} from './conversation.js?v=d61f99f42c6d1c71';

const lookup=globalThis.SozSentenceLookup||lookupModule.default;
const rules=()=>import('./rule-engine.js?v=a82a0066c7faa1f8');
const neural=()=>import('./device.js?v=3525ff3f4c3bf05f');
const supportsModel=()=>typeof Worker==='function'&&typeof WebAssembly==='object'&&!!globalThis.crypto?.subtle;

function validate(text,source){
 lookup.checkLength(text);
 if(source!=='en'&&source!=='az')throw new RangeError('Choose English or Azerbaijani.');
}
function savedReading(text,source,reviewed){
 const result=reviewed?.(text,source)||lookup.exactTranslation(text,source)||remembered(text,source);
 if(!result||text.endsWith('?')&&!result.endsWith('?'))return '';
 return /[.!?]$/u.test(text)&&!/[.!?]$/u.test(result)?result+text.at(-1):result;
}
export async function translateDetailed(text,source,progress=()=>{},reviewed,beam=3){
 validate(text,source);
 let unavailable=supportsModel()?null:'unsupported-device',fallbackReason;
 const parts=[],methods=new Set(),unresolved=[];
 const saved=(part,lang)=>savedReading(part,lang,reviewed);
 // Keep the exact line separators. A failing paragraph must not discard the
 // successful translations on either side or retry a failed download for each line.
 for(const line of text.split(/([\r\n]+)/u)){
  if(!/\p{L}/u.test(line)){parts.push(line);continue;}
  const body=line.trim();
  let answer=saved(body,source),method='reviewed';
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
  parts.push(line.replace(body,()=>answer));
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
 const answers=texts.slice(),pending=[];
 for(const [i,text] of texts.entries()){
  if(!/\p{L}/u.test(text))continue;
  const saved=savedReading(text,source);
  if(saved)answers[i]=saved;
  else pending.push(i);
 }
 if(!pending.length)return answers;
 if(supportsModel()){
  try{
   const normalized=await Promise.all(pending.map(i=>spelling(texts[i],source)));
   const inputs=source==='az'?normalized.map(nativeCodeSwitch):normalized;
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
