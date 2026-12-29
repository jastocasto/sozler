import {moneyReading} from './money-readings.js?v=30760bb72afee423';
import {groupReading} from './group-readings.js?v=45549a18cb77f376';
import {worthReading} from './worth-readings.js?v=a1d3ae40671ec340';
import {concession} from './concessions.js?v=bac4bf1f0cfecc17';
import {relativeEvents} from './relative-readings.js?v=f62230b2470d33c0';
export {hasScheduleDetails} from './schedule-details.js?v=f531e06cce24f222';
import {restoreScheduleDetails} from './schedule-details.js?v=f531e06cce24f222';
import {clarifyDates} from './calendar-readings.js?v=625381aebc1bfa51';
import {restoreJourneyMode} from './journeys.js?v=1492aba03007c9d8';
import {intervalReading,restoreInterval} from './interval-readings.js?v=6f0286eebcec6b0f';
export {intervalFrame} from './interval-readings.js?v=6f0286eebcec6b0f';
export {reportFrame} from './report-readings.js?v=413c74a61d4eca41';
import {geographicUse,joinPlaceEndings} from './location-checks.js?v=d764bb87f4633c55';
export {hasLocation,locationRetry} from './location-checks.js?v=d764bb87f4633c55';
import {protectRecall,protectObligation} from './predicates.js?v=d5ce375db68fc6f3';
import {azPlaces} from './azerbaijan-places.js?v=674e91d05b90a200';
export {readChatText,standardChatText,chatReply,spellingReadings} from './chat-readings.js?v=09bcae5225e0dac8';
export {messageSpans,chatClause,communityTitle,everyday,readMessage} from './conversation.js?v=3f21bd0c0c631439';
import {prepareMeasurements,restoreMeasurements,expandCounts,inProse} from './measurements.js?v=1f55e0a718bc8206';
import {clockReading,explicitTimes,rescheduled} from './clock-readings.js?v=d9a4fa1053fd6ac9';
export {habitGrammarFor,habitAlternative} from './habit-readings.js?v=6054e43d5c8ee343';
export {sensesFor,senseRetry,formatSenseSelection} from './word-senses.js?v=800cc1d74f0670cb';
export {clauseReading,needsModalForms,deadlineWording,namedSubject,retainName} from './clause-readings.js?v=16c97c26198cb782';
import {spokenForms,questionWeights} from './spoken-forms.js?v=15694f4eaea0d028';
import {questionCues,canRestoreQuestion} from './question-cues.js?v=c859b5eff3357368';
import {readAzerbaijaniIdioms,readEnglishIdioms} from './idioms.js?v=6c1d47752d775767';
import {personalNames,fromAz,knownAzForm,readVerbs,profile,verbs} from './transfer-lexicon.js?v=822326fba0f30bad';

// Translate clear idioms through plainer wording in the source language. The
// model still sees the surrounding sentence and supplies target agreement.
function words(pattern, replacement) {
 return [new RegExp('(^|[^\\p{L}\\p{M}])('+pattern+')(?![\\p{L}\\p{M}])','giu'), replacement];
}


// Darıxmaq for someone is "to miss" them, which the model reads as "excited" or "bored".
// It stands in as xatırlamaq (remember) with the same object and tense, and "remember" turns back into "miss".
const missPronouns={sənin:'səni',mənim:'məni',onun:'onu',bizim:'bizi',sizin:'sizi',onların:'onları',səndən:'səni',məndən:'məni',ondan:'onu',bizdən:'bizi',sizdən:'sizi',onlardan:'onları'};
function missObject(word){
 const low=word.toLocaleLowerCase('az');
 if(missPronouns[low])return missPronouns[low];
 const stem=word.replace(/(?:dan|dən)$/u,'');
 const vowel=(stem.toLocaleLowerCase('az').match(/[aıouəeiöü](?=[^aıouəeiöü]*$)/u)||['a'])[0];
 const ending={a:'ı',ı:'ı',o:'u',u:'u',ə:'i',e:'i',i:'i',ö:'ü',ü:'ü'}[vowel];
 return stem+(/[aıouəeiöü]$/iu.test(stem)?'n':'')+ending;
}
function missVerb(verb){
 const m=verb.match(/^darıx(ır|mış|mı(?=s)|dı|acağ|acaq)(\p{L}*)$/u);
 if(!m)return null;
 const [,tense,person]=m;
 if(tense==='dı')return 'xatırladı'+person;
 if(tense==='acağ'||tense==='acaq')return 'xatırlayac'+tense.slice(3)+person;
 return 'xatırlayır'+person;
}
const missPattern='(?:(?:sənin|mənim|onun|bizim|sizin|onların|\\p{L}+)\\s+üçün|(?:\\p{L}+(?:dan|dən))\\s+ötrü)\\s+(?:(?:çox|lap|yaman|bərk|elə)\\s+)?darıx\\p{L}+|darıx\\p{L}+\\s+(?:(?:sənin|mənim|onun|bizim|sizin|onların|\\p{L}+)\\s+üçün|\\p{L}+(?:dan|dən)\\s+ötrü)';
function standInMiss(phrase){
 const parts=phrase.split(/\s+/u);
 const verbAt=parts.findIndex(w=>/^darıx/iu.test(w));
 const verb=missVerb(parts[verbAt].toLocaleLowerCase('az'));
 if(!verb)return phrase;
 const objectWord=verbAt===0?parts[1]:parts[0];
 const adverb=parts.find(w=>/^(?:çox|lap|yaman|bərk|elə)$/iu.test(w));
 const out=missObject(objectWord)+' '+(adverb?'çox ':'')+verb;
 return /^\p{Lu}/u.test(phrase)?out[0].toLocaleUpperCase('az')+out.slice(1):out;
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
 [/(?<!q[ıi]z[ıi]l)(^|[^\p{L}\p{M}])(orda(?:n|kı|dır)?)(?![\p{L}\p{M}])/giu,word=>word.replace(/orda/iu,'orada')],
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
 }],
 // Chat spellings the model misreads (nətərsən: "what do you do", nağayrırsan: "are you naughty").
 words('nətərsən','necəsən'),words('nətərsiz','necəsiz'),words('nətərsiniz','necəsiniz'),words('nətəri','necə'),words('nətər','necə'),
 words('nağayrırsan|nağayırırsan|nağayırsan|naqayrırsan','nə edirsən'),words('nağayrırsız|nağayırırsınız|nağayrırsınız','nə edirsiniz'),
 words('nolub','nə olub'),words('nooldu','nə oldu'),
 // Spoken first-person plural future (gedəcik, deməyəciyik) reads as the written form.
 [/(^|[^\p{L}\p{M}])([\p{L}\p{M}]{2,}?(?:y?[aə]c)(?:[ıi]q|[ıi]k|[ıi]y[ıi]k|[ıi]y[ıi]q))(?![\p{L}\p{M}])/giu,word=>{
  if(/^(?:azacı[qk]|balacı[qk]|kiçicik|küçəcik|ucacı[qk]|incəcik|nazikcik)$/iu.test(word))return word;
  return word.replace(/([aə])c(?:[ıi]q|[ıi]k|[ıi]y[ıi]k|[ıi]y[ıi]q)$/u,(_,v)=>v==='a'?'acağıq':'əcəyik');
 }],
 // Yanılmaq (to be mistaken) reads as "sorted" or "burned"; səhv etmək keeps tense and person.
 [/(^|[^\p{L}\p{M}])(yanıl(?:[ıi]r|d[ıi]|m[ıa]|m[ıi]ş|[ıi]b|[aə]c|s[aə]|[aə]r)?[\p{L}]*)(?![\p{L}\p{M}])/giu,word=>{
  const suffix=word.slice(5).replace(/ı/gu,'i').replace(/a/gu,'ə').replace(/q/gu,'k').replace(/ğ/gu,'y');
  if(!suffix)return 'səhv et';
  return 'səhv '+(/^[iəeüö]/u.test(suffix)?'ed':'et')+suffix;
 }],
 // Yiyə (owner) in speech: buranın yiyəsi var? The model knows sahib.
 [/(^|[^\p{L}\p{M}])(yiyə(?:si|sidir|sinin|sinə|sini|siz|m|miz|n))(?![\p{L}\p{M}])/giu,word=>'sahib'+word.slice(4).replace(/^si/u,'i').replace(/^m$/u,'im').replace(/^miz$/u,'imiz').replace(/^n$/u,'in')],
 // A matter that "closes" is settled.
 words('məsələ bağlandı','məsələ həll olundu'),
 // Bir yerdə before a "let us" verb means together, not somewhere.
 [/(^|[^\p{L}\p{M}])(bir yerdə)(?=\s+[\p{L}]+(?:aq|ək|yaq|yək|arıq|ərik)(?![\p{L}\p{M}]))/giu,'birlikdə'],
 // Endirim reads as "drop it" or "give it a go"; güzəşt is read as a discount.
 [/(^|[^\p{L}\p{M}])(endirim)(?=(?:lər|i|ə|də|dən|li|in|lərə|ləri)?(?![\p{L}\p{M}]))/giu,'güzəşt'],
 // Təzə before a bought or new thing is yeni; təzə alone keeps "fresh" or "just".
 [/(^|[^\p{L}\p{M}])(təzə)(?=\s+(?:ev|maşın|telefon|mənzil|iş|paltar|ayaqqabı|kompüter|velosiped|dost|qonşu|müəllim|il)(?:[\p{L}]*)(?![\p{L}\p{M}]))/giu,'yeni'],
 // Everyday commands and replies.
 words('qalın geyin','isti paltar geyin'),words('qalın geyinin','isti paltar geyinin'),
 [/(^|[^\p{L}\p{M}])(səs sal(?:ma|mayın|mayaq|ır|ırlar|ırsan|dı|dılar))(?![\p{L}\p{M}])/giu,word=>'səs-küy '+word.slice(4)],
 words('hələ tezdir','hələ erkəndir'),
 words('uç burdan|uç buradan','rədd ol buradan'),words('rəd ol','rədd ol'),
 [/(^|[^\p{L}\p{M}])(işim var)(?=\s*[.!…]|\s*$)/giu,'məşğulam'],
 [/(^|[^\p{L}\p{M}])(özün bil(?:ərsən)?)(?=\s*[.!…]|\s*$)/giu,'qərar sənindir'],
 words('ayıbdı','ayıbdır'),
 // Guya at the start of a clause is "supposedly, as if".
 [/(^|[.!?]\s+)(guya(?: ki)?)(?=\s)/giu,'sanki'],
 // A finite yatıb at the end of a clause is "is asleep", not an order.
 [/(^|[^\p{L}\p{M}])(yatıb(?:lar)?)(?=\s*[,.!?…]|\s*$)/giu,word=>'yatır'+word.slice(5)],
 // A subjectless "you have (done)" at the end of a statement can read as negative (Yeni ev almısınız: "didn't buy").
 [/(^|(?:^|[.!]\s+|,\s+))((?![^.!?]*?(?<![\p{L}\p{M}])(?:[Ss]ən|[Ss]iz|[Ss]əni|[Ss]izi)(?:\s|$))[^.!?,]*?\s\p{Ll}+(?<!m[aə])m[ıiuü]ş?(san|sən|sınız|siniz|sunuz|sünüz))(?=\s*[.!]|\s*$)/gu,
  (clause,ending)=>(/^s[ıiuü]n/u.test(ending)?'siz ':'sən ')+clause[0].toLocaleLowerCase('az')+clause.slice(1)],
 // An idiom of fear read as plain wording after qorxudan says it twice.
 [/(^|[^\p{L}\p{M}])(qorxudan çox qorx)(?=\p{L})/giu,'çox bərk qorx'],
 // Kefim yoxdur: I'm not in the mood.
 [/(^|[^\p{L}\p{M}])(kef(?:im|in|i|imiz|iniz|ləri))(?=\s+yox)/giu,word=>'həvəs'+word.slice(3)],
 // Ərköyün (spoiled) and tamahkar (greedy) are words the model does not know.
 [/(^|[^\p{L}\p{M}])(ərköyün)(?=[\p{L}]*(?![\p{L}\p{M}]))/giu,'korlanmış'],
 [/(^|[^\p{L}\p{M}])(tamahkar[\p{L}]*)(?![\p{L}\p{M}])/giu,word=>'acgöz'+word.slice(8).replace(/[aı]/gu,v=>v==='a'?'ə':'ü').replace(/[ui]/gu,'ü')],
 // Bircə is "just, only": the model reads it as a name.
 words('bircə dəqiqə','bir dəqiqə'),words('bircə','yalnız'),
 // Yola salmaq is to see someone off; it stands in as qarşılamaq and "met" turns into "saw ... off".
 [/(^|[^\p{L}\p{M}])(yola ?sal\p{L}*)(?![\p{L}\p{M}])/giu,word=>{const tail=word.replace(/^yola ?sal/iu,'');return /^[aıouəeiöü]/u.test(tail)?'qarşılay'+tail:'qarşıla'+tail;}],
 // Üzünü yerə salmamaq: not to turn someone down.
 [/(^|[^\p{L}\p{M}])(üz(?:ümü|ünü|ünüzü|ümüzü|lərini) yerə sal\p{L}*)(?![\p{L}\p{M}])/giu,word=>{
  const owner={ümü:'imi',ünü:'ini',ünüzü:'inizi',ümüzü:'imizi',lərini:'lərini'}[word.toLocaleLowerCase('az').match(/^üz(\p{L}+?) /u)[1]];
  return 'xahiş'+owner+' rədd et'+word.replace(/^.*?sal/u,'').replace(/a/gu,'ə').replace(/ı/gu,'i').replace(/^dı/u,'di');
 }],
 // Spoken asides from vlogs.
 [/(^|[^\p{L}\p{M}])(yanlış anlama(?:yın)?)(?=\s*[,.!…]|\s*$)/giu,word=>/yın$/u.test(word)?'məni səhv başa düşməyin':'məni səhv başa düşmə'],
 [/(^|[^\p{L}\p{M}])(qırağa)(?=\s+qoy)/giu,'kənara'],
 [/(^|[^\p{L}\p{M}])(ağlım kəsəndən(?: bəri)?)(?![\p{L}\p{M}])/giu,'uşaqlıqdan bəri'],
 [/(^|[^\p{L}\p{M}])(yaxa(?:mı|nı|mızı) buraxma\p{L}*)(?![\p{L}\p{M}])/giu,word=>{const owner={'mı':'mən','nı':'sən','mızı':'biz'}[word.toLocaleLowerCase('az').match(/^yaxa(\p{L}+?) /u)?.[1]]||'mən';return ({mən:'məndən',sən:'səndən',biz:'bizdən'})[owner]+' əl çək'+word.replace(/^.*?buraxma/u,'mə').replace(/a/gu,'ə').replace(/ı/gu,'i');}],
 [/(^|[^\p{L}\p{M}])((?:like|layk) ?(?:ed|et|eləy|elə)\p{L}*)(?![\p{L}\p{M}])/giu,word=>'bəyən'+word.replace(/^(?:like|layk) ?(?:ed|et|eləy|elə)/iu,'')],
 [/(^|[^\p{L}\p{M}])(xatalı)(?![\p{L}\p{M}])/giu,'təhlükəli'],
 // Darıxmaq for someone: miss them (see standInMiss).
 [new RegExp('(^|[^\\p{L}\\p{M}])('+missPattern+')(?![\\p{L}\\p{M}])','giu'),phrase=>standInMiss(phrase)],
 // Darıxıram with nobody named: I'm bored.
 [/(^|[^\p{L}\p{M}])(darıxıram)(?=\s*[,.!…]|\s*$)/giu,'mənə darıxdırıcıdır'],
 // Comment-section phrases (YouTube comments, Dec 17 2026).
 [/(^|[^\p{L}\p{M}])(bir dünya(?:san|sınız|dır|dı))(?![\p{L}\p{M}])/giu,word=>'əla'+word.replace(/^bir dünya/iu,'')],
 [/(^|[^\p{L}\p{M}])(göyə qalx(?:ıb|ır|dı|acaq|ıblar|ırlar|dılar))(?![\p{L}\p{M}])/giu,word=>'çox art'+word.replace(/^göyə qalx/iu,'')],
 [/(^|[^\p{L}\p{M}])(duz)(?=\s+(?:dey|danış))/giu,'düz'],
 [/(^|[.!?]\s*)(vallah)(?=\s+\p{L})/giu,'Vallah,'],
 [/(^|[^\p{L}\p{M}])(düz deyir)(?=\s*[,.!…?]|\s*$)/giu,'o haqlıdır'],
 [/(^|[^\p{L}\p{M}])(eyni fikirdəyəm)(?![\p{L}\p{M}])/giu,'razıyam'],
 [/(^|[^\p{L}\p{M}])(rəzalət)(?=d[ıi]r?|\s|[,.!?]|$)/giu,'biabırçılıq'],
 // Nə zor maşındı: zor here is slang for great.
 [/(^|[.!?]\s*)([Nn]ə zor \p{L}+?(?:d[ıiuü])?)(?=\s|[,.!?]|$)/gu,w=>(w[0]==='N'?'N':'n')+'ə əla'+w.slice(6).replace(/(d[ıiuü])$/u,'$1r')],
 // yuyulub, ütülənməyib (hələ): a done step then a not-done step needs "but", or the negative is lost.
 [/(^|[^\p{L}\p{M}])(\p{L}+(?:ub|üb|ıb|ib), (?:hələ )?\p{L}+m(?:əyib|ayıb)(?: hələ)?)(?![\p{L}\p{M}])/gu,w=>{const yet=/hələ/u.test(w),c=w.replace(/ hələ/gu,'').replace(/, hələ /u,', ');const [a,b]=c.split(', ');return a+', amma '+(yet?'hələ ':'')+b;}],
 // Russian-loan street words: malades (molodets) is afərin; xalturka etmək is earning on the side.
 [/(^|[^\p{L}\p{M}])(malades|maladets|maladyes|molodets)(?![\p{L}\p{M}])/giu,w=>w[0]===w[0].toLocaleUpperCase('az')?'Afərin':'afərin'],
 [/(^|[^\p{L}\p{M}])((?:xalturka|əlavə iş) (?:edir|eləyir|vurur|edirəm|eləyirəm|edirik|edirsən|edib|eləyib|etdi|elədi))(?![\p{L}\p{M}])/giu,w=>{const v=w.split(' ').pop();const map={edir:'qazanır',eləyir:'qazanır',vurur:'qazanır',edirəm:'qazanıram',eləyirəm:'qazanıram',edirik:'qazanırıq',edirsən:'qazanırsan',edib:'qazanıb',eləyib:'qazanıb',etdi:'qazandı',elədi:'qazandı'};return 'əlavə pul '+map[v.toLocaleLowerCase('az')];}],
 // Ağlı/başı çatmır: does not understand (the model reads "has no mind"). Dative object turns accusative.
 [/(^|[^\p{L}\p{M}])((?:(?:onun|mənim|sənin|bizim|sizin|onların) )?(?:ağl|baş)(?:ı|ım|ın|ımız|ınız|ları) (?:\p{L}+ ){0,3}?çatm(?:ır|adı|ırdı)(?:mı)?)(?![\p{L}\p{M}])/giu,w=>{
  const m=/^(?:(\p{L}+) )?(?:ağl|baş)(ı|ım|ın|ımız|ınız|ları) ((?:\p{L}+ ){0,3}?)çatm(ır|adı|ırdı)(mı)?$/iu.exec(w);if(!m)return w;
  const [,pron,own,obj,tense,q]=m;
  const back=t=>{const v=(t.match(/[aıouəeiöü]/giu)||['ə']).at(-1).toLocaleLowerCase('az');return {a:'ı',ı:'ı',o:'u',u:'u',ə:'i',e:'i',i:'i',ö:'ü',ü:'ü'}[v];};
  const object=obj.trim()?obj.trim().split(' ').map((x,i,a)=>i<a.length-1?x:x.replace(/(y)?([əa])$/u,(e,y,v)=>(y?'n':'')+back(x.slice(0,-1)))).join(' ')+' ':'';
  const end={ı:'',ları:'lər',ım:'əm',ın:'sən',ımız:'ük',ınız:'sünüz'}[own.toLocaleLowerCase('az')];
  const verb=tense==='adı'?'başa düşmədi'+({ı:'',ları:'lər',ım:'m',ın:'n',ımız:'k',ınız:'niz'}[own.toLocaleLowerCase('az')]):tense==='ırdı'?'başa düşmürdü'+({ı:'',ları:'lər',ım:'m',ın:'n',ımız:'k',ınız:'nüz'}[own.toLocaleLowerCase('az')]):'başa düşmür'+end;
  const subject=pron?({onun:'o',mənim:'mən',sənin:'sən',bizim:'biz',sizin:'siz',onların:'onlar'}[pron.toLocaleLowerCase('az')]||pron)+' ':'';
  return subject+object+verb+(q?(tense==='ır'&&own==='ın'?'mü':'mü'):'');}],
 // Nə istəyirsən, elə: do whatever you want (elə is "do" here, not emphasis).
 [/(^|[.!?]\s*)(nə istəyirsən(?:iz)?,\s*elə(?:yin)?)(?=\s*[.!]*\s*$)/giu,w=>/iz/u.test(w)?'nə istəyirsinizsə edin':'nə istəyirsən et'],
 // Sual sonunda vurğulu "elə" (nə eləyirsən elə?): drop it here; restoreTerms adds the emphasis.
 [/(^|[^\p{L}\p{M}])((?:nə|niyə|nəyə|hara|harda|haraya|kim|kimi|necə|neynirsən|nəyi)(?:\s+\p{L}+){1,3}\s+elə)(?=\s*\?+\s*$)/giu,w=>w.replace(/\s+elə$/u,'')],
 // Azərbaycana lazımdır: Azerbaijan needs it (a named place or person takes the need, not "you").
 [/(^|[^\p{L}\p{M}])((?!(?:Mənə|Sənə|Ona|Bizə|Sizə|Onlara|Buna|Ora|Bura)\s)\p{Lu}[\p{Ll}\p{M}]+?y?[aə] lazımdır)(?![\p{L}\p{M}])/gu,w=>{const word=w.slice(0,-9),stem=word.replace(/y?[aə]$/u,''),vowel=stem.toLocaleLowerCase('az').match(/[aəıioöuüe]/gu)?.at(-1)||'a',ending={a:'ı',ı:'ı',o:'u',u:'u',ö:'ü',ü:'ü'}[vowel]||'i';return stem+(/[aəıioöuüe]$/u.test(stem)?'n':'')+ending+'n buna ehtiyacı var';}],
 // Boş yerə with a verb of talking or worry: for nothing.
 [/(^|[^\p{L}\p{M}])(boş yerə)(?=\s+(?:danış|de[mdy]|narahat|xərclə|gözlə|əziyyət|ağla|söylə|çalış|vaxt|üzül|qorx))/giu,'boşuna'],
 // Dolanmaq with money: get by on.
 [/(^|[^\p{L}\p{M}])((?:\d+|bir|iki|üç|beş|on|yüz|min) manata dolan)(?=\p{L})/giu,w=>w.replace(/manata dolan$/iu,'manatla dolan')],
 // Toplantı neçədədir? at what time, not "what is".
 [/(^|[^\p{L}\p{M}])((?<!saat\s)neçədə(?:dir|dır)?)(?=\s*\?|\s*$)/giu,w=>'saat '+w.toLocaleLowerCase('az')],
 [/(^|[^\p{L}\p{M}])(xudbin)(?=lik|\s|[,.!?]|$|lər|dir|di)/giu,'eqoist'],
 // İki saatdı: for two hours, not sold.
 [/(^|[^\p{L}\p{M}])((?:\d+|bir|[iİ]ki|üç|dörd|beş|altı|yeddi|səkkiz|doqquz|on|[iİ]yirmi|neçə|xeyli|çox) (?:saat|gün|il|ay|həftə|dəqiqə|saniyə)d[ıiuü])(?![\p{L}\p{M}])/giu,w=>w+'r'],
 // Bir dənə with a noun: one, not another.
 [/(^|[^\p{L}\p{M}])([Bb]ir dənə)(?=\s+(?!də(?:\s|$))\p{L})/gu,w=>w.slice(0,3)],
 [/(^|[^\p{L}\p{M}])(rəy)(?= hesab olun)/giu,'fikir'],
 [/(^|[^\p{L}\p{M}])(o boyda yolu)(?![\p{L}\p{M}])/giu,'o qədər yolu'],
 [/(^|[^\p{L}\p{M}])(günün altında)(?![\p{L}\p{M}])/giu,'günəşin altında'],
 // In chat, at with a photo, location or number is send.
 [/(^|[^\p{L}\p{M}])((?:lokasiya(?:nı)?|şəkil|şəkli|şəkilləri|foto(?:nu|ları)?|nömrə(?:ni|ni mənə)?|link(?:i)?|video(?:nu)?|səsli) at)(?=(?:ar|ın|arsan|arsınız)?(?![\p{L}\p{M}]))/giu,w=>w.slice(0,-2)+'göndər'],
 // A lone verb in the past perfect (Yatmışdım) reads with its pronoun.
 [/(^\s*)(\p{L}+m[ıiuü]şd[ıiuü](?:m|q|k|n[ıiuü]z|n)?)(?=\s*[.!?…]*\s*$)/u,w=>{const low=w.toLocaleLowerCase('az');const who=/d[ıiuü]m$/u.test(low)?'Mən':/d[ıiuü][qk]$/u.test(low)?'Biz':/d[ıiuü]n[ıiuü]z$/u.test(low)?'Siz':/d[ıiuü]n$/u.test(low)?'Sən':'O';return who+' '+low;}],
 [/(^|[.!?]\s*)(maşallah,?\s*)(?=\p{L})/giu,''],
 [/(\p{L}|[^\p{L}\p{M},\s])(,?\s*maşallah)(?=\s*[,.!…]|\s*$)/giu,''],
 [/(^|[^\p{L}\p{M}])(nədi|nədir|niyə|hara|kimdi|kimdir) (ya)(?=\s*[?!.]*\s*$)/giu,(word)=>word],
 [/(^|[^\p{L}\p{M}])(gülməkdən ol(?:dum|duq|uram|uruq|urdum|urduq))(?![\p{L}\p{M}])/giu,word=>'gülməkdən '+({oldum:'öldüm',olduq:'öldük',oluram:'ölürəm',oluruq:'ölürük',olurdum:'ölürdüm',olurduq:'ölürdük'})[word.toLocaleLowerCase('az').split(' ')[1]]],
 [/(^)(ay can,?\s*)(?=\p{L})/giu,''],
 // Elə bilir: thinks (wrongly), not knows.
 [/(^|[^\p{L}\p{M}])(elə bil(?:ir|irəm|irsən|irik|irsiniz|irlər|irdi|irdim|irdik))(?=\s+ki\b|\s*,)/giu,word=>'düşün'+({ir:'ür',irəm:'ürəm',irsən:'ürsən',irik:'ürük',irsiniz:'ürsünüz',irlər:'ürlər',irdi:'ürdü',irdim:'ürdüm',irdik:'ürdük'})[word.toLocaleLowerCase('az').slice(7)]],
 [/(^|[^\p{L}\p{M}])(elə bil(?:ir|irəm|irsən|irik|irsiniz|irlər|irdi|irdim|irdik))(?=\s+\p{L})(?!\s+ki\b)/giu,word=>'düşün'+({ir:'ür',irəm:'ürəm',irsən:'ürsən',irik:'ürük',irsiniz:'ürsünüz',irlər:'ürlər',irdi:'ürdü',irdim:'ürdüm',irdik:'ürdük'})[word.toLocaleLowerCase('az').slice(7)]+' ki,'],
 // Dəyər, dəyməz alone: worth it.
 [/(^)(dəyərmi)(?=\s*\?)/giu,'buna dəyərmi'],
 [/(^|[^\p{L}\p{M}])(üçün dəyməz)(?=\s*[,.!…]|\s*$)/giu,'üçün buna dəyməz'],
 // Spoken words the model misreads (YouTube speech, Dec 17 2026).
 // Tənha is lonely, not a slur; qaşqabaqlı is sulky.
 [/(^|[^\p{L}\p{M}])(tənha(?:yam|yıq|san|sınız|dır|lar)?)(?![\p{L}\p{M}])/giu,word=>'yalnız'+word.slice(5).replace(/^y/u,'').replace(/^ı/u,'a')],
 [/(^|[^\p{L}\p{M}])(qaşqabaqlı[\p{L}]*)(?![\p{L}\p{M}])/giu,word=>'kefsiz'+word.slice(10).replace(/[aı]/gu,v=>v==='a'?'ə':'i')],
 // Mən öləm: I swear. Düz deyirəm: I'm telling the truth.
 words('mən öləm','and içirəm'),words('öləm ki','and içirəm ki'),words('düz deyirəm','doğru deyirəm'),
 // Bir dayan: wait a second. Dəymə ona: leave him alone.
 [/(^|[^\p{L}\p{M}])(bir dayan(?:ın)?)(?=\s*[,.!…]|\s*$)/giu,word=>/ın$/u.test(word)?'bir dəqiqə gözləyin':'bir dəqiqə gözlə'],
 [/(^|[^\p{L}\p{M}])(dəymə(?:yin)? (?:ona|onlara|mənə|uşağa))(?![\p{L}\p{M}])/giu,word=>(/yin/u.test(word)?'toxunmayın ':'toxunma ')+word.replace(/^\S+\s/u,'')],
 [/(^|[^\p{L}\p{M}])(qoy rahat olsun)(?![\p{L}\p{M}])/giu,'qoy rahat qalsın'],
 // Əşi, keç bunları: forget all that.
 [/(^|[^\p{L}\p{M}])(keç (?:bunları|onları|bunu|onu))(?=\s*[,.!…]|\s*$)/giu,word=>'unut '+word.slice(4)],
 // Köməyin dəydi: your help came in handy.
 [/(^|[^\p{L}\p{M}])(köməy(?:in|iniz|i|im) dəydi)(?![\p{L}\p{M}])/giu,word=>word.replace(/dəydi$/u,'faydalı oldu')],
 // Onun rəsmi is his drawing, not "his official".
 [/(^|[^\p{L}\p{M}])((?:onun|sənin|mənim|bizim|sizin|uşağın|qızın|oğlun) rəsmi(?:dir)?)(?![\p{L}\p{M}])/giu,word=>word.replace(/ rəsmi(dir)?$/u,(_,dir)=>' çəkdiyi şəkil'+(dir?'dir':''))],
 // Sən demə at the start of a clause: it turns out.
 [/(^|[.!?]\s+|,\s+)(sən demə,?)(?=\s+\p{L}+\s+\p{L})/giu,'məlum olur ki,'],
 // İmtahan yaxşı keçsin: a wish that it goes well.
 [/(^|[^\p{L}\p{M}])(\p{L}+ (?:yaxşı|uğurlu|xoş) keçsin)(?![\p{L}\p{M}])/giu,word=>{const [noun,how]=word.split(' ');return 'ümid edirəm '+noun.toLocaleLowerCase('az')+' '+how+' keçəcək';}],
 words('yaxşı yadıma saldın','yaxşı ki mənə xatırlatdın'),words('yadıma saldın','mənə xatırlatdın'),words('yadıma saldınız','mənə xatırlatdınız')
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

const placeStandIns={front_v:['Cenevrə','Geneva'],back_v:['Ankara','Ankara'],back_c:['Tehran','Tehran'],front_c:['Berlin','Berlin'],round_c:['London','London']};
const placePattern=new RegExp('(^|[^\\p{L}\\p{M}])('+[...azPlaces.keys()].sort((a,b)=>b.length-a.length).join('|')+')([\\p{L}\\p{M}]*)','gu');
// A prefix alone is ambiguous. In particular, Şəkildə means "in the
// picture". Check a complete case or predicate ending before substitution.
const placeSuffix=/^(?:(?:y?[aəıiuü]|n?[ıiuü]n|d[aə]n?|d[aə]k[ıi]|l[ıiuü]|y?l[aə])(?:y?[aə]m|s[aə]n|y?[ıiuü][qk]|s[ıiuü]n[ıiuü]z|d[ıiuü]r(?:l[aə]r)?)?|d[ıiuü]r)?$/u;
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
  if(!kind||used.has(kind)||!placeSuffix.test(match[3]))continue;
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

// Azerbaijani first names the model reads as words (Əli: "the hand", Rəşad:
// "the picture", Günel: "the day"). Each stands in as an English name with
// the same vowel harmony and final sound, so the case ending still fits, and
// the romanized name goes back after. A name that is also a common word
// (Bahar, Səma, Lalə) counts only inside a sentence, where the capital shows it.
const nameStandIns={back_v:[['Anna','Anna'],['Mariya','Maria']],back_c:[['Ryan','Ryan'],['Jonatan','Jonathan']],round_v:[['Bruno','Bruno'],['Marko','Marco']],
 round_c:[['Bob','Bob'],['Tom','Tom']],front_v:[['Heidi','Heidi'],['Sofi','Sofi|Sophie']],front_c:[['Peter','Peter'],['Daniel','Daniel']]};
const nameEndings=['','nın','nin','nun','nün','ın','in','un','ün','nı','ni','nu','nü','ı','i','u','ü','ya','yə','a','ə',
 'da','də','dan','dən','yla','ylə','la','lə','gil','gilə','gildə','gildən','lar','lər','dır','dir','dur','dür','dı','di','du','dü','ydı','ydi','ydu','ydü'];
// Names that are also everyday words count as names only inside a sentence or before a title (Vüqar müəllim).
const wordNames=new Set(('murad nigar vüqar fidan lalə kamal adil vaqif sadiq kərim arif nadir aslan elxan ilqar ziya polad mehman mübariz vəfa şəfa ülvi '+
 'aydın ümid arzu sevinc bahar səma günəş ulduz nur gül ilham xəyal səadət şirin zəfər mələk pəri nərgiz maral ceyran könül ayna damla inci zümrüd almaz '+
 'səda nicat röya gülnar sona aqil kamil natiq zahid mahir məsud cəlal camal həbib hafiz izzət xəzər şahin elnur vüsal təranə qalib azad vahid sabit rauf fuad yaşar '+
 'aqşin tofiq seymur ramil anar emin elçin rəhim rəsul məlik şərif nəbi əsəd tahir zakir habil qabil fazil salman ruslan çinarə günay aytac ayan').split(' '));
// Of those, the ones whose everyday sense rarely opens a sentence count there too.
const openingNames=new Set(('murad nigar vüqar fidan kamal vaqif sadiq kərim nadir elxan ilqar polad mehman mübariz natiq zahid mahir məsud həbib hafiz izzət '+
 'tahir zakir fazil rauf fuad tofiq seymur ramil anar emin elçin rəhim rəsul şərif nəbi əsəd habil qabil salman ruslan aqşin aqil kamil cəlal camal vüsal '+
 'təranə günay aytac elnur rəşad nicat röya gülnar').split(' '));
const nameWord=/(^|[^\p{L}\p{M}'’])(\p{Lu}[\p{Ll}\p{M}]{1,20})(?=$|[^\p{L}\p{M}])/gu;
const romanLetters={Ə:'A',ə:'a',Ü:'U',ü:'u',Ö:'O',ö:'o',Ğ:'Gh',ğ:'gh',Ş:'Sh',ş:'sh',Ç:'Ch',ç:'ch',X:'Kh',x:'kh',C:'J',c:'j',Q:'G',q:'g',I:'I',ı:'i',İ:'I'};
const romanName=name=>[...name].map(ch=>romanLetters[ch]??ch).join('');
function nameClass(name){
 const low=name.toLocaleLowerCase('az'),vowel=low.match(/[aəıioöuüe]/gu)?.at(-1),open=/[aəıioöuüe]$/u.test(low);
 if(!vowel||/[öü]/u.test(vowel))return null;
 if(/[ou]/u.test(vowel))return open?'round_v':'round_c';
 return (/[aı]/u.test(vowel)?'back':'front')+(open?'_v':'_c');
}
// Common names win an ambiguous split (Leylanı: Leyla-nı, not the rare Leylan-ı).
const commonNames=new Set(('leyla aynur aysel günel nigar ləman səbinə nərmin aytən fidan lalə günay ülviyyə sevinc gülnar röya aygün səmra nurlan kamran '+
 'orxan rəşad murad tural elvin elnur fərid samir nicat ramil tofiq anar elçin zaur cavid kənan toğrul emil əli vəli vüqar rauf fuad ruslan seymur aqşin '+
 'ülvi mehman elşən elmar rövşən namiq elşad nail kamal vaqif rəhim həsən hüseyn məmməd əhməd yusif ibrahim ismayıl nadir polad zeynəb fatimə mələk aişə '+
 'xədicə zəhra nərgiz şəbnəm səadət kəmalə cəmilə gülşən tamilla nailə vüsalə təranə rəna sona pərvin nəzrin aytac gülnarə şəhla sevda nuray aylin '+
 'nilufər elmira esmira mətanət afaq xumar mehriban ülkər samirə aidə arzu aydın bahar ilham ümid ulduz').split(' '));
// Names that the dictionary's own text uses mostly as ordinary words (əvvəl, buran, salam).
// Words people call out to that are not names (Qardaş, sən ...).
const calledWords=new Set('qardaş bacı dost ana ata əmi dayı xala bibi qağa uşaqlar müəllim usta oğlum qızım balam əzizim canım xanım bəy'.split(' '));
const wordyNames=new Set('bircə tək təkcə yalnız novruz bayram qurban ramazan eyni ibarət üzrə əvvəl sevən dalğa nail quşu said dilli qılınc qalxan duran rain salam bağı saman balaban rail anat səyahət balası fikrin radar isi haqqı amin sait ildırım qotaz ram xanım oğuz ehtimal qırqovul malı babalı çaylı mixək nabat atalı isin fəsil anası sayıb sərv cəmi əmri pərvər marks sail tapılan taclı iqlimə sayalı səma atalar qaytaran dözən pəncəli mülkü zəngi hicri rənginə yengə baki qızılgül elçi torağay aruz qanı alışan kalam elminə illər soylu mirvari ruhiyyə zalı bəndi istəməz xanı nübar məntiqə sahilə aya rahib mürid elin katibə noğul krım daşdan sədəf ziba dostu naminə xeyri çəməni əmən mayıl temir raid sevgilim təsvirə cığalı əlif sidqi fədai sayqa yaşa bələdiyyə sünbülə bəhri razi türkmən minkir səmən xəmsə nazil rabid gülən samuray uluq cəhdi küsən şamı cövhəri afərin minbaşı odabaşı rahibə toybəyi zərbaf demir terzi dayıdostu hacıxanım verdi mövsümə şərəfə buran innab rəngin babası qızlar sanı tacik'.split(' '));
function splitName(word){
 let best=null;
 for(let cut=word.length;cut>=2;cut--){
  const stem=word.slice(0,cut),rest=word.slice(cut),low=stem.toLocaleLowerCase('az');
  if(!nameEndings.includes(rest)||!personalNames.has(low))continue;
  if(commonNames.has(low))return {stem,rest};
  best??={stem,rest};
 }
 return best;
}
// Günəş can be someone's name, a source of power, or the Sun. Prefer
// the ordinary reading only with an astronomical or energy cue.
function solarContext(after,before){
 return /^\s+(?:sistem|tutul|şüa|enerji|batareya|panel|işığ|işıq|istili|ətrafında|doğ(?:ur|du|ma|acaq)|bat(?:ır|dı|ma|acaq)|çıx(?:ır|dı|ma|acaq)|saat neçədə (?:bat|doğ|çıx))/u.test(after)||
  /(?:^|\s)(?:Yer|planetlər|Ay) (?:və )?$/u.test(before);
}
// The first name of each kind, in source order, with its stand-in.
function namesIn(text){
 const used=new Set(),found=[];
 for(const match of text.matchAll(nameWord)){
  const word=match[2],index=match.index+match[1].length,parts=splitName(word);
  if(!parts||azPlaces.has(parts.stem)||standInWords.has(parts.stem))continue;
  const before=text.slice(0,index);
  const head=before.replace(/[\s"«“'‘(—–-]+$/u,''),opening=!head||/[.!?…:]$/u.test(head);
  const after=text.slice(index+word.length),stemLow=parts.stem.toLocaleLowerCase('az');
  const titled=/^\s+(?:müəllim|xanım|bəy|həkim|dayı|əmi|bibi|xala|ağa|can)(?![\p{L}\p{M}])/iu.test(after);
  // A capital after a word-name makes a title (Ali Məhkəmə), unless it is a name or surname too.
  const next=/^\s+(\p{Lu}[\p{Ll}\p{M}]+)/u.exec(after)?.[1],nextTitle=next&&!splitName(next)&&!/(?:ov|ova|yev|yeva|li|lı|lu|lü|zadə)(?:[\p{Ll}]{0,4})$/u.test(next);
  const wordLow=word.toLocaleLowerCase('az');
  if(/^(?:inşallah|maşallah|allah|bismillah|xudaya|ilahi|malad[ey]?[ts]|maladyes|molodets)/u.test(wordLow))continue;
  // A form of an everyday word (Əlim: my hand, Buranın: of this place) is no name, unless the name is a common one.
  const pure=!fromAz(stemLow)&&!wordyNames.has(stemLow)&&!/(?:stan|iya|ya)$/u.test(stemLow)&&(commonNames.has(stemLow)||!knownAzForm(wordLow));
  // A name called out before a comma, with "you" in the rest (Hikmət, dəli olmusan?).
  const vocative=opening&&wordLow===stemLow&&personalNames.has(stemLow)&&!calledWords.has(stemLow)&&/^,\s/u.test(after)&&/(?:san|sən|sınız|siniz|sunuz|sünüz|\?)/u.test(after.split(/[.!]/u)[0]);
  if(!titled&&!vocative){
   if(geographicUse(word,parts.stem,before,after))continue;
   if(/^(?:bahar|yaz|qış|payız|zəfər|novruz|qurban|ramazan)$/u.test(stemLow)&&
      /^\s+(?:bayram|festival|mövsüm|fəsli|tətil|şənli|günü|ay[ıi]|gəlişi|yarmarka)/iu.test(after))continue;
   if(stemLow==='tayfun'&&(/^\s+(?:sürəti|istiqaməti|gücü|mərkəzi|sahil|okean)/iu.test(after)||
      /fırtına|külək|qasırğa|yağıntı|saatda \d+/iu.test(text)))continue;
   if(stemLow==='zəfər'&&(/^\s+nəticələn/iu.test(after)||/(?:^|\s)(?:tarixi|böyük|möhtəşəm) $/iu.test(before)))continue;
  }
  if(!titled&&!vocative&&stemLow==='israil'&&
     (/^\s+(?:nümayəndə|sərhəd|ordusu|dövlət|hökumət|prezident|parlament|ərazisi|paytaxt|baş naziri|xarici işlər)/u.test(after)||
      /(?:^|\s)Fələstin (?:və|ilə) $/u.test(before)||/^\s+(?:və|ilə) Fələstin/u.test(after)))continue;
  if(!titled&&!vocative&&stemLow==='günəş'&&solarContext(after,before))continue;
  if(!titled&&!vocative&&!pure&&((opening&&!openingNames.has(stemLow))||!wordNames.has(stemLow)||nextTitle))continue;
  const kind=nameClass(parts.stem);
  if(!kind)continue;
  // A repeated name needs the same identity in every case, and
  // must leave a slot for the next distinct person.
  const repeated=found.find(n=>n.stem===parts.stem);
  if(repeated){
   found.push({...repeated,...parts,word,index});
   continue;
  }
  // Two names of one kind take the two stand-ins; one already in the text is skipped.
  const free=nameStandIns[kind].filter(([az,en])=>!used.has(en)&&!new RegExp('(?:^|[^\\p{L}])(?:'+az+'|'+en+')','u').test(text));
  if(!free.length)continue;
  const [standAz,standEn]=free[0];
  used.add(standEn);found.push({...parts,kind,word,index,standAz,standEn,english:romanName(parts.stem)});
 }
 return found;
}
const standInWords=new Set(Object.values(nameStandIns).flat().map(([az])=>az));
const nameGenitive={back_v:'nın',back_c:'ın',round_v:'nun',round_c:'un',front_v:'nin',front_c:'in'};
const gilHome={'gil':' ailəsi','gilə':' evinə','gildə':' evində','gildən':' evindən'};
function standInNames(text){
 for(const {word,rest,standAz,index,kind} of namesIn(text).sort((a,b)=>b.index-a.index)){
  // Əligildə: at Ali's (house); the model does not know -gil.
  const tail=gilHome[rest]?nameGenitive[kind]+gilHome[rest]:rest;
  text=text.slice(0,index)+standAz+tail+text.slice(index+word.length);
 }
 return text;
}
// Anamgilə, xalamgildə: to or at a relative's home. The model does not know -gil.
function kinHomes(text){
 return text.replace(/(^|[^\p{L}\p{M}])((?:ana|ata|nənə|baba|xala|bibi|dayı|əmi|bacı|qardaş|dost|qonşu|baldız|qayın|qayn|elti|yeznə)(?:m|n|mız|miz|nız|niz|ım|ın|ımız|ınız|im|in|imiz|iniz|um|un|umuz|unuz))gil(ə|də|dən)(?![\p{L}\p{M}])/giu,(_,start,kin,kase)=>{
  const vowel=kin.toLocaleLowerCase('az').match(/[aəıioöuüe]/gu).at(-1);
  const gen={a:'ın',ı:'ın',o:'un',u:'un',ö:'ün',ü:'ün'}[vowel]||'in';
  return start+kin+gen+' evi'+({'ə':'nə','də':'ndə','dən':'ndən'})[kase.toLocaleLowerCase('az')];
 });
}
// In-law words the model does not know (baldızım: "my sister", eltim: "the hand").
// Each stands in as the plain kin word with the same owner; "-in-law" goes back after.
const inLaws=[
 [/^(baldız)(ım|ın|ı)(?=[aəıiuü]|[dl]|$)/u,'bacı','sister'],
 [/^(elti)(m|n|si)(?=[aəıiuü]|[dln]|$)/u,'bacı','sister'],
 [/^(qayn|qayın)(ım|ın|ı)(?=[aəıiuü]|[dl]|$)/u,'qardaş','brother'],
 [/^(yeznə)(m|n|si)(?=[aəıiuü]|[dln]|$)/u,'qardaş','brother'],
 [/^(bacanağ)(ım|ın|ı)(?=[aəıiuü]|[dl]|$)/u,'qardaş','brother'],
 [/^(qayınata|qaynata)(m|n|sı)(?=[aəıiuü]|[dln]|$)/u,'ata','father'],
 // Xala and bibi (aunts) stand in as dayı, which the model reads as uncle; aunt goes back after.
 [/^(xala)(m|n|sı)(?=[aəıiuü]|[dln]|$)/u,'dayı','uncle','aunt'],
 [/^(bibi)(m|n|si)(?=[aəıiuü]|[dln]|$)/u,'dayı','uncle','aunt']
];
const ownerOf=(poss,vowelFinal)=>{const p=poss.replace(/^[ıiuü](?=[mn])/u,'').replace(/^s?[ıi]$/u,'ı');return p==='ı'?(vowelFinal?'sı':'ı'):p;};
const backCase=tail=>tail.replace(/[əiü]/gu,v=>({ə:'a',i:'ı',ü:'u'})[v]).replace(/^n(?=[ıa])/u,'n');
function inLawsIn(text){
 const found=[];
 for(const match of text.matchAll(/(^|[^\p{L}\p{M}])(\p{L}+)/gu)){
  const word=match[2],low=word.toLocaleLowerCase('az');
  for(const [pattern,plain,english,back] of inLaws){
   const m=pattern.exec(low);
   if(!m)continue;
   const tail=low.slice(m[0].length);
   if(tail&&!/^(?:a|ə|ı|i|ın|in|nın|nin|da|də|dan|dən|la|lə|na|nə|nı|ni|nda|ndə|ndan|ndən|dır|dir|gil)$/u.test(tail))break;
   let owner=ownerOf(m[2],/[aə]$/u.test(plain));
   if(owner==='ı'&&/[aıoue]$/u.test(plain))owner='sı';
   if(!/[aəıiouöü]$/u.test(plain)&&/^[mn]/u.test(owner))owner='ı'+owner;
   found.push({word,index:match.index+match[1].length,plain:plain+owner+backCase(tail),stem:plain,english,back});
   break;
  }
 }
 return found;
}

// "Deyir ki, köçüm": a reported wish in the imperative is "says I should move". The model reads it as a plain statement.
function reportedWishes(text){
 return text.replace(/((?:^|[^\p{L}])(?:deyir|dedi|deyirlər|dedilər|deyib|deyirdi|deyirsən|deyirsiz|deyirsiniz)\s+ki,?\s+)([^.!?…]*?)(\p{L}+)(?=\s*[.!?…]|\s*$)/giu,(whole,lead,middle,last)=>{
  const reading=readVerbs(last.toLocaleLowerCase('az')).find(r=>r.tense==='imperative'&&[0,2,3,5].includes(r.person));
  if(!reading)return whole;
  const made=verbs.make(profile(reading.row),'necessity',reading.person,reading.negative);
  return made?lead+middle+made:whole;
 });
}
function standInLaws(text){
 for(const {word,index,plain,stem} of inLawsIn(text).reverse()){
  if(new RegExp('(?:^|[^\\p{L}])'+stem+'(?:m|n|sı|ım|ın|ı|mız|ımız|lar)?(?![\\p{L}])','iu').test(text))continue;
  const value=word[0]!==word[0].toLocaleLowerCase('az')?plain[0].toLocaleUpperCase('az')+plain.slice(1):plain;
  text=text.slice(0,index)+value+text.slice(index+word.length);
 }
 return text;
}

// Xəzər dənizi is the Caspian; it stands in as the Black Sea, which the model knows.
const caspianCases={'':'','n':'n','nin':'n','nə':'ə','ndə':'də','ndən':'dən','ni':'i'};
function standInCaspian(text){
 // Xəzər Universiteti is Khazar University; Harvard stands in for it.
 text=text.replace(/(^|[^\p{L}])Xəzər (?=Universitet)/gu,'$1Harvard ');
 text=text.replace(/(^|[^\p{L}])Xəzər(ə|də|dən|in)(?![\p{L}\p{M}])(?!\s+\p{Lu})/gu,(_,start,ending)=>start+'Xəzər dənizi'+({'ə':'nə','də':'ndə','dən':'ndən','in':'nin'})[ending]);
 return text.replace(/(^|[^\p{L}])Xəzər dənizi(nin|nə|ndə|ndən|ni|n)?(?![\p{L}\p{M}])/gu,(_,start,ending='')=>start+'Qara dəniz'+caspianCases[ending]);
}

// Captions frequently omit the comma or the possessive ending on the
// last member of a list. Only supply it in parallel "biri X, biri Y" lists.
function clarifyLists(text){
 return text.replace(/(?<!\p{L})(biri \p{L}+,? biri )(\p{L}+),? bir(?:i)? isə (?=\p{L}+(?:dır|dir|dur|dür)(?!\p{L}))/giu,
  (_,lead,second)=>lead+(second==='amerikan'?'amerikalı':second)+', biri isə ');
}

// A country and a person from that country are distinct predicates.
// Only repair a final predicative demonym, never "Canada", "Canadian law",
// "the Canadian team" or a reference to a language.
const nationalities=new Map([
 ['canadian',['Kanadadır','kanadalıdır']],['american',['Amerikadır','amerikalıdır']],
 ['australian',['Avstraliyadır','avstraliyalıdır']],['british',['Britaniyadır','britaniyalıdır']],
 ['brazilian',['Braziliyadır','braziliyalıdır']],['indian',['Hindistandır','hindistanlıdır']],
 ['italian',['İtaliyadır','italyandır']],['french',['Fransadır','fransızdır']],
 ['german',['Almaniyadır','almandır']],['spanish',['İspaniyadır','ispandır']],
 ['japanese',['Yaponiyadır','yapondur']],['chinese',['Çindir','çinlidir']],
 ['georgian',['Gürcüstandır','gürcüdür']],['mexican',['Meksikadır','meksikalıdır']],
 ['azerbaijani',['Azərbaycandır','azərbaycanlıdır']]
]);
function restoreNationality(text,answer){
 const person=/(?:^|,? )(?:he|she|one|the other|another|the (?:first|second|third|fourth)) is ([a-z]+)[.!]?$/iu.exec(text);
 if(!person||/[\x60@#:“”"]|\b(?:language|country|nation|team|company|government|city|car|book)s?\b/iu.test(text))return answer;
 const rule=nationalities.get(person[1].toLowerCase());
 if(!rule)return answer;
 const [country,demonym]=rule;
 return answer.replace(/((?:^| )(?:[Oo],?|[Bb]iri|digəri|birincisi|ikincisi|üçüncüsü|dördüncüsü)(?: isə)? )(\p{L}+)(?=[.!]?$)/u,
  (all,lead,word)=>word===country?lead+demonym:all);
}

export function clarify(text,source,{inferQuestion=true}={}) {
 const locale=source==='az'?'az':'en';
 const rows=source==='az'?az:english;
 if(source==='az'){
  // Repair these caption spellings only before the supporting light verb.
  text=text.replace(/(^|[^\p{L}\p{M}])(müzakir|fəhr)(?=[ \t]+(?:elə[mydsr]|ed[əi]|et(?:mə|mi|di|sə|sin))[\p{L}\p{M}]*(?![\p{L}\p{M}]))/giu,
   (_,prefix,head)=>{const fixed=head.toLocaleLowerCase('az')==='fəhr'?'fəxr':'müzakirə';
    return prefix+(head[0]===head[0].toLocaleUpperCase('az')?fixed[0].toLocaleUpperCase('az')+fixed.slice(1):fixed);});
  if(/biri /iu.test(text))text=inProse(text,clarifyLists);
  // With an amount of money as the object this is paying rent. With a
  // house as the object, kirayəyə vermək means letting it to a tenant.
  if(/kirayəyə/iu.test(text))text=inProse(text,part=>part
   .replace(/((?:gəliri(?:min|nin|mizin|nizin)|maaşı(?:mın|nın|mızın|nızın)|təqaüdü(?:mün|nün|müzün|nüzün)) (?:təxminən )?(?:yarısını|(?:üçdə|dörddə|beşdə) birini) kirayəyə )verir(əm|ik|sən|siniz|lər)?(?!\p{L})/giu,'$1xərcləyir$2')
   .replace(/^(Mən |Biz |O,? |Onlar )?([Kk]irayəyə) ((?:ayda |ildə |həftədə )?\d+ manat) verir(əm|ik|lər)?([.!]?)$/u,'$1$2 $3 ödəyir$4$5'));
  if(/uç/iu.test(text))text=inProse(text,globalThis.SozStateReadings.clarify);
  text=clarifyClockTime(text);
  text=clarifyOffTargetThrow(text);
  if(inferQuestion)text=restoreQuestion(text);
  text=markPerfectQuestion(expandSpokenForms(spokenCompounds(text)));
  // Idioms and slang read as plain wording in the same tense and person (başımı itirdim: çaşıb qaldım).
  text=readAzerbaijaniIdioms(text).text;
  text=standInPlaces(standInNames(standInLaws(kinHomes(standInCaspian(reportedWishes(text))))));
 }else text=readEnglishIdioms(inProse(text,explicitTimes));
 text=prepareMeasurements(clarifyDates(text,source),source);
 // String replacements with capture groups retain the matched grammatical form.
 for (const [pattern,replacement] of rows) {
  text=text.replace(pattern,(_,prefix,match,...args)=>{
   const value=typeof replacement==='function'?replacement(match,...args):replacement;
   const first=match[0];
   return prefix+(value&&first!==first.toLocaleLowerCase(locale)?value[0].toLocaleUpperCase(locale)+value.slice(1):value);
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

// A person performing a physical action is the subject, not a recipient.
// Only repair a matching sentence-initial dative. Keep recipients, passive
// clauses and predicates that naturally take a dative untouched.
const roles={cook:'aşpaz',chef:'aşpaz',teacher:'müəllim',driver:'sürücü',doctor:'həkim',waiter:'ofisiant'};
function restoreActor(text,answer){
 const actor=/^the (cook|chef|teacher|driver|doctor|waiter) (?:accidentally |carefully |quickly )?(?:spill(?:s|ed|t)|drop(?:s|ped)|wash(?:es|ed)|clean(?:s|ed)|open(?:s|ed)|close[sd]|carr(?:ies|ied)|cut[s]?|put[s]?|took|brought|held|picked up) (?:an? |the |some |this |that |these |those )/iu.exec(text);
 if(!actor)return answer;
 const person=roles[actor[1].toLowerCase()];
 const ending=person==='sürücü'?'yə':person==='aşpaz'||person==='ofisiant'?'a':'ə';
 const first=answer.split(' ')[0];
 return first.toLocaleLowerCase('az')===person+ending?first.slice(0,-ending.length)+answer.slice(first.length):answer;
}
// The decoder can keep a speaker and an opening quote but drop “said”.
// Keep the original quote boundaries, including a partial pasted quote.
// Require the same two-part name immediately before the quote in both
// languages. Never infer a speaker from a missing or translated name.
const reporting=[
 ['said','dedi'],['asked','soruşdu'],['wrote','yazdı'],['replied','cavab verdi'],
 ['added','əlavə etdi'],['explained','izah etdi'],['whispered','pıçıldadı']
];
function restoreAttribution(input,answer,source){
 if(!/[,:] *["“«]/u.test(input)||!/[,:] *["“«]/u.test(answer))return answer;
 const quoted=/^([\p{L} ]{3,96})[,:] *["“«]([^"“”«»\r\n]+)(?:["”»][.!?…]*)?$/u;
 const original=quoted.exec(input),translated=quoted.exec(answer);
 if(!original||!translated||!/\p{L}/u.test(translated[2]))return answer;
 const i=source==='en'?0:1;
 const verb=reporting.find(row=>original[1].endsWith(' '+row[i]));
 if(!verb)return answer;
 const head=original[1].slice(0,-verb[i].length-1);
 const name=head.match(/(?:^| )(\p{Lu}\p{Ll}+ \p{Lu}\p{Ll}+)$/u)?.[1];
 if(!name||!(' '+translated[1]).endsWith(' '+name))return answer;
 const body=answer.slice(translated[1].length+1).trimStart();
 return translated[1]+' '+verb[1-i]+(source==='en'?': ':', ')+body;
}
// -ma/-mə also forms nouns. Require a separate command clause and a
// matching positive imperative in English before restoring a lost negative.
// This rules out both Qızdırma başladı and Araşdırma, ... / Research, ...
function restoreOpeningCommand(text,target){
 const first=/^\s*(\p{L}+m(?:a(?:yın)?|ə(?:yin)?))\s*(?=[,!….]|$)/u.exec(text.toLocaleLowerCase('az'))?.[1];
 if(!first||!/^[A-Za-z]/u.test(target))return target;
 const clause=target.split(/[,!….]/u,1)[0].trim().toLowerCase();
 for(const {row,tense,person,negative} of readVerbs(first)){
  if(!negative||tense!=='imperative'||(person!==1&&person!==4))continue;
  const forms=row[2].split('|');
  if(row[0]==='qorxmaq')forms.push('be afraid','be scared');
  if(row[0]==='qarışmaq')forms.push('interfere','mess with it');
  if(!forms.includes(clause))continue;
  // A bare identical noun sense can still be a list item or title.
  if(fromAz(first,'n')?.[2].split('|').includes(clause)&&!first.endsWith('yın')&&!first.endsWith('yin'))continue;
  return "Don't "+clause+target.slice(clause.length);
 }
 return target;
}

// The decoder can emit a complete phrase twice, especially around a
// reporting clause or a coordinated object. Keep intentional repetition,
// proper names, quotations, addresses and numbers intact.
function removeEcho(input,answer,source){
 if(answer.length<7||/["“”«»\x60@#]|https?:\/\//iu.test(answer))return answer;
 const phrase=/(?<![\p{L}\p{N}_-])(\p{L}+(?: \p{L}+){2,7})(,? )\1(?=[,;.!? ]|$)/giu;
 const particle=source==='az'?
  /(?<![\p{L}\p{N}_-])(the|probably|likely|perhaps|and|from|with|of|back(?= back to )) \1(?![\p{L}\p{N}_-])/giu:
  /(?<![\p{L}\p{N}_-])(və|üçün|çünki|isə|lakin) \1(?![\p{L}\p{N}_-])/giu;
 const keep=(all,first,separator,offset)=>{
  const second=all.slice(first.length+separator.length);
  if(/\p{Lu}/u.test((offset?first:first.slice(1))+second))return all;
  if(separator===', '&&answer[offset+all.length]!==',')return all;
  return first;
 };
 const fixed=answer.replace(phrase,keep).replace(particle,(all,word,at)=>keep(all,word,' ',at));
 if(answer===fixed)return answer;
 // Also protect repeated wording separated by intervening words. Two
 // different occurrences may really translate to the same words.
 const words=input.toLocaleLowerCase(source).match(/\p{L}+/gu)||[];
 const triples=words.slice(2).map((word,i)=>words[i]+' '+words[i+1]+' '+word);
 if(new Set(triples).size<triples.length||words.some((w,i)=>w===words[i-1]))return answer;
 return fixed;
}

export function restoreTerms(sourceText,target,source) {
 target=removeEcho(sourceText,target,source);
 target=restoreAttribution(sourceText,target,source);
 target=restoreScheduleDetails(sourceText,target,source);
 target=restoreMeasurements(sourceText,target,source);
 target=restoreInterval(sourceText,target,source);
 target=restoreJourneyMode(sourceText,target,source);
 target=globalThis.SozOutcomeReadings.protectGoal(sourceText,target,source);
 if(source==='az')target=protectRecall(sourceText,target);
 if(source==='en'){
  target=joinPlaceEndings(sourceText,target);
  target=restoreNationality(sourceText,target);
  // In a quantified group "two out of five cannot ..." reports the
  // subjects' ability. Keep the model's verb and use the same conjugation
  // as the study cards. Impersonal "it is impossible to ..." stays intact.
  if(/\b(?:one|two|three|four|five|six|seven|eight|nine|\d+) (?:out of |in )(?:every )?(?:\w+) (?:people|children|students|adults|workers|pupils|residents) (?:cannot|can['’]t) [a-z]+[.!]?$/iu.test(sourceText)&&
     !/[,;:“”"\x60@#]/u.test(sourceText)){
   target=target.replace(/ ((?:biri|ikisi|üçü|dördü|beşi|altısı|yeddisi|səkkizi|doqquzu) )(\p{L}+m[əa][kq]) mümkün deyil(?=[.!]?$)/u,
    (all,group,verb)=>{
     const row=fromAz(verb,'v');
     return row?' '+group+verbs.make(profile(row),'ability_present',2,true):all;
    });
  }
  target=protectObligation(sourceText,target,fromAz);
  // A dropped negative on the final ability verb reverses the assertion.
  // Only restore a single unambiguous perfect, never a reported contrast.
  if(/\b(?:have|has)(?:(?: not|n['’]t)(?: yet)? been able| been unable) to\b/iu.test(sourceText)&&
     !/[.]\s|[,;:“”"!?]|\b(?:and|but|or|if|although|unless|said|think|that|who|which|whether|because|never|no)\b/iu.test(sourceText)&&
     !/(?:^|\s)(?:heç|deyil|yox|bilmə|bilmir)/iu.test(target)){
   target=target.replace(/(\p{L}+[aə] bil)(ib(?:lər|sən|siniz)?|miş(?:əm|ik|sən|siniz|dir|lər)?)([.…]*)$/u,
    (_,stem,end,stop)=>stem+(end.startsWith('ib')?'məy':'mə')+end+stop);
  }
 }
 if(source==='az'&&/(?:^|\s)vaxtında\s+(?:xəbər ver|çat|gəl|qayıt|göndər|bildir|de[mdy])/iu.test(sourceText)&&
    !/(?:^|\s)(?:indi|o vaxt|həmin vaxt)(?=\s|[.!?]|$)/iu.test(sourceText)){
  target=target.replace(/\b(?:right now|at the time)\b/iu,'in time');
 }
 if (source==='az') {
  if(/(?:^|\s)məlumat(?:[ıiauə]\p{L}*|lar\p{L}*)?(?!\p{L})/iu.test(sourceText)){
   target=target.replace(/(^|[^\p{L}])([Aa])n? ((?:new |additional |useful |important |interesting )?)information(?=[.,!?…;:]|$| (?:on|about|regarding|from|concerning|related to|to|for|with|as|in|and|that|by|which)\b)/gu,
    (_,prefix,a,adj)=>prefix+(a==='A'?'S':'s')+'ome '+adj+'information');
  }
  if(/(?:^|\s)hava (?:əsasən |tamamilə )?açıq/iu.test(sourceText)){
   target=target.replace(/\b(weather (?:is|was|will be|would be|has been|had been|stays?|remains?) (?:mostly |mainly |completely )?)open\b/giu,'$1clear');
  }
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
  // Put "-in-law" back on each kin word that stood in for an in-law.
  for(const {stem,english,back} of inLawsIn(kinHomes(sourceText))){
   const plainAt=sourceText.search(new RegExp('(?:^|[^\\p{L}])'+stem+'(?:m|n|sı|ım|ın|ı|mız|ımız|lar)?(?![\\p{L}])','iu'));
   if(plainAt>=0){
    // Both the kin word and the in-law: mark the one in the in-law's place when the model gave two.
    const lawAt=inLawsIn(kinHomes(sourceText)).find(x=>x.stem===stem).index;
    if((target.match(new RegExp('\\b'+english+'\\b(?!-in-law)','giu'))||[]).length===2){
     let n=0;const pick=lawAt>plainAt?1:0;
     target=target.replace(new RegExp('\\b('+english+')\\b(?!-in-law)','giu'),w=>n++===pick?(back?(w[0]==='U'?'Aunt':'aunt'):w+'-in-law'):w);
    }
    continue;
   }
   target=back?target.replace(new RegExp('\\b'+english+'(s?)\\b','iu'),(w,plural)=>(w[0]==='U'?'Aunt':'aunt')+plural):target.replace(new RegExp('\\b('+english+')(?!-in-law)\\b','iu'),'$1-in-law');
  }
  // An aunt who stood in as an uncle stays "she" when no man is named beside her.
  if(/\baunt\b/iu.test(target)&&!/(?:^|[^\p{L}])(?:dayı|əmi|ata|baba|qardaş|oğl|oğul|ər(?:im|in|i)|kişi|yeznə|qayın|qayn)/iu.test(sourceText)){
   const at=target.search(/\baunt\b/iu);
   target=target.slice(0,at)+target.slice(at).replace(/\b(he|He|him|his|His)\b/gu,w=>({he:'she',He:'She',him:'her',his:'her',His:'Her'})[w]);
  }
  // Biri ilə yola getmək is to get along with someone.
  if(/\p{L}(?:la|lə)\s+(?:heç\s+|yaxşı\s+)?yola (?:get|ged)/iu.test(sourceText))
   target=target.replace(/\b(go|goes|went|going|gone|get|gets|got|getting)( (?:well |along ))?(?= with\b)/iu,(_,verb)=>({go:'get',goes:'gets',went:'got',going:'getting',gone:'got',get:'get',gets:'gets',got:'got',getting:'getting'})[verb.toLowerCase()]+' along');
  if(/yola getmir/iu.test(sourceText)&&!/istəmir/iu.test(sourceText))target=target.replace(/\b(doesn['’]t|don['’]t) want to get along\b/u,'$1 get along');
  // Anamla, atamla: with my mother, not with her mother.
  for(const [az,en] of [['anam','mother'],['atam','father'],['bacım','sister'],['qardaşım','brother'],['arvadım','wife'],['ərim','husband'],['oğlum','son'],['qızım','daughter'],['nənəm','grandmother'],['babam','grandfather']])
   if(new RegExp('(?:^|[^\\p{L}])'+az+'l[aə](?![\\p{L}])','iu').test(sourceText))target=target.replace(new RegExp('\\bwith (?:her|his|their) '+en+'\\b','u'),'with my '+en);
  // -dan gəlirəm from a home or a workplace is coming from it.
  if(/[dt][aə]n gəlir(?:əm|ik|sən|siz)?(?![\p{L}])/iu.test(sourceText))
   target=target.replace(/\b(I['’]m|We['’]re|You['’]re) from (?=(?:my|our|your|the|his|her|their|\p{Lu}\p{Ll}+['’]s) (?:[\p{L}'’]+ )?(?:house|home|work|school|office|shop|market|place)\b)/u,'$1 coming from ');
  // Bəyənmək a video or a post is to like it.
  if(/(?:^|[^\p{L}])(?:bəyən|like|layk)/iu.test(sourceText)&&/video|paylaşım|post|şəkil|kanal|səhifə/iu.test(sourceText))target=target.replace(/\b(L|l)ove\b/u,'$1ike');
  // Sabah on its own is tomorrow; the model often reads it as the morning.
  if(/(?:^|[^\p{L}])sabah(?:dır|dı|dırmı|kı)?(?![\p{L}])/iu.test(sourceText)&&!/səhər|sabahı|sabahın|sabahınız|sabahlar|xeyir/iu.test(sourceText)&&!/\btomorrow\b/iu.test(target))
   target=target.replace(/\bin the morning\b/u,'tomorrow');
  // Hürmək is to bark.
  if(/(?:^|[^\p{L}])hür(?:dü|üb|ürdü|ür|üyür|məyə|mək)/iu.test(sourceText))
   target=target.replace(/\b(?:was |were )?(?:barmed|freed|barked)\b/u,'barked');
  // Bişirdi is a single past act, not a habit; keep a named dish the model dropped.
  if(/(?:^|[^\p{L}])bişirdi/iu.test(sourceText)&&!/bişirərdi/iu.test(sourceText))target=target.replace(/\bused to (?:cook|make)\b/u,'cooked');
  // Dolma is not a filling; name the kind the source names.
  const dolma=/(?:^|[^\p{L}])(yarpaq|kələm|bibər|badımcan|pomidor)?\s*dolma/iu.exec(sourceText);
  if(dolma&&!/\bdolma\b/iu.test(target)){
   const kind={yarpaq:'vine leaf dolma',kələm:'cabbage dolma',bibər:'stuffed peppers',badımcan:'stuffed aubergines',pomidor:'stuffed tomatoes'}[(dolma[1]||'').toLocaleLowerCase('az')]||'dolma';
   target=target.replace(/\b(?:(?:the|a) )?(?:(?:leaf|cabbage|pepper|vine) )?(?:fillings?|stuffings?|stuffed (?:leaves|cabbage))\b/iu,m=>(/^the /iu.test(m)?'':'')+kind);
  }
  const dishes=[['dolma','dolma'],['plov','pilaf'],['qutab','qutab'],['düşbərə','dushbara'],['dovğa','dovga'],['şorba','soup'],['paxlava','pakhlava'],['şəkərbura','shekerbura']];
  for(const [az,en] of dishes){
   if(!new RegExp('(?:^|[^\\p{L}])'+az,'iu').test(sourceText)||new RegExp('\\b'+en+'\\b','iu').test(target))continue;
   target=target.replace(/\b(cooked|made|baked|prepared)\b(?! (?:a|an|the|some|\p{Lu}))/u,'$1 '+en);
  }
  // Put each Azerbaijani place name back where its stand-in city came out.
  for(const {english,standEn} of placesIn(sourceText))target=target.replace(new RegExp('\\b'+standEn+'\\b','u'),english);
  // Put each first name back where its stand-in came out; a dative name with de- is told.
  for(const {english,standEn,rest} of namesIn(sourceText)){
   target=target.replace(new RegExp('\\b(?:'+standEn+')\\b','gu'),english);
   if(/^gil[əd]/u.test(rest))target=target.replace(new RegExp('\\b((?:to|at|from) )'+english+"\\b(?!['’]s)",'u'),"$1"+english+"'s");
   if(/^y?[aə]$/u.test(rest))target=target.replace(new RegExp('\\b(?:said|says|say) (?:to )?'+english+'\\b','u'),m=>m.replace(/\b(?:said|says|say) (?:to )?/u,w=>({said:'told ',says:'tells ',say:'tell '})[w.split(' ')[0]]));
  }
  if(/Xəzər Universitet/u.test(sourceText)&&!/Harvard/u.test(sourceText))target=target.replace(/\bHarvard\b/u,'Khazar');
  if(/Xəzər(?: dənizi|ə|də|dən|in)(?![\p{L}\p{M}])/u.test(sourceText)&&!/Qara dəniz/iu.test(sourceText))target=target.replace(/\bBlack Sea\b/gu,'Caspian Sea');
  if(/(?:^|[^\p{L}])kef(?:im|in|i|imiz|iniz|ləri)\s+yox/iu.test(sourceText))target=target.replace(/\bnot interested\b/u,'not in the mood');
  // Yaxşı keçsin wishes it goes well.
  if(/keçsin(?![\p{L}])/iu.test(sourceText))target=target.replace(/\bI hope (the|your|my|our) ([\p{L}]+) (?:will be good|will go well|is good|will pass well)\b/u,'I hope $1 $2 goes well');
  // Onun rəsmi stood in as "the picture he took": it is a drawing.
  if(/(?:onun|sənin|mənim|bizim|sizin|uşağın|qızın|oğlun) rəsmi/iu.test(sourceText))target=target.replace(/\bpicture (he|she|they|you|I|we) (?:took|made)\b/u,'drawing $1 made');
  // Dəymə ona: leave him alone; qoy rahat olsun: let him be.
  if(/dəymə(?:yin)? (?:ona|onlara|mənə|uşağa)/iu.test(sourceText))target=target.replace(/\bDon['’]t touch (it|him|her|them|me|the child)\b/u,'Leave $1 alone');
  if(/qoy rahat (?:olsun|qalsın)/iu.test(sourceText))target=target.replace(/\blet (it|him|her|them) (?:relax|rest|be comfortable)\b/u,'let $1 be');
  // Köməyin dəydi: your help came in handy.
  if(/köməy\p{L}* dəydi/iu.test(sourceText))target=target.replace(/\bhas been (?:very )?helpful\b/u,'came in handy');
  // Yola salmaq stood in as qarşılamaq: met someone is saw them off.
  if(/(?:^|[^\p{L}])yola ?sal/iu.test(sourceText)){
   const seen={met:'saw',welcomed:'saw',meet:'see',welcome:'see',meets:'sees',welcomes:'sees',meeting:'seeing',welcoming:'seeing'};
   target=target.replace(/\b(met|welcomed|meet|welcome|meets|welcomes|meeting|welcoming)\s+((?:the |my |your |his |her |our |their |a |an )?[\p{L}'’-]+(?: (?!and\b|then\b|at\b|to\b|in\b|on\b|from\b)[\p{L}'’-]+)?|him|her|them|me|us|you)(?=\s+(?:at|to|in|on|and|then|from)\b|\s*[,.!?;]|\s*$)/u,(w,verb,object)=>seen[verb]+' '+object+' off');
  }
  // Kənara qoymaq: set aside.
  if(/(?:kənara|qırağa|bir tərəfə) qoy/iu.test(sourceText)&&!/\baside\b/u.test(target))target=target.replace(/\b(Let['’]s|let['’]s|I['’]ll|We['’]ll|I|We) (?:take|set|put|leave) ((?:this|that|the|these|those|it|them)(?: [\p{L}]+)?)\b/u,'$1 set $2 aside');
  // A reported wish: "says I should", not "says I have to".
  if(/(?:deyir|dedi|deyirlər|dedilər|deyib|deyirdi)\s+ki/iu.test(sourceText))target=target.replace(/\b(says|said|say) (I|we|he|she|they) (?:have|has|had) to\b/u,'$1 $2 should');
  // Darıxmaq stood in as xatırlamaq: remember is miss.
  if(new RegExp(missPattern,'iu').test(sourceText)){
   const past=/darıxdı/iu.test(sourceText),future=/darıxaca[qğ]/iu.test(sourceText);
   target=target.replace(/\b(R|r)emember(?:ed|ing|s)?\b/u,(w,r)=>{
    const miss=r==='R'?'Miss':'miss';
    if(/ing$/u.test(w))return miss+'ing';
    if(/s$/u.test(w))return miss+'es';
    return past&&!future?miss+'ed':miss;
   }).replace(/\b(I|We|You|They) (miss|missed) (\S+(?: \S+)?) a lot\b/u,'$1 $2 $3 so much');
   if(past)target=target.replace(/\b(I|We|You|They|He|She) miss\b/u,'$1 missed');
  }
  if(/(?:^|[^\p{L}])darıxıram(?=\s*[,.!…]|\s*$)/iu.test(sourceText))target=target.replace(/\bIt['’]s (?:B|b)oring\b/u,"I'm bored").replace(/\bI['’]m Bored\b/u,"I'm bored");
  // Bircə dəqiqə: wait a minute.
  target=target.replace(/\bWait for a (minute|second|moment)\b/u,'Wait a $1');
  // Comment-section phrases (YouTube comments, Dec 17 2026).
  // Allah ... qorusun: a wish, May God protect you, not a forecast.
  if(/(?:^|[^\p{L}])allah\b[^.!?]*?\p{L}+s[ıiuü]n(?:lar)?(?![\p{L}])/iu.test(sourceText))target=target.replace(/\bGod will (\p{L}+)/u,'May God $1');
  // A comment that ends on davam: keep it up.
  if(/(?:^|,\s*)davam(?: edin| et)?\s*[.!]*\s*$/iu.test(sourceText))target=target.replace(/\b(?:continue|go ahead|keep going|go on)(?=[.!]*\s*$)/iu,'keep it up');
  // Maşallah: kept as said.
  if(/(?:^|[^\p{L}])maşallah(?![\p{L}])/iu.test(sourceText)&&!/ashallah/iu.test(target)){
   if(/^\s*maşallah/iu.test(sourceText))target='Mashallah, '+target.replace(/^\s*(\p{Lu})(?=\p{Ll})/u,(m,c)=>c.toLowerCase());
   else target=target.replace(/\s*([.!?…]*)\s*$/u,', mashallah$1');
  }
  // Səsin at the start of a comment speaks to the singer: your voice.
  if(/^\s*səsin\s/iu.test(sourceText))target=target.replace(/^The (?:sound|voice)\b/u,'Your voice');
  // Kim ... izləyir? Who's watching.
  if(/^\s*kim\b[^?]*\bizləyir\s*\?/iu.test(sourceText))target=target.replace(/^Who watches\b/u,"Who's watching");
  // Vallah opening a sentence: honestly, not a call to God.
  if(/^\s*vallah\b/iu.test(sourceText))target=target.replace(/^(?:God|By God|I swear to God|Oh my (?:God|god)),? /u,'Honestly, ');
  // Səsi, səsin with praise: a singer's voice, not a sound.
  if(/(?:^|[^\p{L}])səs(?:i|in|iniz|ləri|dir)?(?![\p{L}])/iu.test(sourceText)&&/(?:gözəl|xoş|məlahətli|möhtəşəm|əla|şirin)/iu.test(sourceText)&&!/musiqi|mahnı/iu.test(sourceText))target=target.replace(/\b(T|t)he sound\b/u,(m,t)=>t+'he voice').replace(/\b(a|an) (beautiful|nice|great|lovely|wonderful|sweet) sound\b/u,'$1 $2 voice').replace(/\bsound is\b/u,'voice is');
  if(/^\s*ay can\b/iu.test(sourceText)&&!/^Aww\b/u.test(target))target='Aww, '+target.replace(/^\s*(\p{Lu})(?=\p{Ll})/u,(m,c)=>c.toLowerCase());
  if(/haradan izləyir/iu.test(sourceText))target=target.replace(/\b(W|w)here (?:do you watch(?: it)?|are you watching)\?/u,(m,w)=>w+'here are you watching from?');
  if(/(?:^|[^\p{L}])dəhşətdir/iu.test(sourceText))target=target.replace(/\bIt['’]s (?:a )?[Hh]orror\b/u,"It's terrible");
  // Kökə with a case ending (kökəni, kökələr) or with food words is a bun, not a root or fat.
  if(/(?:^|[^\p{L}])kökə(?:ni|si|sini|ləri?|yə|dən|lərdən)(?![\p{L}])|(?:^|[^\p{L}])kökə(?:\s+\p{L}+)?\s+(?:ye|bişir|al|çay)/iu.test(sourceText))target=target.replace(/\b(the |a |some )?(?:fat|root|roots|fatty|kökə)\b/iu,(m,art)=>(art&&art.trim()!=='a'?art:'the ')+(/kökələr/iu.test(sourceText)?'buns':'bun')).replace(/^the bun/u,'The bun');
  if(/o (?:boyda|qədər) yolu/iu.test(sourceText))target=target.replace(/\bcome (?:that|this) (?:great )?way\b/u,'come all this way');
  // The past perfect (görmüşdüm) is had seen, not have seen.
  {const perfect=sourceText.match(/(?:^|[^\p{L}])\p{L}+m[ıiuü]şd[ıiuü](?:m|q|k|n[ıiuü]z|n|lar|lər)?(?![\p{L}])/giu)||[];
   if(perfect.length===1&&!/\b(?:had|'d)\b/u.test(target)){
    const part=String.raw`(?:been|\p{L}+ed|gone|done|seen|eaten|left|made|said|told|come|become|got|gotten|taken|given|written|known|slept|bought|brought|found|heard|kept|lost|met|paid|read|sent|spent|thought|won|forgotten|fallen|run|begun|drunk|broken|chosen|spoken|stolen|woken|worn|driven|flown|grown|shown)`;
    target=target.replace(new RegExp(String.raw`\b(I|We|You|They)['’]ve (already |never |just |not )?(${part})\b`,'u'),(m,who,adv,v)=>who+' had '+(adv||'')+v)
     .replace(new RegExp(String.raw`\b(He|She|It|he|she|it)['’]s (already |never |just )?(${part})\b`,'u'),(m,who,adv,v)=>v==='been'||/ed$|en$|one$|ne$|ot$|ft$|ld$|id$|de$|me$|wn$|pt$|st$|et$|ad$|nt$|ht$|on$|un$|nk$/u.test(v)?who+' had '+(adv||'')+v:m)
     .replace(/\b(I|We|You|They) haven['’]t\b/u,"$1 hadn't");
   }}
  // Chat about getting somewhere (Dec 17 2026).
  if(/tıxac/iu.test(sourceText))target=target.replace(/\b(I['’]m|We['’]re|He['’]s|She['’]s|I was|We were) (?:stuck )?(?:on|in) the(?: (?:scream|road|plug|cork|jam|traffic))?(?=\s*[,.!?]|\s*$)/u,'$1 stuck in traffic');
  if(/(?:^|[^\p{L}])yağ(?:ır|acaq)(?![\p{L}])/iu.test(sourceText))target=target.replace(/\bIt snows\b/u,"It's snowing").replace(/\bIt rains\b/u,"It's raining");
  if(/(?:^|[^\p{L}])gözləyir(?:əm|ik|sən|siniz|lər)?(?![\p{L}])/iu.test(sourceText)&&!/izlə|baxır/iu.test(sourceText))target=target.replace(/\b(I['’]m|We['’]re|You['’]re|They['’]re|He['’]s|She['’]s) watching\b/u,'$1 waiting').replace(/\bwaiting in the (cafe|café|restaurant|car|office|station|airport|park)\b/u,'waiting at the $1');
  if(/(?:^|[^\p{L}])gəlirəm(?![\p{L}])/iu.test(sourceText)&&!/qayıd/iu.test(sourceText))target=target.replace(/\bI['’]ll be back\b/u,"I'll be there");
  if(/pul at(?:dım|dı|dıq|aram|ıram)/iu.test(sourceText))target=target.replace(/\bthrew (?:the |some )?money\b/u,'sent money').replace(/\bthrow (?:the |some )?money\b/u,'send money').replace(/\b(?:on|to) the card\b/u,/kartına/iu.test(sourceText)?'to your card':'to the card');
  if(/hər şey yaxşı olacaq/iu.test(sourceText))target=target.replace(/\b(?:it['’]s all going to be (?:good|fine|ok(?:ay)?)|everything['’]s going to be good|everything will be good|all will be good)\b/iu,m=>(/^I/u.test(m)?'E':'e')+'verything will be fine');
  // Çay qoyum? An offer: shall I, not let's.
  if(/^\s*(?:\p{L}+\s+)?\p{L}+(?:y[ıiuü]m|[ıiuü]m)\s*\?\s*$/u.test(sourceText)&&!/(?:^|\s)(?:mənim|evim|adım)/iu.test(sourceText))target=target.replace(/^Let['’]s (\p{L}+)(.*)\?$/u,(m,v,rest)=>'Shall I '+v.toLowerCase()+rest+'?');
  if(/(?:^|\s)(?:edim|eləyim)\s*\?\s*$/iu.test(sourceText))target=target.replace(/^(?:Did I|Do I|Will I|I['’]ll|I will) (\p{L}+)(.*)\?$/u,(m,v,rest)=>'Shall I '+v.toLowerCase()+rest+'?');
  if(/(?:^|[^\p{L}])nağd/iu.test(sourceText)&&!/\bcash\b/iu.test(target))target=target.replace(/\b(I['’]ll|We['’]ll|You['’]ll) (?:give|pay) (?:the |you the )?money\b/u,'$1 pay in cash');
  // A vlog opening: mən Elgün və mən ... is I'm Elgun, and I'm.
  target=target.replace(/\bI (\p{Lu}\p{Ll}+) and I (?:am|are)\b/u,"I'm $1, and I'm");
  if(/(?:^|[^\p{L}])arzulayıram|arzu edirəm/iu.test(sourceText))target=target.replace(/\bI want peace (?:to|in) the world\b/u,'I wish for peace in the world').replace(/\bI want (?=you\b)/u,'I wish ');
  if(/bacı-qardaş/iu.test(sourceText))target=target.replace(/\b(?:(your|my|our|their) )?(?:sisters?|brothers?)(?: and (?:sisters?|brothers?))?\b/iu,(m,own)=>own?own+' brothers and sisters':'siblings');
  if(/(?:^|[,\s])hələlik\s*[.!]*\s*$/iu.test(sourceText)&&!/\bbye\b/iu.test(target))target=target.replace(/\s*,?\s*([.!]*)\s*$/u,', bye for now$1');
  if(/zövq alıram/iu.test(sourceText))target=target.replace(/\bI['’]ll enjoy\b/u,'I enjoy');
  if(/ürəyimi ovsunla/iu.test(sourceText))target=target.replace(/\b(?:he|she|it)(?:['’]s| has)? (?:touched|broken|broke|stolen|stole|bewitched|captured) my heart\b/iu,m=>(/^[A-Z]/u.test(m)?'It':'it')+' won my heart');
  target=target.replace(/\b(H|h)ealth (?:in|to) your mouth\b/u,(m,h)=>h==='H'?'Well said':'well said');
  // Az qalsın: almost, in the past.
  if(/az qal(?:sın|a)\s+unud/iu.test(sourceText))target=target.replace(/\bI['’]ve almost forgotten\b/u,'I almost forgot').replace(/\bI['’]d almost forgotten\b/u,'I almost forgot');
  // A question keeps its question mark.
  if(/\?\s*$/u.test(sourceText)&&!/\?/u.test(target)&&/[.\p{L}]\s*$/u.test(target))target=target.replace(/\.?\s*$/u,'?');
  // Bu arada at the start of speech: by the way.
  if(/^\s*bu arada\b/iu.test(sourceText))target=target.replace(/^In the meantime,? /u,'By the way, ').replace(/^Meanwhile,? /u,'By the way, ');
  // Görüşək? Shall we meet, not "will we see you".
  if(/g[öo]r[üu][şs][əe]k\s*\?/iu.test(sourceText))target=target.replace(/\b(?:Will we see you|We['’]ll see you|Shall we see each other|Will we see each other)\b/u,'Shall we meet').replace(/\bShall we see you\b/u,'Shall we meet');
  // Görüşə bilərik: can we meet, not "can we see you".
  if(/görüş(?:ə|mək) (?:bilərik|olar)/iu.test(sourceText))target=target.replace(/\b(Can|can) (we|I) see you\b/u,'$1 $2 meet');
  // Yaxşı ki at the start: good thing, not luckily.
  if(/^\s*yaxşı ki,?\s/iu.test(sourceText))target=target.replace(/^Luckily,? /u,'Good thing ').replace(/^Fortunately,? /u,'Good thing ');
  // Hələ tezdir: it is still early, not too early.
  if(/(?:^|[^\p{L}])hələ (?:tez|erkən)dir/iu.test(sourceText))target=target.replace(/\btoo early\b/u,'still early');
  // An article before a vowel (a owner) reads an.
  target=target.replace(/(^|[^\p{L}'’])([Aa]) (?=(?:[aei]|o(?!ne\b|nce\b))\p{Ll})/gu,'$1$2n ');
  // A two-word reply with a stray capital (I'm Worried) reads lower case.
  target=target.replace(/^(I['’]m|It['’]s|You['’]re|We['’]re|He['’]s|She['’]s|They['’]re) (\p{Lu})(\p{Ll}+)([.!?]*)$/u,(m,lead,first,rest,end)=>namesIn(sourceText).some(n=>n.english===first+rest)||placesIn(sourceText).some(p=>p.english===first+rest)?m:lead+' '+first.toLowerCase()+rest+end);
  // A short reply set in Title Case (Where Are You From?) reads as a sentence; names keep their capital.
  const titled=target.trim().split(/\s+/u);
  if(titled.length>=3&&titled.length<=9&&titled.every(w=>!/\p{L}/u.test(w)||/^[^\p{L}]*\p{Lu}/u.test(w))&&!/^\p{Lu}+[.!?]?$/u.test(target.trim().split(/\s+/u)[1]||'')){
   const keep=new Set(['I',...namesIn(sourceText).map(n=>n.english),...placesIn(sourceText).map(p=>p.english),'Baku','Azerbaijan','God','Allah']);
   target=target.replace(/(\s)(\p{Lu})([\p{Ll}'’]*)/gu,(m,space,first,rest)=>keep.has((first+rest).replace(/['’].*$/u,''))?m:space+first.toLowerCase()+rest);
  }
  // A name that the model lowered (Hello, I'm elgun) keeps its capital.
  for(const m of sourceText.matchAll(/(^|[^\p{L}\p{M}])(\p{Lu}[\p{Ll}\p{M}]{2,20})(?![\p{L}\p{M}])/gu)){
   const word=m[2],low=word.toLocaleLowerCase('az');
   for(let cut=word.length;cut>=3;cut--){
    const stem=low.slice(0,cut);
    if(!personalNames.has(stem)||stem.length<4)continue;
    const english=romanName(word.slice(0,cut)),lowered=new RegExp('(^|[^\\p{L}])'+english.toLowerCase()+'(?![\\p{L}])','gu');
    if(!lowered.test(target))continue;
    target=target.replace(lowered,(_,start)=>start+english);
    break;
   }
  }
  // Money in manats stays in manats, not bucks.
  if(/(?:^|[^\p{L}])manat/iu.test(sourceText))target=target.replace(/\bbucks\b/gu,'manats').replace(/\bbuck\b/gu,'manat');
  // Dolanmaq with money: get by on, not walk.
  if(/manatla dolan|manata dolan/iu.test(sourceText))target=target.replace(/\b(can|could) walk for\b/u,'$1 get by on').replace(/\bwalk for\b/u,'get by on');
  // Atalar sözü: an old saying, not the Fathers.
  if(/atalar(?:ın)? (?:belə )?(?:bir )?söz/iu.test(sourceText))target=target.replace(/\bThe Fathers have a saying\b/u,'There is an old saying').replace(/\bthe Fathers' saying\b/u,'an old saying');
  // Everyday errands and chat (Dec 18 2026).
  if(/^\s*(?:\p{L}+\s+)?\p{L}+(?:y[ıiuü]m|[ıiuü]m)\s*\?\s*$/u.test(sourceText)&&!/(?:^|\s)(?:mənim|evim|adım|mənə|məni)/iu.test(sourceText))target=target.replace(/^(?!(?:Do|Does|Did|Is|Are|Am|Was|Were|Can|Could|Will|Would|Shall|Should|May|Might|Must|What|Where|When|Why|Who|How|Which|Have|Has|Let)\b)(\p{Lu}\p{Ll}+)(?: me)?\b(.*)\?$/u,(m,v,rest)=>'Shall I '+v.toLowerCase()+rest+'?');
  if(/(?:^|\s)(?:nə|hara|harda|harada|haraya|necə|nəyi|kimi|nə vaxt|haçan)\s+(?:\p{L}+\s+)?\p{L}+(?:y[əa]k|[əa]k|y[əa]q|[əa]q)\s*\?\s*$/iu.test(sourceText))target=target.replace(/^(What|Where|How|When|Who|Which) (?:do|should|will) we\b/u,'$1 shall we');
  if(/çörəkpul/iu.test(sourceText))target=target.replace(/\b(make|earn|making|earning|get|getting) (?:a |the )?bread\b/iu,(m,v)=>v+' a living');
  if(/pulum çatmır/iu.test(sourceText))target=target.replace(/\bI don['’]t have (?:the |enough )?money(?: now)?\b/u,"I can't afford it");
  if(/(?:^|[^\p{L}])dərman/iu.test(sourceText)&&!/narkoti/iu.test(sourceText))target=target.replace(/\b(drink|drank|drunk|drinking) (?:the |a |your )?drugs?\b/iu,(m,v)=>({drink:'take',drank:'took',drunk:'taken',drinking:'taking'})[v.toLowerCase()]+' your medicine').replace(/\bdrugs\b/gu,'medicine').replace(/\ba drug\b/gu,'your medicine').replace(/\bthe drug\b/gu,'the medicine');
  // sabaha (təxirə salındı, kimi, hazır): to/by tomorrow, never "in the morning".
  if(/(?:^|[^\p{L}])sabah(?:a|adək|acan|kı günə)(?![\p{L}])/iu.test(sourceText)&&!/səhər/iu.test(sourceText)){
   target=target.replace(/\b(postponed|delayed|put off|moved) (?:to|until|in) the morning\b/u,'$1 until tomorrow').replace(/\bwas held in the morning\b/u,'was moved to tomorrow').replace(/\b([Kk]eep|[Ss]ave|[Ll]eave) (it|this|that) in the morning\b/u,'$1 $2 for tomorrow').replace(/\buntil the morning\b/u,'until tomorrow').replace(/\bto the morning\b/u,'to tomorrow').replace(/\bin the morning\b/u,'by tomorrow');
  }
  if(/(?:^|[^\p{L}])sabah səhər(?![\p{L}])/iu.test(sourceText)&&!/\btomorrow\b/iu.test(target))target=target.replace(/\bin the morning\b/u,'tomorrow morning');
  // süfrə açmaq is setting the table.
  if(/süfrə(?:ni)? açıl|süfrə(?:ni)? aç/iu.test(sourceText))target=target.replace(/\btable (was|is|has been|had been) (not )?opened\b/u,(m,a,n)=>'table '+(n?(a==='was'?"wasn't":a==='is'?"isn't":a.replace(/ been$/,'')+' not been'):a)+' set').replace(/\b([Oo])pen(ed|s)? the table\b/u,(m,o,e)=>(o==='O'?'S':'s')+'et'+(e==='s'?'s':'')+' the table');
  // yatıb: is asleep now.
  if(/(?:^|[^\p{L}])yatıb(?:dır)?[.!]?\s*$/iu.test(sourceText))target=target.replace(/\b(child|baby|boy|girl|he|she|He|She) sleeps\.?$/u,(m,w)=>w+' is asleep.').replace(/\.\.$/u,'.');
  // Sual sonunda vurğulu "elə": what on earth, what exactly.
  if(/(?:^|\s)(?:nə|niyə|nəyə|hara|harda|haraya|kim|kimi|necə|neynirsən|nəyi)(?:\s+\p{L}+){1,3}\s+elə\s*\?+\s*$/iu.test(sourceText)&&!/\b(?:on earth|exactly|actually)\b/u.test(target)){
   const exact=/(?:istə|nəzərdə)/iu.test(sourceText);
   target=target.replace(/^(What|Why|Where|Who|How)\b/u,w=>w+(exact&&w==='What'?' exactly':' on earth'));
  }
  if(/^\s*(?:bunu |onu )?belə elə(?:yin)?\s*[.!]*\s*$/iu.test(sourceText)&&!/^Do\b/u.test(target))target=/yin/iu.test(sourceText)?'Do it like this, please.':'Do it like this.';
  // Siz Allah: one "please" is enough.
  if(/(?:^|[^\p{L}])(?:siz|sən) allah/iu.test(sourceText))target=target.replace(/^Please,? please\b/u,'Please');
  // Sən öl? on its own: really?
  if(/^\s*sən öl\s*\?+\s*$/iu.test(sourceText))target='Seriously? Swear on it?';
  // kompleks in speech: a hang-up; kompleksli: insecure.
  if(/(?:^|[^\p{L}])kompleks(?:i|im|in|ləri|ləri var)\b.*\bvar|kompleksi (?:var|yoxdur)/iu.test(sourceText))target=target.replace(/\b(?:It|He|She) has a complex\b/u,m=>'They have a hang-up').replace(/\bhas (?:a )?complex(?:es)?\b/u,'has hang-ups');
  if(/(?:^|[^\p{L}])kompleksli (?:adam|oğlan|qız|biri|insan)/iu.test(sourceText))target=target.replace(/\b(?:a )?(?:very )?complex (guy|man|person|woman|girl|boy)\b/u,(m,n)=>(/very/u.test(m)?'a very insecure ':'an insecure ')+n);
  // Street words: probka/tıxac is traffic, otkat a kickback, blin a mild "damn", qıjı/çuşka a chav.
  if(/(?:probka|tıxac)\p{L}*\s+(?:qal|düş|iliş)/iu.test(sourceText)&&!/\btraffic\b/iu.test(target))target=target.replace(/\b(was|got|am|is|were) (?:hooked|stuck)\b/u,'$1 stuck in traffic').replace(/\bwas on the road\b/u,'got stuck in traffic on the road');
  target=/(?:probka|tıxac)\p{L}*\s+(?:qal|düş|iliş)/iu.test(sourceText)?target.replace(/\bstayed (?:(\p{L}+) )?in the traffic jam\b/u,(m,w)=>'got stuck in traffic'+(w&&/^səhər$/iu.test(w)?' this morning':w&&/^axşam$/iu.test(w)?' this evening':'')):target;
  if(/(?:^|[^\p{L}])otkat/iu.test(sourceText))target=target.replace(/\b(?:a |the )?(?:ticket|discount|rollback|pullback|bribe)\b/u,'a kickback');
  else if(/(?:^|[^\p{L}])rüşvət/iu.test(sourceText))target=target.replace(/\b(?:a |the )?ticket\b/u,'a bribe');
  // malades: Well done, even when the model drops it.
  if(/^\s*(?:malades|maladets|maladyes|molodets)(?![\p{L}])/iu.test(sourceText)&&!/^(?:Well done|Bravo|Good job|Great)/iu.test(target))target=/^\s*\p{L}+\s*[.!]*\s*$/u.test(sourceText)?'Well done!':'Well done, '+target.replace(/^(\p{Lu})(?=\p{Ll})/u,c=>c==='I'?c:c.toLowerCase());
  // prava: a driving licence; dvijeniyalı: lively, always on the move.
  if(/(?:^|[^\p{L}])prava/iu.test(sourceText))target=target.replace(/\b(?:a |the )?pravas?\b/iu,"a driving licence").replace(/\bhave a driving licence\b/u,'have a driving licence');
  if(/dvijeniyal[ıi]/iu.test(sourceText))target=target.replace(/\bliving\b/u,'lively').replace(/\balive\b/u,'lively');
  if(/^\s*blin\b/iu.test(sourceText))target=target.replace(/^Blin\b/u,'Damn').replace(/^(?:Pancake|Pancakes)\b/u,'Damn');
  if(/(?:oğlan|qız|uşaq|bu|o)\s+(?:qıjı|qiji|çuşka|cuska)(?:dır|dir|dı|di)?\s*[.!]?\s*$/iu.test(sourceText)&&!/\bchavs?\b/u.test(target))target=target.replace(/^This is the (boy|girl|guy|kid)\.?$/u,'This $1 is a chav.').replace(/^(?:He|She) is (?:the |a )?(boy|girl|guy)\.?$/u,'He is a chav.');
  if(/(?:^|[^\p{L}])(?:qıjı|qiji|çuşka|cuska)/iu.test(sourceText)&&!/meşə|bitki|yarpaq|bağ|gül/iu.test(sourceText))target=target.replace(/\b(?:the |a )?(sluts?|bush(?:es)?|ferns?|pigs?)\b/u,(m,w)=>/s$/u.test(w)&&!/^bush$/u.test(w)||/es$/u.test(w)?'chavs':'a chav');
  // təmir olunur: going on now.
  if(/təmir (?:olunur|edilir)(?![\p{L}])/iu.test(sourceText))target=target.replace(/\b(is|are) repaired\b/u,'$1 being repaired');
  // sadəcə gəlin/gəl: "just come", not "just come on".
  if(/sadəcə gəl(?:in)?(?![\p{L}])/iu.test(sourceText))target=target.replace(/\bjust come on\b/u,'just come');
  // Uşaq (one child) is a child, not a boy, unless the source says oğlan.
  if(/^\s*uşaq\s/iu.test(sourceText)&&!/oğlan/iu.test(sourceText))target=target.replace(/^The boy\b/u,'The child');
  // ..., bir də yoxlayın: a new sentence for the request, not ", and check".
  if(/,\s*(?:bir də|yenə|təkrar)\s+\p{L}+(?:yın|yin|ın|in|un|ün)[.!]?\s*$/iu.test(sourceText))target=target.replace(/, and (check|try|call|ask|send|enter|look)\b/u,(m,v)=>'. '+v[0].toUpperCase()+v.slice(1));
  if(/(?:^|[^\p{L}])küləkdir/iu.test(sourceText))target=target.replace(/\bIt['’]s the wind\b/u,"It's windy");
  if(/halal olsun/iu.test(sourceText))target=target.replace(/\b[Ii]t['’]s (?:legal|halal|lawful)\b/u,m=>(m[0]==='I'?'W':'w')+'ell done').replace(/\bbe halal\b/u,'well done');
  if(/necə keçdi/iu.test(sourceText))target=target.replace(/^How['’]s the (\p{L}+)\?$/u,'How did the $1 go?').replace(/^How was the (\p{L}+) passed\?$/u,'How did the $1 go?');
  if(/(?:burda|orda|burada|orada|tərəfdə|küncdə|qabaqda|yanında|dayanacaqda) saxla/iu.test(sourceText))target=target.replace(/\bKeep it (on|at|in|here|there)\b/u,(m,p)=>'Stop '+p).replace(/\bon the (right|left) side\b/u,'on the $1');
  // Family, mourning and feelings (Dec 18 2026).
  if(/dünyasını dəyiş|rəhmətə get/iu.test(sourceText))target=target.replace(/\b(?:has |have )?(?:changed (?:the|his|her|their) world|went to (?:the hospital|mercy|heaven|the mercy)|has gone to (?:the hospital|mercy|heaven))\b/u,'passed away');
  if(/(?:^|[^\p{L}])qırx(?:ı|ına|ında)(?![\p{L}])/iu.test(sourceText)&&!/\d/u.test(sourceText))target=target.replace(/\bthe forty\b/u,'the fortieth-day memorial');
  if(/(?:^|[^\p{L}])hüzr/iu.test(sourceText))target=target.replace(/\b(?:the )?place of (?:peace|presence|mourning)\b/u,'the mourning gathering');
  if(/(?:^|[^\p{L}])küs/iu.test(sourceText))target=target.replace(/\bpissed (at|with)\b/u,'mad $1').replace(/\bpissed off\b/u,'upset');
  if(/sakit ol/iu.test(sourceText)&&!/susun|sus\b|kəs səsini/iu.test(sourceText))target=target.replace(/\bshut up\b/u,'calm down');
  if(/(?:^|[.!?]\s+)[Gg]əlin(?:imiz|im|in|iniz)? (?:çox |lap )?\p{L}+d[ıiuü]r/u.test(sourceText))target=target.replace(/^Let['’]s be (very |really )?(\p{L}+)/u,(m,adv,adj)=>'The bride is '+(adv||'')+adj);
  if(/(?:^|[.!?]\s+)[Bb]əy (?:çox |lap )?\p{L}+/u.test(sourceText))target=target.replace(/^Bee\b/u,'The groom');
  if(/\p{L}+(?:y[aə]|[aə]) gəlin\s*[.!]*\s*$/u.test(sourceText))target=target.replace(/^Let['’]s (?:go|get|come) to\b/u,'Come to');
  // Toy is a wedding, not a game; dancing there is oynamaq.
  if(/(?:^|[^\p{L}])toy(?:u|a|da|dan|un|dur|dır|umuz|unuz|lar|larda)?(?![\p{L}])/iu.test(sourceText)&&!/oyun|matç|futbol|oyuncaq|toyuq/iu.test(sourceText)){
   target=target.replace(/\b(?:the |a )?game(s)?\b/gu,(m,pl)=>(/^a /u.test(m)?'a ':'the ')+'wedding'+(pl||'')).replace(/\bin the wedding\b/u,'at the wedding');
   if(/oyna/iu.test(sourceText))target=target.replace(/\b(We|They|I|You|He|She) played\b/u,'$1 danced').replace(/\bplay(ed|ing)? a lot\b/u,(m,e)=>'danc'+(e||'e')+' a lot');}
  if(/^\s*qorxma(?:yın)?\b/iu.test(sourceText))target=target.replace(/^Don['’]t worry\b/u,"Don't be afraid");
  if(/^\s*unutma(?:yın)?\s*,/iu.test(sourceText))target=target.replace(/^Don['’]t remember\b/u,"Don't forget");
  target=restoreOpeningCommand(sourceText,target);
  // Do not replace a real second city when both appear in the source.
  if(/(?:^|[^\p{L}])bakı(?:ya|da|dan|nın|nı|dakı|dadır)?(?!\p{L})/iu.test(sourceText)&&
     !/bangkok|banqkok|buffalo|baffalo|bufalo/iu.test(sourceText)&&!/\bBaku\b/u.test(target)){
   target=target.replace(/\b(?:Bangkok|Buffalo)\b/u,'Baku');
  }
  if(/^Şəkildə [^,.!?]+ var[.!]?$/iu.test(sourceText)&&/^There (?:is|are) /u.test(target)&&
     !/\b(?:pictures?|photos?|images?|photographs?|illustrations?|paintings?|drawings?|shown|pictured)\b/iu.test(target)){
   target=target.replace(/([.!]?)$/u,' in the picture$1');
  }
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
  target=restoreActor(sourceText,target);
  // The decoder sometimes separates an Azerbaijani suffix with a Turkish
  // apostrophe. Check the original name before joining it, and keep a
  // hyphen for initialisms. Preserve quotations, English possessives and URLs.
  if(/[’']/u.test(target)){
   const names=new Set(sourceText.match(/\p{Lu}\p{L}+/gu));
   target=inProse(target,part=>part.replace(/(?<![\p{L}’'])(\p{Lu}\p{L}+)[’'](n?[ıiuü]n|y?[ıiuüəa]|d[əa](?:n|k[ıi])?|s[ıiuü])(?!\p{L})/gu,
    (original,name,ending)=>{
     if(!names.has(name)||sourceText.includes(original))return original;
     return name+(/^\p{Lu}+$/u.test(name)?'-':'')+ending;
    }));
  }
  // A dialogue dash the source does not have goes.
  if(!/^\s*[-–—]/u.test(sourceText))target=target.replace(/^\s*[-–—]\s+/u,'');
  // Turkish yarın is sabah in Azerbaijani.
  // wedding is toy; nikah is only the marriage registration or ceremony.
  if(/\bwedding/iu.test(sourceText)&&!/\b(?:marriage|registry|registration|religious|mosque|nikah)\b/iu.test(sourceText))target=target.replace(/([Nn])ikah(?=\p{L}*)/gu,(m,n)=>n==='N'?'Toy':'toy').replace(/([Tt])oy(ın|ına|ında|ından|ını)\b/gu,(m,t,e)=>t+'oy'+({'ın':'un','ına':'una','ında':'unda','ından':'undan','ını':'unu'}[e]));
  // seat is taken / card declined, when the sentence is longer than the saved line.
  if(/\bseat is taken\b/iu.test(sourceText))target=target.replace(/\b(yer|oturacaq) alın(?:ır|dı|ıb)(?![\p{L}])/u,'yer tutulub');
  if(/\bcard (?:was|has been|got|is) declined\b/iu.test(sourceText))target=target.replace(/\b(Kartım|kartım) (?:azaldı|aşağı düşdü|rədd edildi)/u,(m,k)=>(k[0]==='K'?'Kartımdan':'kartımdan')+' ödəniş keçmədi');
  if(/\bsold out\b/iu.test(sourceText))target=target.replace(/\b([Bb]ilet(?:lər)?(?:i)?) satılır\b/u,'$1 satılıb qurtarıb');
  if(/\brunning late\b/iu.test(sourceText))target=target.replace(/(?:(Mən|Biz) )?gec qaç(ıram|ırıq)/u,(m,who,end)=>end==='ıram'?'gecikirəm':'gecikirik').replace(/^(\p{Ll})/u,c=>c.toLocaleUpperCase('az'));
  if(/\bcalm down\b/iu.test(sourceText))target=target.replace(/([Ss])akit aşağı/u,'$1akit ol');
  if(/^\s*(?:(?:I|We)(?:['’]m| am| are|['’]re) (?:so |very |truly |deeply )?sorry for your loss)[.!]?\s*$/iu.test(sourceText)&&/məğlubiyyət|itki/iu.test(target))target='Başınız sağ olsun.';
  target=target.replace(/(^|[^\p{L}])([Yy])arın(?![\p{L}])/gu,(m,start,y)=>start+(y==='Y'?'Sabah':'sabah'));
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
 // A stray capital after a joining word (But Just listen) reads lower case.
 target=target.replace(/\b(But|And|So|Or|but|and|so|or) (Just|Only|Even|Also|Then|Still)\b/gu,(_,join,word)=>join+' '+word.toLowerCase());
 // A sentence that opens with a capital in the source opens with one in the translation.
 // Reordering can bring a protected link or mailbox to the front.
 if(/^\s*\p{Lu}/u.test(sourceText)&&/^\s*\p{Ll}/u.test(target)){
  const first=target.trimStart();
  const address=/^(?:https?:\/\/|www\.|[^\s@]+@)/iu.test(first);
  if(!address)target=target.replace(/^(\s*)(\p{Ll})/u,(_,space,letter)=>space+letter.toLocaleUpperCase(source==='en'?'az':'en'));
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
// Hide periods from the sentence segmenter only. Preserve the original
// spelling and code-unit offsets sent to the pack, including after URLs.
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
export function sentenceBoundaries(text) {
 // Segmenters treat a URL's query separator like the end of a question.
 // Keep offsets in UTF-16 code units so they also work after emoji.
 return text.replace(literalPattern,(match,prefix,code)=>{
  const value=code||literalValue(match);
  return code?prefix+'x'.repeat(code.length):'x'.repeat(value.length)+match.slice(value.length);
 }).replace(titlePeriod,nameBoundary).replace(initialGroup,nameBoundary)
   .replace(/(?<![\p{L}\p{N}])No\.(?=[ \t]+\d)/gu,'Nox')
   // ICU can merge a sentence ending in a word with a following score,
   // date or quantity followed by a lowercase word. Mark only that boundary
   // in the segmenter's copy. Keep references, initials and decimals intact.
   .replace(/(?<![\p{L}\p{N}.])(\p{L}{3,})\.(?=[ \t]+\d)/gu,(all,word)=>
    /^(?:jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec|fig|ref|vol|art|sec|para|pp|chap|est|approx|min|max|tel|ext|apt|səh|madd|şək|yan|fev|iyn|iyl|avq|sen|okt|noy|dek)$/iu.test(word)?all:word+'!');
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
 const targetDigits=new Set((expandCounts(answer,source==='az'?'en':'az').match(figures)||[]).map(value=>value.replace(/\D/gu,'')));
 const sourceDigits=expandCounts(source==='en'?inProse(text,explicitTimes):text,source).match(figures)||[];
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
 const relation=groupReading(text,source)||concession(text,source)||worthReading(text,source)||relativeEvents(text,source);
 if(relation)return relation;
 const clock=moneyReading(text,source)||rescheduled(text,source)||clockReading(text,source)||intervalReading(text,source);
 if(clock)return clock;
 const key=text.trim().replace(/[.!]$/u,'').replace(/’/gu,"'").toLocaleLowerCase(source);
 const proposal=proposalReadings[source]?.get(text.trim().toLocaleLowerCase(source).replace(/\?$/u,''));
 if(proposal)return proposal;
 const match=schedule[source]?.get(key);
 return match ? match+(text.trim().endsWith('!')?'!':'.') : '';
}
export {timeFrame,timeAlternative,earlierEvent} from './time-readings.js?v=c73bc9021bdb9b50';
