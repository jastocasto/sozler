// The beam is sorted by length-normalized model likelihood. Agreement
// between several paraphrases is helpful in prose. In a short turn a
// single repeated error (the wrong speaker, tense or a lost negative)
// can account for almost all the shared words. Use the most likely
// eligible reading of a simple turn after checking its grammatical cues.
const people=[
 [/(?:^| )mən |(?:[ıiuü]rəm|[ıiuü]ram|d[ıiuü]m|m[ıiuü]ş[əa]m|acağam|əcəyəm|[aə]r[əa]m)$/u,/\bI\b/u],
 [/(?:^| )biz |(?:[ıiuü]r[ıiuü][kq]|d[ıiuü][kq]|m[ıiuü]ş[ıiuü][kq]|acağıq|əcəyik)$/u,/\bwe\b/iu],
 [/(?:^| )(?:sən|siz) |(?:rs[əa]n|rs[ıiuü]n[ıiuü]z|d[ıiuü]n[ıiuü]z|[əa]c[əa][kq]s[əa]n)$/u,/\byou\b/iu]
];
const negative=/\b(?:cannot|never|nothing|no|none|nobody|neither|not|nowhere|hardly|without|no one)\b|n['’]t\b/iu;
const cues=[
 [/(?:^| )niyə /u,/\bwhy\b|\bhow come\b/iu],
 [/(?:^| )(?:harada|haradan|haraya|hara|hardan|harda) /u,/\bwhere\b/iu],
 [/(?:^| )nə vaxt /u,/\bwhen\b|\bwhat time\b/iu],
 [/(?:^| )dünən /u,/\byesterday\b|\blast night\b/iu],
 [/(?:^| )bu gün /u,/\btoday\b/iu],
 [/(?:^| )sabah (?!tezdən|səhər|erkən|namaz|vaxt)/u,/\btomorrow\b/iu],
 [/(?:^| )heç (?:kim|nə|vaxt) |(?:^| )(?:yoxdur|deyil\p{L}*)$|m[əa]d[ıiuü](?:[mnqk]|n[ıiuü]z|l[əa]r)?$|\p{L}{2}m[ıiuü]r(?:[aə]m|s[əa]n|[ıiuü][kq]|s[ıiuü]n[ıiuü]z|l[əa]r)?$|m[əa]y[əa]c[əa][ğyqk]\p{L}*$/u,negative],
 [/(?:malı|məli)(?:y[əa]m|s[əa]n|y[ıi][kq]|s[ıi]n[ıi]z|d[ıi]r|d[ıi]rl[aə]r)$/u,/\b(?:must|should|need|ha(?:ve|s) to|ought to)\b/iu],
 [/(?:^| )\p{L}+[əa] bil(?:ər|ir|mir|məz|dim|dik)\p{L}*$/u,/\b(?:can|could|cannot|can['’]t|couldn['’]t|able|may|might)\b/iu]
];

export function shortUtterance(source,options,scores,original){
 if(source.length>100||!/^\p{L}+(?:[ -]\p{L}+){0,6}[?.!]?$/u.test(source))return original;
 const line=source.toLocaleLowerCase('az').replace(/[?.!]$/u,'');
 // A chain of possessed nouns may describe the location or owner
 // of another noun. Let the coverage scorer handle that context.
 if(/(?:[ıiuü]n[ıiuü]n|[ıiuü]nd[əa]n|[ıiuü]nd[əa]) /u.test(line))return original;
 if(/(?:^| )(?:ki|və|yoxsa|amma|ancaq|çünki) |[əa]nd[əa] |[əa]n kimi /u.test(line))return original;
 const persons=people.filter(([az])=>az.test(line));
 const question=source.endsWith('?');
 if(!question&&persons.length!==1&&!/(?:^| )(?:mənim|bizim|sənin|sizin|mənə|sənə|bizi|sizi|məni|səni|bizə|sizə) /u.test(line))return original;
 let pool=options.map((s,i)=>i).filter(i=>Number.isFinite(scores[i]));
 if(pool.length<2)return original;
 function prefer(test){
  const next=pool.filter(i=>test(options[i]));
  if(next.length)pool=next;
 }
 prefer(s=>!/[“”"«»\uFFFD]/u.test(s)&&/\p{L}/u.test(s)&&s.endsWith('?')===question);
 for(const [az,en] of cues)if(az.test(line))prefer(s=>en.test(s));
 if(persons.length===1)prefer(s=>persons[0][1].test(s));
 if(question)prefer(s=>/^(?:how|when|where|why|what|who|whose|which|is|am|are|was|were|will|would|do|does|did|have|has|had|can|could|may|must|should|shall|isn|aren|wasn|weren|won|wouldn|don|doesn|didn|haven|hasn|hadn|couldn|shouldn)\b/iu.test(s));
 if(/d[ıiuü](?:[mnqk]|n[ıiuü]z)$/u.test(line))
  prefer(s=>!/(?:\b(?:am|will|shall|going to)\b|['’](?:ll|m)\b)/iu.test(s));
 if(/[əa]c[əa][qkyğ](?:[aə]m|[ıi][kq]|s[əa]n|s[ıi]n[ıi]z)$/u.test(line))
  prefer(s=>/\b(?:will|shall|going to|won't)\b|['’]ll\b/iu.test(s));
 // A first-choice fragment should not displace a complete sentence.
 if(pool.includes(original)){
  const prior=options[original];
  prefer(s=>s.length>=prior.length*.5&&s.length<=prior.length*1.65&&
   (!negative.test(prior)||negative.test(s)));
 }
 return pool[0]??original;
}
