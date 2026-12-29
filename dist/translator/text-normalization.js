// Apply repairs only to whole words. Literal spans and intentional language switches
// survive unchanged in the spelling suggestion displayed below the source.
import {mixedReading} from './mixed-speech.js?v=80124499e5e3be66';
import {readMessage} from './everyday.js?v=d7a1e7e466177c14';
import * as nounModule from '../morphology.js?v=59e3bc318aac5641';
import {readChatText,latinText,namedPerson} from './chat-readings.js?v=d65766783fde7826';
const token=/`[^`\r\n]*`|(?:https?:\/\/|www\.)[^\s<>]+|[\p{L}\p{N}_.%+-]+@[\p{L}\p{N}.-]+|[\p{L}\p{N}_-]+(?:\.[\p{L}\p{N}_-]+)+(?:\/[^\s<>]*)?|[@#][\p{L}\p{M}\p{N}_]+|([\p{L}\p{M}]+(?:['’][\p{L}\p{M}]+)*)/giu;
const corrections={
 en:{teh:'the',belive:'believe',thier:'their',taht:'that',tommorow:'tomorrow',tomorow:'tomorrow',tommorrow:'tomorrow',yestarday:'yesterday',becuase:'because',recieve:'receive',recieved:'received',recieving:'receiving',writting:'writing',libray:'library',freind:'friend',freinds:'friends',peopel:'people',pleaes:'please',definately:'definitely',alot:'a lot',langauge:'language',adn:'and',wiht:'with',thnks:'thanks',thansk:'thanks',studing:'studying',dont:"don't",didnt:"didn't",doesnt:"doesn't",cant:"can't",im:"I'm",youre:"you're",theyre:"they're",havent:"haven't",isnt:"isn't",couldnt:"couldn't",wouldnt:"wouldn't",ive:"I've",youve:"you've"},
 az:{kitba:'kitab',kitbı:'kitabı',məktəbdənn:'məktəbdən',məktb:'məktəb',sabha:'sabah',bilmirme:'bilmirəm',sağolun:'sağ olun',çoxsağol:'çox sağ ol',təşəkkurlər:'təşəkkürlər',təşəkkur:'təşəkkür',heyif:'heyf',ləzət:'ləzzət',ləzətdi:'ləzzətdir',ləzətdir:'ləzzətdir',ləzətli:'ləzzətli',ləzətlidi:'ləzzətlidir',əlbətdə:'əlbəttə'}
};
function asTyped(word,original,lang){
 if(original.length>1&&original===original.toLocaleUpperCase(lang))return word.toLocaleUpperCase(lang);
 return original[0]===original[0].toLocaleUpperCase(lang)?word[0].toLocaleUpperCase(lang)+word.slice(1):word;
}
// A message in capitals (YOUTUBE COMMENTS) reads in sentence case.
// A plain I in capitals may be i or ı when the keyboard has no İ: the reading the
// vocabulary knows wins, then the one that keeps vowel harmony.
function capsWord(word,known,weight,kept){
 const low=word.toLocaleLowerCase('az');
 const spots=[...word].flatMap((c,i)=>c==='I'?[i]:[]);
 if(!spots.length||spots.length>6)return low;
 let best=low,bestScore=null;
 for(let mask=0;mask<1<<spots.length;mask++){
  const chars=[...low];
  spots.forEach((at,n)=>{chars[at]=mask>>n&1?'i':'ı';});
  const form=chars.join('');
  let clash=0,last='';
  for(const c of form){
   if(!'aıoueəiöü'.includes(c))continue;
   if(last&&(c==='i'||c==='ı')&&('aıou'.includes(last)!==(c==='ı')))clash++;
   last=c;
  }
  const w=weight(form);
  const score=[known(form)||w>=0?1:0,w,kept(form)?1:0,-clash,mask];
  const at=bestScore?score.findIndex((v,i)=>v!==bestScore[i]):0;
  if(!bestScore||at>=0&&score[at]>bestScore[at]){best=form;bestScore=score;}
 }
 return best;
}
function sentenceCase(text,lang,known=()=>false,weight=()=>-1,kept=()=>false){
 const plainI=!text.includes('İ');
 return text.replace(/[^.!?\n]+[.!?]*/gu,segment=>{
  const letters=segment.match(/\p{L}/gu)||[];
  if(letters.length<6||letters.some(c=>c!==c.toLocaleUpperCase(lang)))return segment;
  const lowered=plainI?segment.replace(/\p{L}+/gu,w=>capsWord(w,known,weight,kept)):segment.toLocaleLowerCase(lang);
  return lowered.replace(/^(\s*)(\p{L})/u,(m,lead,c)=>lead+c.toLocaleUpperCase(lang));
 });
}
export async function spelling(text,lang){
 if(lang==='az'&&globalThis.SozAcronyms)text=globalThis.SozAcronyms.canonical(text);
 // A supported complete clause supplies the spelling as well as the reading.
 // Preserve separators, case and punctuation in the suggestion.
 if(lang==='az'){
  const matched=readMessage(text,lang);
  if(matched){
   // A space repair changes token count. This marker only comes from a
   // unique segmentation in the reviewed phrase index.
   if(matched.joined&&matched.suggestion)return asTyped(matched.suggestion,text.trim(),'az');
   const tokens=matched.az.match(/\p{L}+/gu);
   let i=0;
   if(tokens.length===text.match(/\p{L}+/gu)?.length)
    return text.replace(/\p{L}+/gu,raw=>asTyped(tokens[i++].toLocaleLowerCase('az'),raw,'az'));
  }
 }
 const {englishWord,protectedEnglish,repairWord,accentReading,knownAz,isName,keptWord}=await import('./typos.js?v=7ece124a2536f616');
 let attested=()=>false,weight=()=>-1;
 if(lang==='az'){try{const k=await import('./keyboard.js?v=bba87ffb2481280c');attested=k.attestedWord||attested;weight=k.spellingWeight||weight;}catch{}}
 if(lang==='az')text=sentenceCase(await latinText(text),'az',knownAz,weight,keptWord);
 const preserved=[];
 let prefix='@SozDil';
 while(text.includes(prefix))prefix+='X';
 const preserve=raw=>prefix+preserved.push(raw)+'Z';
 const protectedText=lang==='az'?codeSwitch(text,(_,raw)=>preserve(raw)):text;
 const mixedEnglish=lang==='en'&&/[a-z]/u.test(protectedText);
 const fixed=protectedText.replace(token,(raw,word)=>{
  if(mixedEnglish&&/^[A-Z]{2,3}$/u.test(word))return raw;
  const key=word&&word.toLocaleLowerCase(lang);
  const explicit=key&&Object.hasOwn(corrections[lang],key)&&corrections[lang][key];
  const replacement=explicit||(lang==='az'&&key?.startsWith('bad')&&eggplantPatchSpellings.get(foldPatchSpelling(key)));
  return replacement?asTyped(replacement,word,lang):raw;
 });
 // Keep the keyboard reader's English runs protected during the second
 // (individual word) spelling pass, e.g. "mine" must not become "minə".
 let standard=lang==='az'?await readChatText(fixed,knownAz,preserve):fixed;
 const kept=preserved.length;
 // Cox opening an Azerbaijani sentence is çox (very), not the surname.
 if(lang==='az')standard=standard.replace(/(^|[.!?]\s+)Cox(?= \p{Ll})/gu,'$1Çox');
 // Only unresolved words should need the optional letter model.
 const unknown=[],localContext=lang==='az'&&/[əıöüğçş]/u.test(standard)&&/\s/u.test(standard);
 const placeholders=new RegExp(prefix+'(\\d+)Z','gu');
 let repaired=standard.replace(token,(raw,word,offset)=>{
  if(!word||word.length<4)return raw;
  const low=word.toLocaleLowerCase('az');
  if(rusWords.has(low)||lang==='az'&&namedPerson(word,standard.slice(offset+word.length)))return raw;
  // A word written without Azerbaijani letters may still be in the chat
  // vocabulary (sesin) or open a sentence (Sesin): only the letters are restored.
  if(lang==='az'&&!/[əıöüğçş]/u.test(low)&&!knownAz(low)){
   const opening=/(?:^|[.!?]\s*)$/u.test(standard.slice(0,offset));
   const titled=word===word[0].toLocaleUpperCase('az')+low.slice(1);
   if((word===low||titled&&opening&&!isName(low))){
    const restored=accentReading(low);
    // A spelling the chat vocabulary sees as often as the restored one stays (onun, not önün).
    if(restored&&weight(low)>=0&&weight(low)>=weight(restored))return raw;
    if(restored)return titled?restored[0].toLocaleUpperCase('az')+restored.slice(1):restored;
   }
  }
  if(word.length<5||attested(low))return raw;
  // A known word with spoken -dı for -dır (saatdı, maşındı) is not a typo.
  if(lang==='az'&&/d[ıiuü]$/u.test(low)&&low.length>=6){const stem=low.slice(0,-2);if(keptWord(stem)||attested(stem)||knownAz(stem)&&stem.length>=4)return raw;}
  const candidate=repairWord(word,lang);
  if(lang==='en'&&candidate===word&&word.length>=5&&word.length<=18&&!protectedEnglish(word)&&
     !isName(word)&&!knownAz(word)){
   unknown.push(preserved.length);
   return preserve(word);
  }
  if(localContext&&candidate===word&&word===low&&/^[a-zəıöüğçş]{6,32}$/u.test(word)&&
     !knownAz(low)&&!isName(low)&&!englishWord(low)){
   // Preserve positions rather than replacing substrings. A URL, name or
   // quoted literal may contain exactly the same letters as the word.
   unknown.push(preserved.length);
   return preserve(word);
  }
  return candidate;
 });
 if(unknown.length){
  try{
   const restore=lang==='en'?(await import('./touch-typing.js?v=afdc0e01e9a51978')).touchRepair:
    (await import('./learned-accents.js?v=381f3b26375140e9')).restore;
   for(const i of unknown)preserved[i]=restore(preserved[i]);
  }catch{/* The existing spelling remains usable if the optional module is unavailable. */}
 }
 if(lang==='az'&&localContext&&fixed!==standard){
  try{
   const {inContext}=await import('./context-accents.js?v=dad23301cbbf0114');
   // Keep English spans and mixed-language phrases hidden from the learner.
   const visible=repaired.replace(placeholders,(match,i)=>Number(i)>kept?preserved[Number(i)-1]:match);
   repaired=await inContext(fixed,visible,token,{attested,knownAz,englishWord,isName,namedPerson});
  }catch{/* Use the existing spelling model if the second pass is unavailable. */}
 }
 return preserved.length?repaired.replace(placeholders,(_,i)=>preserved[Number(i)-1]):repaired;
}
const groups=[
 // The Azerbaijani keyboard reader transcribes Cyrillic «не то» as «nə to».
 ['nito','ni_to ne_to не_то nə_to'],
 ['məncə','ya_dumayu ya_dumaiu ja_dumaju mne_kazhetsya mne_kajetsya'],['bilmirəm','ya_ne_znayu ya_ne_znaiu ya_ne_znaju ja_ne_znaju ne_znaju'],
 ['başa düşmürəm','ne_ponimayu ya_ne_ponimayu ne_ponimaiu'],['başa düşdüm','ya_ponyal ya_ponyala ya_ponial ya_poniala'],
 ['istəyirəm','ya_xochu ya_hochu ya_khochu'],['istəmirəm','ya_ne_xochu ya_ne_hochu ne_xochu ne_hochu'],
 ['bacarmıram','ya_ne_mogu ne_mogu'],['evdəyəm','ya_doma ja_doma'],['işdə','na_rabote'],['işə','na_rabotu'],
 ['işdən','s_raboty'],['tıxacda','v_probke'],['mən də','ya_tozhe ya_toje'],['dəqiq','tochno toçno'],
 ['indicə','tolko_chto tolko_çto'],['bir az sonra','chut_pozzhe chut_pojje'],
 ['dedi','skazal skazala'],['soruşdu','sprosil sprosila'],['heç nə','nichego niçeqo'],
 ['xoş gəldin','dobro_pozhalovat'],['salam','privet privyet privetiki'],['sağ ol','spasibo spasiba'],['çox sağ ol','bolshoe_spasibo bolshoye_spasibo'],
 ['dəyməz','ne_za_chto ne_za_çto'],['necəsən','kak_dela kak_delaş'],['hələlik','do_svidaniya do_svidania poka pokaa'],
 ['yaxşı','ladno ladna xoroşo horosho khorosho xarasho'],['əlbəttə','konechno koneçno kaneşna koneşno'],
 ['problem yoxdur','bez_problem bez_problemov'],['bilmirəm','ne_znayu ne_znaiu ne_znayu'],
 ['artıq','uje uzhe ujeh'],['dərhal','srazu'],['sadəcə','prosto'],['ümumiyyətlə','voobshe voobşe vobşe vobshe'],
 ['bir sözlə','koroche koroçe karoçe karoche v_obshem v_obşem v_obşemto'],
 ['yəqin ki','navernoe navernoye naverno'],['əslində','na_samom_dele'],['yeri gəlmişkən','kstati'],
 ['təxminən','primerno'],['tez','bystro bistro'],['təcili','srochno sroçno'],
 ['gəl','davai davay davaj'],['tıxac','probka'],['tıxacda','probkada'],['tıxacdayam','probkadayam'],['tıxacdayıq','probkadayıq'],['tıxacdan','probkadan'],['danışarıq','na_svyazi na_sviazi'],['yeri gələndə','pri_sluchae']
];
const rus=new Map();
for(const [az,variants] of groups)for(const v of variants.split(' '))rus.set(v.replaceAll('_',' '),az);
const morphology=globalThis.SozMorphology||nounModule.default;
// Keep case and possession endings when restoring the standard spelling.
const foldPatchSpelling=word=>word.normalize('NFC').replaceAll('ı','i').replaceAll('ğ','g');
const eggplantPatchSpellings=new Map();
for(const {rows} of morphology.declension('badımcanlıq','soft'))for(const {singular,plural} of rows){
 for(const form of [singular,plural]){
  const plain=foldPatchSpelling(form);
  eggplantPatchSpellings.set(plain,form);
  eggplantPatchSpellings.set(plain.replace(/^badimcan/u,'badamcan'),form);
 }
}
const loanCases=[['probka','tıxac'],['ostanovka','dayanacaq','soft'],['spravka','arayış'],['zakaz','sifariş'],['pereriv','fasilə'],['rabota','iş']];
for(const [typed,az,shape] of loanCases){
 const from=morphology.declension(typed),to=morphology.declension(az,shape);
 for(let p=0;p<from.length;p++)for(const [i,r] of from[p].rows.entries())for(const count of ['singular','plural']){
  const key=r[count],v=to[p].rows[i][count];
  if(!rus.has(key))rus.set(key,v);
 }
}
const rusWords=new Set([...rus.keys(), 'po jizni','po zhizni','vorzakonam'].flatMap(k=>k.split(' ')));
function codeSwitch(text,render){
 const pieces=Array.from(text.matchAll(token));
 let start=0,result='';
 for(let i=0;i<pieces.length;i++){
  const first=pieces[i];if(!first[1])continue;
  let end=i,phrase=first[1].toLocaleLowerCase('az'),replacement=rus.get(phrase)||mixedReading(phrase,text,first.index),matched=i;
  while(end+1<pieces.length && end<i+3 && pieces[end+1][1] && /^[ \t]+$/u.test(text.slice(pieces[end].index+pieces[end][0].length,pieces[end+1].index))){
   end++;phrase+=' '+pieces[end][1].toLocaleLowerCase('az');
   const value=rus.get(phrase)||mixedReading(phrase,text,first.index);
   if(value){replacement=value;matched=end;}
  }
  if(!replacement)continue;
  // Preserve capitalized names embedded in prose and ordinary ambiguous words such as da, ya, net.
  if(first.index>0&&/\p{Lu}/u.test(first[1][0])&&!/[.!?\n,][ \t]*$/u.test(text.slice(0,first.index)))continue;
  if(matched===i&&['poka','pokaa'].includes(first[1].toLowerCase()) && /\p{L}/u.test(text.slice(first.index+first[1].length)))continue;
  const limit=pieces[matched].index+pieces[matched][0].length;
  result+=text.slice(start,first.index)+render(asTyped(replacement,first[1],'az'),text.slice(first.index,limit));
  start=limit;i=matched;
 }
 return result+text.slice(start);
}

export const nativeCodeSwitch=text=>codeSwitch(text,standard=>standard);
