// Shared by the offline trainer and on-device inference. Input has no final punctuation.
const interrogatives=/^(?:niyə|necə|neçə|neçəyə|neçədə|neçənci|haçan|nə|nəy[iə]|nəyin|nədən|nəylə|hansı(?:nı|na|ndan|ları)?|kim(?:ə|i|in|dən|lə|lər)?|hara(?:da|dan|ya|nın)?|hardan?|hanı)$/u;
// Bound the stem explicitly: a place noun ending in -dadır is just a statement.
const questionPredicate=/^(?:harada|harda|kim|nə|necə|neçə|neçənci|hansı|hansında|kimlər|nələr|neçədə|neçəyə|kimin|kiminki)(?:d[ıiuü]r|d[ıiuü]|s[əa]n|s[ıiuü]n[ıiuü]z)$/u;
const requestTag=/^(?:deyilmi|elədirmi|doğrudurmu)$/u;

function whIndex(words){
 return words.findIndex((word,i)=>{
  if(!interrogatives.test(word) && !questionPredicate.test(word))return false;
  const previous=words[i-1], next=words[i+1];
  // These are quantifiers, conjunctions and comparisons in ordinary statements.
  if(previous==='bir' && (word==='neçə' || word==='necə') || previous==='hər' && word==='hansı')return false;
  if(previous==='heç' && /^(?:nə|kim|kimə|kimi|kimin|kimdən|kimlə)$/u.test(word))return false;
  if(word==='kimi' && i!==0 || word==='nə' && (next==='isə' || words.slice(i+1).includes('nə') && words.includes('də')))return false;
  return true;
 });
}

export function questionCues(text){
 const lower=text.toLocaleLowerCase('az'),words=lower.match(/[a-zəğıöüşç]+/gu)||[];
 if(!words.length || words.length>32)return [];
 const last=words.at(-1),index=whIndex(words),wh=words[index],cues=[];
 const particle=/(?:[rkqz]|d[ıiuü]|m[ıiuü]ş|[ns][əa]n)m[ıiuü]$/u.test(last);
 const choice=words.indexOf('yoxsa');
 const explicit=/^(?:varmı|yoxmu)$/u.test(last) || requestTag.test(last) ||
  /(?:[dt][ıiuü]r|s[əa]n|s[ıiuü]n[ıiuü]z|d[ıiuü]n|[əa][kq])m[ıiuü]$/u.test(last);
 if(!particle && index<0 && !explicit && choice<1)return [];
 if(particle)cues.push('particle');
 if(explicit)cues.push('explicit-particle');
 if(choice>0 && choice<words.length-1){
  cues.push('choice');
  if(words.length-choice<=3)cues.push('short-alternative');
 }
 if(index>=0){
  cues.push('wh:'+wh,index===0?'wh:first':index===words.length-1?'wh:last':'wh:inside');
  if(wh==='nə' && words[index+1])cues.push('after-nə:'+words[index+1]);
  if(questionPredicate.test(last))cues.push('wh:predicate');
  if(/^(?:neçə|neçədə|neçəyə|neçənci)$/u.test(wh))cues.push('how-many');
  if(/^(?:harada|harda|hara|haraya|haradan|hardan|haçan)$/u.test(wh))cues.push('wh:place-time');
  if(wh==='nə' && /^(?:vaxt|üçün|qədərdir|deməkdir)$/u.test(words[index+1]))cues.push('wh:phrase');
  if(/(?:[dt][ıiuü]n(?:[ıiuü]z)?|[əa](?:k|q|yim|yım))$/u.test(last))cues.push('wh:person-ending');
  if(/(?:[dt][ıiuü]|[ıiuü]r|acaq|əcək|m[ıiuü]ş)(?:m|n|q|k|lar|lər|s[əa]n|s[ıiuü](?:n[ıiuü])?z)?$/u.test(last))cues.push('wh:finite-end');
 }
 if(words.length<=4)cues.push('short');
 if(words.length>=12)cues.push('long');
 if(words[0]==='bəs')cues.push('bəs');
 if(words.includes('siz') || words.includes('sən'))cues.push('address');
 if(/(?:s[əa]n|s[ıiuü](?:n[ıiuü])?z)$/u.test(last))cues.push('second-person');
 if(words.some(w=>/(?:d[ıiuü][ğy][ıiuü]|acağı|əcəyi)(?:n|m)/u.test(w)))cues.push('embedded');
 const reportingVerb=words.slice(0,Math.max(0,index)).some(w=>
  /^(?:soruşdu|dedi)(?:m|n|q|k|nuz|niz|lar|lər)?$/u.test(w));
 if(reportingVerb || words.some(w=>/^(?:bilmirəm|bilmirik|bilmədim|bilirdi|bilirəm|görəsən|dedi|soruşdu)$/u.test(w)))cues.push('report');
 if(/bilmək istə/u.test(lower) || /(?:məlum deyil|dəqiq bilinmir|sualını|bilinmir|xatırlamıram|öyrəndim)(?:$|\s)/u.test(lower))cues.push('indirect');
 if(/(?:sa|sə)(?:m|n|k|q|niz|nız|lər|lar)?$/u.test(words[index+1]||'') && index>=0)cues.push('conditional');
 if(/^(?:var|yox|idi|oldu|olur)$/u.test(last))cues.push('nominal');
 if(words.includes('ki'))cues.push('ki');
 if(words.includes('də') || words.includes('da'))cues.push('additive');
 return cues;
}

// The same exclusions are applied during operating-point selection and inference.
export function canRestoreQuestion(text,cues) {
 return cues.length>0 && /[\p{L}]$/u.test(text) && !/[.!?…:;@/“”«»"\n]/u.test(text)
  && !['embedded','report','indirect','conditional'].some(blocked=>cues.includes(blocked));
}
