// Compare complete alternatives. Never write a new amount into a sentence:
// if the alternatives all disagree with the source, leave selection alone.
import {numberNames} from './clock-readings.js?v=3415cbc40a449fae';

const units=[
 ['%', /^(?:%|per ?cent(?:age)?\b|faiz\p{L}*)/u],
 ['AZN', /^(?:₼|azn\b|manat(?:s\b|\p{L}*))/u],
 ['coin', /^(?:qəpi[ky]|[gq]apik)\p{L}*/u],
 ['USD', /^(?:\$|usd\b|dollar\p{L}*)/u],
 ['EUR', /^(?:€|eur\b|euros?\b|avro\p{L}*)/u],
 ['GBP', /^(?:£|gbp\b|pounds?\b|funt\p{L}*)/u],
 ['km', /^(?:km(?!\p{L})|kilometr\p{L}*|kilometers?\b)/u],
 ['kg', /^(?:(?:kg|kq)(?!\p{L})|kilo(?:gram|qram)\p{L}*)/u],
 ['min', /^(?:minutes?\b|mins?\b|dəqiqə\p{L}*)/u],
 ['hour', /^(?:hours?\b|hrs?\b|saat\p{L}*)/u],
 ['day', /^(?:days?\b|gün(?:ə|ü|lük|də|dən|ün|dür)?(?!\p{L}))/u],
 ['night', /^(?:nights?\b|gecə(?:yə|si|lik|də|dən|nin|dir)?(?!\p{L}))/u],
 ['week', /^(?:weeks?\b|həftə\p{L}*)/u],
 ['month', /^(?:months?\b|ay(?:a|ı|lıq|da|dan|ın|dır)?(?!\p{L}))/u],
 ['year', /^(?:years?\b|il(?:i|lik|də|dən|in|dir)?(?!\p{L}))/u]
];
const currency={'$':'USD','€':'EUR','₼':'AZN','£':'GBP'};
const scales=new Map([['thousand',3],['min',3],['million',6],['milyon',6],['billion',9],['milyard',9]]);
const forms={};
for(const lang of ['az','en']){
 const names=new Map(numberNames.slice(1).map((pair,i)=>[pair[lang],i+1]));
 names.set(lang==='az'?'sıfır':'zero',0);
 const words=[...names.keys()].sort((a,b)=>b.length-a.length).join('|').replace(/[- ]/gu,'[- ]');
 // Read a clock first, so 8:30 and 830 stay distinct. Currency symbols
 // may precede a number in English or follow it in Azerbaijani.
 const number='\\d{1,2}(?::\\s*[0-5]\\d)?\\s*[ap]\\.?m\\b\\.?|\\d{1,2}:\\s*[0-5]\\d|\\d{1,3}(?:[ \\u00a0\\u202f]\\d{3}\\b)+(?:[.,]\\d+)?|\\d+(?:[.,]\\d+)*';
 const pattern=new RegExp('('+number+')|(?<![\\p{L}\\d])('+words+')(?![\\p{L}\\d])','gu');
 forms[lang]={names,pattern};
}

function decimal(raw,lang,shift){
 // Work with strings, including identifiers longer than Number.MAX_SAFE_INTEGER.
 const s=raw.replace(/[ \u00a0\u202f]/gu,'');
 const decimalPoint=lang==='en'?'.':',';
 const last=Math.max(s.lastIndexOf('.'),s.lastIndexOf(','));
 const grouped=/^\d{1,3}([.,])\d{3}(?:\1\d{3})*$/u.test(s);
 const split=last>=0&&(!grouped||s[last]===decimalPoint&&s.indexOf(decimalPoint)===last);
 const integer=(split?s.slice(0,last):s).replace(/[.,]/gu,'');
 const fraction=split?s.slice(last+1):'';
 const rest=fraction.slice(shift).replace(/0+$/u,'');
 const value=integer+fraction.slice(0,shift).padEnd(shift,'0');
 return value+(rest?'.'+rest:'');
}

function quantities(text,lang){
 const {names,pattern}=forms[lang];
 // Normalize only a complete major + minor currency pair, never a
 // mixed-currency list. Keep decimal punctuation and long identifiers.
 const source=text.toLocaleLowerCase(lang).replace(
  /(?<![\d.,])(\d+) manats? (?:(?:və|and) )?(\d{1,2}) (?:qəpik|[gq]apik)s?(?!\p{L})/gu,
  (_,major,minor)=>major+'.'+minor.padStart(2,'0')+' manat');
 const values=[];
 for(const hit of source.matchAll(pattern)){
  const [raw,digit,word]=hit;
  const before=source.slice(0,hit.index),after=source.slice(hit.index+raw.length);
  const clock=raw.match(/^(\d{1,2})(?::\s*([0-5]\d))?\s*([ap])?\.?m?\.?$/u);
  if(clock&&(raw.includes(':')||clock[3])){
   const hour=clock[3]?Number(clock[1])%12+(clock[3]==='p'?12:0):Number(clock[1]);
   values.push({value:hour+':'+(clock[2]||'00'),unit:'time',explicit:true});
   continue;
  }
  const scale=after.match(lang==='en'?/^\s+(thousand|million|billion)\b/u:/^\s+(min|milyon|milyard)(?!\p{L})/u);
  const tail=after.slice(scale?.[0].length||0).trimStart().replace(/^-(?=\p{L})/u,'');
  const code=before.match(/(?:^|\s)(azn|eur|gbp|usd)\s*$/u)?.[1];
  const unit=code?.toUpperCase()||currency[before.trimEnd().at(-1)]||units.find(([,re])=>re.test(tail))?.[0];
  const rawNumber=digit??String(names.get(word.replace(/[- ]/gu,lang==='en'?'-':' ')));
  const value=decimal(rawNumber,lang,scales.get(scale?.[1])||0);
  // bir can also be the indefinite article. A word without a unit can
  // satisfy a written digit but should not force an extra numeric reading.
  if(unit==='coin'&&/^\d{1,2}$/u.test(value)){
   values.push({value:decimal('0.'+value.padStart(2,'0'),lang,0),unit:'AZN',explicit:true});
  }else values.push({value,unit,explicit:!!digit||!!scale||!!unit&&value!=='1'});
 }
 return values;
}

export function quantityCheck(source,lang){
 const wanted=quantities(source,lang);
 if(!wanted.some(v=>v.explicit))return;
 const target=lang==='en'?'az':'en';
 // Match the most specific facts first. The order of mentions can change,
 // but two occurrences cannot be satisfied by a single target amount.
 wanted.sort((a,b)=>Number(b.explicit)-Number(a.explicit)||Number(!!b.unit)-Number(!!a.unit));
 return answer=>{
  const available=quantities(answer,target);
  for(const fact of wanted){
   const index=available.findIndex(other=>fact.value===other.value&&(!fact.unit||fact.unit===other.unit));
   if(index!==-1)available.splice(index,1);
   else if(fact.explicit)return false;
  }
  return !available.some(v=>v.explicit);
 };
}
