// Keep offsets in UTF-16 code units. Only mask the copy used to decide
// boundaries. The original spelling and punctuation go to the translator.
const titlePeriod=/(?<![\p{L}\p{N}])(?:Mr|Mrs|Ms|Dr|Prof|Rev|Gen|Sgt|Lt|Capt|Mt|St|prof|dos|akad)\.(?=[ \t]+\p{Lu}(?:\p{L}|\.\s))/gu;
const initialGroup=/(?<![\p{L}\p{N}])(?:\p{Lu}\.[ \t]*){1,5}\p{Lu}\.(?=[ \t]+\p{Lu}\p{Ll})/gu;
const newSentence=/^[ \t]+(?:I|It|He|She|They|We|You|This|That|These|Those|Then|The|Now|But|And|Next|Today|Tomorrow|Yesterday|There|Mən|Sən|Biz|Siz|Onlar|Sonra|İndi|Bu|Amma|Sabah|Dünən)(?!\p{L})/u;
function nameBoundary(match,index,text){
 const rest=text.slice(index+match.length);
 if(newSentence.test(rest))return match;
 // St. can end a street address as well as begin a place name.
 if(match==='St.'&&/(?:^|\s)\d+[A-Za-z]? (?:\p{Lu}[\p{L}’-]* ){1,4}$/u.test(text.slice(0,index)))return match;
 return match.replaceAll('.','x');
}

const numbered=/(?<![\p{L}\d])(?:No|Nos|Fig|Vol|Art|Sec|Ch|pp?|Ref|Tel|Ext|Apt|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec|şək|səh|madd|yan|fev|iyn|iyl|avq|sen|okt|noy|dek)\.(?=[ \t]+\d)/gu;
const continued=/(?<![\p{L}\d])(?:(?:\p{Lu}\.){2,5}|(?:[JS]r|Ltd|Inc|Plc|məs|və s|e\.g|i\.e)\.)(?=[ \t]+\p{Ll})/gu;
export function maskAbbreviations(text){
 return text.replace(titlePeriod,nameBoundary).replace(initialGroup,nameBoundary)
  .replace(numbered,m=>m.slice(0,-1)+'x')
  .replace(continued,m=>m.replaceAll('.','x'))
  .replace(/(?<!\p{L})məs\.(?=[ \t]+\p{Lu})/gu,'məsx')
  .replace(/(?<!\p{L})kv\.(?=[ \t]+(?:km|m|sm|mil)(?!\p{L}))/gu,'kvx')
  .replace(/(?<!\p{L})e\.ə\.(?=[ \t]+\d)/gu,'exəx');
}

// Give the pack the meaning of short labels before it can interpret a
// page as an initial, an identifier as a time, or No. as a negative reply.
export function clarifyReferences(text){
 return text.replace(/\b(room|apartment|office|gate|flight|bus|school|classroom|platform|table|seat|page|building) No\.(?= +\d)/giu,'$1 number')
  .replace(/\b(on|see|to|from|at) p\.(?= +\d)/giu,'$1 page')
  .replace(/\b(on|see|to|from|at) pp\.(?= +\d)/giu,'$1 pages')
  // An address ending in St. stays intact, as does a street number.
  .replace(/\b(in|from|near|to|through|outside|visiting|visited) St\.(?= +\p{Lu}\p{Ll})/gu,'$1 Saint');
}
