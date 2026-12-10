import {speakingInstead} from './clause-readings.js?v=16c97c26198cb782';
// Each row is a meaning-preserving substitution in the stated context.
// Inflected forms are explicit so a rewrite cannot break vowel harmony or agreement.
const az = [
 ['bir deyin görüm','deyə bilərsinizmi'],
 ['amma','lakin'],['ona görə də','bu səbəbdən'],['ona görə ki','çünki'],
 ['indiki vaxtda','hazırda'],['bir az','bir qədər'],['çox vaxt','əksər hallarda'],
 ['bəzən','bəzi hallarda'],['başqa cür','başqa şəkildə'],
 ['bundan başqa','bununla yanaşı'],['bir də ki','üstəlik'],
 ['məncə','mənim fikrimcə'],['mənə elə gəlir ki','hesab edirəm ki'],
 ['xəbər vermək','məlumat vermək'],['xəbər verin','məlumat verin'],
 ['xəbər verə bilərsinizmi','məlumat verə bilərsinizmi'],
 ['xəbər verəcəyəm','məlumat verəcəyəm'],['xəbər verəcəyik','məlumat verəcəyik'],
 ['kömək etmək','yardım göstərmək'],['kömək etdi','yardım göstərdi'],
 ['kömək edəcək','yardım göstərəcək'],['kömək edirik','yardım göstəririk'],
 ['istifadə eləmək','istifadə etmək'],['davam elədi','davam etdi'],
 ['qərar verdik','qərara gəldik'],['birlikdə işləmək','birgə fəaliyyət göstərmək'],
 ['lazım olsa','zərurət yaranarsa'],['lazım olanda','zərurət yarandıqda'],
 ['əgər istəsəniz','arzu etsəniz'],
 ['gələndə','gəldikdə'],['gedəndə','getdikdə'],
 ['bitəndə','bitdikdə'],['başlayanda','başladıqda'],['çatanda','çatdıqda'],
 ['olanda','olduqda'],['olmayanda','olmadıqda'],['gələn il','növbəti il'],
 ['bir az sonra','bir qədər sonra'],['eyni vaxtda','eyni zamanda']
];
const en = [
 ["i'm",'i am'],["we're",'we are'],["you're",'you are'],["they're",'they are'],
 ["i'll",'i will'],["we'll",'we will'],["you'll",'you will'],["they'll",'they will'],
 ["we've",'we have'],["i've",'i have'],["don't",'do not'],["doesn't",'does not'],
 ["didn't",'did not'],["can't",'cannot'],["won't",'will not'],["couldn't",'could not'],
 ["wasn't",'was not'],["weren't",'were not'],["wouldn't",'would not'],
 ["haven't",'have not'],["hasn't",'has not'],['kids','children'],
 ['know if','know whether'],['because of','owing to'],['in my view','in my opinion'],['a bit','somewhat'],
 ['let me know','inform me'],['let us know','inform us'],['right now','at present'],
 ['find out whether','determine whether'],['talk about','discuss'],
 ['get in touch with','contact'],['as soon as possible','at the earliest opportunity']
];
const escape = text => text.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function rewrite(input,rows,style,language) {
 const dictionary = new Map(rows.map(pair=>style==='spoken'?[pair[1],pair[0]]:pair));
 const forms = [...dictionary.keys()].sort((a,b)=>b.length-a.length).map(escape);
 const pattern = new RegExp('(^|[^\\p{L}\\p{M}])('+forms.join('|')+')(?![\\p{L}\\p{M}])','giu');
 // Keep cited speech and proper titles intact.
 return input.split(/(“[^”]*”|«[^»]*»|"[^"]*")/u).map((part,index)=>index%2?part:part.replace(pattern,(whole,prefix,match,offset)=>{
  const lower=match.toLocaleLowerCase(language);
  let replacement=dictionary.get(lower);
  if (!replacement) return whole;
  if (language==='en' && style==='spoken') {
   const tail=part.slice(offset+whole.length);
   // A stressed or sentence-final auxiliary stands on its own ("Yes, we are").
   if (/^(?:i|we|you|they) (?:am|are|will|have)$/u.test(lower) && !/^\s+[a-z]/iu.test(tail)) return whole;
   // Contract have only as an auxiliary. "We have two tickets" names a possession.
   if (/^(?:i|we) have$/u.test(lower) && !/^\s+(?:[a-z]+(?:ed|en)|been|done|gone|had|heard|kept|left|lost|made|met|paid|put|read|run|said|seen|sent|set|told|won|written)\b/iu.test(tail)) return whole;
  }
  if (language==='en') replacement=replacement.replace(/^i(?= |')/u,'I');
  return prefix+(match[0]===match[0].toLocaleUpperCase(language)
   ? replacement[0].toLocaleUpperCase(language)+replacement.slice(1):replacement);
 })).join('');
}
function discourseStyle(text,style){
 if(style==='formal')return text.replace(/^(?:Nə yaxşı ki|Yaxşı ki), /u,'Xoşbəxtlikdən, ')
  .replace(/^Sən demə, (.+)$/u,(whole,clause)=>speakingInstead(clause)||/^qoy /iu.test(clause)?whole:'Məlum olur ki, '+clause);
 return text.replace(/^Xoşbəxtlikdən, /u,'Yaxşı ki, ').replace(/^Məlum olur ki, /u,'Sən demə, ');
}
export function readings(text,language) {
 const rows=language==='az'?az:en;
 return [['spoken','Conversational'],['formal','More formal']].map(([style,label])=>({
  label,text:rewrite(language==='az'?discourseStyle(text,style):text,rows,style,language)
 })).filter(row=>row.text!==text);
}
