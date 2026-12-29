import {everyday,readMessage,familyDialogue} from './everyday.js?v=ccbd2f6b08959a6d';
export {everyday,readMessage,familyDialogue};
// Keep the original message boundaries and emoji outside the neural decoder.
// “))” is a smile in chat, but can also close two real parentheses.
const delimiters = /[\x60][^\x60\n]*[\x60]|(?:https?:\/\/|www\.)[^\s<>]+|[\r\n]+|(?:\p{Regional_Indicator}{2}|[#*0-9]\uFE0F?\u20E3|\p{Extended_Pictographic}[\uFE0E\uFE0F]?\p{Emoji_Modifier}?(?:\u200D\p{Extended_Pictographic}[\uFE0E\uFE0F]?\p{Emoji_Modifier}?)*)+|\(+|\)+/gu;
const chatBreak = /([\p{L}]+(?:yam|yəm|am|əm|yıq|yik|yuq|yük)),[ \t]+(?=(?:arada|hərdən|bəzən|ara-sıra)[ \t])|([\p{L}]+(?:y[ıiuü]n|[aə]m|[ıiuü]q|ik|ük))[ \t]+(?=(?:mən|biz|sən|siz)[ \t]+(?:po (?:jizni|zhizni|jizn[iı])|по жизни)[ \t])/giu;
function* proseSpans(text,source) {
 let start=0;
 if(source==='az'&&!/[\x60"“«]|https?:\/\//u.test(text)){
  for(const match of text.matchAll(chatBreak)){
   yield {text:text.slice(start,match.index)+(match[1]||match[2])+'.'};
   yield {literal:' '};
   start=match.index+match[0].length;
  }
 }
 if(start<text.length)yield {text:text.slice(start)};
}
export function* messageSpans(text,source){
 let cursor=0,depth=0;
 for(const match of text.matchAll(delimiters)){
  const mark=match[0];
  if(/^(?:[\x60]|https?:|www\.)/iu.test(mark))continue;
  if(mark[0]==='('){depth+=mark.length;continue;}
  let offset=match.index;
  if(mark[0]===')'){
   const paired=Math.min(depth,mark.length);depth-=paired;
   if(mark.length-paired<2)continue;
   offset+=paired;
  }
  yield* proseSpans(text.slice(cursor,offset),source);
  cursor=match.index+mark.length;
  yield {literal:text.slice(offset,cursor)};
 }
 yield* proseSpans(text.slice(cursor),source);
}

export function hasConversationalGrammar(text,source){
 return source==='az'&&/(?:üzrlü say|səhv\p{L}+\s+ol|ağl\p{L}+\s+[^.!?]*fırlanır|(?:ya|yaxud)\s+yox|(?:ok(?:ay|ey)?|uyğun|münasib|məqbul)\s+ol|(?:dəq(?:iqə)?\.?|saat|gün)\s+\p{L}+,?\s+qalan(?:ı| vaxt)|(?:^|\s)(\p{L}+[aə])(?:[-‐‑]|[ \t]+)\1(?=[\s,.!?]|$))/iu.test(text);
}

// A named retirement community can be a residence or a community of people.
// Only recognize a complete English title. Longer sentences retain their syntax.
export function communityTitle(text){
 const match=/^(?:(.*?)\s+)?(retirement community|senior living community)([.!]?)$/iu.exec(text.trim());
 if(!match)return null;
 const name=(match[1]||'').replace(/^(?:the|a)(?:\s+|$)/iu,'').replace(/^(?:"([^"]+)"|“([^”]+)”)$/u,(_,a,b)=>a||b);
 if(name&&(!/^\p{Lu}[\p{L}\p{M}\p{N}'’-]*(?: (?:(?:of|the|and) )?\p{Lu}[\p{L}\p{M}\p{N}'’-]*){0,4}$/u.test(name)||
    /^(?:My|Our|Your|His|Her|Its|Their|This|That|Which|Another|New|Local|Old|First|Private)(?: |$)/iu.test(name)))return null;
 const named=name?'“'+name+'” ':'',end=match[3];
 return {answer:'Təqaüdçülər üçün '+named+'yaşayış kompleksi'+end,
  group:match[2].toLowerCase()==='retirement community'?named+(name?'təqaüdçülər':'Təqaüdçülər')+' birliyi'+end:null};
}

const subjects=new Map([['əm','I'],['am','I'],['sən','you'],['san','you'],['ik','we'],['ıq','we'],['uq','we'],['ük','we'],
 ['siniz','you'],['sınız','you'],['sunuz','you'],['sünüz','you'],['lər','they'],['lar','they']]);
const pronouns={mən:'I',sən:'you',biz:'we',siz:'you',onlar:'they'};
const be=who=>who==='I'?"I'm":who[0].toUpperCase()+who.slice(1)+"'re";
const article=word=>(/^[aeiou]/iu.test(word)?'an ':'a ')+word;
const occupations=new Map(Object.entries({oyunçu:'player',idmançı:'athlete',məşqçi:'coach',qapıçı:'goalkeeper',hakim:'referee',
 müəllim:'teacher',həkim:'doctor',mühəndis:'engineer',jurnalist:'journalist',sürücü:'driver'}));
function nominal(word,pronoun){
 // A vowel-final noun takes a buffer y before first-person endings.
 const m=/^(.+?)(siniz|sınız|sunuz|sünüz|sən|san|lər|lar|əm|am|ik|ıq|uq|ük)$/iu.exec(word);
 if(!m)return null;
 const who=subjects.get(m[2].toLocaleLowerCase('az'));
 if(pronoun&&who!==pronouns[pronoun.toLocaleLowerCase('az')])return null;
 const stem=(/^(?:əm|am|ik|ıq|uq|ük)$/iu.test(m[2])?m[1].replace(/([aıoueəiöü])y$/iu,'$1'):m[1]).replace(/[-’']$/u,'');
 return {stem,who};
}
const lowerLead=s=>s.replace(/^(?:You|We|They|He|She|It|If|Please|Sometimes|There|The|This|That|Don't|Do|Come|Let|Invite|Send|Give|Tell|Call|Wait|Open|Close|Write|Help)\b/u,w=>w.toLowerCase());
// A known discourse frame can surround either another reviewed reading or
// an arbitrary clause. Only the latter needs the bilingual model.
function framed(body,render){
 const inner=chatClause(body,'az');
 if(inner?.answer)return {answer:render(inner.answer)};
 return {input:inner?.input||body,render:s=>render(inner?.render?inner.render(s):s)};
}
const groups={komanda:'team',qrup:'group',sinif:'class',klub:'club'};
const resources={...Object.fromEntries(occupations),nəfər:'person',könüllü:'volunteer',işçi:'worker'};
const mishaps={ölüb:'dies',ölən:'dies',xəstələnən:'gets sick',zədələnən:'gets injured'};
function conditional(text){
 let rest=text,intro='';
 const lack=/^(?:(hansısa|bir|bizim|sizin) )?(komanda|qrup|sinif|klub) ?d[aə] (?:bir )?(\p{L}+) (?:çatmasa|çatışmasa)(?:\s*[,—]\s*|\s+)(.+)$/iu.exec(rest);
 if(lack&&Object.hasOwn(resources,lack[3].toLocaleLowerCase('az'))){
  const det={hansısa:'any',bir:'a',bizim:'our',sizin:'your'}[lack[1]?.toLocaleLowerCase('az')]||'the';
  intro='If '+det+' '+groups[lack[2].toLocaleLowerCase('az')]+' is short '+article(resources[lack[3].toLocaleLowerCase('az')]);
  rest=lack[4];
 }
 const mishap=/^(?:(?:ya da|və ya|yaxud) )?(?:(allah (?:uzaq eləsin|eləməsin|etməsin|göstərməsin))[ ,]+)?(ölüb eləyən|ölən|xəstələnən|zədələnən) olsa(?:\s*[,—]\s*|\s+)(.+)$/iu.exec(rest);
 if(mishap){
  const action=mishap[2].toLocaleLowerCase('az').split(' ')[0];
  intro+=(intro?' or if':'If')+(mishap[1]?', God forbid, ':' ')+'someone '+mishaps[action]+(action==='ölüb'?' or something':'');
  rest=mishap[3];
 }
 if(!intro)return null;
 const substitute=/^(?:(onun|sənin|sizin|onların) )?yerinə (?:gələ|oynaya) bilər(əm|sən|ik|siniz|lər)([.!]?)$/iu.exec(rest);
 const prefix=intro+', ';
 if(substitute){
  const who=subjects.get(substitute[2].toLocaleLowerCase('az')),person={onun:'them',sənin:'you',sizin:'you',onların:'them'}[substitute[1]?.toLocaleLowerCase('az')];
  return {answer:prefix+who+' can fill in'+(person?' for '+person:'')+(substitute[3]||'.')};
 }
 return framed(rest,answer=>prefix+lowerLead(answer));
}
const roles={fan:'a fan',azarkeş:'a fan',könüllü:'a volunteer',qonaq:'a guest',tamaşaçı:'a spectator'};
const purposes={oynamağa:'play',baxmağa:'watch',yarışmağa:'compete','kömək etməyə':'help','məşq etməyə':'train'};
const invitations={komandaya:'to join the team',qrupa:'to join the group',kluba:'to join the club',görüşə:'to the meeting',toya:'to the wedding',tədbirə:'to the event'};
const objects={məni:'me',bizi:'us',onu:'them',onları:'them'};
const boasts={vor:'a thief',zor:'tough',vorzakon:'a crime boss'};
function boast(text){
 if(!/^(?:vor|zor)/iu.test(text))return null;
 const words=text.toLocaleLowerCase('az').replace(/vor (?:v )?zakon(?=am|san|uq|sunuz)/gu,'vorzakon').split(/[ ,]+/u);
 const parts=words.map(word=>nominal(word));
 if(!parts.every(p=>p&&Object.hasOwn(boasts,p.stem)))return null;
 return parts.map(p=>be(p.who)+' '+boasts[p.stem]).join(', ');
}
// Russian не то describes something amiss. With a personal form of olmaq it can express discomfort.
function nitoReading(line){
 const body=line.replace(/[.!?]+$/u,''),end=line.slice(body.length)||'.';
 const s=body.replace(/NITO/gu,'nito').toLocaleLowerCase('az').replace(/[ \t]+/gu,' ');
 const question=end.includes('?');
 const degree=amount=>amount==='bir az '?'a little ':amount?'really ':'';
 const feeling=/^(?:(mən|sən|biz|siz|onlar) (d[əa] )?)?(bir az |çox |lap )?nito ol(du|madı)(m|n|q|nuz|nız|lar)$/u.exec(s);
 if(feeling){
  const [,subject,also,amount,tense,suffix]=feeling;
  const who={m:'I',n:'you',q:'we',nuz:'you',nız:'you',lar:'they'}[suffix];
  if(subject&&pronouns[subject]!==who)return null;
  const negative=tense==='madı';
  const start=question?(negative?"Didn't ":'Did ')+who+' feel':
   who[0].toUpperCase()+who.slice(1)+(negative?" didn't feel":' felt');
  return start+' '+degree(amount)+'bad'+(also?(negative?' either':' too'):'')+end;
 }
 if(question)return null;
 if(s==='nito')return 'Not quite right'+end;
 if(s==='nitodu'||s==='nitodur')return "It's a bit off"+end;
 if(s==='nitoydu')return 'It was a bit off'+end;
 if(s==='nito olmaq')return 'To feel bad or awkward'+end;
 const situation=/^(?:(burada|burda|bu işdə) )?nəsə nito(?: var|dur|du)?$/u.exec(s);
 if(situation)return "Something's off"+(situation[1]==='bu işdə'?' about this':situation[1]?' here':'')+end;
 const remark=/^(bu|o) (bir az |çox )?nito(dur|du|ydu| idi)?$/u.exec(s);
 if(remark)return (remark[1]==='bu'?'This':'That')+(['ydu',' idi'].includes(remark[3])?' seemed ':' seems ')+
  degree(remark[2])+'off'+end;
 const self=/^özümü (bir az |çox )?nito hiss edirəm$/u.exec(s);
 if(self)return 'I feel '+degree(self[1])+'off'+end;
 return null;
}

// A request for reassurance often introduces a second, independent
// statement. Keep only complete requests with an explicit clause break.
function reassurance(text,source){
 if(text.length>300||/[?\n;“”«»@"#]|[.!]\s+\S/u.test(text))return;
 const az=source==='az';
 const pair=(az?/^(.+ narahat olma(?:yın)?|narahat olma(?:yın)?), (.+)$/iu:
  /^((?:please,? )?do(?: not|n['’]t) worry(?: about [^,]+)?), (.+)$/iu).exec(text);
 if(!pair||pair[2].split(/\s+/u).length<2)return;
 const command=globalThis.SozFeelingReadings.read(pair[1],source);
 if(!command||command.word!=='narahat olmaq')return;
 const render=output=>(az?command.en:command.az)+', '+(az?lowerLead(output):
  output.replace(/^(Mən|Sən|O|Biz|Siz|Onlar|Bu|Artıq|İndi)(?=[ ,])/u,w=>w.toLocaleLowerCase('az')));
 const rest=everyday(pair[2],source);
 return rest?{answer:render(az?rest.en:rest.az)}:{input:pair[2],render};
}

// Keep a fully understood result when the reason is a free-form clause.
// Do not split at a bare "because of", an embedded quotation or a question.
function resultWithReason(text,source){
 if(!/ (?:because|çünki) /iu.test(text)||/[?\n;“”«»"\x60@#]|https?:\/\/|[.!]\s+\S/u.test(text))return;
 const fromAz=source==='az';
 const m=(fromAz?/^(.{1,130}?),? çünki (.+)$/iu:/^(.{1,130}?),? because (?!of\b)(.+)$/iu).exec(text);
 if(!m||m[2].length>190||m[2].split(/\s+/u).length<2)return;
 const result=globalThis.SozPermissionReadings.read(m[1],source)||globalThis.SozFeelingReadings.read(m[1],source)||globalThis.SozOutcomeReadings.read(m[1],source);
 if(!result||/[?]$/u.test(result.az+result.en))return;
 const start=fromAz?result.en+' because ':result.az+', çünki ';
 const end=m[2].match(/[.!]+$/u)?.[0]||'';
 const render=answer=>{
  const lower=fromAz?/^(We|You|They|He|She|It|The|My|There|Our|Your|His|Her|Their|This|That|No|Nobody|An?|Today|Yesterday|Tomorrow)(?=\b|['’])/u:
   /^(Mən|Sən|O|Biz|Siz|Onlar|Bu|Həmin|Heç|Dünən|Sabah|Mənim|Onun|Bizim|Hava|Yol|Bağlantı|İnternet)(?=[\s,])/u;
  const clause=answer.trim().replace(lower,w=>w.toLocaleLowerCase(fromAz?'en':'az'));
  return start+clause.replace(/[.!]+$/u,'')+end;
 };
 const other=everyday(m[2],source);
 return other?{answer:render(fromAz?other.en:other.az)}:{input:m[2],render};
}

export function chatClause(text,source){
 const pattern=everyday(text,source);
 if(pattern)return {answer:source==='az'?pattern.en:pattern.az};
 const event=globalThis.SozFeelingReadings.timeClause(text,source);
 if(event){
  const action=everyday(event.input,source);
  return action?{answer:event.render(source==='az'?action.en:action.az)}:event;
 }
 const causal=reassurance(text,source)||resultWithReason(text,source);
 if(causal)return causal;
 if(source==='en')return communityTitle(text);
 const line=text.trim();
 if(/n[iİ]to/iu.test(line)){
  const answer=nitoReading(line);
  if(answer)return {answer};
 }
 if(!line||/[?\n;“”«»"]/u.test(line))return null;
 const body=line.replace(/[.!]+$/u,''),end=line.slice(body.length)||'.';
 const apology=/^(?:(məni|bizi|onu|onları) )?üzrlü say(?:ın)?$/iu.exec(body);
 if(apology){
  const object=apology[1]?objects[apology[1].toLocaleLowerCase('az')]:'me';
  return {answer:'Please excuse '+object+end};
 }
 const greeting=/^(?:hell?olar|salamlar)(?:[,! ]+(axşamınız xeyir|sabahınız xeyir|hər vaxtınız xeyir))?$/iu.exec(body);
 if(greeting){
  const time={'axşamınız xeyir':'good evening','sabahınız xeyir':'good morning','hər vaxtınız xeyir':'hello'}[greeting[1]?.toLocaleLowerCase('az')];
  return {answer:time&&time!=='hello'?'Hey everyone, '+time+'!':'Hey everyone!'};
 }
 const intro=/^(bildiyiniz kimi|bildiyin kimi|amma(?: xahiş (?:edirəm|eləyirəm))?|xahiş (?:edirəm|eləyirəm))(?:,\s*|\s+)(.+)$/iu.exec(line);
 if(intro){
  const head=intro[1].toLocaleLowerCase('az'),rest=intro[2];
  if(head.includes('xahiş')&&!/(?:[my][ıiuü]n|[ıiuü]n|m[aə])[.!]?$/iu.test(rest))return null;
  const lead=head.startsWith('bildiy')?'As you know, ':head==='amma'?'But ':head.startsWith('amma')?'But please, ':'Please ';
  const plain=answer=>/^\p{Lu}/u.test(rest)?answer:answer.replace(/^(\p{Lu})(\p{Ll}+)(?![\p{L}'’])/u,(w,f,r)=>f.toLowerCase()+r);
  return framed(rest,answer=>lead+plain(lowerLead(head.includes('xahiş')?answer.replace(/^please,?\s+/iu,''):answer)));
 }
 if(/^allah (?:uzaq eləsin|eləməsin|etməsin|göstərməsin)$/iu.test(body))return {answer:'God forbid'+end};
 const retired=/^(?:(mən|sən|biz|siz|onlar) )?(?:pensiyaya|təqaüdə) çıxmış (?:(köhnə|təcrübəli) )?(\p{L}+)$/iu.exec(body);
 if(retired){
  const p=nominal(retired[3].toLocaleLowerCase('az'),retired[1]);
  if(p&&occupations.has(p.stem)){
   const noun=occupations.get(p.stem),plural=p.who==='we'||p.who==='they';
   const role='retired '+(retired[2]?'veteran ':'')+noun+(plural?(noun.endsWith('ch')?'es':'s'):'');
   return {answer:be(p.who)+' '+(plural?role:article(role))+end};
  }
 }
 const loyalty=/^(?:(mən|sən|biz|siz|onlar) )?(?:po (?:jizni|zhizni|jiznı)|по жизни) ([\p{L}'’-]+)$/iu.exec(body);
 if(loyalty){
  const p=nominal(loyalty[2],loyalty[1]);
  if(p&&/^\p{Lu}/u.test(loyalty[2]))return {answer:be(p.who)+' '+p.stem+' for life'+end};
  const traits={optimist:'optimistic',pessimist:'pessimistic',realist:'realistic',sakit:'calm'};
  if(p&&Object.hasOwn(traits,p.stem))return {answer:be(p.who)+' '+traits[p.stem]+' by nature'+end};
 }
 const condition=conditional(line);
 if(condition)return condition;
 const invite=/^(\p{L}+) (\p{L}+) dəvət (etməyin|eləməyin|etmə|eləmə|edin|eləyin|et|elə)$/iu.exec(body);
 if(invite){
  const [a,b,verb]=invite.slice(1).map(s=>s.toLocaleLowerCase('az'));
  const place=Object.hasOwn(invitations,a)?a:b,object=place===a?b:a;
  if(Object.hasOwn(invitations,place)&&Object.hasOwn(objects,object))
   return {answer:(verb.includes('mə')?"Don't invite ":'Invite ')+objects[object]+' '+invitations[place]+end};
 }
 const visitor=/^(?:(sadəcə|yalnız) )?(?:bir )?(fan|azarkeş|könüllü|qonaq|tamaşaçı) (?:olaraq|kimi) (.+) gələ bilər(əm|sən|ik|siniz|lər)$/iu.exec(body);
 if(visitor&&Object.hasOwn(purposes,visitor[3].toLocaleLowerCase('az'))){
  const who=subjects.get(visitor[4].toLocaleLowerCase('az'));
  return {answer:who[0].toUpperCase()+who.slice(1)+' can '+(visitor[1]?'just ':'')+'come and '+purposes[visitor[3].toLocaleLowerCase('az')]+' as '+roles[visitor[2].toLocaleLowerCase('az')]+end};
 }
 const closing=/^öpürəm(?:[ ,!]+(.+))?$/iu.exec(body),brag=boast(closing?.[1]||body);
 if(brag)return {answer:(closing?'Kisses! ':'')+brag+'!'};
 return closing&&!closing[1]?{answer:'Kisses!'}:null;
}
