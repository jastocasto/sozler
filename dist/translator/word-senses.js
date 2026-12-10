// Contexts describe a reading of a noun, separately from the sentence in
// which it occurs. @ marks the word being interpreted. Conflicting local
// evidence blocks a reading; commas remain available for lists of peers.
const animals = /(?:maral|bizon|cüyür|buynuz|otla[ydm]|sürü|ayılar|vəhşi heyvan)/u;
const birdsAz = /(?:ördək|leylək|qu quş|pinqvin|qanad|dimdi[kəy]|lələk|qaqılda|yumurtla|quşlar|göl\S* üz|(?:iki|üç|dörd|beş|bir neçə|\d+) @ üz(?:ür|dü|ən))/u;
const birdsEn = /\b(?:wings?|feathers?|beaks?|birds?|birdwatch\w*|ornitholog\w*|storks?|herons?|geese|flock|fledglings?|nesting|migrat\w*)\b/u;
const cook = /(?:sürtgəc|rəndələ|salat|tərəvəz|kartof|soğan|kələm|badımcan|pomidor|xiyar|doğra|qabı[ğq]\S* soy)/u;
const watercourse = /@ (?:sahil|məcr|yatağ|axın|dayaz|quruy|çim(?:ir|di|mək)|mənbəyi)|körpü|daşqın|@ keçmək|@ (?:okean|dəniz)\S* (?:ax|tökül)/u;
const water = /\b(?:freshwater|groundwater|drinking water|springwater|water bubb\w*|water gush\w*|water welled|water flows?|drink\w* (?:water )?from|filled (?:our|their|the|a) bottles?)\b/u;
const mechanics = /\b(?:suspension|coil|coiled|compression|mattress|winding|shock absorber)\b/u;
const season = /\b(?:winter|season|blossom\w*|semester|summer|autumn|next|last|this)\b/u;
const shelterDirection = /(?:yağışdan|fırtınadan|soyuqdan|qorunmaq|daldalan|(?:evə|daxmaya|mağaraya|sığınacağa|kölgəsinə|altına|yanına|qoynuna) @)/u;
const shelterLocations=new Map(Object.entries({evə:'evdə',daxmaya:'daxmada',mağaraya:'mağarada',sığınacağa:'sığınacaqda',kölgəsinə:'kölgəsində',altına:'altında',yanına:'yanında',qoynuna:'qoynunda'}));
const rules = {
 az: [
  {word:'sığın', singular:'moose', plural:'moose', accepts:['elk'], cues:[animals,/(?:meşədə|qoruqda) (?:bir|iki|üç|dörd) @|@ (?:gördü|görmüş|otlay|balası)/u],
   block:[shelterDirection], young:['calf','calves'], carriers:[['maral','deer','deer'],['zürafə','giraffe','giraffes'],['fil','elephant','elephants']]},
  {word:'sığın', verb:true, cues:[/(?:evə|daxmaya|mağaraya|sığınacağa|kölgəsinə|altına|yanına|qoynuna) @$/u], accepts:/\b(?:tak(?:e[ns]?|ing)|took|seek(?:s|ing)?|sought|find(?:s|ing)?|found) (?:refuge|shelter)\b|\bshelter(?:s|ed|ing)? (?:in|under|from)\b/iu},
  {word:'qaz', singular:'goose',plural:'geese', cues:[birdsAz],block:[/@ (?:boru|sayğac|iy[i ]|sız|kəmər|yata[ğq]|oca[ğq]|soba|qazan|plitə)|(?:təbii|zəhərli|torpağı|çuxur|quyu|yeri) @/u],
   carriers:[['ördək','duck','ducks'],['pinqvin','penguin','penguins']]},
  {word:'kök',singular:'carrot',plural:'carrots', cues:[cook],block:[/ağac|bitki|tənlik|kvadrat|riyazi|səbəb|kökəl|arıq|\p{L}{2,}(?:ın|in|un|ün) @|@ (?:qadın|kişi|uşaq|pişik)/u],
   carriers:[['turp','radish','radishes']]},
  {word:'çay',singular:'river',plural:'rivers', accepts:['stream','streams'], cues:[watercourse],
   block:[/dəmlə|stəkan|fincan|samovar|çaydanı|süfrə/u],carriers:[['kanal','canal','canals'],['göl','lake','lakes']]},
  {word:'çay',singular:'tea',plural:'teas',cues:[/dəmlə|stəkan|fincan|samovar|@ (?:şəkər|limon|iç(?:di|ir|ə|mək|məkdə|dik|diy))/u],
   block:[watercourse],carriers:[['qəhvə','coffee','coffees']]},
 ],
 en: [
  {word:'moose',plural:'moose',target:'sığın',cues:[/\b(?:antlers?|herd|deer|bison|graz\w*|wildlife|forest|calf|calves|elk)\b/u],
   carriers:[['maral','deer','deer'],['zürafə','giraffe','giraffes']]},
  {word:'crane',plural:'cranes',target:'durna',cues:[birdsEn],block:[/\b(?:construction|steel beams?|operator|girders?|hoist\w*)\b|tower @|@ (?:lifted|lifts) (?:the |a )?(?:load|beam)/u],
   carriers:[['flaminqo','flamingo','flamingos'],['pelikan','pelican','pelicans']]},
  {word:'seal',plural:'seals',target:'suiti',cues:[/\b(?:flippers?|pups?|colony|swam|swimming|sea lions?|walrus\w*|penguins?|bask\w*|dive|diving|ice floe)\b/u],block:[/\b(?:envelope|document|wax|approval|signature|gasket|rubber|valve|hatch)\b/u],
   carriers:[['delfin','dolphin','dolphins']]},
  {word:'spring',plural:'springs',target:'bulaq',cues:[water],block:[season,mechanics],
   carriers:[['şəlalə','waterfall','waterfalls'],['fəvvarə','fountain','fountains']]},
  {word:'spring',plural:'springs',target:'yay',cues:[mechanics],block:[water,season],
   carriers:[['piston','piston','pistons']]},
  {word:'bat',plural:'bats',target:'dəyənək',cues:[/\b(?:baseball|softball|batter|home run|pitcher|batting)\b/u],block:[/\b(?:wings?|flew|flapping|cave|mammals?)\b/u],
   carriers:[['çəkic','hammer','hammers']]},
 ]
};

const shapes={bulaq:'soft',dəyənək:'soft',ördək:'soft'};
const tokens=/[\p{L}\p{M}]+|\d+/gu;
const likely={};
for(const [language,entries] of Object.entries(rules)){
 const prefixes=new Set(entries.flatMap(({word,plural})=>language==='en'?[word,plural]:[shapes[word]?word.slice(0,-2):word]));
 likely[language]=new RegExp('(?:^|[^\\p{L}\\p{M}])(?:'+[...prefixes].join('|')+')'+(language==='en'?'(?![\\p{L}\\p{M}])':''),'u');
}
const barriers=/[.;:!?…\n“”«»"—]/u;
const protectedToken=/https?:\/\/\S+|\S+@\S+|\x60[^\x60]*\x60/giu;
function words(text,language){return Array.from(text.matchAll(tokens),m=>({key:m[0].toLocaleLowerCase(language),text:m[0],start:m.index,end:m.index+m[0].length}));}
function capitalized(value,example,lang){
 return /^\p{Lu}/u.test(example)?value.charAt(0).toLocaleUpperCase(lang)+value.slice(1):value;
}

let loading;
async function vocabulary(){
 if(!loading)loading=(async()=>{
  const morph=globalThis.SozMorphology||(await import('../morphology.js?v=a7e9dae75e67dd9c')).default||globalThis.SozMorphology;
  const conjugation=globalThis.ConjugationEngine||(await import('../conjugation-engine.js?v=6c8a3da80ae90327')).default||globalThis.ConjugationEngine;
  return buildVocabulary(morph.declension,conjugation.make);
 })().catch(()=>{loading=null;return null;});
 return loading;
}

function buildVocabulary(declension,conjugate){
 const tables=new Map(),maps=new Map();
 function paradigm(word){
  if(!tables.has(word)){
   const forms=declension(word,shapes[word]).flatMap(p=>p.rows.flatMap(row=>[row.singular,row.plural]));
   tables.set(word,forms);
  }
  return tables.get(word);
 }
 function conversion(from,to){
  const key=from+' '+to;
  if(maps.has(key))return maps.get(key);
  const result=new Map(),target=paradigm(to);
  paradigm(from).forEach((form,i)=>{
   const value=target[i];
   // Syncretic forms (e.g. accusative vs possessive) can diverge on the
   // replacement. Leave those to the ordinary model.
   if(!result.has(form))result.set(form,value);
   else if(result.get(form)!==value)result.set(form,null);
  });
  maps.set(key,result);return result;
 }
 const shelterVerbs=new Map();
 for(const tense of ['imperative','present','past','perfect','past_perfect','future','past_continuous']){
  for(const negative of [false,true])for(let person=0;person<6;person++){
   const form=verb=>conjugate({stem:verb},tense,person,negative);
   shelterVerbs.set(form('sığın'),{find:'sığınacaq '+form('tap'),take:'pənah '+form('apar')});
  }
 }
 const byForm={az:new Map(),en:new Map()};
 for(const [source,entries] of Object.entries(rules))for(const entry of entries){
  const forms=source==='en'?[entry.word,entry.plural]:entry.verb?shelterVerbs.keys():paradigm(entry.word);
  for(const form of new Set(forms)){
   if(!byForm[source].has(form))byForm[source].set(form,[]);
   byForm[source].get(form).push(entry);
  }
 }
 return {byForm,paradigm,conversion,shelterVerbs};
}

function neighborhood(text,all,at,entry,forms){
 // Stop at another occurrence of the same lexeme or a new clause. Preserve
 // the commas used in lists. Nearby evidence should belong to this noun.
 let first=at,last=at;
 function canExtend(edge,next){
  const left=Math.min(edge,next),right=Math.max(edge,next);
  return !barriers.test(text.slice(all[left].end,all[right].start))&&
   !/^(?:but|whereas|although|while|however|amma|lakin|halbuki)$/u.test(all[next].key)&&!forms.get(all[next].key)?.includes(entry);
 }
 while(first>0&&at-first<7&&canExtend(first,first-1))first--;
 while(last+1<all.length&&last-at<7&&canExtend(last,last+1))last++;
 return all.slice(first,last+1).map((w,i)=>i+first===at?'@':w.key).join(' ');
}

function candidates(entry,token,source,vocab,context,previous){
 if(entry.verb){
  const location=shelterLocations.get(previous?.key);
  const verb=vocab.shelterVerbs.get(token.key);
  return location&&verb?[{replacement:verb.find,preEdit:{token:previous,replacement:location},accepts:entry.accepts},{replacement:verb.take,accepts:entry.accepts}]:[];
 }
 return entry.carriers.flatMap(([azNoun,enSingular,enPlural])=>{
  if(source==='az'){
   const replacement=vocab.conversion(entry.word,azNoun).get(token.key);
   if(!replacement)return [];
   const alternatives=entry.word==='sığın'&&context.includes('maral')?[]:entry.accepts||[];
   return [{replacement,carrier:azNoun,carrierSource:new Set(vocab.paradigm(azNoun)),
    back:new Map([[enSingular,entry.singular],[enPlural,entry.plural]]),
    accepts:new Set([entry.singular,entry.plural,...alternatives])}];
  }
  const plural=entry.plural===entry.word?/(?:these|those|several|many|two|three|four|\d+) @(?= |$)|@ (?:are|were|have)(?= |$)/u.test(context):token.key===entry.plural;
  return [{replacement:plural?enPlural:enSingular,carrier:enSingular,carrierSource:new Set([enSingular,enPlural]),
   back:vocab.conversion(azNoun,entry.target),accepts:new Set(vocab.paradigm(entry.target))}];
 });
}

export async function sensesFor(text,source){
 if(!likely[source]?.test(text.toLocaleLowerCase(source)))return [];
 const vocab=await vocabulary();
 if(!vocab)return [];
 const all=words(text,source),forms=vocab.byForm[source],plans=[];
 const protectedRanges=Array.from(text.matchAll(protectedToken),m=>[m.index,m.index+m[0].length]);
 for(const [i,token] of all.entries()){
  if(!forms.has(token.key)||protectedRanges.some(([a,b])=>a<token.end&&b>token.start))continue;
  if(i>0&&/^(?:mr|mrs|ms|dr|professor|prof)$/u.test(all[i-1].key)&&/^\p{Lu}/u.test(token.text))continue;
  // These English headwords can also be verbs (“seal the tank”, “crane
  // their necks”). Animal vocabulary farther away cannot turn them into nouns.
  if(source==='en'&&(/^(?:please|must|should|may|might|will|we|they|you)$/u.test(all[i-1]?.key)||
    /^(?:the|their|its|his|her|our|this|it|those|into)$/u.test(all[i+1]?.key)))continue;
  const relevant=forms.get(token.key).map(entry=>({entry,context:neighborhood(text,all,i,entry,forms)}))
   .filter(({entry,context})=>entry.cues.some(c=>c.test(context))&&!entry.block?.some(c=>c.test(context)));
  if(relevant.length!==1)continue;
  const {entry,context}=relevant[0];
  const options=candidates(entry,token,source,vocab,context,all[i-1]).filter(plan=>!all.some(w=>plan.carrierSource?.has(w.key)));
  if(options.length){
   const plainNoun=source==='az'&&!entry.verb&&vocab.paradigm(entry.word).slice(0,2).includes(token.key);
   plans.push({token,options,entry,source,plainNoun,context});
  }
 }
 return plans;
}

// Retry a supported reading only when the first translation missed it. Treat
// every inserted noun as temporary until its translated occurrence is located.
// A failed alignment, a collision or lost number leaves the original intact.
export function senseRetry(text,plans,answer,attempt=0){
 if(!plans.length)return null;
 const source=plans[0].source,target=source==='az'?'en':'az';
 const originalWords=words(answer,target),choices=[],groups=new Map();
 for(const plan of plans){
  const accepts=plan.options[0].accepts;
  const sufficient=accepts instanceof RegExp?accepts.test(answer):
   originalWords.filter(w=>accepts.has(w.key)).length>=plans.filter(p=>p.entry===plan.entry).length;
  if(sufficient)continue;
  const available=plan.options.filter(o=>!o.back||(!originalWords.some(w=>o.back.has(w.key))&&(!groups.has(o.carrier)||groups.get(o.carrier).entry===plan.entry)));
  const option=available[attempt];
  if(!option)continue;
  if(option.back){
   if(!groups.has(option.carrier))groups.set(option.carrier,{back:option.back,entry:plan.entry,count:0});
   groups.get(option.carrier).count++;
  }
  choices.push({...option,token:plan.token,plan});
 }
 if(!choices.length)return null;
 const edits=choices.flatMap(choice=>choice.preEdit?[choice.preEdit,choice]:[choice]);
 const sameTokens=new Set(originalWords.map(w=>w.text));
 const sourceTokens=words(text,source);
 const keepTokens=sourceTokens.filter((w,i)=>sameTokens.has(w.text)&&(/^\d+$/u.test(w.key)||
  (i>0&&/^\p{Lu}/u.test(w.text)&&!plans.some(p=>p.token.start===w.start)))).map(w=>w.text);
 function rewrite(start=0,end=text.length){
  let result='',offset=start;
  for(const choice of edits){
   const {token,replacement}=choice;
   if(token.start<start||token.end>end)continue;
   result+=text.slice(offset,token.start)+capitalized(replacement,token.text,source);
   offset=token.end;
  }
  return result+text.slice(offset,end);
 }
 function restore(candidate){
  if(!candidate)return null;
  const literals=text.match(/https?:\/\/[^\s]+|[^\s@]+@[^\s@]+/gu)||[];
  if(literals.some(literal=>answer.includes(literal)&&!candidate.includes(literal)))return null;
  const items=words(candidate,target),edits=[];
  if(originalWords.length>=6&&items.length<originalWords.length*0.6)return null;
  if(keepTokens.some(required=>!items.some(w=>w.text===required)))return null;
  for(const choice of choices){
   if(!choice.back&&!choice.accepts.test(candidate))return null;
   if(choice.back&&items.some(w=>choice.carrierSource.has(w.key)&&!choice.back.has(w.key)))return null;
  }
  for(const {back,count} of groups.values()){
   const hits=items.filter(w=>back.has(w.key));
   if(hits.length!==count||hits.some(w=>!back.get(w.key)))return null;
   for(const word of hits)edits.push({...word,replacement:capitalized(back.get(word.key),word.text,target)});
  }
  let result=candidate;
  for(const edit of edits.sort((a,b)=>b.start-a.start))result=result.slice(0,edit.start)+edit.replacement+result.slice(edit.end);
  for(const {plan} of choices){
   if(plan.source!=='az'||!plan.entry.young)continue;
   const animal=plan.entry.singular;
   if(/@ bala(?:sı|ları)/u.test(plan.context)){
    // Bala after an animal's genitive names its young. “Son” and “daughter”
    // introduce human kinship and a sex that this construction leaves open.
    const young=new RegExp("("+animal+")[’']s (children|sons|daughters|child|son|daughter)\\b",'iu');
    result=result.replace(young,(_,word,noun)=>word+' '+plan.entry.young[Number(/^(?:children|sons|daughters)$/iu.test(noun))]);
   }
   if(/(?:^| )otlay(?:ır|an|anda)/u.test(plan.context)){
    // The compact model sometimes spells grazing as “grasing” or predicts
    // “grasping”. Repair only the predicate belonging to this grazing animal.
    const grazing=new RegExp('('+animal+' (?:is|are|was|were) )(?:grasing|grasping|grazed)\\b','iu');
    result=result.replace(grazing,'$1grazing');
   }
  }
  return result;
 }
 return {rewrite,restore};
}

// The aligner occasionally attaches the preceding conjunction or the first
// preposition of an adjacent phrase to a one-word highlight.
export function formatSenseSelection(english,plans,selected,before){
 if(!english||!plans.length)return english;
 if(plans.length===1&&plans[0].token.text===selected.trim()){
  const {entry,plainNoun}=plans[0];
  if(plainNoun){
   const hits=words(english,'en').filter(w=>w.key===entry.singular||w.key===entry.plural);
   if(hits.length===1)return hits[0].text;
  }
  if(entry.verb&&entry.accepts.test(english))return english.replace(/ (?:in|under|at|from)$/iu,'');
 }
 if(/\p{L}(?:da|də)\s*$/iu.test(before))return english.replace(/ (?:in|at)$/iu,'');
 return english;
}
