// In "sərnişinlərə uçuşun ... salındığı bildirildi" the passengers are
// listeners. The flight is the subject of the embedded clause. Try stating
// that clause with ki only if the first translation lost a participant or
// turned a report into an unqualified fact.
import {readNouns,readEmbedded,verbs,profile} from './transfer-lexicon.js?v=c9519a4a802bf258';

const events=new Map([
 ['uçuş',/\bflights?\b/iu],['reys',/\bflights?\b/iu],['qatar',/\btrains?\b/iu],
 ['avtobus',/\b(?:bus|coach)\b/iu],['təyyarə',/\b(?:aircraft|airplane|plane)\b/iu],
 ['yol',/\b(?:road|route|highway)\b/iu],['məktəb',/\bschool\b/iu],
 ['görüş',/\b(?:meeting|appointment|match)\b/iu],['tədbir',/\b(?:event|ceremony)\b/iu],
 ['oyun',/\b(?:match|game)\b/iu],['məşq',/\b(?:practice|training)\b/iu],
 ['dərs',/\b(?:lesson|class)\b/iu],['şirkət',/\b(?:company|business|firm)\b/iu],
 ['imtahan',/\b(?:exam|examination|test)\b/iu],['qərar',/\b(?:decision|ruling)\b/iu],
 ['layihə',/\bproject\b/iu],['bina',/\b(?:building|structure)\b/iu],
 ['nəfər',/\b(?:people|persons?|individuals?)\b/iu],['partlayış',/\b(?:explosion|blast)\b/iu]
]);
const listeners=new Map([
 ['sərnişinlərə',/\bpassengers?\b/iu],['tələbələrə',/\bstudents?\b/iu],
 ['sakinlərə',/\b(?:residents?|locals?|inhabitants?)\b/iu],['valideynlərə',/\bparents?\b/iu],
 ['işçilərə',/\b(?:employees?|workers?|staff)\b/iu],['qonaqlara',/\bguests?\b/iu],
 ['oyunçulara',/\bplayers?\b/iu],['şagirdlərə',/\b(?:students?|pupils?)\b/iu],
 ['jurnalistlərə',/\b(?:journalists?|reporters?)\b/iu],['gənclərə',/\b(?:young|youth)\b/iu],
 ['bizə',/\b(?:we|us)\b/iu],['onlara',/\b(?:they|them)\b/iu],['mənə',/\b(?:I|me)\b/u],
 ['sizə',/\byou\b/iu],['sənə',/\byou\b/iu]
]);
const reported=/\b(?:reportedly|reported|said|told|announced|informed|notified|according to|noted|stated)\b/iu;
const informed=/\b(?:told|informed|notified|announced to|reported to (?:the|us|me|them|you))\b/iu;
const denied=/\b(?:no|not|never|cannot)\b|n['’]t\b/iu;
const figures=s=>(s.match(/\d+/gu)||[]).join('|');
const completed=/^(?:salınmaq|edilmək|olunmaq|açılmaq|bağlanmaq|çatmaq|dağılmaq|yaralanmaq|dəyişdirilmək|göndərilmək|başlamaq|bitmək|gecikmək|enmək|dayandırılmaq)$/u;

export function reportFrame(text,lang){
 if(lang!=='az'||text.length>320)return;
 const match=/^([\p{L} \d]+) (\p{L}+(?:d[ıiuü][ğy][ıiuü]|acağı|əcəyi)) (bildirildi|bildirilib|bildirilir|elan edildi|açıqlandı)([.]?)$/u.exec(text);
 if(!match)return;
 const [,body,owned,verb,end]=match;
 // Verify a third-person possessive participle by generating it again.
 // An ambiguous accusative like "verdiyini" alone cannot identify the actor.
 const reading=readEmbedded(owned+'n'+verbs.harmony(owned).I).find(r=>r.person===2&&!r.whether&&
  verbs.make(profile(r.row),r.tense==='future'?'possessive_future':'possessive_past',2,r.negative)===owned);
 if(!reading)return;
 const future=reading.tense==='future';
 const departure=!future&&reading.row[0]==='getmək'&&
  (reading.negative?body.endsWith(' hələ'):body.endsWith(' artıq'));
 if(!departure&&!future&&!completed.test(reading.row[0])&&
    !(reading.row[0]==='vermək'&&body.endsWith(' baş'))&&
    !(reading.row[0]==='olmaq'&&body.endsWith(' həlak')))return;
 const words=body.split(' ');
 if(words.length>32||words.some(w=>!w||/^(?:və|yaxud|ancaq|amma|ki|deyil|heç)$/u.test(w)))return;
 let subject;
 for(let i=0;i<words.length;i++){
  if(!/[ıiuü]n$/u.test(words[i]))continue;
  const noun=readNouns(words[i]).find(r=>r.kase==='gen'&&r.owner===0&&r.number==='singular');
  if(!noun)continue;
  if(subject||!events.has(noun.row[0]))return;
  subject={index:i,root:noun.row[0]};
 }
 if(!subject)return;
 const {index,root}=subject;
 if(departure&&(!['qatar','avtobus','təyyarə'].includes(root)||index!==words.length-2))return;
 const recipient=words[index-1]?.toLocaleLowerCase('az');
 const listener=listeners.get(recipient);
 // Don't split a possessive chain or guess where a listener phrase ends.
 if(words[index+1]&&/[ıiuü]n$/u.test(words[index+1])&&readNouns(words[index+1]).some(r=>r.kase==='gen'))return;
 if(!listener&&index&&!/^(?:(?:[Dd]ünən|[Bb]u gün|[Şş]əhərdə|[Hh]adisə zamanı|[Qq]əza nəticəsində|[Gg]üclü|[Bb]ir|[İi]ki|[Üü]ç|[Dd]örd|[Bb]eş|\d+) )+$/u.test(words.slice(0,index).join(' ')+' '))return;
 const actor=events.get(root);
 words[index]=root;
 // With a vehicle, artıq getdiyi is a completed departure. A passenger
 // going somewhere, or a destination, requires a different interpretation.
 const finite=departure?(reading.negative?'yola düşməyib':'yola düşüb'):verbs.make(profile(reading.row),future?'future':'converb_ip',2,reading.negative);
 const lead=listener?words.splice(0,index).join(' ')+' '+verb:verb[0].toLocaleUpperCase('az')+verb.slice(1);
 if(!listener)words[0]=words[0].toLocaleLowerCase('az');
 const input=lead+' ki, '+words.join(' ')+' '+finite+end;
 const acceptable=answer=>answer&&(!departure||/\b(?:departed|left|set off|taken off)\b/iu.test(answer))&&actor.test(answer)&&(listener?listener.test(answer)&&informed.test(answer):reported.test(answer))&&
   denied.test(answer)===reading.negative&&figures(answer)===figures(text)&&(!end||answer.endsWith('.'))&&
   (!future||/\b(?:will|would|going to|due to|set to)\b/iu.test(answer));
 const check=answer=>acceptable(answer)?answer:undefined;
 return {input,review:check,render:check};
}
