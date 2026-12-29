import {fromEnglish,fromAz,knownAzForm} from './transfer-lexicon.js?v=3198bdf977e6defc';

// A copied page can contain discretionary hyphens and a newline at every
// right margin. Do not feed partial words or clauses to the model separately.
// Keep the input field, paragraph breaks, speaker changes and list items intact.
const protectedLine=/[\t<>@#\x60]|https?:\/\/|\bwww\.|^\s*(?:[-+*–—•▪›]|\d+[.)]\s|\d{1,2}:\d{2}|\[)|^[^:\n]{1,36}:\s/iu;
const lineEnd=/[.!?…:;][”’"'»)]*$/u;
const dangling={
 en:/(?:^|\s)(?:the|a|an|of|to|for|with|from|between|and|because|that|would|should|could|which|at|in|on|by)$/iu,
 az:/(?:^|\s)(?:və|və ya|amma|lakin|çünki|əgər|ki|həm də|bir|hər|bütün|bu|həmin)$/iu
};
function unbroken(left,right,lang){
 const a=left.toLocaleLowerCase(lang),b=right.toLocaleLowerCase(lang);
 if(a===b||a.length+b.length>40)return false;
 // A true compound takes precedence. Preserve ambiguous re-sign/re-cover.
 if(lang==='en')return !['re','co','ex','non','pre'].includes(a)&&
  !fromEnglish(a+'-'+b)&&!!fromEnglish(a+b)&&!(fromEnglish(a)&&fromEnglish(b));
 return !fromAz(a+'-'+b)&&knownAzForm(a+b);
}
function joiner(left,right,lang,regular){
 if(!left||!right||protectedLine.test(left)||protectedLine.test(right)||lineEnd.test(left))return;
 const split=left.match(/(?:^|\s)(\p{L}{2,})[-\u00ad]$/u);
 const tail=right.match(/^(\p{Ll}+)(?!\p{L})/u);
 if(split&&tail){
  if(left.endsWith('\u00ad')||unbroken(split[1],tail[1],lang))return 'cut';
  if(regular||split[1]===tail[1]||(lang==='en'?fromEnglish:fromAz)(split[1]+'-'+tail[1]))return 'compound';
  return;
 }
 if(!/[\p{L}\d,)”"»]$/u.test(left)||!/^[\p{L}\d(]/u.test(right))return;
 const expectsMore=left.endsWith(',')||dangling[lang].test(left);
 if(regular)return 'space';
 // For an isolated break require evidence of an unfinished sentence.
 if(left.length<24||left.split(/\s+/u).length<4||!lineEnd.test(right))return;
 if(expectsMore||tail&&/^\p{Lu}/u.test(left)&&left.length>=36&&right.length<=left.length)return 'space';
}
export function printedLines(text,lang){
 if(!/[\r\n\u00ad]/u.test(text))return text;
 const parts=text.split(/(\r\n|\r|\n)/u);
 const lines=parts.map(line=>protectedLine.test(line)?line:line.replace(/(?<=\p{L})\u00ad(?=\p{L})/gu,''));
 const widths=lines.map(line=>line.trim().length);
 for(let i=0;i+2<lines.length;i+=2){
  const left=lines[i].trim(),right=lines[i+2].trim();
  // Each full line must reach the same plausible right margin. A long
  // following word can leave substantially more space on one of them.
  const full=j=>widths[j]>=24&&widths[j]<=140&&widths[j+2]>0&&
   !protectedLine.test(lines[j])&&!protectedLine.test(lines[j+2]);
  const reach=j=>widths[j]+1+lines[j+2].trimStart().split(/\s/u,1)[0].length;
  const fits=j=>full(j)&&Math.max(widths[i],widths[j])<Math.min(reach(i),reach(j));
  const regular=full(i)&&(fits(i-2)||fits(i+2));
  const join=joiner(left,right,lang,regular);
  if(!join)continue;
  lines[i]=lines[i].trimEnd();
  if(join==='cut')lines[i]=lines[i].slice(0,-1);
  lines[i+1]=join==='space'?' ':'';
  lines[i+2]=lines[i+2].trimStart();
 }
 return lines.join('');
}
