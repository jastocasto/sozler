// Exact spellings observed in the chat sample. Long phrases take priority over single words.
const evidence = globalThis.SozUsageEvidence || (await import('../usage-evidence.js?v=ae81b19d8abd68d6')).default || globalThis.SozUsageEvidence;
const singles = new Map(Object.entries(evidence.chatSpellings || {}));
const phrases = new Map();
let width = 1;
const wordKey = word => singles.get(word) || word;
for (const entry of evidence.phrases) {
 if (!entry.textings?.length) continue;
 for (const form of [entry.phrase, ...entry.textings]) {
  const words = form.split(' ');
  const key = words.map(wordKey).join(' ');
  const previous = phrases.get(key);
  phrases.set(key, previous === undefined || previous === entry.phrase ? entry.phrase : null);
  width = Math.max(width, words.length);
 }
}

// Keep handles, addresses, domains, code and identifiers intact. Horizontal spaces
// may join a phrase; punctuation and separate messages cannot.
const tokens = /`[^`\n]*`|(?:https?:\/\/|www\.)[^\s<>]+|[\p{L}\p{N}_.%+-]+@[\p{L}\p{N}.-]+|[\p{L}\p{N}_-]+(?:\.[\p{L}\p{N}_-]+)+(?:\/[^\s<>]*)?|[@#][\p{L}\p{M}\p{N}_]+|([\p{L}\p{M}\p{N}_]+(?:[-'’][\p{L}\p{M}\p{N}_]+)*)/giu;
function lower(word) {
 // An English keyboard often supplies ASCII I when the writer uses Caps Lock.
 return /^[A-Z]+$/u.test(word) ? word.toLowerCase() : word.normalize('NFC').toLocaleLowerCase('az');
}
function withCase(standard, original) {
 if (original === original.toUpperCase()) return standard.toLocaleUpperCase('az');
 if (original[0] !== original[0].toLowerCase()) return standard[0].toLocaleUpperCase('az') + standard.slice(1);
 return standard;
}

export function standardChatText(text) {
 const pieces = Array.from(text.matchAll(tokens), match => ({
  raw:match[0], start:match.index, end:match.index + match[0].length,
  key:match[1] ? wordKey(lower(match[1])) : null
 }));
 let output = '', cursor = 0;
 for (let i = 0; i < pieces.length; i++) {
  const first = pieces[i];
  if (!first.key) continue;
  // Cox is also a surname. A complete phrase like “Cox sag ol” provides context.
  let standard = first.raw === 'Cox' || first.raw === 'COX' ? null : singles.get(lower(first.raw));
  let last = i, key = '';
  for (let j = i; j < Math.min(pieces.length, i + width); j++) {
   const part = pieces[j];
   if (!part.key || (j > i && !/^[ \t]+$/u.test(text.slice(pieces[j-1].end, part.start)))) break;
   key += (j === i ? '' : ' ') + part.key;
   const phrase = phrases.get(key);
   if (phrase) { standard = phrase; last = j; }
  }
  if (!standard) continue;
  const original = text.slice(first.start, pieces[last].end);
  i = last;
  if (original.normalize('NFC').toLocaleLowerCase('az').replace(/[ \t]+/gu,' ') === standard) continue;
  output += text.slice(cursor, first.start) + withCase(standard, original);
  cursor = pieces[last].end;
 }
 return cursor ? output + text.slice(cursor) : text;
}

// Azerbaijani typed in Cyrillic reads as the Latin alphabet (keyboard.js decides
// the letters a Russian keyboard leaves ambiguous).
export async function latinText(text){
 if(!/[\u0400-\u04ff]/u.test(text))return text;
 try {return (await import('./keyboard.js?v=b70ad534c3b5156a')).cyrillicText(text);} catch {return text;}
}

// Honor a name explicitly introduced as such, even at the beginning of
// a sentence where a capital alone cannot distinguish a name from a word.
export function namedPerson(word,following){
 return /^\p{Lu}\p{Ll}+$/u.test(word)&&/^[ \t]+(?:adlı|adında|xanım|bəy)(?!\p{L})/u.test(following);
}

// Only Azerbaijani translation needs the larger keyboard model. The reviewed
// phrase reader still works if the optional download is interrupted.
export async function readChatText(text,knownAz=()=>false,preserveEnglish){
 let keyboard;
 try {keyboard=await import('./keyboard.js?v=b70ad534c3b5156a');} catch {return standardChatText(text);}
 // Restore each uninterrupted run of words independently. Punctuation, a new
 // message or an identifier ends the context used for choosing a spelling.
 const parts=Array.from(text.matchAll(tokens));
 let output='',cursor=0;
 for(let start=0;start<parts.length;start++){
  if(!parts[start][1])continue;
  let last=start;
  while(last+1<parts.length&&parts[last+1][1]&&
   /^[ \t]+$/u.test(text.slice(parts[last].index+parts[last][0].length,parts[last+1].index)))last++;
  const end=parts[last].index+parts[last][0].length;
  const run=text.slice(parts[start].index,end);
  // A quoted, title-cased name ("Six Days") can look like several
  // independent, unaccented Azerbaijani words. Leave the title intact.
  if(/["“«]/u.test(text[parts[start].index-1]||'')&&/["”»]/u.test(text[end]||'')&&
    /^[A-Z][a-z]+(?: [A-Z][a-z]+)+$/u.test(run)){start=last;continue;}
  const original=parts.slice(start,last+1).map(p=>lower(p[0]));
  if(keyboard.englishRun(original)){
   if(preserveEnglish){
    output+=text.slice(cursor,parts[start].index)+preserveEnglish(run);
    cursor=end;
   }
  }else{
   const exact=standardChatText(run);
   const matches=Array.from(exact.matchAll(tokens));
   const words=matches.map(p=>lower(p[0]));
   const context=keyboard.keyboardContext(words);
   // Use evidence in the original run, never accents added by the first pass.
   const marked=original.filter(w=>/[əıöüğçş]/u.test(w)).length;
   let pos=0,restored='';
   for(const [i,part] of matches.entries()){
    if(namedPerson(part[0],exact.slice(part[0].length)))continue;
    const word=keyboard.keyboardWord(words[i],part[0],words,i,context);
    if(!word||word===words[i])continue;
    if(part[0].startsWith('İ')&&word.startsWith('ı'))continue;
    // A fully inflected dictionary word can be missing from the much
    // smaller chat vocabulary. Respect letters the writer already supplied.
    // In otherwise carefully accented prose, don't replace an exact
    // dictionary word with an unrelated, more frequent one (gerb -> qərb).
    // Still expand spoken spellings and the common short texting forms.
    const keep=/[əıöüğçş]/u.test(words[i])||marked>=2&&!['sen','men','gun','ile'].includes(words[i]);
    if(keep&&word.length===words[i].length&&knownAz(words[i]))continue;
    restored+=exact.slice(pos,part.index)+withCase(word,part[0]);
    pos=part.index+part[0].length;
   }
   restored+=exact.slice(pos);
   // Restore a separated locative only when the shortage clause establishes
   // its role. Otherwise da/də may mean “also” and must stay separate.
   restored=restored.replace(/(^|[ \t])((?:hansısa|hər hansı bir) (komanda|qrup|klub|sinif)) d[aə](?= (?:bir )?(?:oyunçu|qapıçı|hakim|işçi|könüllü|müəllim|nəfər) (?:çatmasa|çatışmasa)(?!\p{L}))/giu,
    (_,space,group,noun)=>space+group+withCase(noun.toLocaleLowerCase('az')==='sinif'?'də':'da',noun.at(-1)));
   output+=text.slice(cursor,parts[start].index)+restored;cursor=end;
  }
  start=last;
 }
 return cursor?output+text.slice(cursor):text;
}

// Natural English for a complete reply. Longer messages still go to the sentence model.
const ambiguousWords=new Map([
 ['nece',[['necə','How?'],['neçə','How many?']]],
 ['seher',[['səhər','Morning'],['şəhər','City']]],
 ['mende',[['məndə','With me'],['mən də','Me too']]],
 ['sende',[['səndə','With you'],['sən də','You too']]]
]);
export function spellingReadings(text,{preserveInput=false}={}){
 const word=text.trim().replace(/[?!.,]+$/u,'');
 if(word!=='seher'&&word.toLowerCase()==='seher')return null;
 const readings=ambiguousWords.get(word.toLowerCase());
 if(!readings||!preserveInput)return readings||null;
 return readings.map(([az,en])=>[text.replace(word,()=>withCase(az,word)),en]);
}

const replies = new Map(Object.entries({
 'heç vaxt':'Never.', 'baş üstə':'Will do.', 'fərqi yoxdur':'It makes no difference.', 'mən də':'Me too.',
 'görüşərik':'See you later.', 'başa düşdüm':'I got it.', 'dəqiq bilmirəm':"I'm not sure.",
 'gələ bilmirəm':"I can't come.", 'gələ bilərəm':'I can come.', 'problem deyil':'No problem.',
 'çox sağ ol':'Thanks a lot.', 'çox sağ olun':'Thank you very much.', 'saat neçədə':'What time?',
 'gələn var':'Is anyone coming?', 'yaxşı olar':'That would be good.', 'yaxşı':'Okay.',
 'narahat olma':"Don't worry.", 'başa düşmədim':"I didn't understand.",
 'sabahınız xeyir':'Good morning.', 'xoş gəldin':'Welcome.', 'təşəkkür edirəm':'Thank you.',
 'yadıma düşdü':'Now I remember.', 'yaxşıyam':"I'm fine.", 'əlbəttə':'Of course.',
 'səncə':'What do you think?', 'nə edirsən':'What are you doing?', 'nə edirsiniz':'What are you doing?',
 'indi nə edirsən':'What are you doing now?', 'indi nə edirsiniz':'What are you doing now?'
}));
const meetingTimes = new Map(Object.entries({
 'sabah':'tomorrow', 'sabah səhər':'tomorrow morning', 'sabah axşam':'tomorrow evening',
 'bu axşam':'this evening', 'sonra':'later', 'bir azdan':'in a bit', 'gələn həftə':'next week'
}));
const acknowledgments = new Map([['yaxşı','Okay'], ['oldu','All right'], ['çox sağ ol','Thanks'],
 ['çox sağ olun','Thank you'], ['baş üstə','Will do']]);
export function chatReply(text) {
 // In a sign-off, sabah is tomorrow; an explicit səhər supplies “morning”.
 const line = text.trim().toLocaleLowerCase('az').replace(/[ \t]+/gu, ' ');
 const farewell = /^(?:([\p{L} ]+), *)?([\p{L} ]+) görüşərik([.!]?)$/u.exec(line);
 if (farewell && meetingTimes.has(farewell[2]) && (!farewell[1] || acknowledgments.has(farewell[1]))) {
  const intro = farewell[1] ? acknowledgments.get(farewell[1]) + ', see' : 'See';
  return intro + ' you ' + meetingTimes.get(farewell[2]) + (farewell[3] || '.');
 }
 const match = /^([\p{L}\p{M} \t]+)([.!?]?)$/u.exec(text.trim());
 if (!match) return '';
 const reply = replies.get(match[1].toLocaleLowerCase('az').replace(/[ \t]+/gu,' '));
 if (!reply || (match[2] && (match[2] === '?') !== reply.endsWith('?'))) return '';
 return match[2] === '!' ? reply.slice(0,-1) + '!' : reply;
}
