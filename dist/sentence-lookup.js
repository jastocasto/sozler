/* Reviewed bilingual sentence patterns. The lookup is deterministic and runs in the browser. */
(function (root) {
'use strict';

const maxLength = 3000;
const graphemes = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('az',{granularity:'grapheme'}) : null;
function characterCount(text) {
 if (/^[\x00-\x7F]*$/u.test(text)) return text.length-(text.match(/\r\n/g)||[]).length;
 if (graphemes) {let count=0; for (const _ of graphemes.segment(text)) count++; return count;}
 return (text.match(/\r\n|\p{Regional_Indicator}{2}|[^]\p{M}*\p{Emoji_Modifier}?(?:\u200D[^]\p{M}*\p{Emoji_Modifier}?)*/gu)||[]).length;
}
function checkLength(text) {
 if (typeof text !== 'string') throw new TypeError('Translation input must be text.');
 if (characterCount(text)>maxLength) {
  const error=new RangeError('Translation input exceeds 3,000 characters.');
  error.userMessage='Mətn 3 000 işarədən uzun ola bilməz.';throw error;
 }
}
const examples = [
 'A more traditional approach',
 'I fear that we may be too serious about this, instead we need a more traditional approach to the matter.'
];
const english = new Map(), azerbaijani = new Map();
const key = text => text.normalize('NFKC').toLowerCase().replace(/i\u0307/gu,'i')
 .replace(/[’‘]/gu,"'").replace(/[“”«»]/gu,'').trim()
 .replace(/^['"]+|['".!?;,:]+$/gu,'').replace(/\s+/gu,' ');
const fold = text => key(text).replace(/[əığıöüşç]/gu,letter=>({'ə':'e','ı':'i','ğ':'g','ö':'o','ü':'u','ş':'s','ç':'c'})[letter]);
const azKeyboard = new Map();
const wordCount = text => text.match(/[\p{L}\p{M}]+(?:[-'’][\p{L}\p{M}]+)*/gu)?.length || 0;
const shouldOffer = text => wordCount(text) >= 2;
const sentence = text => /[.!?]$/u.test(text) ? text : text + '.';

// YouTube transcript exports repeat a clock as an English duration with no
// separator before the speech. A matching duration distinguishes it from dialogue.
function captionText(text) {
 if(!/\d (?:hours?|minutes?|seconds?)/u.test(text))return text;
 return text.split(/\r?\n/u).reduce((lines,line)=>{
   const clock=/^\s*(\d{1,3}:\d{2}(?::\d{2})?)(?=\d+ (?:hour|minute|second))/u.exec(line);
   if(!clock){lines.push(line);return lines;}
   const numbers=clock[1].split(':').map(Number);
   if(numbers.length===2)numbers.unshift(0);
   const units=['hour','minute','second'];
   const duration=numbers.flatMap((n,i)=>n?[n+' '+units[i]+(n===1?'':'s')]:[]).join(', ') || '0 seconds';
   const rest=line.slice(clock[0].length);
   if(!rest.startsWith(duration)){lines.push(line);return lines;}
   const speech=rest.slice(duration.length).trimStart();
   if(lines.length && lines.at(-1).trim())lines[lines.length-1]+=' '+speech;
   else lines.push(speech);
   return lines;
  },[]).join('\n');
}

function add(en, az, note, {aliases = [], route, reverseEn = en, enVariants = []} = {}) {
 const record = {en:reverseEn,enVariants,az,note,route};
 for (const spelling of [en,...aliases]) english.set(key(spelling),record);
 for (const phrasing of az) {
  const canonical = key(phrasing), plain = fold(phrasing);
  azerbaijani.set(canonical,record);
  if (!azKeyboard.has(plain)) azKeyboard.set(plain,record);
  else if (azKeyboard.get(plain) !== record) azKeyboard.set(plain,null);
 }
}

// Readings checked against the Munich interview and published arts interviews.
add('Of course.',['Sözsüz ki.','Şübhəsiz.'],'In a short reply this expresses certainty.',{enVariants:['Certainly.','Without a doubt.']});
add('What do you mean?',['Nəyi nəzərdə tutursunuz?','Nəyi nəzərdə tutursan?','Siz nəyi nəzərdə tutursunuz?'],
 'Nəzərdə tutmaq asks what the speaker has in mind.',{enVariants:['What do you have in mind?']});
add('Eggplant patch',['Badımcanlıq'],'A plot planted with eggplants.',{aliases:['an eggplant patch','aubergine patch']});
add('To throw the disc way off target',['Diski hədəfdən xeyli kənara atmaq','Diski badımcanlığa atmaq','Badımcanlığa atmaq'],
 'In the Frisbee chat, badımcanlığa atmaq was a playful way to describe a missed throw.');
add('To be honest, I haven’t said anything.',['Düzü, heç nə deməmişəm.','Açığı, heç nə deməmişəm.'],
 'Düzü and açığı introduce a frank admission.');
add('Let’s put it this way.',['Belə deyək.','Gəlin belə deyək.'],'Used to introduce a different way of stating an idea.');
add('It seems to me that Baku has many faces.',['Mənə elə gəlir ki, Bakı çoxsimalıdır.','Məncə, Bakı çoxsimalıdır.'],
 'Mənə elə gəlir ki introduces a personal impression. The shorter məncə works in conversation too.');
// In a question about a visit still awaited, the negative perfect preserves “yet”.
for (const [object,accusative] of [['me','məni'],['us','bizi'],['them','onları']]) {
 add("Why haven't you come to see "+object+'?',[
  'Niyə '+accusative+' görməyə gəlməmisən?',
  accusative[0].toLocaleUpperCase('az')+accusative.slice(1)+' görməyə niyə gəlməmisən?',
  'Niyə '+accusative+' görməyə gəlməmisiniz?'
 ],'The speaker is asking about a visit that has been expected up to now.',
 {aliases:['Why have you not come to see '+object+'?']});
}

const cap = text => text.charAt(0).toLocaleUpperCase('az') + text.slice(1);

// A time clause and its main clause share a subject. Azerbaijani marks that
// person on the main verb. Both -an kimi and -ar/-maz convey immediacy.
const timeClauses=[
 ['get home','evə çatan kimi','evə çatar-çatmaz','evə çatanda','evə çatdıqda'],
 ['arrive at work','işə çatan kimi','işə çatar-çatmaz','işə çatanda','işə çatdıqda'],
 ['leave the office','ofisdən çıxan kimi','ofisdən çıxar-çıxmaz','ofisdən çıxanda','ofisdən çıxdıqda'],
 ['finish work','işi bitirən kimi','işi bitirər-bitirməz','işi bitirəndə','işi bitirdikdə'],
 ['get off the train','qatardan düşən kimi','qatardan düşər-düşməz','qatardan düşəndə','qatardan düşdükdə']
];
const followUps=[
 ['call you','sənə zəng edəcəyəm','sənə zəng edəcəyik','sizə zəng edəcəyəm','sizə zəng edəcəyik'],
 ['let you know','sənə xəbər verəcəyəm','sənə xəbər verəcəyik','sizə xəbər verəcəyəm','sizə xəbər verəcəyik'],
 ['send you a message','sənə mesaj göndərəcəyəm','sənə mesaj göndərəcəyik','sizə mesaj göndərəcəyəm','sizə mesaj göndərəcəyik']
];
function addTimeReading(event,link,forms,subject,action,familiar,polite){
 const time=link+' '+subject+' '+event;
 const main=subject+"'ll "+action,full=subject+' will '+action;
 const written=main[0].toUpperCase()+main.slice(1)+' '+time+'.';
 const conversational=time[0].toUpperCase()+time.slice(1)+', '+main+'.';
 const formal=full[0].toUpperCase()+full.slice(1)+' '+time+'.';
 add(written,[cap(forms[0])+' '+familiar+'.',cap(forms[1])+' '+familiar+'.',cap(forms[2])+' '+polite+'.'],
  link==='when'?'The time clause says when the speaker plans to act.':'The second action will follow immediately.',{
   aliases:[conversational,formal,time+', '+full,time+' '+main,time+' '+full],
   enVariants:[conversational,formal]
  });
}
for(const [event,soon,immediate,when,writtenWhen] of timeClauses){
 for(const [subject,index] of [['I',0],['we',1]]){
  for(const [action,...verbs] of followUps){
   addTimeReading(event,'as soon as',[soon,immediate,soon],subject,action,verbs[index],verbs[index+2]);
   const explicit=(index?'biz ':'mən ')+when;
   addTimeReading(event,'when',[when,explicit,writtenWhen],subject,action,verbs[index],verbs[index+2]);
  }
 }
}

// Kimi marks an immediate next action; qədər marks the endpoint of waiting.
for(const [speaker,subject,verb] of [['Mən','I','get'],['Biz','we','get'],['Onlar','they','get']]){
 const az=speaker+' evə çatana qədər ';
 const tail='until '+subject+' '+verb+' home.';
 add('Wait here '+tail,[az+'burada gözlə.',az+'burada gözləyin.'],
  'The person addressed waits. The named subject gets home.',{aliases:['Stay here and wait '+tail]});
}
add('As soon as I get home',['Mən evə çatan kimi','Mən evə çatar-çatmaz'],
 'Getting home immediately triggers the next action.');
add('Until I get home',['Mən evə çatana qədər','Mən evə çatanadək'],
 'Getting home marks the endpoint.');
for(const [en,az,alternative] of [
 ['How will events unfold?','Hadisələr necə cərəyan edəcək?','Hadisələr necə inkişaf edəcək?'],
 ['Your suggestion was taken into account.','Təklifiniz nəzərə alındı.','Təklifiniz nəzərə alınmışdır.'],
 ['The campaign gradually gathered momentum.','Kampaniya getdikcə vüsət aldı.','Kampaniya tədricən genişləndi.'],
 ['Let’s give this issue more attention.','Bu məsələyə daha çox diqqət ayıraq.','Bu məsələyə daha çox diqqət yetirək.']
])add(en,[az,alternative],'');

const places=[
 ['metro station','metro stansiyası','metro stansiyasına','metro stansiyasının'],
 ['bus stop','avtobus dayanacağı','avtobus dayanacağına','avtobus dayanacağının'],
 ['train station','dəmir yolu vağzalı','dəmir yolu vağzalına','dəmir yolu vağzalının'],
 ['pharmacy','aptek','aptekə','aptekin'],
 ['post office','poçt şöbəsi','poçt şöbəsinə','poçt şöbəsinin'],
 ['hospital','xəstəxana','xəstəxanaya','xəstəxananın']
];
for(const [place,nom,dative,genitive] of places){
 const nearest='the nearest '+place;
 const where='Where is '+nearest+'?';
 const casual='Where’s '+nearest+'?';
 const polite='Could you tell me where '+nearest+' is?';
 add(where,['Ən yaxın '+nom+' haradadır?','Ən yaxın '+nom+' haradadı?','Ən yaxın '+genitive+' harada olduğunu deyə bilərsinizmi?'],
  '',{aliases:[casual,polite],enVariants:[casual,polite]});
 const how='How do I get to '+nearest+'?';
 const spoken='How can I get to '+nearest+'?';
 const formal='Could you tell me how to get to '+nearest+'?';
 add(how,['Ən yaxın '+dative+' necə gedə bilərəm?','Ən yaxın '+dative+' necə gedim?','Ən yaxın '+dative+' necə gedə biləcəyimi deyə bilərsinizmi?'],
  '',{aliases:[spoken,formal],enVariants:[spoken,formal]});
}

// With a reciprocal human object, həzm etmək is figurative (“tolerate”).
// The literal food sense and other objects stay with the general model.
for(const [object,subject,positive,negative,spokenPos,spokenNeg] of [
 ['bir-birimizi','We','bilirik','bilmirik','bilirik','bilmirik'],
 ['bir-birinizi','You','bilirsiniz','bilmirsiniz','bilirsiz','bilmirsiz'],
 ['bir-birini','They','bilirlər','bilmirlər','bilirlər','bilmirlər']
]){
 for(const [az,spoken,can] of [[positive,spokenPos,'can'],[negative,spokenNeg,"can't"]]){
  const en=subject+' '+can+' stomach each other.';
  const neutral=cap(object)+' həzm edə '+az+'.';
  const casual=cap(object)+' həzm eləyə '+spoken+'.';
  const record={en,enVariants:[subject+' '+can+' tolerate each other.']};
  for(const wording of [neutral,casual,object+' həzm eləyə '+az])azerbaijani.set(key(wording),record);
 }
}

// “I knew I could” can describe an existing ability. In this construction
// the embedded Azerbaijani future explicitly puts the ability later in time.
const abilities=[
 ['pul qazana','earn money'],['iş tapa','find a job'],['işləyə','work'],
 ['vaxtında çata','arrive on time'],['kömək edə','help'],['pul yığa','save money'],
 ['gələ','come'],['müstəqil yaşaya','live independently']
];
for(const [action,englishAction] of abilities){
 for(const [knew,observer] of [['Bilirdim','I'],['Bilirdik','We']]){
  for(const [person,pronoun,positive,negative,possessor] of [
   ['I','mən','biləcəyəm','bilməyəcəyəm','imi'],['we','biz','biləcəyik','bilməyəcəyik','imizi']
  ]){
   for(const [ending,ability,spoken] of [[positive,'would',person==='I'?'biləcəm':'biləcəyik'],[negative,'would not',person==='I'?'bilməyəcəm':'bilməyəcəyik']]){
    const clause=person+' '+ability+' be able to '+englishAction+'.';
    const en=observer+' knew '+clause,lead=knew+' ki, ';
    const nominal=(ability==='would'?'biləcəy':'bilməyəcəy')+possessor;
    const conversational=observer+' knew '+(ability==='would'?person+"'d":person+" wouldn't")+' be able to '+englishAction+'.';
    add(en,[lead+action+' '+ending+'.',lead+pronoun+' '+action+' '+spoken+'.',cap(action)+' '+nominal+' '+knew.toLocaleLowerCase('az')+'.'],
     'The future ending locates the ability after the moment of knowing.',{aliases:[conversational,observer+' knew that '+clause],enVariants:[conversational,observer+' knew that '+clause]});
    const entry=english.get(key(en));
    for(const auxiliary of [ending,spoken])for(const explicit of ['',pronoun+' ']){
     for(const prefix of [knew+' ki, ',knew+' ki ']){
      azerbaijani.set(key(prefix+explicit+action+' '+auxiliary),entry);
     }
    }
   }
  }
 }
}

const comparison = 'The speaker thinks we might be taking the issue too seriously and prefers a way of dealing with it that follows tradition.';
add(examples[0],['Daha ənənəvi yanaşma','Daha çox adət etdiyimiz bir yol','Ənənəyə daha çox söykənən yanaşma'],
 'A way of dealing with something that follows established customs or practices more closely.',
 {aliases:['more traditional approach','a more traditional way of approaching it']});
add(examples[1],[
 'Qorxuram ki, bu məsələyə bir az artıq ciddi yanaşırıq. Məncə, daha ənənəvi yanaşmaya üstünlük verməliyik.',
 'Mənə elə gəlir, bu işi bir az çox ciddiyə alırıq. Bu məsələdə adət etdiyimiz yolla getsək, yaxşı olar.',
 'Ola bilsin ki, bu məsələyə lazım olduğundan daha ciddi yanaşırıq. Bunun əvəzinə, daha ənənəvi yanaşma seçməliyik.'
],comparison,{aliases:[
 'I fear we may be too serious about this, instead we need a more traditional approach to the matter',
 'I fear that we may be too serious about this. Instead, we need a more traditional approach to the matter',
 "I'm afraid we may be taking this too seriously. Instead, we need a more traditional approach to the matter"
]});

const approachTypes = [
 ['traditional','ənənəvi','daha çox adət etdiyimiz','ənənəyə daha çox söykənən'],
 ['practical','praktik','işə yarayan','praktiki nəticə verən'],
 ['realistic','realist','reallığa uyğun','real şəraiti nəzərə alan'],
 ['balanced','tarazlı','ölçülü-biçili','tarazlığı qoruyan'],
 ['cautious','ehtiyatlı','daha az riskli','riskləri nəzərə alan'],
 ['flexible','çevik','şəraitə uyğun dəyişə bilən','çevikliyə əsaslanan'],
 ['direct','birbaşa','açıq və birbaşa','dolayı üsullardan uzaq'],
 ['careful','diqqətli','daha ölçüb-biçilmiş','diqqət və dəqiqliyə əsaslanan'],
 ['modern','müasir','bugünkü tələblərə uyğun','müasir üsullara əsaslanan'],
 ['systematic','sistemli','planlı','sistemə əsaslanan']
];
const references = [
 ['', '',''],
 [' to the matter','Bu məsələyə','Bu məsələdə'],
 [' to this issue','Bu məsələyə','Bu məsələdə'],
 [' to the problem','Bu problemə','Bu problemi həll etmək üçün']
];
const join = (...parts) => parts.filter(Boolean).join(' ');
for (const [adjective,neutral,casual,formal] of approachTypes) {
 const phrase = 'a more '+adjective+' approach';
 const words = ['daha '+neutral+' yanaşma',join(casual.startsWith('daha ')?'':'daha',casual,'yol'),formal+' yanaşma'];
 if (adjective !== 'traditional') {
  add(phrase,words.map(cap),'A '+adjective+' way of dealing with something.',{aliases:[phrase.slice(2)]});
 }
 for (const [object,dative,context] of references) {
  add('We need '+phrase+object,[
   cap(join(dative,'daha '+neutral+' yanaşmalıyıq.')),
   cap(join(context,words[1]+' seçsək, yaxşı olar.')),
   cap(join(dative,words[2]+' tətbiq etməliyik.'))
  ],'The speaker is saying that we should change how we deal with the issue.',{aliases:[
   'We should take '+phrase+object,'We should adopt '+phrase+object,'We should use '+phrase+object
  ]});
 }
}

add('I fear that we may be too serious about this.',[
 'Qorxuram ki, bu məsələyə bir az artıq ciddi yanaşırıq.',
 'Mənə elə gəlir, bu işi bir az çox ciddiyə alırıq.',
 'Ola bilsin ki, bu məsələyə lazım olduğundan daha ciddi yanaşırıq.'
],'The speaker worries that our reaction may be more serious than the situation calls for.',{aliases:[
 'I fear we may be too serious about this','We may be too serious about this',
 "I'm afraid we may be taking this too seriously","I'm afraid we're taking this too seriously",
 'I fear that we may be taking this too seriously','I am afraid we may be taking this too seriously'
]});

const actions = [
 ['discuss this','bu məsələni müzakirə et',['talk about this','discuss this matter']],
 ['check this','bunu yoxla',['check it','verify this']],
 ['change our approach','yanaşmamızı dəyiş',[]],
 ['find another way','başqa yol tap',['find a different way','find another solution']],
 ['wait a little','bir az gözlə',['wait a bit']],
 ['read this','bunu oxu',['read it']],
 ['ask first','əvvəlcə soruş',[]],
 ['make a decision','qərar ver',['decide']],
 ['explain this','bunu izah et',['explain it']],
 ['go home','evə get',[]],
 ['start over','yenidən başla',['start again']]
];
const conjugation = root.ConjugationEngine || require('./conjugation-engine.js');
// Build natural alternatives from vetted stems and their contextual objects.
for (const [action,stem,aliases] of actions) {
 const profile = {stem,vowelStem:stem.replace(/\b(?:g?et)$/u,text=>text.slice(0,-1)+'d')};
 const forms = person=>[conjugation.make(profile,'necessity',person,false),
  conjugation.make(profile,person===0?'imperative':'optative',person,false),
  conjugation.make(profile,'owned_inf_nom',person,false)];
 for (const [who,person] of [['I',0],['We',3]]) {
  const [need,wish,owned] = forms(person);
  add(who+' need to '+action,[cap(need)+'.','Gərək '+wish+'.',cap(owned)+' lazımdır.'],
   'This says that '+(person===0?'the speaker needs':'the speaker and others need')+' to '+action+'.',
   {aliases:[...aliases.map(alias=>who+' need to '+alias),who+' must '+action]});
 }
 const [need,wish,owned] = forms(3);
 add('I think we need to '+action,[
  'Məncə, '+need+'.','Mənə elə gəlir ki, gərək '+wish+'.','Fikrimcə, '+owned+' lazımdır.'
 ],'The speaker suggests that we need to '+action+'.',{aliases:['I think we should '+action]});
}

const questions = [
 ['he is at home','onun evdə olub-olmadığını','görəsən, o, evdədir'],
 ['they are at home','onların evdə olub-olmadıqlarını','görəsən, onlar evdədirlər'],
 ['he came to class','onun dərsə gəlib-gəlmədiyini','görəsən, o, dərsə gəlib'],
 ['he will come tomorrow','onun sabah gəlib-gəlməyəcəyini','görəsən, o, sabah gələcək'],
 ['it is open','açıq olub-olmadığını','görəsən, açıqdır'],
 ['this is true','bunun doğru olub-olmadığını','görəsən, bu, doğrudur']
];
for (const [question,embedded,spoken] of questions) {
 const subjectVariants = question.startsWith('he ') ? [question,question.replace(/^he /u,'she ')] : [question];
 add("I don't know whether "+question,[
  cap(embedded)+' bilmirəm.',
  cap(spoken)+'? Bilmirəm.',
  cap(embedded.slice(0,-2))+' mənə məlum deyil.'
 ],'The speaker does not know the answer to a yes-or-no question about this.',{
  aliases:subjectVariants.flatMap(clause=>["I don't know if "+clause,"I don't know whether "+clause,"I'm not sure whether "+clause,"I'm not sure if "+clause]),
  enVariants:["I don't know if "+question.replace(/^he /u,'he or she ')+'.',"I do not know whether "+question.replace(/^he /u,'he or she ')+'.'],
  route:'patterns/whether', reverseEn:"I don't know whether "+question.replace(/^he /u,'he or she ')+'.'
 });
}

add("I'll let you know.",['Sənə xəbər verəcəyəm.','Sənə deyərəm.','Sənə məlumat verəcəyəm.'],
 'The speaker promises to tell the other person later.',{aliases:['I will let you know','I will tell you later']});
add("I'm running a little late.",['Bir az gecikirəm.','Deyəsən, bir az gec qalacağam.','Bir qədər gecikəcəyəm.'],
 'The speaker expects to arrive a little later than planned.',{aliases:["I'm running a bit late",'I am running a little late']});
add('It depends.', ['Vəziyyətdən asılıdır.','Baxır necə olur.','Bu, şəraitdən asılıdır.'],
 'The answer changes depending on the circumstances.',{aliases:['That depends','It depends on the situation']});
add('What do you mean?', ['Nə demək istəyirsən?','Yəni nə demək istəyirsən?','Nəyi nəzərdə tutduğunu deyə bilərsən?'],
 'The speaker is asking the other person to clarify their meaning.');

add('Who are you?', ['Sən kimsən?','Bəs sən kimsən?','Siz kimsiniz?'],
 'Sən addresses one person informally. Siz is polite or plural.');
add("What's your name?", ['Adın nədir?','Sənə nə deyirlər?','Adınız nədir?'],
 'Adın is familiar. Adınız is polite or plural.',{aliases:['What is your name?']});

// Keep the speaker, the interrupted person and the owner of the thought
// aligned. A different main clause or a literal object goes to the model.
for(const [word,object,thought,ending,subject,possessive] of [
 ['sözümü','me','fikrimi','bitirərdim','I','my'],
 ['sözümüzü','us','fikrimizi','bitirərdik','we','our']
]){
 const thoughtPhrase=possessive+' thought';
 const plain='If you had not interrupted '+object+', '+subject+' would have finished '+thoughtPhrase+'.';
 const spoken="If you hadn't cut "+object+" off, "+subject+" would've finished "+thoughtPhrase+'.';
 const endingPhrase=', '+thought+' '+ending+'.';
 const familiar=cap(word)+' kəsməsəydin'+endingPhrase;
 const polite=cap(word)+' kəsməsəydiniz'+endingPhrase;
 add("If you hadn't interrupted "+object+', '+subject+' would have finished '+thoughtPhrase+'.',[
  familiar,'Sən '+word+' kəsməsəydin'+endingPhrase,polite
 ],'The speaker imagines how the conversation would have ended without the interruption.',{aliases:[plain,spoken],enVariants:[spoken,plain]});
}

// In a past-time narrative, waiting until arrival and waiting after arrival
// are different events. Only specialize a complete, unambiguous clause.
function waitingForArrival(text) {
 if(text.trim().endsWith('?'))return null;
 const m=/^(sən|siz|onlar) (gələndən sonra|gələnə qədər) (gözlədim|gözlədik)$/u.exec(key(text));
 if(!m)return null;
 const who=m[1]==='onlar'?'they':'you',subject=m[3]==='gözlədim'?'I':'We';
 const link=m[2]==='gələndən sonra'?'after':'until';
 const sentence=subject+' waited '+link+' '+who+' arrived.';
 return {en:sentence,enVariants:[sentence.replace('arrived','came')]};
}

const interruptedPeople={sözümü:'me',sözümüzü:'us',sözünüzü:'you'};
const interruptForms={
 kəsdim:['mən','I',false],kəsdin:['sən','You',false],kəsdik:['biz','We',false],kəsdiniz:['siz','You',false],kəsdilər:['onlar','They',false],
 kəsmədim:['mən','I',true],kəsmədin:['sən','You',true],kəsmədik:['biz','We',true],kəsmədiniz:['siz','You',true],kəsmədilər:['onlar','They',true]
};
function interruption(text){
 const match=/^(?:(mən|sən|biz|siz|onlar) )?(sözümü|sözümüzü|sözünüzü) ([a-zəıöğüçş]+)$/u.exec(key(text));
 if(!match || text.trim().endsWith('?'))return null;
 const form=interruptForms[match[3]];
 if(!Array.isArray(form) || (match[1] && match[1]!==form[0]))return null;
 const object=interruptedPeople[match[2]],subject=form[1],negative=form[2];
 const en=subject+(negative?' did not interrupt ':' interrupted ')+object+'.';
 const casual=subject+(negative?" didn't cut ":' cut ')+object+' off.';
 return {en,enVariants:[casual]};
}

function introduction(text,language) {
 // Keep the name as written. Only accept a complete name, so "My name is
 // on the list" and longer clauses still go to the sentence model.
 const prefix=language==='en'?/^my name is\s+/iu:/^(?:(?:mənim )?adım)\s+/iu;
 const trimmed=text.trim();
 if (!prefix.test(trimmed)) return null;
 const name=trimmed.replace(prefix,'').replace(/[.!]$/u,'');
 if (!/^\p{Lu}[\p{L}\p{M}]*(?:[-’']\p{L}[\p{L}\p{M}]*)*(?: \p{Lu}[\p{L}\p{M}]*(?:[-’']\p{L}[\p{L}\p{M}]*)*){0,3}$/u.test(name)) return null;
 return {en:'My name is '+name+'.',az:['Adım '+name+'.','Mənə '+name+' deyirlər.','Mənim adım '+name+'.']};
}

function recordFor(text, language) {
 const normalized = key(text);
 if (language === 'en') return english.get(normalized) || introduction(text,language);
 return azerbaijani.get(normalized) || azKeyboard.get(fold(text)) || waitingForArrival(text) || interruption(text) || introduction(text,language);
}

const transitions = {
 instead:['Bunun əvəzinə,','Ondansa,','Bunun əvəzində,'],
 but:['Amma','Ancaq','Lakin']
};
function split(text) {
 return text.split(/\s*(?:[.;!?]+\s*(?=\S)|[,;]\s*(?=instead\b|but\b)|\s+(?=but\b|instead\b))\s*/iu)
  .map(part=>part.trim()).filter(Boolean);
}
function matchPart(text, source) {
 const connector = source === 'en' ? /^\s*(instead|but)\b[\s,]*/iu.exec(text) : null;
 const entry = recordFor(connector ? text.slice(connector[0].length) : text,source);
 return {text,entry,connector:connector?.[1].toLowerCase()};
}

function fragments(text, source) {
 const words = Array.from(text.matchAll(/\S+/gu)), parts = [];
 let cursor = 0;
 for (let first=0;first<words.length;first++) {
  const start = words[first].index;
  for (let last=Math.min(first+11,words.length-1);last>first;last--) {
   const until = words[last].index+words[last][0].length;
   const phrase = text.slice(start,until),entry = recordFor(phrase,source);
   if (!entry) continue;
   if (cursor<start) parts.push({text:text.slice(cursor,start)});
   parts.push({text:phrase,entry});cursor = until;first = last;break;
  }
 }
 if (cursor<text.length) parts.push({text:text.slice(cursor)});
 return parts;
}

function result(source, parts) {
 const complete = parts.every(part=>part.entry);
 if (!complete) parts = parts.flatMap(part=>part.entry ? [part] : fragments(part.text,source));
 const matched = parts.filter(part=>part.entry);
 const azVersions = complete && source==='en' && [0,1,2].map(index=>matched.map(({entry,connector})=>{
     const text = matched.length > 1 ? sentence(entry.az[index]) : entry.az[index];
     if (!connector) return text;
     return transitions[connector][index]+' '+text.charAt(0).toLocaleLowerCase('az')+text.slice(1);
    }).join(' '));
 const translation = !complete ? null : source === 'en' ? azVersions[0]
  : matched.map(({entry})=>matched.length > 1 ? sentence(entry.en) : entry.en).join(' ');
 const alternatives = !complete ? [] : source === 'en' ? azVersions.slice(1)
  : [0,1].map(index=>matched.map(({entry})=>sentence(entry.enVariants?.[index] || entry.en)).join(' '))
   .filter((text,index,all)=>key(text)!==key(translation) && all.indexOf(text)===index);
 return {source,complete,parts,translation,alternatives,notes:[...new Set(matched.map(part=>part.entry.note).filter(Boolean))],route:matched.find(part=>part.entry.route)?.entry.route};
}

function interpret(raw, requested = 'auto') {
 if (characterCount(raw)>maxLength) return {source:requested==='az'?'az':'en',overLimit:true,complete:false,parts:[],translation:null,alternatives:[],notes:[]};
 const text = raw.trim();
 if (!text) return null;
 const azWords = /(?:^|\s)(?:bu|bir|biz|siz|var|yox|yoxdur|onlar|mən|sen|bunu|onu|sabah|hara|burada|amma|artıq|indi|olar|oldu|idi|sonra|kitab|lazım|ev|hava|bugun)(?=\s|[.,!?]|$)/iu;
 const englishWords = /(?:^|\s)(?:i|you|we|they|is|are|was|will|my|your|the|this|can|could|would|have|from|with|went|please)(?=\s|[.,!?]|$)/iu;
 const azLikely = !englishWords.test(text) && (/[əğıöüşçƏĞİÖÜŞÇ]/u.test(text) || azWords.test(text));
 const order = requested === 'az' || requested === 'en' ? [requested]
  : azLikely ? ['az','en'] : ['en','az'];
 for (const source of order) {
  const entry = recordFor(text,source);
  if (entry) return result(source,[{text,entry}]);
 }
 const parts = split(text);
 if (!parts.length) return null;
 const matches = order.map(source=>result(source,parts.map(part=>matchPart(part,source))));
 return matches.reduce((best,next)=>next.parts.filter(part=>part.entry).length>best.parts.filter(part=>part.entry).length?next:best);
}

function exactTranslation(text,source){
 const entry=recordFor(text,source);
 return entry?result(source,[{text,entry}]).translation:null;
}
const api = {maxLength,characterCount,checkLength,exactTranslation,examples,shouldOffer,interpret,key,captionText};
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else root.SozSentenceLookup = api;
})(typeof window === 'undefined' ? globalThis : window);
