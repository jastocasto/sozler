// Keep measured values intact when a compact unit would be decoded as a
// name or part of a word. Leave identifiers and literal spans untouched.
const protectedSpan=/(?:https?:\/\/|www\.)\S+|\x60[^\x60]*\x60|[\w.+-]+@[\w.-]+|[#@][\p{L}\d_-]+/giu;
export function inProse(text,transform){
 let out='',cursor=0;
 for(const {index,0:span} of text.matchAll(protectedSpan)){
  out+=transform(text.slice(cursor,index))+span;
  cursor=index+span.length;
 }
 return out+transform(text.slice(cursor));
}
export function prepareMeasurements(text,source){
 if(!/\d/u.test(text))return text;
 return inProse(text,part=>{
  if(source==='en'){
   part=part.replace(/(?<![\p{L}\d_.])(\d{1,2})h\s*([0-5]?\d)m(?![\p{L}\d_])/gu,
    (_,h,m)=>h+(h==='1'?' hour ':' hours ')+Number(m)+(Number(m)===1?' minute':' minutes'));
   // "Went from" leaves the direction implicit. Give the decoder the
   // direction only for two explicit, comparable, unequal percentages.
   part=part.replace(/\bwent from (\d+(?:\.\d+)?)% to (\d+(?:\.\d+)?)%/giu,(all,a,b)=>
    Number(a)===Number(b)?all:(Number(a)<Number(b)?'increased':'decreased')+' from '+a+'% to '+b+'%');
   part=part.replace(/\bat (\d+(?:[.,]\d+)?)\s*km\/h(?![\p{L}\d])/giu,'at a speed of $1 km/h');
  }
  return part.replace(/(?<![\p{L}\d_])(\d+(?:[.,]\d+)?)(km|kq|kg|cm|mm|ml|mg)(?![\p{L}\d_])/gu,'$1 $2');
 });
}

// A currency change must never be inferred from language alone. Match
// amount and currency together. A mixed-currency comparison stays intact.
function manatAmounts(input,answer){
 if(!/manat|AZN|₼/iu.test(input)||/[$£€₽]|dollar|avro|funt|rubl|lirə|qəpik|\b(?:USD|EUR|RUB|GBP)\b/iu.test(input))return answer;
 const values=new Set();
 const canonical=n=>n.replace(',','.');
 for(const m of input.matchAll(/(?<![\p{L}\d.,])(\d+(?:[.,]\d{1,2})?)\s*(?:AZN|₼|manat(?:dan|da|a|ın|ı|la|dır|lıq)?)(?!\p{L})/giu))values.add(canonical(m[1]));
 if(!values.size)return answer;
 return inProse(answer,part=>part.replace(/(?:[$£€₽]\s*(\d+(?:[.,]\d{1,2})?)(?!\d|[.,]\d)(?:\s+(?:dollars?|pounds?|euros?|rubles?|manats?))?|(?<![\d.,])(\d+(?:[.,]\d{1,2})?)\s+(?:dollars?|pounds?|euros?|rubles?|bucks?)\b)/giu,
  (all,leading,trailing)=>{
   const n=canonical(leading||trailing);
   return values.has(n)?n+(Number(n)===1?' manat':' manats'):all;
  }));
}

export function restoreMeasurements(input,answer,source){
 if(!/\d/u.test(input))return answer;
 if(source==='az'){
  answer=manatAmounts(input,answer);
  // An explicit payment towards rent can lose its purpose even when
  // the amount survives. Never infer renting from the currency or a home.
  const rent=/^(?:mən |biz |o,? |onlar )?kirayəyə (?:(ayda|ildə|həftədə) )?(\d+) manat (?:verir|ödəyir)(?:əm|ik|lər)?[.!]?$/iu.exec(input);
  if(rent){
   const rate=({ayda:'month',ildə:'year',həftədə:'week'})[rent[1]];
   answer=answer.replace(/^((?:I|We|They) pay|(?:He|She) pays) (\d+) manats?(?: (?:a|per) (month|year|week))?(?=[.!]?$)/u,
    (all,actor,amount,frequency)=>amount===rent[2]&&frequency===rate?all+' in rent':all);
  }
 }
 return inProse(answer,part=>{
  if(/\d\s*AZN/u.test(input))part=part.replace(/(\d)AZN\b/gu,'$1 AZN');
  if(/\d\s*°\s*[CF]/iu.test(input))part=part.replace(/(\d)\s*°\s*([CF])(?=[-\s.,!?;:]|$)/gu,'$1 °$2');
  if(/\d\s*km\/(?:saat|h)/iu.test(input))part=part.replace(/(\d)\s*km\/(saat|h)/gu,'$1 km/$2');
  if(/\d:\d{2}/u.test(input))part=part.replace(/(\d{1,2}):\s+(\d{2})(?!\d)/gu,'$1:$2');
  return part;
 });
}
