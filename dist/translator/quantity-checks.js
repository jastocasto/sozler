// Compare complete alternatives. Never write a new amount into a sentence:
// if the alternatives all disagree with the source, leave selection alone.
import {numberNames} from './clock-readings.js?v=d9a4fa1053fd6ac9';
import {centuryDigits} from './calendar-readings.js?v=b7ee5f7222e27c4e';

// Match rates before distances and metres before treating m as an unknown
// suffix. Never treat a road speed as an amount travelled, or °F as °C.
const units=[
 ['%', /^(?:%|per ?cent(?:age)?\b|faiz\p{L}*)/u],
 ['AZN', /^(?:₼|azn\b|manat(?:s\b|\p{L}*))/u],
 ['coin', /^(?:qəpi[ky]|[gq]apik)\p{L}*/u],
 ['USD', /^(?:\$|usd\b|dollar\p{L}*)/u],
 ['EUR', /^(?:€|eur\b|euros?\b|avro\p{L}*)/u],
 ['GBP', /^(?:£|gbp\b|pounds?\b|funt\p{L}*)/u],
 ['km/h', /^(?:km\s*\/\s*(?:h(?!\p{L})|saat\p{L}*)|(?:kph|kmph)\b|(?:km|kilomet(?:er|re)s?) (?:per|an) hour\b)/u],
 ['mph', /^(?:mph\b|mil\s*\/\s*saat\p{L}*|miles? (?:per|an) hour\b)/u],
 ['mile', /^(?:miles?\b|mil(?:ə|də|dən|dir|in|i|lik)?(?!\p{L}))/u],
 ['m/s', /^(?:m\s*\/\s*(?:s|san|saniyə)(?!\p{L})|(?:m|met(?:er|re)s?) per second\b)/u],
 ['C', /^(?:°\s*c(?!\p{L})|degrees? celsius\b|dərəcə selsi\p{L}*)/u],
 ['F', /^(?:°\s*f(?!\p{L})|degrees? fahrenheit\b|dərəcə (?:farenheyt|fahrenheit)\p{L}*)/u],
 ['century', /^(?:century\b|əsr\p{L}*)/u],
 ['km', /^(?:km(?!\p{L})|kilometr\p{L}*|kilometers?\b)/u],
 ['m', /^(?:m(?![\p{L}/²³])|metr(?:e?s?|ə|də|dən|in|i|lik|dir)(?!\p{L})|meters?\b)/u],
 ['cm', /^(?:(?:sm|cm)(?![\p{L}²³])|santimetr\p{L}*|centimet(?:er|re)s?\b)/u],
 ['mm', /^(?:mm(?![\p{L}²³])|millimetr\p{L}*|millimeters?\b)/u],
 ['kg', /^(?:(?:kg|kq)(?!\p{L})|kilo(?:gram|qram)\p{L}*)/u],
 ['g', /^(?:g(?!\p{L})|qram\p{L}*|grams?\b)/u],
 ['mg', /^(?:m[gq](?!\p{L})|milliqram\p{L}*|milligrams?\b)/u],
 ['l', /^(?:l(?!\p{L})|litr\p{L}*|liters?\b)/u],
 ['ml', /^(?:ml(?!\p{L})|millilitr\p{L}*|milliliters?\b)/u],
 ['sec', /^(?:seconds?\b|secs?\b|saniyə\p{L}*)/u],
 ['min', /^(?:minutes?\b|mins?\b|dəqiqə\p{L}*)/u],
 ['hour', /^(?:hours?\b|hrs?\b|saat\p{L}*)/u],
 ['day', /^(?:days?\b|gün(?:ə|ü|lük|də|dən|ün|dür)?(?!\p{L}))/u],
 ['night', /^(?:nights?\b|gecə(?:yə|si|lik|də|dən|nin|dir)?(?!\p{L}))/u],
 ['week', /^(?:weeks?\b|həftə\p{L}*)/u],
 ['month', /^(?:months?\b|ay(?:a|ı|lıq|da|dan|ın|dır)?(?!\p{L}))/u],
 ['year', /^(?:years?\b|il(?:i|lik|də|dən|in|dir)?(?!\p{L}))/u]
];
// The initial vote compares numbers, money, dates and durations. More
// specific units can disqualify an answer only if another answer passes.
// Otherwise unit recognition alone can change unrelated wording.
const basicUnits=units.filter(([name])=>['%','AZN','coin','USD','EUR','GBP','km','kg','min','hour','day','night','week','month','year'].includes(name));
const physical=new Set(['km','m','cm','mm','kg','g','mg','l','ml','km/h','mph','mile','m/s','C','F']);
const currency={'$':'USD','€':'EUR','₼':'AZN','£':'GBP'};
// Compare in the smallest supported unit with a decimal shift. This
// leaves the output untouched and avoids rounding large or small values.
const metric=new Map([
 ['km',['mm',6]],['m',['mm',3]],['cm',['mm',1]],
 ['kg',['mg',6]],['g',['mg',3]],['l',['ml',3]]
]);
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
 const shifted=integer+fraction.slice(0,shift).padEnd(shift,'0');
 const value=shift?shifted.replace(/^0+(?=\d)/u,''):shifted;
 return value+(rest?'.'+rest:'');
}

function quantities(text,lang,precise){
 const {names,pattern}=forms[lang];
 // Normalize only a complete major + minor currency pair, never a
 // mixed-currency list. Keep decimal punctuation and long identifiers.
 const source=(precise?centuryDigits(text,lang):text).toLocaleLowerCase(lang).replace(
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
  let unit=code?.toUpperCase()||currency[before.trimEnd().at(-1)]||(precise?units:basicUnits).find(([,re])=>re.test(tail))?.[0];
  if(precise&&lang==='az'&&/(?:^|[\s(])(?:saatda|saniyədə)\s+$/u.test(before)){
   // "İki saatda 80 km" is a distance over a duration. Only an
   // uncounted saatda or saniyədə can introduce the rate here.
   const [,prior,time]=before.match(/(?:^|[\s(])(?:(\S+)\s+)?(saatda|saniyədə)\s+$/u);
   if(!names.has(prior)&&!/[\d]|^(?:yarım|neçə|həmin|son|ilk)$/u.test(prior)){
    if(time==='saatda'&&unit==='km')unit='km/h';
    if(time==='saatda'&&unit==='mile')unit='mph';
    if(time==='saniyədə'&&unit==='m')unit='m/s';
   }
  }
  // English may place the time denominator after a second, parenthesized
  // speed in a different unit. Keep both values attached to their units.
  if(precise&&lang==='en'&&/^(?:miles?|km|kilomet(?:er|re)s?) \([^()]{1,36}\) per hour\b/u.test(tail)){
   if(unit==='mile')unit='mph';
   if(unit==='km')unit='km/h';
  }
  const rawNumber=digit??String(names.get(word.replace(/[- ]/gu,lang==='en'?'-':' ')));
  const [base,shift]=precise&&metric.get(unit)||[unit,0];
  const power=scales.get(scale?.[1])||0;
  const value=decimal(rawNumber,lang,power);
  const minus=/(?:^|[\s(=])(?:[-−]|minus |mənfi )$/u.test(before);
  const sign=precise&&minus?'-':'';
  const explicit=!!digit||!!scale||!!unit&&(rawNumber!=='1'||precise&&physical.has(unit));
  // bir can also be the indefinite article. A word without a unit can
  // satisfy a written digit but should not force an extra numeric reading.
  if(unit==='coin'&&/^\d{1,2}$/u.test(value)){
   values.push({value:sign+decimal('0.'+value.padStart(2,'0'),lang,0),unit:'AZN',explicit:true});
  }else values.push({value:sign+value,unit:base,metricValue:shift?sign+decimal(rawNumber,lang,power+shift):undefined,explicit});
 }
 return values;
}

export function quantityCheck(source,lang,precise=true){
 const wanted=quantities(source,lang,precise);
 if(!wanted.some(v=>v.explicit))return;
 const target=lang==='en'?'az':'en';
 // Match the most specific facts first. The order of mentions can change,
 // but two occurrences cannot be satisfied by a single target amount.
 wanted.sort((a,b)=>Number(b.explicit)-Number(a.explicit)||Number(!!b.unit)-Number(!!a.unit));
 return answer=>{
  const available=quantities(answer,target,precise);
  for(const fact of wanted){
   const index=available.findIndex(other=>fact.unit?
    fact.unit===other.unit&&(fact.metricValue??fact.value)===(other.metricValue??other.value):
    fact.value===other.value);
   if(index!==-1)available.splice(index,1);
   else if(fact.explicit)return false;
  }
  return !available.some(v=>v.explicit);
 };
}
