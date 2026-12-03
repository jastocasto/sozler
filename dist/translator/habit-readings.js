// Both languages can express familiarity with an activity without implying
// that the activity happened in the past. Translate its arguments in a finite
// clause, then recover the construction only if the model preserves its verb
// and the person of its subject.
const englishCue = /\b(?:used|use) to\b/iu;
const azerbaijaniCue = /(?:mağa|məyə) (?:alış|öyrəş)/iu;
const actions = ('accept answer ask attend bake be begin borrow bring buy call carry catch change check clean climb come cook cross cycle dance do drink drive eat explain feed feel find finish follow forget get give go grow have hear help keep learn leave listen live look lose make meet miss move need open order pay pick plan play practice practise prepare put read receive remember rent reply return ride run say see sell send share shop show sing sit sleep speak spend stand start stay stop study swim take talk teach tell think travel try turn understand use visit wait wake walk wash watch wear win work write').split(' ');
const englishPeople = ['I','you','they','we','you','they'];
const initial = (text,lang) => text[0].toLocaleUpperCase(lang)+text.slice(1);
let loading;

export async function habitGrammarFor(text,lang){
 if(!(lang==='en'?englishCue:azerbaijaniCue).test(text))return null;
 if(!loading)loading=build().catch(()=>{loading=null;return null;});
 return (await loading)?.prepare;
}

export async function habitAlternative(text,lang){
 if(!await habitGrammarFor(text,lang)||/[\n;:“”«»"]/u.test(text))return null;
 const {gerunds,alternates}=await loading;
 if(lang==='en'){
  const reading=parseEnglish(text,gerunds);
  if(!reading||reading.aspect==='habit')return null;
  return {label:'More formal',text:text.replace(/\bused to\b/iu,'accustomed to')};
 }
 const match=/((?:mağa|məyə) )([\p{L}]+?)(m[ıiuü])?([.!?…]*)$/iu.exec(text);
 if(!match)return null;
 const pair=alternates.get(match[2].toLocaleLowerCase('az'));
 if(!pair)return null;
 const particle=match[3]?'m'+pair.questionVowel:'';
 return {label:'Alternative',text:text.slice(0,match.index)+match[1]+pair.word+particle+match[4]};
}

async function build(){
 const [azModule,enModule]=await Promise.all([import('../conjugation-engine.js?v=8ced3bbdbca4ecaa'),import('../conjugation-english.js?v=b33688c709094d57')]);
 const az=globalThis.ConjugationEngine||azModule.default;
 const en=globalThis.ConjugationEnglish||enModule.default;
 const gerunds=new Map(actions.map(base=>[en.principal(base).ing,base]));
 const want={stem:'istə'},accustomed={stem:'öyrəş'};
 const wants=new Map(),forms=new Map(),alternates=new Map();
 function spellings(stem,tense,person,negative){
  const full=az.make({stem},tense,person,negative);
  if(tense!=='perfect'||(person!==2&&person!==5))return [full];
  const short=az.make({stem},'converb_ip',person,negative)+(person===5?(stem==='alış'?'lar':'lər'):'');
  return person===2?[full,short,full.replace(/d[ıiuü]r$/u,'')]:[full,short];
 }
 for(let person=0;person<6;person++){
  wants.set(az.make(want,'present',person,false),person);
  for(const stem of ['öyrəş','alış']){
   for(const [tense,aspect] of [['perfect','familiar'],['present','adapting'],['past','adapted'],['past_perfect','hadAdapted'],['past_continuous','wasAdapting']]){
    for(const negative of [false,true]){
     const reading={aspect,person,negative};
     const other=spellings(stem==='alış'?'öyrəş':'alış',tense,person,negative);
     spellings(stem,tense,person,negative).forEach((form,i)=>{
      forms.set(form,reading);
      alternates.set(form,{word:other[i],questionVowel:az.harmony(other[i]).I});
     });
    }
   }
  }
 }
 // Only past habits need the lexical stem changes in getmək → gedirdim.
 // The infinitive in an adaptation already supplies its own case ending.
 let profiles;
 async function prepare(text,lang){
  if(/[\n;:“”«»"]/u.test(text))return null;
  if(lang==='az')return fromAzerbaijani(text,forms,az,en);
  const reading=parseEnglish(text,gerunds);
  if(!reading)return null;
  if(reading.aspect==='habit'&&!profiles){
   if(!globalThis.WORD_CONJUGATIONS)await import('../conjugation-data.js?v=03c5d75d8e812970').catch(()=>null);
   profiles=globalThis.WORD_CONJUGATIONS;
   if(!profiles)return null;
  }
  return toAzerbaijani(reading,wants,profiles,accustomed,az);
 }
 return {prepare,gerunds,alternates};
}

function fromAzerbaijani(text,forms,az,en){
 const match=/^(.*?)([\p{L}]+)(?:mağa|məyə)\s+([\p{L}]+)([.!?…]*)$/iu.exec(text);
 if(!match)return null;
 const [,front,stem,ending,punctuation]=match;
 if(/,|(?:^|\s)(?:ki|amma|lakin|halbuki)(?=\s)|(?:məyə|mağa)\s/u.test(front.replace(/^(?:O|Bu), /iu,'')))return null;
 const key=ending.toLocaleLowerCase('az'),bare=key.replace(/m[ıiuü]$/u,'');
 const reading=forms.get(bare);
 if(!reading)return null;
 const question=punctuation.includes('?')||key!==bare;
 const {person,aspect,negative}=reading;
 // These sentence adverbs modify the adjustment itself, unlike times and
 // objects inside the activity. Leave ambiguous medial adverbs in place.
 let modifier='';
 const prefix=front.replace(/^((?:(?:mən|sən|o|biz|siz|onlar),? )?)(yavaş-yavaş|tədricən|hələ də|hələ|artıq) /iu,(_,subject,adverb)=>{
  modifier=adverb.toLocaleLowerCase('az');return subject;
 });
 const infinitive=az.make({stem:stem.toLocaleLowerCase('az')},'infinitive',person,false);
 let activity=prefix+infinitive;
 // Without a manner cue, tez durmaq is the ordinary expression for rising early.
 activity=activity.replace(/^((?:(?:mən|sən|o|biz|siz|onlar),? )?)tez (?:durmaq|qalxmaq)$/iu,'$1səhər erkən qalxmaq');
 const auxiliary=az.make({stem:'istə'},'present',person,false);
 const input=initial(activity+' '+auxiliary+'.','az');
 return {input,render(answer){
  const action=/^([^,.!?]{1,60}?) (wants?) to ([a-z]+)([^.!?]*?)[.!?…]*$/iu.exec(answer);
  if(!action)return null;
  if(!actions.includes(action[3].toLowerCase()))return null;
  let subject=action[1];
  if(/\b(?:said|says|thinks?|that|when|if|don't|doesn't|not)\b/iu.test(subject))return null;
  // Protect the subject carried by the Azerbaijani suffix even when omitted.
  const pronoun=/^(I|you|he|she|it|we|they)$/iu.test(subject);
  if(![2,5].includes(person)&&subject.toLowerCase()!==englishPeople[person].toLowerCase())return null;
  if(person===5&&pronoun&&!/^they$/iu.test(subject))return null;
  if(person===2&&/^(?:she|he)$/iu.test(subject))subject='they';
  const gerund=en.principal(action[3].toLowerCase())?.ing;
  if(!gerund)return null;
  if(subject!=='I'&&pronoun)subject=subject.toLowerCase();
  const am=subject==='I'?'am':action[2].toLowerCase()==='wants'&&subject!=='they'?'is':'are';
  const past=am==='are'?'were':'was';
  let aux=am,body='used to ';
  if(aspect==='adapting')body='getting '+body;
  if(aspect==='wasAdapting'){aux=past;body='getting '+body;}
  if(aspect==='hadAdapted'){aux='had';body='got '+body;}
  if(aspect==='adapted'){aux=negative||question?'did':'';body=(aux?'get':'got')+' '+body;}
  const adverb=modifier==='artıq'?'already ':modifier==='yavaş-yavaş'||modifier==='tədricən'?'gradually ':
   modifier.startsWith('hələ')&&(!negative||modifier==='hələ də')?'still ':'';
  const yet=modifier==='hələ'&&negative?' yet':'';
  const head=question?[aux,subject]:[subject,aux];
  const phrase=[...head,adverb.trim(),negative?'not':'',body+gerund+action[4]+yet].filter(Boolean).join(' ');
  return initial(phrase,'en')+(question?'?':punctuation);
 }};
}

// A past habit takes a bare verb. Familiarity or adaptation takes a gerund.
// This excludes the passive-purpose construction in “is used to cut bread”.
function parseEnglish(text,gerunds){
 const s=text.replaceAll('’',"'");
 const subject="(I|you|we|they|he|she|[A-Z][a-z]+)";
 const match=(pattern)=>new RegExp('^'+pattern+' ([a-z]+)([^.!?]*?)([.!?…]*)$','iu').exec(s);
 let m=match(subject+" (used to|never used to|didn't use to|did not use to)");
 let aspect='habit',negative=false,never=false,question=false;
 if(m){negative=m[2].toLowerCase()!=='used to';never=/never/iu.test(m[2]);}
 else{
  m=match('did '+subject+' (use to)');
  if(m)question=true;
  else{
   // Expand subject contractions before matching the copula.
   const expanded=s.replace(/^I'm\b/iu,'I am').replace(/^(you|we|they)'re\b/iu,'$1 are').replace(/^(he|she)'s\b/iu,'$1 is')
    .replace(/\baren't\b/iu,'are not').replace(/\bisn't\b/iu,'is not');
   const statement=/^([\p{L}]+) (am|are|is|got) (not |)(getting |)used to ([a-z]+)([^.!?]*?)([.!?…]*)$/iu.exec(expanded);
   const interrogative=/^(am|are|is) ([\p{L}]+) (not |)(getting |)used to ([a-z]+)([^.!?]*?)([.!?…]*)$/iu.exec(expanded);
   if(!statement&&!interrogative)return null;
   const row=statement||interrogative;
   const actor=statement?row[1]:row[2],copula=(statement?row[2]:row[1]).toLowerCase();
   if(copula!=='got'&&copula!==englishCopula(actor))return null;
   const gerund=row[5].toLowerCase(),base=gerunds.get(gerund);
   if(!base||/^(?:working (?:conditions|hours|class|capital|dogs)|reading (?:glasses|material)|running (?:water|shoes|costs)|living (?:conditions|expenses)|swimming (?:pools?|lessons)|shopping (?:malls?|centres?|carts?))\b/iu.test(gerund+row[6]))return null;
   aspect=copula==='got'?'adapted':row[4]?'adapting':'familiar';
   return englishParts(actor,base,row[6],row[7],aspect,Boolean(row[3]),false,Boolean(interrogative));
  }
 }
 const [,actor,,verb,tail,end]=m;
 if(!actions.includes(verb.toLowerCase())||verb.toLowerCase()==='be')return null;
 return englishParts(actor,verb.toLowerCase(),tail,end,aspect,negative,never,question);
}

function englishCopula(subject){return /^I$/iu.test(subject)?'am':/^(?:you|we|they)$/iu.test(subject)?'are':'is';}
function englishParts(subject,verb,tail,end,aspect,negative,never,question){
 const person={i:0,you:1,he:2,she:2,we:3,they:5}[subject.toLowerCase()];
 if(person===undefined&&(!/^\p{Lu}\p{Ll}+$/u.test(subject)||/^(?:This|That|It|There|Who|What|How|Where|When|Someone|Nobody)$/u.test(subject)))return null;
 // An additional finite clause can move around the carrier verb. Defer it to
 // the full model instead of risking a change of scope or a lost clause.
 if(/[,;:]|\b(?:and|but|because|while|when|although|until|that|if|so that)\b/iu.test(tail))return null;
 return {subject,person:person??2,verb,tail,end,aspect,negative,never,question:question||end.includes('?')};
}

function toAzerbaijani(reading,wants,profiles,accustomed,az){
 const {subject,person,verb,tail,end,aspect,negative,never,question}=reading;
 let activity=verb+tail;
 if(verb==='walk')activity=activity.replace(/^walk (to work|to school|home)\b/iu,(_,dest)=>
  ({'to work':'go to the workplace on foot','to school':'go to school on foot',home:'go home on foot'})[dest.toLowerCase()]);
 activity=activity.replace(/\bat night$/iu,'at nighttime');
 const input=subject+(person===2?' wants':' want')+' to '+activity+'.';
 return {input,render(answer){
  const m=/^(.*?)([\p{L}]+m[əa][kq]) (istəyir[\p{L}]*?)[.!?…]*$/iu.exec(answer);
  if(!m)return null;
  const wantPerson=wants.get(m[3].toLocaleLowerCase('az'));
  if(wantPerson!==person&&!(person===1&&wantPerson===4))return null;
  const infinitive=m[2].toLocaleLowerCase('az'),stem=infinitive.slice(0,-3);
  let words=m[1];
  if(/^go (?:to the workplace|to school|home) on foot/iu.test(activity)&&!words.includes('piyada'))return null;
  if(!englishPeople.some(p=>p.toLowerCase()===subject.toLowerCase())&&!/^(?:he|she)$/iu.test(subject)&&
    !words.includes(subject))return null;
  let finite;
  if(aspect==='habit'){
   const profile=profiles?.verbs?.[infinitive]||{stem,vowelStem:profiles?.stemReview.vowelStems[infinitive]};
   if(profile.blocked||profile.phrase)return null;
   finite=az.make(profile,'past_continuous',wantPerson,negative);
   const pronoun=/^(Mən|Sən|O|Biz|Siz|Onlar),? /iu.exec(words);
   const modifier='əvvəllər '+(never?'heç vaxt ':'');
   if(pronoun)words=pronoun[1]+(pronoun[1]==='O'?', ':' ')+modifier+words.slice(pronoun[0].length);
   else{
    // Preserve place names (Baku → Bakıda) and acronyms mid-sentence.
    if(!/\b[A-Z][a-z]|\b[A-Z]{2,}/u.test(tail))words=words.replace(/^\p{Lu}/u,c=>c.toLocaleLowerCase('az'));
    words=modifier+words;
   }
  }else{
   const tense=aspect==='adapted'?'past':aspect==='adapting'?'present':'perfect';
   finite=az.make({stem},'inf_dative',wantPerson,false)+' '+
    (tense==='perfect'&&[2,5].includes(wantPerson)?az.make(accustomed,'converb_ip',wantPerson,negative)+(wantPerson===5?'lər':''):
     az.make(accustomed,tense,wantPerson,negative));
  }
  if(question)finite+='m'+az.harmony(finite).I;
  return initial(words+finite,'az')+(question?'?':end);
 }};
}
