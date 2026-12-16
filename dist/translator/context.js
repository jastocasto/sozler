export {readChatText,standardChatText,chatReply,spellingReadings} from './chat-readings.js?v=45dcc85e6ec3c83a';
export {messageSpans,chatClause,communityTitle} from './conversation.js?v=d61f99f42c6d1c71';
import {clockReading} from './clock-readings.js?v=79e481a5550d3c02';
export {habitGrammarFor,habitAlternative} from './habit-readings.js?v=cad0fbf519e5745d';
export {sensesFor,senseRetry,formatSenseSelection} from './word-senses.js?v=18021b59e5a0ea7e';
export {clauseReading,needsModalForms,deadlineWording,namedSubject,retainName} from './clause-readings.js?v=16c97c26198cb782';
import {spokenForms,questionWeights} from './spoken-forms.js?v=15694f4eaea0d028';
import {questionCues,canRestoreQuestion} from './question-cues.js?v=c859b5eff3357368';
import {readAzerbaijaniIdioms,readEnglishIdioms} from './idioms.js?v=27170fd0d159e8f7';

// Translate clear idioms through plainer wording in the source language. The
// model still sees the surrounding sentence and supplies target agreement.
function words(pattern, replacement) {
 return [new RegExp('(^|[^\\p{L}\\p{M}])('+pattern+')(?![\\p{L}\\p{M}])','giu'), replacement];
}

const english = [
 // An abstract object is the subject of reflection. Leave a location such as “on a mat” intact.
 words('meditate on(?= (?:the |this |that |my |your |his |her |our |their )?(?:words?|meaning|message|passage|teachings?|story|question|promises?|experience)(?![\\p{L}\\p{M}]))','reflect on'),
 // A sentence-final duration excludes attributive phrases such as “all evening classes”.
 words('all evening(?=\\s*[,;.!?…]|\\s*$)','all evening long'),
 words('raining cats and dogs','raining heavily'),
 words('rained cats and dogs','rained heavily'),
 words('rains cats and dogs','rains heavily'),
 words('make ends meet','cover basic living expenses'),
 words('making ends meet','covering basic living expenses'),
 words('makes ends meet','covers basic living expenses'),
 words('made ends meet','covered basic living expenses'),
 words('out of the blue(?=\\s*[,;.!?…]|\\s*$)','unexpectedly'),
 words('(keep|keeps|keeping|kept) (me|us|him|her|them|you) in the loop', (match,verb,who)=>verb+' '+who+' informed'),
 words('(give|gives|giving|gave|given) (me|us|him|her|them|you) a hand with', (match,verb,who)=>({
  give:'help',gives:'helps',giving:'helping',gave:'helped',given:'helped'
 })[verb.toLowerCase()]+' '+who+' with'),
 // In reporting, an abstract subject takes a back seat when its priority falls.
 words('(education|funding|research|negotiations|talks|discussions|reforms?|questions) ((?:(?:will|can|could|may|might|has|have|had) )?)(take|takes|took|taken) a back seat( to)?',
  (_,subject,aux,verb,to)=>subject+' '+aux+({take:'receive',takes:'receives',took:'received',taken:'received'})[verb.toLowerCase()]+' less attention'+(to?' than':'')),
 // After "about", the beans refer to information and not to food.
 words('(spill|spills|spilled|spilt|spilling) the beans about', (match,verb)=>({
  spill:'reveal',spills:'reveals',spilled:'revealed',spilt:'revealed',spilling:'revealing'
 })[verb.toLowerCase()]+' the secret about'),
 words("(don['’]t|didn['’]t|might|will|would|could) let the cat out of the bag about", (match,aux)=>aux+' reveal the secret about'),
 // Standalone imperative, including after a greeting or reassurance.
 [/(^|[.!?,;:]\s*)(take your time)(?=\s*[.!?…]|\s*$)/giu,'there is no need to hurry']
];

// Fitted from Söhbətgah 1 (60:00), Potensialist (23:00), İTV 1 (20:00) and Söhbətgah 2 (42:00), using only cues before each cutoff.
const spokenHeads = new Set(["adaptasiya", "azad", "bəhs", "bərabər", "bərpa", "bəs", "davam", "dərk", "dəvət", "fəxr", "hesab", "hiss", "hörmət", "həbs", "həzm", "idarə", "inkişaf", "istifadə", "izah", "iştirak", "işğal", "kifayət", "ləğv", "müdafiə", "müqayisə", "müraciət", "müzakirə", "məcbur", "məhrum", "məhv", "nəzarət", "qadağan", "qane", "qəbul", "rəhbərlik", "rəhmət", "söhbət", "sürgün", "sırtıqlıq", "səhv", "sərf", "təbliğ", "tədris", "təhqir", "təklif", "tələffüz", "təmas", "təmin", "təmir", "təqdir", "tərcümə", "tərtib", "təsadüf", "təsəvvür", "tətbiq", "təşəkkür", "xahiş", "yox", "zəng", "ümid", "şükür", "əlavə"]);
function standardLightVerb(verb) {
 // Match only suffixes whose person, mood and polarity survive normalization.
 if(verb==='eləyəcəm')return 'edəcəyəm';
 if(verb==='eləyirsiz')return 'edirsiniz';
 if(/^eləy(?:ir|ib|əcək|əcəy|ər|ən|ənd|ə|in|ək)/u.test(verb))return 'ed'+verb.slice(4);
 if(/^elə(?:mə|mi[rş]|di|s[əi])/u.test(verb))return 'et'+verb.slice(3);
 if(/^elər(?:əm|sən|ik|siniz|lər)?$/u.test(verb))return 'ed'+verb.slice(2);
 return verb;
}
function spokenCompounds(text) {
 return text.replace(/(^|[^\p{L}\p{M}])([\p{L}\p{M}]+)([ \t]+)(elə[\p{L}\p{M}]+)(?![\p{L}\p{M}])/giu,
  (whole,prefix,head,space,verb)=>spokenHeads.has(head.toLocaleLowerCase('az')) && verb===verb.toLocaleLowerCase('az')
   ?prefix+head+space+standardLightVerb(verb):whole);
}

const seriesEndings = {ni:'nı',nin:'nın',nə:'na',ndə:'nda',ndən:'ndan',dir:'dır'};
const az = [
 // Arada before a recurring day means “sometimes”.
 words('arada(?= (?:bazar|bazar ertəsi|çərşənbə|cümə|şənbə|həftə sonu) günləri)','bəzən'),
 // An issue moving into the background means it receives less attention.
 words('(məsələ|məsələlər|müzakirələr|danışıqlar|təhsil|[iİ]slahatlar) arxa plana keç(di|dilər|ir|irlər|əcək|əcəklər|mədi|mədilər|mir|mirlər|məyəcək|məyəcəklər)',
  (_,subject,ending)=>subject+' daha az diqqət çək'+ending),
 words('evi? yığışdırmaq(?:da|la) məşğul','evi səliqəyə salmaqla məşğul'),
 // Within an adjective+noun phrase, preserve the judgment about money.
 words('pulgir(?=\\s+(?:qadın|kişi|adam|insan))', 'pula həris olan'),
 // Locative and ablative contractions in conversation.
 words('orda(n|kı|dır)?',(word)=>word.replace(/orda/iu,'orada')),
 words('burda(n|kı|dır)?',(word)=>word.replace(/burda/iu,'burada')),
 words('harda(n|sa)?',(word)=>word.replace(/harda/iu,'harada')),
 // The synonymous compound takes back-vowel case endings.
 words('qalibiyyət silsiləsi(ni|nin|nə|ndə|ndən|dir)?',(match,ending)=>'qələbə seriyası'+(seriesEndings[ending?.toLowerCase()]||'')),
 words('ürəyimə su səpildi','rahatladım'),
 words('ürəyimizə su səpildi','rahatladıq'),
 words('ürəyinizə su səpildi','rahatladınız'),
 // Ürəyinə alone can have either a second- or a third-person possessor.
 words('onun ürəyinə su səpildi','o rahatladı'),
 words('sənin ürəyinə su səpildi','sən rahatladın'),
 words('vaxtını almayım','çox vaxtını tutmaq istəmirəm'),
 words('vaxtınızı almayım','çox vaxtınızı tutmaq istəmirəm'),
 // Lakin reads the same as amma, which the model translates more steadily.
 words('lakin','amma'),
 // Həftəsonu is written as one word in chat; the model knows həftə sonu (weekend).
 [/(^|[^\p{L}\p{M}])(həftəson)(?=u)/giu,'həftə son'],
 // "Maaşı gözləyirəm" after another clause reads as being paid; name the wait.
 [/(^|[^\p{L}\p{M}])(maaşı)\s+(?=gözlə)/giu,'maaşın gəlməsini '],
 // Spoken yaman before another word is an intensifier (yaman yorulmuşam: I'm very tired).
 [/(^|[^\p{L}\p{M}])(yaman)(?=\s+(?!adam|söz|gün|iş|xəbər|halda)[\p{L}\p{M}])/giu,'çox'],
 // News style "oyun öncəsi" reads as "oyundan əvvəl".
 [/(^|[^\p{L}\p{M}])([\p{L}\p{M}]{3,}) öncəsi(?![\p{L}\p{M}])/giu,stem=>{
  const vowels=stem.toLocaleLowerCase('az').match(/[aəıioöuüe]/gu)||['a'];
  return stem+(/[aıou]/u.test(vowels[vowels.length-1])?'dan':'dən')+' əvvəl';
 }]
];

// An affirmative instruction can end with a second instruction in an -ing clause.
// Give each action its own model input, keeping its actor and complements together.
export function instructionSteps(text) {
 const match=/^([^.!?;“”"\n]+?),\s+allowing\s+([^,.!?;“”"\n]+?\s+to\s+[a-z]+\b[^,.!?;“”"\n]*)([.!]?)$/iu.exec(text);
 if(!match)return null;
 const [,head,complement,ending]=match;
 const activity=/^(?:read|listen|walk|work|study|reflect|meditate|write|watch|clean|prepare|cook)\b/iu;
 const lead=/^as you ([^,]+),\s*(.+)$/iu.exec(head);
 const directive=lead?lead[2]:head;
 if(lead && !activity.test(lead[1]))return null;
 if(!/^(?:please\s+)?(?:read|listen|pause|wait|leave|hold|stir|pour|open|close|step|speak|work|write|move|stand|sit|walk|turn|look|press|stop)\b/iu.test(directive) || directive.includes(','))return null;
 const first=(lead?'While you '+lead[1]+', '+directive:directive)+'.';
 const simultaneous=/^(.+?) as you (.+)$/iu.exec(complement);
 if(simultaneous && activity.test(simultaneous[2])){
  return [first,'While you '+simultaneous[2]+', allow '+simultaneous[1]+(ending||'.')];
 }
 return [first,'Allow '+complement+(ending||'.')];
}

function expandSpokenForms(text) {
 // A link, identifier or address can contain a real verb. Keep the whole literal together.
 const tokens=/https?:\/\/[^\s]+|[\p{L}\p{N}_.%+-]+@[\p{L}\p{N}.-]+|[\p{L}\p{M}\p{N}_]+/gu;
 return text.replace(tokens,word=>{
  const lower=word.toLocaleLowerCase('az');
  const full=spokenForms.get(lower);
  if(!full)return word;
  if(word===lower)return full;
  if(word===lower[0].toLocaleUpperCase('az')+lower.slice(1))return full[0].toLocaleUpperCase('az')+full.slice(1);
  return word;
 });
}

// In a scheduling question, locative neçədə asks for a clock time. Keep
// quantities (neçə), prices (neçəyə) and embedded questions intact.
const scheduleStem=/^(gəl|ged|get|çat|çıx|qayıt|qayıd|başla|bit|açıl|bağlan|görüş|iç)/u;
const presentEnding=/^y?[ıiuü]r(?:[aə]m|s[əa]n|[ıiuü][qk]|s[ıiuü](?:n[ıiuü])?z|l[əa]r)?$/u;
const pastEnding=/^d[ıiuü](?:m|n|[qk]|n[ıiuü]z|l[əa]r)?$/u;
const futureEnding=/^y?(?:acaq|əcək)(?:l[əa]r)?$/u;
function clarifyClockTime(text) {
 const match=/(^|\s)(neçədə)\s+([^,;:.!?…]+?)(\??)$/iu.exec(text);
 if(!match || /^bir(?:\s|$)/iu.test(match[3]))return text;
 const bare=text.replace(/\?$/u,'');
 const cues=questionCues(bare);
 if(!canRestoreQuestion(bare,cues) || cues.includes('ki'))return text;
 const prefix=text.slice(0,match.index);
 if(/(?:^|\s)saat$/iu.test(prefix))return text;
 const verb=match[3].trim().toLocaleLowerCase('az').split(/\s+/u).at(-1);
 const stem=verb.match(scheduleStem)?.[0];
 if(!stem)return text;
 const ending=verb.slice(stem.length);
 if(!presentEnding.test(ending) && !pastEnding.test(ending) &&
    !futureEnding.test(ending) && !/^(?:aq|ək|yaq|yək)$/u.test(ending))return text;
 const saat=match[2][0]==='N'?'Saat':'saat';
 return prefix+match[1]+saat+' neçədə '+match[3]+'?';
}

function restoreQuestion(text){
 if(!/\p{L}$/u.test(text))return text;
 const cues=questionCues(text);
 if(!canRestoreQuestion(text,cues))return text;
 const score=cues.reduce((sum,cue)=>sum+(questionWeights[cue]||0),questionWeights.intercept);
 return score>=(questionWeights.decisionBoundary??Math.log(9))?text+'?':text;
}

const perfectForms=new Set([...spokenForms.values()].filter(word=>/m([ıiuü])s\1n\1z$/u.test(word)));
function markPerfectQuestion(text){
 if(!text.endsWith('?') || /[,;:“”«»"]/u.test(text) ||
    /(?:^|[^\p{L}])(?:niyə|nə[\p{L}]*|necə[\p{L}]*|neçə[\p{L}]*|kim[\p{L}]*|hara[\p{L}]*|hansı[\p{L}]*|hanı|yoxsa)(?!\p{L})/iu.test(text))return text;
 return text.replace(/(^|\s)([\p{L}]+)\?$/u,(original,space,word)=>{
  const lower=word.toLocaleLowerCase('az');
  return perfectForms.has(lower)?space+word+'m'+lower.at(-2)+'?':original;
 });
}

const offTargetThrow=/(^|[^\p{L}\p{M}\p{N}_@#])((?:(?:elə|lap|birbaşa)[ \t]+)?bad[ıI]mcanl[ıI]ğa)[ \t]+(?:at|f[ıI]rlat|f[ıI]rlad)(maq|ma\p{L}*|d[ıI]\p{L}*|[ıI](?:r|b|n)\p{L}*|a(?:r|c|n|q)\p{L}*|s[aıI]\p{L}*)?(?![\p{L}\p{M}\p{N}_])/giu;
const gardenCue=/(?:^|[^\p{L}\p{M}])(?:bağça|bağda|bağdakı|bostan|toxum|daş[ıI]|daşlar|gübrə|tərəvəz|alaq|lək|zibil|qab[ıI][ğq])/iu;
export function clarifyOffTargetThrow(text){
 if(!/bad[ıI]mcanl[ıI]ğa/iu.test(text))return text;
 // In the Frisbee expression the destination describes a missed throw.
 // Gardening and literal objects in the same clause keep the physical place.
 const parts=text.split(/(\x60[^\x60\r\n]*\x60|(?:https?:\/\/|www\.)[^\s]+|\S+@\S+)/giu);
 return parts.map((part,index)=>index%2?part:part.replace(/[^,.;:!?…()\r\n]+/gu,clause=>{
  if(gardenCue.test(clause))return clause;
  return clause.replace(offTargetThrow,(_,prefix,phrase,ending='')=>{
   const direction=/^\p{Lu}/u.test(phrase)?'Hədəfdən':'hədəfdən';
   return prefix+direction+' xeyli kənara at'+ending.toLocaleLowerCase('az');
  });
 })).join('');
}

// Idioms named in a sentence, in dictionary form, for the "İfadəni araşdır" links (başımı itirdim: başını itirmək).
export function idiomsIn(text,source){
 return source==='az'?[...new Set(readAzerbaijaniIdioms(text).found.map(item=>item.phrase))]:[];
}

// Azerbaijani place names the model mistakes for other words or cities
// (Gəncə: "young", Naxçıvan: "Nashville", Quba: "hospital"). Before the model,
// each stands in as a well-known city with the same vowel harmony and final
// letter, so every case ending stays correct; the English name goes back after.
const azPlaces=new Map(Object.entries({
 Gəncə:'Ganja',Sumqayıt:'Sumgait',Mingəçevir:'Mingachevir',Şirvan:'Shirvan',Naxçıvan:'Nakhchivan',Lənkəran:'Lankaran',
 Şəki:'Shaki',Yevlax:'Yevlakh',Şuşa:'Shusha',Xankəndi:'Khankendi',Quba:'Guba',Qusar:'Gusar',Qəbələ:'Gabala',
 Şamaxı:'Shamakhi',Zaqatala:'Zagatala',Balakən:'Balakan',Lerik:'Lerik',Astara:'Astara',Masallı:'Masalli',
 Ağdam:'Aghdam',Füzuli:'Fuzuli',Laçın:'Lachin',Kəlbəcər:'Kalbajar',Tovuz:'Tovuz',Göyçay:'Goychay',İsmayıllı:'Ismayilli',
 Xaçmaz:'Khachmaz',Salyan:'Salyan',Sabirabad:'Sabirabad',Cəlilabad:'Jalilabad',Bərdə:'Barda',Ağdaş:'Agdash',
 Naftalan:'Naftalan',Xızı:'Khizi',Qobustan:'Gobustan',Siyəzən:'Siyazan',Şabran:'Shabran',Daşkəsən:'Dashkasan',
 Gədəbəy:'Gadabay',Zəngilan:'Zangilan',Qubadlı:'Gubadli',Cəbrayıl:'Jabrayil',Ordubad:'Ordubad',Culfa:'Julfa',Şərur:'Sharur'
}));
const placeStandIns={front_v:['Cenevrə','Geneva'],back_v:['Ankara','Ankara'],back_c:['Tehran','Tehran'],front_c:['Berlin','Berlin'],round_c:['London','London']};
const placePattern=new RegExp('(^|[^\\p{L}\\p{M}])('+[...azPlaces.keys()].sort((a,b)=>b.length-a.length).join('|')+')(?=[\\p{L}\\p{M}]*)','gu');
function placeClass(name){
 const low=name.toLocaleLowerCase('az'),vowel=low.match(/[aəıioöuüe]/gu)?.at(-1),open=/[aəıioöuüe]$/u.test(low);
 if(!vowel||/[öü]/u.test(vowel))return null;
 if(/[ou]/u.test(vowel))return open?null:'round_c';
 return (/[aı]/u.test(vowel)?'back':'front')+(open?'_v':'_c');
}
// The first place of each kind, in source order, with the city standing in for it.
function placesIn(text){
 const used=new Set(),found=[];
 for(const match of text.matchAll(placePattern)){
  const name=match[2],kind=placeClass(name);
  if(!kind||used.has(kind))continue;
  const [standAz,standEn]=placeStandIns[kind];
  if(text.includes(standAz)||new RegExp('\\b'+standEn+'\\b','u').test(text))continue;
  used.add(kind);found.push({name,english:azPlaces.get(name),standAz,standEn,index:match.index+match[1].length});
 }
 return found;
}
function standInPlaces(text){
 const places=placesIn(text).sort((a,b)=>b.index-a.index);
 for(const {name,standAz,index} of places)text=text.slice(0,index)+standAz+text.slice(index+name.length);
 return text;
}

export function clarify(text,source,{inferQuestion=true}={}) {
 const locale=source==='az'?'az':'en';
 const rows=source==='az'?az:english;
 if(source==='az'){
  // Repair these caption spellings only before the supporting light verb.
  text=text.replace(/(^|[^\p{L}\p{M}])(müzakir|fəhr)(?=[ \t]+(?:elə[mydsr]|ed[əi]|et(?:mə|mi|di|sə|sin))[\p{L}\p{M}]*(?![\p{L}\p{M}]))/giu,
   (_,prefix,head)=>{const fixed=head.toLocaleLowerCase('az')==='fəhr'?'fəxr':'müzakirə';
    return prefix+(head[0]===head[0].toLocaleUpperCase('az')?fixed[0].toLocaleUpperCase('az')+fixed.slice(1):fixed);});
  text=clarifyClockTime(text);
  text=clarifyOffTargetThrow(text);
  if(inferQuestion)text=restoreQuestion(text);
  text=markPerfectQuestion(expandSpokenForms(spokenCompounds(text)));
  // Idioms and slang read as plain wording in the same tense and person (başımı itirdim: çaşıb qaldım).
  text=readAzerbaijaniIdioms(text).text;
  text=standInPlaces(text);
 }else text=readEnglishIdioms(text);
 // String replacements with capture groups retain the matched grammatical form.
 for (const [pattern,replacement] of rows) {
  text=text.replace(pattern,(_,prefix,match,...args)=>{
   const value=typeof replacement==='function'?replacement(match,...args):replacement;
   const first=match[0];
   return prefix+(first!==first.toLocaleLowerCase(locale)?value[0].toLocaleUpperCase(locale)+value.slice(1):value);
  });
 }
 return text;
}

// A spoken-form rewrite can change an unrelated noun in the neural output.
const conversationTerms=[
 [/(?:^|[^\p{L}])dialoq/iu,/\b(dialog(?:ue)?s?|conversations?|lines?|exchanges?|talk(?:ed|ing)?|speaking)\b/iu],
 [/(?:^|[^\p{L}])teatr/iu,/\btheat(?:er|re|rical)/iu],
 [/(?:^|[^\p{L}])aktyor/iu,/\bact(?:ors?|ress(?:es)?|ing)\b/iu],
 [/(?:^|[^\p{L}])film/iu,/\b(?:films?|movies?|cinema|filming)\b/iu],
 [/(?:^|[^\p{L}])ssenari/iu,/\b(?:scripts?|screenplays?|scenarios?)\b/iu]
];
export function missingSpokenTerms(source,translation){
 return conversationTerms.filter(([az,en])=>az.test(source) && !en.test(translation)).length;
}

const onlyOne = (text,pattern)=>Array.from(text.matchAll(pattern)).length===1;

export function restoreTerms(sourceText,target,source) {
 if(source==='az'&&/(?:^|\s)vaxtında\s+(?:xəbər ver|çat|gəl|qayıt|göndər|bildir|de[mdy])/iu.test(sourceText)&&
    !/(?:^|\s)(?:indi|o vaxt|həmin vaxt)(?=\s|[.!?]|$)/iu.test(sourceText)){
  target=target.replace(/\b(?:right now|at the time)\b/iu,'in time');
 }
 if (source==='az') {
  // Növbədə gözləmək locates the waiting person in a queue. A direct
  // object such as növbəti avtobusu names what they are waiting for.
  if(/(?:^|\s)növbədə gözlə/iu.test(sourceText)&&!/(?:növbəti|sonrakı|[,;:])/iu.test(sourceText)){
   target=target.replace(/\b(wait(?:s|ed|ing)?) for the next(?: one)?(?=[.!?…]*$)/iu,'$1 in line');
  }
  // In a verification or delivery request, ünvan identifies an address.
  // Do not change an actual title or a second entity in the same sentence.
  if(/(?:^|[^\p{L}])ünvan[ıi][\p{L}]*\s+(?:yoxla|dəqiqləşdir|təsdiq et|soruş)/iu.test(sourceText)&&
     !/başlı[ğq]|sərlövhə|titul|fəxri ad|rütbə|əsərin adı/iu.test(sourceText)&&onlyOne(target,/\b(?:title|headline)\b/giu)){
   target=target.replace(/(\b(?:check(?:ed|ing)?|verif(?:y|ied|ying)|confirm(?:ed|ing)?|ask(?:ed|ing)? for) (?:the |an? |my |your |his |her |their |our )?)(?:title|headline)\b/iu,'$1address');
  }
  // The model sometimes confuses praising oneself with expressing oneself.
  // Keep the pronoun and inflection, and leave actual self-expression alone.
  if(/(?:^|[^\p{L}])öz(?:ünü|lərini|ümü|ümüzü|ünüzü) təriflə/iu.test(sourceText) && !/ifadə/iu.test(sourceText)){
   target=target.replace(/\b(express|expresses|expressed|expressing)(?= (?:myself|yourself|himself|herself|ourselves|yourselves|themselves)\b)/giu,
    word=>({express:'praise',expresses:'praises',expressed:'praised',expressing:'praising'})[word.toLowerCase()]);
  }
  if (/(?:dağınıq|yayılmış)\s+skleroz/iu.test(sourceText) && onlyOne(sourceText,/skleroz/giu) &&
      onlyOne(target,/\bsclerosis\b/giu) && !/\bmultiple sclerosis\b/iu.test(target)) {
   target=target.replace(/\b(?:(?:disseminated|dispersed|widespread|scattered|diffuse) )?sclerosis\b/iu,
    (word,offset)=>offset===0?'Multiple sclerosis':'multiple sclerosis');
  }
  // Kinship words the model reads with their Turkish sense (baba: grandfather, not father).
  const kin=sourceText.match(/(?:^|[^\p{L}])(ata|baba)(?:lar)?(?:m|n|sı|mız|nız|ları)?(?:ın|nın|ı|nı|a|na|da|nda|dan|ndan|la|gil)?(?![\p{L}])/giu)||[];
  const order=kin.map(word=>/baba/iu.test(word));
  if(order.includes(true)&&!/\bgrandfathers?\b/iu.test(target)){
   const fathers=target.match(/\bfathers?\b/giu)||[];
   const grandparents=order.filter(Boolean).length;
   let n=0;
   // Only baba: every "father" is a grandfather. Both words: when the model
   // gave one "father" for each, keep the source order.
   if(!order.includes(false)&&fathers.length&&fathers.length<=grandparents)target=target.replace(/\b(F|f)ather(s?)\b/gu,(_,f,plural)=>(f==='F'?'Grandfather':'grandfather')+plural);
   else if(order.includes(false)&&fathers.length===order.length)target=target.replace(/\b(F|f)ather(s?)\b/gu,(word,f,plural)=>order[n++]?(f==='F'?'Grandfather':'grandfather')+plural:word);
  }
  if(/(?:^|[^\p{L}])bibi(?:m|n|si|miz|niz)?(?![\p{L}])/iu.test(sourceText)&&!/\bBibi\b/u.test(sourceText.replace(/(?:^|[^\p{L}])bibi/giu,''))){
   const own={m:'my aunt',n:'your aunt',miz:'our aunt',niz:'your aunt',si:'their aunt'};
   const form=/(?:^|[^\p{L}])bibi(m|n|si|miz|niz)?(?![\p{L}])/iu.exec(sourceText)[1]?.toLocaleLowerCase('az');
   target=target.replace(/\bBibi\b/u,(word,offset)=>{const value=own[form]||'the aunt';return offset===0?value[0].toUpperCase()+value.slice(1):value;});
  }
  // Sabah on its own is tomorrow; the model often reads it as the morning.
  if(/(?:^|[^\p{L}])sabah(?:dır|dı|dırmı|kı)?(?![\p{L}])/iu.test(sourceText)&&!/səhər|sabahı|sabahın|sabahınız|sabahlar|xeyir/iu.test(sourceText)&&!/\btomorrow\b/iu.test(target))
   target=target.replace(/\bin the morning\b/u,'tomorrow');
  // Hürmək is to bark.
  if(/(?:^|[^\p{L}])hür(?:dü|üb|ürdü|ür|üyür|məyə|mək)/iu.test(sourceText))
   target=target.replace(/\b(?:was |were )?(?:barmed|freed|barked)\b/u,'barked');
  // Bişirdi is a single past act, not a habit; keep a named dish the model dropped.
  if(/(?:^|[^\p{L}])bişirdi/iu.test(sourceText)&&!/bişirərdi/iu.test(sourceText))target=target.replace(/\bused to (?:cook|make)\b/u,'cooked');
  const dishes=[['dolma','dolma'],['plov','pilaf'],['qutab','qutab'],['düşbərə','dushbara'],['dovğa','dovga'],['şorba','soup'],['paxlava','pakhlava'],['şəkərbura','shekerbura']];
  for(const [az,en] of dishes){
   if(!new RegExp('(?:^|[^\\p{L}])'+az,'iu').test(sourceText)||new RegExp('\\b'+en+'\\b','iu').test(target))continue;
   target=target.replace(/\b(cooked|made|baked|prepared)\b(?! (?:a|an|the|some|\p{Lu}))/u,'$1 '+en);
  }
  // Put each Azerbaijani place name back where its stand-in city came out.
  for(const {english,standEn} of placesIn(sourceText))target=target.replace(new RegExp('\\b'+standEn+'\\b','u'),english);
  // Bakı is Baku, never Bangkok.
  if(/(?:^|[^\p{L}])bakı/iu.test(sourceText)&&!/bangkok/iu.test(sourceText))target=target.replace(/\bBangkok\b/gu,'Baku');
  // A meeting moved to a new date has been rescheduled, even if we do
  // not know whether the date was moved forward or back.
  if (/(?:iclası|görüşü|tədbiri|dərsi|imtahanı|konserti|oyunu) (?:gələn|növbəti) (?:həftəyə|aya|ilə) keçiriblər/iu.test(sourceText)) {
   target=target.replace(/\bwas held (next (?:week|month|year))\b/iu,'has been moved to $1');
  }
  // Azerbaijani coins have their own name in English. Exclude mixed units and idioms.
  if (/(?:\d|iki|üç|dörd|beş|altı|yeddi|səkkiz|doqquz|on|iyirmi|otuz|qırx|əlli|altmış|yetmiş|səksən|doxsan)\s+qəpi[kqy]/iu.test(sourceText) && !/\bsent|kopek|penn[iy]/iu.test(sourceText)) {
   target=target.replace(/\bcents?\b/giu,m=>m.toLowerCase()==='cent'?'qapik':'qapiks');
  }
 } else {
  if (/\bmultiple sclerosis\b/iu.test(sourceText) && onlyOne(sourceText,/\bsclerosis\b/giu) &&
      onlyOne(target,/(?:^|[^\p{L}])skleroz/giu) && !/dağınıq skleroz/iu.test(target)) {
   target=target.replace(/(^|[^\p{L}])(?:(?:çox(?:saylı)?|çoxlu|yayılmış) )?skleroz/iu,
    (word,prefix,offset)=>prefix+(offset+prefix.length===0?'Dağınıq skleroz':'dağınıq skleroz'));
  }
  if (/\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|[a-z]+teen|[a-z]+ty|hundred) cents?\b/iu.test(sourceText) && !/\b(?:my two cents|percent|per cent|qapiks?|qəpik|kope[ck]k?s?|penn(?:y|ies))\b/iu.test(sourceText)) {
   const coins={qəpik:'sent',qəpiyə:'sentə',qəpiyi:'senti',qəpiyin:'sentin',qəpikdən:'sentdən',qəpiklik:'sentlik'};
   target=target.replace(/(^|[^\p{L}])(qəpik|qəpiyə|qəpiyi|qəpiyin|qəpikdən|qəpiklik)(?!\p{L})/giu,(_,prefix,coin)=>prefix+coins[coin.toLocaleLowerCase('az')]);
  }
 }
 return target;
}

// Retry a damaged address or identifier with opaque tokens. A retry is usable
// only if every token survives exactly once and in the same sentence.
const literalPattern = /https?:\/\/[^\s<>"“”«»]+|[\w.!#$%&'*+/=?^_`{|}~-]+@[\w-]+(?:\.[\w-]+)+|(^|[^\p{L}\d])([A-Z]{2,8}-\d{2,})(?![\p{L}\d])/gu;
function literalValue(match) {
 let value=match.replace(/[.,;:!?]+$/u,'');
 if (value.startsWith('http')) {
  while (value.endsWith(')') && value.split(')').length>value.split('(').length) value=value.slice(0,-1);
 }
 return value;
}
export function sentenceBoundaries(text) {
 // Segmenters treat a URL's query separator like the end of a question.
 // Keep offsets in UTF-16 code units so they also work after emoji.
 return text.replace(literalPattern,(match,prefix,code)=>{
  const value=code||literalValue(match);
  return code?prefix+'x'.repeat(code.length):'x'.repeat(value.length)+match.slice(value.length);
 });
}
export function protectLiterals(input,answer) {
 const literals=[];
 let tokenPrefix='ZXQ';
 while (input.toUpperCase().includes(tokenPrefix)) tokenPrefix+='X';
 const masked=input.replace(literalPattern,(match,prefix,code)=>{
  const value=code||literalValue(match);
  const token=tokenPrefix+(71001+literals.length);
  literals.push({value,token});
  return code?prefix+token:token+match.slice(value.length);
 });
 if (!literals.some(({value})=>!answer.includes(value))) return null;
 return {masked,restore(candidate){
  for (const {token} of literals) if (candidate.split(token).length!==2) return null;
  for (const {token,value} of literals) candidate=candidate.replace(token,()=>value);
  return candidate;
 }};
}

// These checks report source details a reader may want to verify. They never
// insert a number or reverse polarity based on a missing surface form.
export function translationChecks(text,answer,source) {
 const notes=[];
 const figures=/\d{1,3}(?:[ \u00a0\u202f]\d{3}\b)+(?:[.,]\d+)?|\d+(?:[.,:]\d+)*/gu;
 const targetDigits=new Set((answer.match(figures)||[]).map(value=>value.replace(/\D/gu,'')));
 const sourceDigits=text.match(figures)||[];
 const missing=[...new Set(sourceDigits.filter(value=>{
  const digits=value.replace(/\D/gu,'');
  return digits.length>=2 && !targetDigits.has(digits);
 }))];
 if (missing.length) notes.push('Check the figures against the original wording · '+missing.join(', '));
 if (protectLiterals(text,answer)) notes.push('Check the address or reference code against the original.');
 const en=source==='en'?text:answer,az=source==='az'?text:answer;
 const explicitEnglish=/\bnot\b|n['’]t\b|\bnever\b|\bno longer\b|\bcannot\b/iu;
 const explicitAz=/(?:^|[^\p{L}])(?:deyil|yox|xeyr|heç vaxt)(?!\p{L})/iu;
 const negativeAz=/deyil|yox|m[ıiuü]r|m[əa](?:d[ıi]|y[əa]|mış|miş|z|y[ıi](?:b|n))|m[əa](?!\p{L})/iu;
 const assertedAz=/\bwhether\b/iu.test(en)?az.replace(/(?:^|\s)(?:(?:və )?ya|yaxud) yox(?=[\s,.;:!?…]|$)/giu,''):az;
 if (source==='az' && explicitAz.test(assertedAz) && !explicitEnglish.test(en) &&
     !/\b(?:no|none|without|absent|lack|unable|impossible|nothing|neither|nobody)\b/iu.test(en))
  notes.push('Check how the English wording expresses the negative.');
 if (source==='en' && explicitEnglish.test(en) && !negativeAz.test(az) && !/heç|qeyri|mümkünsüz|qadağan|olmadan/iu.test(az))
  notes.push('Check how the Azerbaijani wording expresses the negative.');
 return notes;
}

// The dative time and accusative event disambiguate keçirmək ("move to a
// different date") from dərs keçirmək ("teach a class") and iclas keçirmək
// ("hold a meeting"). The verb ending carries subject, tense and polarity.
const events = [
 ['iclası','meeting'],['görüşü','appointment'],['dərsi','class'],
 ['imtahanı','exam'],['tədbiri','event'],['konserti','concert'],['oyunu','game']
];
const dates = [
 ['sabaha','tomorrow'],['gələn həftəyə','next week'],['gələn aya','next month'],
 ['gələn ilə','next year'],['gələn cüməyə','next Friday']
];
const scheduleVerbs = [
 ['keçirdim','I moved'],['keçirdik','We moved'],['keçirdilər','They moved'],
 ['keçiriblər',"They've moved"],['keçirəcəyik',"We'll move"],
 ['keçirmədilər',"They didn't move"],['keçirməyəcəyik',"We won't move"]
];
const schedule={en:new Map(),az:new Map()};
for (const [object,noun] of events) for (const [date,time] of dates) {
 for (const [verb,subject] of scheduleVerbs) {
  const en=subject+' the '+noun+' to '+time;
  const az=object[0].toLocaleUpperCase('az')+object.slice(1)+' '+date+' '+verb;
  schedule.en.set(en.toLowerCase(),az);
  schedule.az.set(az.toLocaleLowerCase('az'),en);
 }
}
// First-person plural proposals carry their subject and mood in -aq / -ək.
// Match a complete scheduling question so complements and negatives stay with the model.
const proposals=[
 ['görüşək','meet'],['başlayaq','start'],['gedək','go'],['çıxaq','leave'],
 ['yola düşək','set off'],['qayıdaq','come back'],['gələk','come'],['oyanaq','wake up']
];
const when=[
 ['',''],['sabah','tomorrow'],['bu gün','today'],['bu axşam','this evening'],
 ['sabah səhər','tomorrow morning'],['sabah axşam','tomorrow evening']
];
const proposalReadings={az:new Map(),en:new Map()};
for(const [azVerb,enVerb] of proposals)for(const [azTime,enTime] of when){
 const prefix=azTime?azTime+' ':'',suffix=enTime?' '+enTime:'';
 const az=prefix+'saat neçədə '+azVerb;
 const en='what time should we '+enVerb+suffix;
 const azAnswer=az[0].toLocaleUpperCase('az')+az.slice(1)+'?';
 const enAnswer=en[0].toUpperCase()+en.slice(1)+'?';
 proposalReadings.az.set(az,enAnswer);
 proposalReadings.az.set(prefix+'neçədə '+azVerb,enAnswer);
 proposalReadings.en.set(en,azAnswer);
 proposalReadings.en.set('what time shall we '+enVerb+suffix,azAnswer);
}
export function scheduleReading(text,source) {
 const clock=clockReading(text,source);
 if(clock)return clock;
 const key=text.trim().replace(/[.!]$/u,'').replace(/’/gu,"'").toLocaleLowerCase(source);
 const proposal=proposalReadings[source]?.get(text.trim().toLocaleLowerCase(source).replace(/\?$/u,''));
 if(proposal)return proposal;
 const match=schedule[source]?.get(key);
 return match ? match+(text.trim().endsWith('!')?'!':'.') : '';
}
export {timeFrame,timeAlternative} from './time-readings.js?v=3b5a6386d83675e3';
