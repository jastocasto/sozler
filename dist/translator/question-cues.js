// Shared by the offline trainer and on-device inference. Input has no final punctuation.
export function questionCues(text){
 const words=text.toLocaleLowerCase('az').match(/[a-zəğıöüşç]+/gu)||[];
 if(!words.length || words.length>32)return [];
 const last=words.at(-1),cues=[];
 const particle=/(?:[rkqz]|d[ıiuü]|m[ıiuü]ş|[ns][əa]n)m[ıiuü]$/u.test(last);
 const where=words.findIndex(w=>/^(?:niyə|necə|neçə|neçəyə|harada|haradan|haraya|harda|hardan|hara|hanı|hansı|hansını|nə|nəy[iə]|nədən|kim|kimə|kimin|kimdir|kimsən|nədir|nədi)$/u.test(w));
 if(!particle && where<0)return [];
 if(particle)cues.push('particle');
 if(where>=0){
  const wh=words[where];
  cues.push('wh:'+wh,where===0?'wh:first':where===words.length-1?'wh:last':'wh:inside');
  if(wh==='nə' && words[where+1])cues.push('after-nə:'+words[where+1]);
 }
 if(words.length<=4)cues.push('short');
 if(words.length>=12)cues.push('long');
 if(words[0]==='bəs')cues.push('bəs');
 if(words.includes('siz') || words.includes('sən'))cues.push('address');
 if(/(?:s[əa]n|s[ıiuü](?:n[ıiuü])?z)$/u.test(last))cues.push('second-person');
 if(words.some(w=>/(?:d[ıiuü][ğy][ıiuü]|acağı|əcəyi)(?:n|m)/u.test(w)))cues.push('embedded');
 if(words.some(w=>/^(?:bilmirəm|bilmirik|bilmədim|bilirdi|bilirəm|görəsən|dedi|soruşdu)$/u.test(w)))cues.push('report');
 if(/bilmək istə/u.test(text.toLocaleLowerCase('az')))cues.push('indirect');
 if(/^(?:var|yox|idi|oldu|olur)$/u.test(last))cues.push('nominal');
 if(words.includes('ki'))cues.push('ki');
 if(words.includes('də') || words.includes('da'))cues.push('additive');
 return cues;
}
