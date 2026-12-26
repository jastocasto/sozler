// Bidirectional grammatical transfer. Only a fully consumed clause is a complete reading.
import '../time-language.js?v=5a9d77413a113ee0';
import {verbs,english,nominal,personalNames,fromEnglish,fromAz,firstMeaning,readNouns,readVerbs,readDependent,readShortConverb,readEmbedded,nounForm,profile,lower,initial} from './transfer-lexicon.js?v=c9519a4a802bf258';
const enPeople=['I','you','they','we','you','they'],azPeople=['mən','sən','o','biz','siz','onlar'];
const enSubject={i:0,you:4,he:2,she:2,it:2,we:3,they:5};
const enOwners={my:1,your:5,his:3,her:3,its:3,our:4,their:6};
const azOwners=['','mənim','sənin','onun','bizim','sizin','onların'],ownerEn=['','my','your','their','our','your','their'];
const pronouns=[
 ['mən','məni','mənə','məndə','məndən','mənimlə'],['sən','səni','sənə','səndə','səndən','səninlə'],
 ['o','onu','ona','onda','ondan','onunla'],['biz','bizi','bizə','bizdə','bizdən','bizimlə'],
 ['siz','sizi','sizə','sizdə','sizdən','sizinlə'],['onlar','onları','onlara','onlarda','onlardan','onlarla']
];
const pronounCases=['nom','acc','dat','loc','abl','ins'];
const enObject={me:0,you:4,him:2,her:2,it:2,us:3,them:5};
const human=new Set('person people child girl boy man woman friend teacher student mother father sister brother colleague employee doctor player coach guest worker visitor customer passenger officer neighbor parent soldier'.split(' '));
const mass=new Set('water milk tea coffee bread food rice sugar salt money work homework information news music advice time traffic English Azerbaijani'.toLowerCase().split(' '));
const adjIntensity={very:'çox',too:'həddindən artıq',quite:'kifayət qədər',more:'daha',less:'daha az'};
const numbers={one:'bir',two:'iki',three:'üç',four:'dörd',five:'beş',six:'altı',seven:'yeddi',eight:'səkkiz',nine:'doqquz',ten:'on',many:'çox',several:'bir neçə',some:'bir az'};
const cityNames=new Map([['baku','Bakı'],['baki','Bakı'],['bakı','Bakı'],['azerbaijan','Azərbaycan'],['azərbaycan','Azərbaycan'],['london','London'],['paris','Paris'],['ganja','Gəncə'],['gəncə','Gəncə'],['russia','Rusiya'],['rusiya','Rusiya']]);
for(const place of ['Lənkəran','Şəki','Şuşa','Naxçıvan','Sumqayıt','Quba','Gürcüstan','Türkiyə','Moskva','Berlin'])cityNames.set(lower(place,'az'),place);
const englishPlaces={Bakı:'Baku',Azərbaycan:'Azerbaijan',Gəncə:'Ganja',Rusiya:'Russia',Lənkəran:'Lankaran',Şəki:'Sheki',Şuşa:'Shusha',Naxçıvan:'Nakhchivan',Sumqayıt:'Sumgait',Gürcüstan:'Georgia',Türkiyə:'Turkey',Moskva:'Moscow'};
const days=[['monday','bazar ertəsi'],['tuesday','çərşənbə axşamı'],['wednesday','çərşənbə'],['thursday','cümə axşamı'],['friday','cümə'],['saturday','şənbə'],['sunday','bazar']];
const offTargetDirection=['way off target','hədəfdən xeyli kənara'];
const adverbs=[
 ['the day after tomorrow','birigün'],['the day before yesterday','srağagün'],['this morning','bu səhər'],
 ['this evening','bu axşam'],['tonight','bu gecə'],['last night','dünən gecə'],['every day','hər gün'],
 ['every week','hər həftə'],['next week','gələn həftə'],['last week','keçən həftə'],['next month','gələn ay'],
 ['right now','elə indi'],['from time to time','vaxtaşırı'],['sometimes','bəzən'],['occasionally','hərdən'],
 ['tomorrow evening','sabah axşam'],['tomorrow morning','sabah səhər'],['last year','keçən il'],['this year','bu il'],['yet','hələ'],['tomorrow','sabah'],['yesterday','dünən'],['today','bu gün'],['now','indi'],['later','sonra'],['soon','tezliklə'],
 ['already','artıq'],['still','hələ də'],['always','həmişə'],['often','tez-tez'],['never','heç vaxt'],
 ['again','yenə'],['together','birlikdə'],['here','burada'],['there','orada'],['quickly','tez'],['slowly','yavaş-yavaş'],
 offTargetDirection,['a few times','bir neçə dəfə',true],
 ['attentively','diqqətlə'],['heavily','güclü'],['briefly','qısa müddətə'],['unexpectedly','gözlənilmədən'],['carefully','diqqətlə'],['immediately','dərhal'],['just','sadəcə'],['only','yalnız'],
 ...days.flatMap(([en,az])=>[['on '+en,az+' günü'],['on '+en+'s',az+' günləri']])
];
const frequency=new Set(['already','still','always','often','sometimes','occasionally','never','just','only']);
const EN='en',AZ='az';
const guarded=/^(?:https?:\/\/|www\.|[@#]|`)|^[\w.+%-]+@[\w.-]+$/iu;
const token=/`[^`\n]*`|(?:https?:\/\/|www\.)[^\s<>]+|[\p{L}\p{N}_.%+-]+@[\p{L}\p{N}.-]+|[@#][\p{L}\p{M}\p{N}_]+|[\p{L}\p{M}\p{N}]+(?:[-'’:][\p{L}\p{M}\p{N}]+)*/gu;
const cap=s=>/^\p{Lu}/u.test(s);
const own=(obj,k)=>Object.hasOwn(obj,k);
const article=s=>/^[aeiou]/i.test(s)?'an':'a';
const countWord=word=>/^\d+$/u.test(word)?word:azNumber.get(word);
function azRepetition(words,index){
 const remainder=lower(words.slice(index,index+5).join(' '),AZ);
 const repeat=/^(\S+)(?: (?:və ya|ya|yaxud) (\S+))? dəfə(?= |$)/u.exec(remainder);
 if(!repeat)return null;
 const first=countWord(repeat[1]),last=repeat[2]&&countWord(repeat[2]);
 if(!first||repeat[2]&&!last)return null;
 const english=last?first+' or '+last+' times':first==='one'?'once':first==='two'?'twice':first+' times';
 return [english,repeat[0],true];
}
function tokenize(s){
 const out=[];let cursor=0;
 for(const match of s.matchAll(token)){
  if(s.slice(cursor,match.index).trim())return null;
  out.push(match[0]);cursor=match.index+match[0].length;
 }
 return s.slice(cursor).trim()?null:out;
}
function detachAdverbs(words,lang){
 const rest=[],adjuncts=[];let previousAdverbEnd=-2;
 for(let i=0;i<words.length;){
  let found=lang===AZ?azRepetition(words,i):null,used=found?found[1].split(' ').length:0;
  for(const pair of adverbs){
   const from=pair[lang===EN?0:1],count=from.split(' ').length;
   if(count>used&&lower(words.slice(i,i+count).join(' '),lang)===from){found=pair;used=count;}
  }
  if(found){
   const conjoined=previousAdverbEnd===i-1&&lower(rest.at(-1)||'',lang)===(lang===EN?'and':'və');
   if(conjoined)rest.pop();
   previousAdverbEnd=i+used;adjuncts.push({en:found[0],az:found[1],tail:found[2],initial:i===0,conjoined});i+=used;}
  else rest.push(words[i++]);
 }
 return {rest,adjuncts};
}
function splitAt(words,term,lang){return words.findIndex(w=>lower(w,lang)===term);}
function proper(words,lang){
 if(!words.length||words.length>1&&words.some(w=>guarded.test(w)))return null;
 const place=cityNames.get(lower(words.join(' '),lang));
 if(place)return {az:place,en:englishPlaces[place]||place};
 if(words.length<=3 && words.every(w=>guarded.test(w)||cap(w)||/^\d+$/u.test(w))){
  const name=words.join(' ');return {az:name,en:name};
 }
 return null;
}
function properCase(name,kase){
 if(kase==='nom')return name;
 if(guarded.test(name)){
  const suffix={loc:' ünvanında',dat:' ünvanına',abl:' ünvanından',ins:' ilə',gen:' ünvanının',acc:''};
  return name+(suffix[kase]||'');
 }
 const raw=lower(name,AZ);
 const form=nounForm([raw,'n',''],0,'singular',kase);
 return name+form.slice(raw.length);
}
function enNP(words,kase='nom',object=false,agreement=0){
 if(!words.length || (words.length>1 && (own(places,lower(words[0],EN))||words.some(w=>guarded.test(w)))))return null;
 if(words.length===1&&['this','that','these','those'].includes(lower(words[0],EN))){
  const demo=lower(words[0],EN),plural=['these','those'].includes(demo),base={this:'bu',that:'o',these:'bunlar',those:'onlar'}[demo];
  const form=plural?nounForm([base,'n',''],0,'singular',object?'acc':kase):({nom:base,acc:base+'nu',dat:base+'na',loc:base+'nda',abl:base+'ndan',ins:base+'nunla',gen:base+'nun'})[object&&kase==='nom'?'acc':kase];
  return {text:form,person:plural?5:2};
 }
 if(!agreement){
  const of=splitAt(words,'of',EN);
  const possessive=words.findIndex(w=>/^.+['’]s$/iu.test(w)&&!/^today['’]s$/iu.test(w));
  if(of>0||possessive>=0&&possessive<words.length-1){
   const ownerWords=of>0?words.slice(of+1):[...words.slice(0,possessive),words[possessive].slice(0,-2)];
   const headWords=of>0?words.slice(0,of):words.slice(possessive+1);
   const owner=enNP(ownerWords,'gen'),head=enNP(headWords,kase,object,3);
   if(owner&&head)return {...head,text:owner.text+' '+head.text};
  }
 }
 const joined=words.join(' '),all=lower(joined,EN);
 const person=(kase==='nom'&&!object?enSubject:enObject)[all];
 if(typeof person==='number')return {text:kase==='gen'?azOwners[person+1]:pronouns[person][pronounCases.indexOf(object&&kase==='nom'?'acc':kase)],person};
 const and=splitAt(words,'and',EN);
 if(and>0){const left=enNP(words.slice(0,and),kase,object),right=enNP(words.slice(and+1),kase,object);
  if(left&&right)return {text:left.text+' və '+right.text,person:5};}
 const tokens=words.slice();let timeOwner='';
 if(/^today['’]s$/iu.test(tokens[0])){tokens.shift();timeOwner='bugünkü';}
 if(!tokens.length)return null;
 let det='',owner=agreement,definite=!!timeOwner||!!agreement,quant='',numbered=false;
 const first=lower(tokens[0],EN);
 if(own(enOwners,first)){owner=enOwners[first];tokens.shift();definite=true;}
 else if(['a','an','the','this','that','these','those','each','every'].includes(first)){
  tokens.shift();det=({a:'bir',an:'bir',the:'',this:'bu',that:'o',these:'bu',those:'o',each:'hər',every:'hər'})[first];
  definite=!!agreement||!['a','an','each','every'].includes(first);
 }
 if(tokens.length){const n=lower(tokens[0],EN);if(own(numbers,n)||/^\d+$/u.test(n)){quant=numbers[n]||n;tokens.shift();numbered=true;}}
 if(!tokens.length)return null;
 const adjs=[];
 for(let i=0;i<tokens.length-1;){
  if(fromEnglish(tokens.slice(i).join(' '),'n'))break;
  const k=lower(tokens[i],EN);
  if(own(adjIntensity,k)){adjs.push(adjIntensity[k]);i++;continue;}
  const adj=fromEnglish(k,'j');if(adj){adjs.push(adj.row[0]);tokens.splice(i,1);}else break;
 }
 const remaining=tokens.filter(w=>!own(adjIntensity,lower(w,EN)));
 if(!remaining.length)return null;
 const item=fromEnglish(remaining.join(' '),'n'),name=!item&&proper(remaining,EN);
 if(!item&&!name)return null;
 if(object&&kase==='nom'&&(definite||name))kase='acc';
 const plural=(!numbered&&item?.form==='plural')||['these','those'].includes(first);
 let head=name?properCase(name.az,kase):nounForm(item.row,owner,plural?'plural':'singular',kase);
 if(item?.row[0]==='müqəddəs yazı'&&cap(remaining.at(-1)))head=head.replace(/^müqəddəs yazı/u,'Müqəddəs Yazı');
 if(item?.row[0]==='müqəddəs ruh'&&cap(remaining.at(-1)))head=head.replace(/^müqəddəs ruh/u,'Müqəddəs Ruh');
 if(remaining.join(' ')==='Word'&&owner===3)head=nounForm(['kəlam','n','word'],owner,plural?'plural':'singular',kase).replace(/^k/u,'K');
 return {text:[timeOwner,owner&&!agreement?(words[0]==='His'&&remaining.at(-1)==='Word'?'Onun':azOwners[owner]):'',det,quant,...adjs,head].filter(Boolean).join(' '),person:(plural||numbered&&quant!=='bir')&&human.has(firstMeaning(item?.row||['','','']))?5:2};
}
const ditransitive=new Set(['vermək','almaq','göndərmək','gətirmək','yazmaq','göstərmək','söyləmək','satmaq','oxumaq']);
const places={to:'dat',from:'abl',in:'loc',at:'loc',on:'loc',with:'ins',into:'dat',for:'for',without:'without',about:'about',near:'near'};
const governed={ 'qənaət etmək':'dat','kömək etmək':'dat','zəng etmək':'dat','baxmaq':'dat','inanmaq':'dat','qoşulmaq':'dat','toxunmaq':'dat','qulaq asmaq':'dat','görüşmək':'ins'};
// Language names are possessed compounds (ingilis dili -> ingilis dilini).
// Require a language-learning context. An adjective in "English books"
// or a reference to a person must stay available to the noun parser.
const languageNames={english:'ingilis',azerbaijani:'Azərbaycan',turkish:'türk',russian:'rus',
 french:'fransız',german:'alman',arabic:'ərəb',persian:'fars',spanish:'ispan',italian:'italyan'};
const languageVerbs=new Set(['öyrənmək','öyrətmək','bilmək','anlamaq','başa düşmək','tədris etmək']);
function enComplements(tokens,row){
 if(tokens.length===1&&languageVerbs.has(row?.[0])){
  const k=lower(tokens[0],EN);
  if(own(languageNames,k))return [languageNames[k]+' dilini'];
 }
 const pieces=[],direct=[];let start=0,prep='';
 // A complete object (this book, her address) wins over a possible
 // recipient followed by a bare noun. Keep 'read her a book' ditransitive.
 if(tokens.length>1&&ditransitive.has(row?.[0])&&!enNP(tokens,'nom',true)){
  for(let n=1;n<tokens.length;n++){
   const recipient=enNP(tokens.slice(0,n),'dat');
   if(!recipient||!enNP(tokens.slice(n),'nom',true))continue;
   pieces.push(recipient.text);tokens=tokens.slice(n);break;
  }
 }
 function flush(stop){
  const part=tokens.slice(start,stop);if(!part.length)return !prep;
  const home=lower(part.join(' '),EN);
  if(/^\d{1,2}:\d{2}$/u.test(home)&&prep==='at'){pieces.push('saat '+home+'-da');return true;}
  if(home==='home' && ['','to','at','from'].includes(prep)){
   if(prep==='at'||prep==='from'||['getmək','gəlmək','qayıtmaq','çatmaq','gəzmək','qalmaq'].includes(row?.[0])){
    pieces.push(prep==='from'?'evdən':prep==='at'||row?.[0]==='qalmaq'?'evdə':'evə');return true;
   }
  }
  if(prep==='on'&&row?.[0]==='düşünmək'){
   const np=enNP(part,'nom');if(!np)return false;pieces.push(np.text+' üzərində');return true;
  }
  const kase=prep==='to'&&row?.[0]==='danışmaq'?'ins':prep?places[prep]:governed[row?.[0]]||'nom';
  const post={for:'üçün',without:'olmadan',about:'haqqında',near:'yaxınlığında'}[kase];
  const np=enNP(part,post?'nom':kase,!prep&&!post);
  if(!np)return false;
  (prep?pieces:direct).push(np.text+(post?' '+post:''));return true;
 }
 for(let i=0;i<tokens.length;i++){
  const k=lower(tokens[i],EN);if(!own(places,k))continue;
  if(!flush(i))return null;
  prep=k;start=i+1;
 }
 return flush(tokens.length)?[...pieces,...direct]:null;
}
function passiveOf(row){
 const stem=profile(row).stem,h=verbs.harmony(stem);
 const vowel=/[aıouəeiöü]$/u.test(stem);
 const ending=vowel?'n':stem.endsWith('l')?h.I+'n':h.I+'l';
 const base=(vowel?stem:profile(row).vowelStem||stem)+ending;
 const infinitive=base+'m'+h.A+h.Q;
 return fromAz(infinitive,'v');
}
const beWords=['am','is','are','was','were'];
const auxiliaries=new Set([...beWords,'do','does','did','can','could','will','would','must','should','have','has','had']);
function expandEn(s){
 const irregular={"won't":"will not","can't":"can not","can't've":"cannot have","cannot":"can not","shan't":"shall not","i'm":"I am","let's":"let us"};
 return s.replace(/[’‘]/gu,"'").replace(/\b(?:won't|can't(?:'ve)?|shan't|cannot|i'm|let's)\b/giu,w=>irregular[w.toLowerCase()])
  .replace(/\b([a-z]+)n't\b/giu,'$1 not').replace(/\b(i|you|we|they|he|she|it)'ll\b/giu,'$1 will')
  .replace(/\b(you|we|they)'re\b/giu,'$1 are').replace(/\b(i|you|we|they)'ve\b/giu,'$1 have')
  .replace(/\b(he|she|it|that)'s(?=\s)/giu,'$1 is');
}
function enVerbAt(words,i,allowed){
 if(i+2===words.length&&/^(?:watch|watches|watched|watching)$/iu.test(words[i])&&/^(?:television|tv)$/iu.test(words[i+1])){
  const v=fromEnglish(words[i],'v',allowed);
  if(v)return {...v,row:['televizora baxmaq','v','watch TV'],length:2};
 }
 for(let n=Math.min(3,words.length-i);n>0;n--){
  const x=fromEnglish(words.slice(i,i+n).join(' '),'v',allowed);if(x)return {...x,length:n};
 }
 return null;
}
function predicateSuffix(word,person){
 const h=verbs.harmony(word),v=/[aıouəeiöü]$/u.test(word);
 return [(v?'y':'')+h.A+'m','s'+h.A+'n','',(v?'y':'')+h.I+h.Q,'s'+h.I+'n'+h.I+'z',''][person];
}
const whEn={where:'harada',when:'nə vaxt',why:'niyə',how:'necə',what:'nə',who:'kim'};
function englishClause(body,question){
 const tokens=tokenize(expandEn(body).replace(/\b(get|gets|got) (home|here|there)\b/giu,(_,v,w)=>({get:'arrive',gets:'arrives',got:'arrived'})[v.toLowerCase()]+' '+w));if(!tokens?.length)return null;
 const {rest:words,adjuncts}=detachAdverbs(tokens,EN);
 let wh='',polite=false,hortative=false,aux='',sub=null,negative=false;
 const word=()=>lower(words[0]||'',EN);
 if(word()==='please'){polite=true;words.shift();}
 if(own(whEn,word()) && (question||word()!=='when')){wh=word();words.shift();}
 if(word()==='let'&&lower(words[1]||'',EN)==='us'){hortative=true;words.splice(0,2);}
 const inverted=(question||wh)&&auxiliaries.has(word());
 if(inverted)aux=lower(words.shift(),EN);
 if(inverted&&word()==='not'){negative=true;words.shift();}
 if(own(enSubject,word())||['this','that','these','those'].includes(word())&&beWords.includes(lower(words[1]||'',EN)))sub=enNP([words.shift()]);
 if(!sub&&!hortative){
  if(wh==='who'&&!inverted)sub={text:'kim',person:2};
  else for(let n=Math.min(8,words.length);n>=1;n--){
   if(n===words.length && !(aux&&beWords.includes(aux)&&wh))continue;
   const next=lower(words[n]||'',EN);
   if(!auxiliaries.has(next)&&next!=='not'&&!enVerbAt(words,n)&&!(beWords.includes(aux)&&(fromEnglish(next,'j')||own(places,next)||['a','an','the'].includes(next)))&&n!==words.length)continue;
   const np=enNP(words.slice(0,n));if(np){sub=np;words.splice(0,n);break;}
  }
 }
 if(!aux && sub && auxiliaries.has(word()) && !(word()==='do'&&words.length===1))aux=lower(words.shift(),EN);
 if(!sub && word()==='do'&&lower(words[1]||'',EN)==='not'){aux='do';words.shift();}
 if(word()==='not'){negative=true;words.shift();}
 const p=sub?.person??(hortative?3:4);
 const prefix=[polite?'zəhmət olmasa,':'',sub?.text,...adjuncts.map(x=>(x.conjoined?'və ':'')+x.az)];
 if(wh && !(wh==='who'&&sub?.text==='kim'))prefix.push(whEn[wh]);
 const ending=question||wh?'?':'';
 const compose=(parts,predicate)=>[...prefix,...parts,predicate].filter(Boolean).join(' ')+ending;
 // Infinitival complements keep the inner verb's own object and case government.
 const modal=lower(words[0]||'',EN);
 const modalType=/^(?:want|wants|wanted)$/u.test(modal)?'want':/^(?:need|needs|needed)$/u.test(modal)?'need':null;
 const haveTo=modal==='have'&&negative&&['do','does','did'].includes(aux)&&lower(words[1]||'',EN)==='to';
 if(sub&&(modalType||haveTo)){
  const rest=words.slice(1);
  if(lower(rest[0]||'',EN)==='to'){
   const act=enVerbAt(rest,1,['base']);if(!act)return null;
   const complements=enComplements(rest.slice(1+act.length),act.row);if(!complements)return null;
   // Negation scopes over necessity in "don't need to". A negative
   // -malı form instead advises the listener against the action.
   if(haveTo||modalType==='need'&&negative){
    const ending=aux==='did'||modal==='needed'
     ?['deyildim','deyildin','deyildi','deyildik','deyildiniz','deyildilər']
     :['deyiləm','deyilsən','deyil','deyilik','deyilsiniz','deyillər'];
    const action=verbs.make(profile(act.row),'inf_dative',p,false);
    return compose(complements,action+' məcbur '+ending[p]);
   }
   if(modalType==='need')return compose(complements,verbs.make(profile(act.row),modal==='needed'||aux==='did'?'past_necessity':'necessity',p,false));
   const wanted=verbs.make({stem:'istə'},modal==='wanted'||aux==='did'?'past':aux==='will'?'future':'present',p,negative);
   return compose([...complements,act.row[0]],wanted);
  }
  if(modalType==='need'){
   const np=enNP(rest);if(!np)return null;
   const whom=azPeople.includes(sub.text)?pronouns[p][2]:properCase(sub.text,'dat');
   return [whom,...adjuncts.map(a=>a.az),np.text,negative?'lazım deyil':'lazımdır'].join(' ')+ending;
  }
 }
 const lexicalHave=['have','has','had'].includes(word())&&(!aux||['do','does','did','will'].includes(aux));
 if(lexicalHave){const v=lower(words.shift(),EN);aux=aux==='did'||v==='had'?'had':aux==='will'?'will_have':'have';}
 let need=beWords.includes(aux)?['ing']:['have','has','had'].includes(aux)?['participle','past']:aux?['base']:undefined;
 let verb=lexicalHave?null:enVerbAt(words,0,need);
 if(!verb&&beWords.includes(aux)&&sub){
  const part=enVerbAt(words,0,['participle','past']);
  if(part){
   const passive=passiveOf(part.row);
   if(passive){
    const args=words.slice(part.length),by=splitAt(args,'by',EN);
    const comp=enComplements(by<0?args:args.slice(0,by),passive);
    const agent=by<0?null:enNP(args.slice(by+1));
    if(comp&&(by<0||agent)){
     const tense=aux==='was'||aux==='were'?'past':'present';
     return compose([...comp,...(agent?[agent.text+' tərəfindən']:[])],verbs.make(profile(passive),tense,p,negative));
    }
   }
  }
 }
 if(!verb&&beWords.includes(aux)&&sub){
  const degree=lower(words[0]||'',EN),intensity=own(adjIntensity,degree)&&adjIntensity[degree];
  const adj=fromEnglish((intensity?words.slice(1):words).join(' '),'j');
  let pred=adj?[intensity,adj.row[0]].filter(Boolean).join(' '):'';
  if(!pred&&own(places,word())){const phrases=enComplements(words,null);if(phrases?.length===1)pred=phrases[0];}
  if(!pred){const noun=enNP(words);pred=noun?.text;}
  if(!pred&&wh==='where'&&!words.length){prefix.pop();pred='harada';}
  if(!pred)return null;
  if(negative)pred+=' deyil';
  if(aux==='was'||aux==='were')pred+=' '+['idim','idin','idi','idik','idiniz','idilər'][p];
  else if(p===2&&!negative)pred+='d'+verbs.harmony(pred).I+'r';
  else pred+=predicateSuffix(pred,p);
  return compose([],pred);
 }
 if(!verb&&['have','has','had','will_have'].includes(aux)&&sub){
  const np=enNP(words);if(!np)return null;
  if(own(enOwners,lower(words[0]||'',EN))){
   const loc=azPeople.includes(sub.text)?pronouns[p][3]:properCase(sub.text,'loc');
   return [loc,...adjuncts.map(a=>a.az),np.text,negative?'yoxdur':'var'].join(' ')+ending;
  }
  const owner=azPeople.includes(sub.text)?azOwners[p+1]:nounForm([sub.text,'n',''],0,'singular','gen');
  const head=np.text.split(' ').at(-1),noun=fromAz(head,'n')||readNouns(head)[0]?.row;
  if(!noun)return null;
  const plural=readNouns(head).some(f=>f.owner===0&&f.number==='plural'&&f.kase==='nom');
  const possessed=np.text.slice(0,-head.length)+nounForm(noun,p+1,plural?'plural':'singular','nom');
  return [owner,...adjuncts.map(x=>x.az),possessed,negative?'yoxdur':'var',aux==='had'?'idi':''].filter(Boolean).join(' ')+ending;
 }
 if(!verb||(!sub&&!hortative&&!polite&&verb.form!=='base'))return null;
 words.splice(0,verb.length);
 let tense=(!sub||hortative)?'imperative':'present';
 if(['will'].includes(aux))tense='future';
 else if(aux==='can'||aux==='could')tense=aux==='can'?'ability_present':'ability_past';
 else if(['should','must'].includes(aux))tense='necessity';
 else if(aux==='would')tense='aorist_past';
 else if(aux==='did'||(!aux&&verb.form==='past')||!aux&&adjuncts.some(a=>['yesterday','last week','last night'].includes(a.en))&&english.principal(firstMeaning(verb.row)).past===english.principal(firstMeaning(verb.row)).base)tense='past';
 else if(aux==='was'||aux==='were')tense='past_continuous';
 else if(['has','have','had'].includes(aux))tense=aux==='had'?'past_perfect':'perfect';
 if(verb.row[0]==='icazə vermək'){
  const divider=splitAt(words,'to',EN);if(divider<=0)return null;
  const actor=words.slice(0,divider),inf=enVerbAt(words,divider+1,['base']);
  if(!inf)return null;
  const pronoun=enObject[lower(actor.join(' '),EN)];
  const gen=typeof pronoun==='number'?azOwners[pronoun+1]:enNP(actor,'gen')?.text;
  const obj=enComplements(words.slice(divider+1+inf.length),inf.row);
  if(!gen||!obj)return null;
  const vn=verbs.make(profile(inf.row),'verbal_noun',2,false);
  const possessed=nounForm([vn,'n',''],(typeof pronoun==='number'?pronoun:2)+1,'singular','dat');
  return compose([gen,...obj,possessed,'imkan'],verbs.make({stem:'ver'},tense,p,negative));
 }
 if(verb.row[0]==='ayrılmaq'&&words.length>1){
  const adj=fromEnglish(words.at(-1),'j'),np=enNP(words.slice(0,-1),'nom',true);
  if(adj&&np)return compose([np.text,adj.row[0]],verbs.make({stem:'qoy'},tense,p,negative));
 }
 if(verb.row[0]==='yağmaq'&&sub?.text==='o')prefix[prefix.indexOf('o')]='yağış';
 // A learned action is the accusative infinitive in Azerbaijani. Keep
 // negation of the action separate from negation of learning.
 if(verb.row[0]==='öyrənmək'&&/^(?:how )?(?:not )?to /iu.test(words.join(' '))){
  const action=words.slice();
  if(lower(action[0],EN)==='how')action.shift();
  const neg=lower(action[0],EN)==='not';
  if(neg)action.shift();
  action.shift(); // to
  const inner=enVerbAt(action,0,['base']);
  if(!inner)return null;
  const objects=enComplements(action.slice(inner.length),inner.row);
  if(!objects)return null;
  words.length=0;
  prefix.push(...objects,verbs.make(profile(inner.row),'inf_accusative',p,neg));
 }
 const comp=enComplements(words,verb.row);if(!comp)return null;
 if(verb.row[0]==='atmaq'){
  const direction=prefix.indexOf(offTargetDirection[1]);
  if(direction>=0)comp.push(prefix.splice(direction,1)[0]);
 }
 if(wh==='where'&&['gəlmək','getmək','qayıtmaq','çatmaq'].includes(verb.row[0]))prefix[prefix.length-1]='hara';
 let pred=verbs.make(profile(verb.row),tense,p,negative||adjuncts.some(a=>a.en==='never'));
 if(aux==='can')pred=pred.slice(0,pred.lastIndexOf(' ')+1)+verbs.make({stem:'bil'},'aorist',p,negative);
 return compose(comp,pred);
}
function properAz(surface){
 const place=cityNames.get(lower(surface,AZ));
 if(place)return {en:englishPlaces[place]||place,kase:'nom'};
 if(!cap(surface)&&!guarded.test(surface))return null;
 if(/(?:anda|əndə|dıqca|dikcə|arkən|ərkən)$/iu.test(surface))return null;
 for(const [key,name] of cityNames){
  if(key!==lower(name,AZ))continue;
  for(const kase of pronounCases)if(lower(properCase(name,kase),AZ)===lower(surface,AZ))return {en:englishPlaces[name]||name,kase};
 }
 // The nominative of a personal name is ambiguous under suffix removal.
 // Only restore a capitalized name when its case ending is morphologically confirmed.
 const names=['Aysel','Leyla','Nigar','Nərmin','Kamal','Rəşad','Murad','Ayla','Emin','Eldar','Aydın','Orxan','Aqren','Eçso','Etrak','Zeldan','Joe','Anna'];
 for(const name of names)for(const kase of pronounCases){
  if(lower(properCase(name,kase),AZ)===lower(surface,AZ))return {en:name,kase};
 }
 for(let i=surface.length;i>=2;i--){
  const name=surface.slice(0,i);if(!personalNames.has(lower(name,AZ)))continue;
  for(const kase of pronounCases)if(lower(properCase(name,kase),AZ)===lower(surface,AZ))return {en:name,kase,known:true};
 }
 return {en:surface,kase:'nom'};
}
const azNumber=new Map(Object.entries(numbers).map(([en,az])=>[az,en]));
function azNP(tokens,agrees=0){
 if(!tokens.length)return null;
 const posts={'üçün':'for','haqqında':'about','əvvəl':'before','sonra':'after','kimi':'as','ilə':'ins','qədər':'until','tərəfindən':'by'};
 const postKey=lower(tokens.at(-1),AZ),post=tokens.length>1&&own(posts,postKey)&&posts[postKey];
 if(post){
  const base=azNP(tokens.slice(0,-1));if(base)return {...base,kase:post};
 }
 const words=tokens.slice(),low=()=>lower(words[0]||'',AZ);
 for(let i=1;i<words.length;i++){
  if(!/[ıiuü]n$/iu.test(words[i-1]))continue;
  const possessor=azNP(words.slice(0,i));if(possessor?.kase!=='gen')continue;
  const head=azNP(words.slice(i),3);
  if(head?.owner===3){
   const name=nounText(possessor,'subject');
   const whose=name+(name.toLowerCase().endsWith('s')?"'":"'s");
   return {...head,en:whose+' '+head.en.replace(/^their /u,''),bare:false};
  }
 }
 if(words.length===1){
  const d=/^(bu|o)(nu|na|nda|ndan|nunla)$/u.exec(low());
  if(d)return {en:d[1]==='bu'?'this':'that',kase:({nu:'acc',na:'dat',nda:'loc',ndan:'abl',nunla:'ins'})[d[2]],person:2};
 }
 for(let p=0;p<pronouns.length;p++){
  const j=pronouns[p].indexOf(low());
  if(j<0||words.length>1)continue;
  return {en:j===0?enPeople[p]:['me','you','them','us','you','them'][p],kase:pronounCases[j],person:p,pronominal:true,plural:p===3||p===5};
 }
 let owner=azOwners.indexOf(low());if(owner>0)words.shift();else owner=agrees;
 let determiner='',quant='';
 if(words.length>1&&['bir','hər','bu','o','həmin'].includes(low()))determiner=({bir:'a',hər:'every',bu:'this',o:'that',həmin:'the'})[lower(words.shift(),AZ)];
 if(words.length>1&&(azNumber.has(low())||/^\d+$/u.test(low())))quant=azNumber.get(low())||low(),words.shift();
 const attributes=[];
 while(words.length>1&&!fromAz(words.join(' '),'n')){
  const intensity=Object.entries(adjIntensity).find(([,az])=>az===low());
  if(intensity){attributes.push(intensity[0]);words.shift();continue;}
  const adj=fromAz(low(),'j');if(!adj)break;
  attributes.push(firstMeaning(adj));words.shift();
 }
 if(words.length>1&&low()==='bir'&&!determiner){words.shift();determiner='a';}
 const raw=words.join(' ');
 if(!owner&&!attributes.length&&words.length===1&&cap(raw)){
  const name=properAz(raw);
  if(name&&(name.known||name.en!==raw&&name.kase!=='nom'))return {...name,person:2,name:true};
 }
 const forms=readNouns(raw);
 let f=owner?forms.find(f=>f.owner===owner):forms.find(f=>!f.owner);
 if(!f&&!owner)f=forms[0];
 if(!f){
  if(owner||attributes.length||words.length!==1)return null;
  const name=properAz(raw);return name&&{...name,person:2,name:true};
 }
 const ownerId=f.owner,plural=f.number==='plural'||!!quant&&quant!=='one';
 const lemma=firstMeaning(f.row),n=plural?nominal.pluralize(lemma):lemma;
 const modifiers=[...attributes,n].join(' '),det=ownerEn[ownerId]||quant||determiner;
 if(determiner==='this'&&plural)determiner='these';if(determiner==='that'&&plural)determiner='those';
 const articleNeeded=!plural&&!mass.has(n);
 return {owner:ownerId,quant,en:[ownerEn[ownerId],quant,ownerId||quant?'':det==='a'?article(modifiers):determiner,...attributes,n].filter(Boolean).join(' '),
  bare:!det,articleNeeded,lemma,kase:f.kase,person:plural?5:2,plural};
}
function nounText(np,role,verb){
 if(!np.bare)return np.en;
 if(np.lemma==='house'&&['loc','dat','abl'].includes(np.kase))return 'home';
 if(['school','work'].includes(np.lemma)&&['dat','loc','abl'].includes(np.kase))return np.en;
 if(mass.has(np.lemma))return np.en;
 if(role==='object'&&np.kase==='nom')return (np.articleNeeded?article(np.en)+' ':'')+np.en;
 if(role==='subject'&&np.plural)return np.en;
 return 'the '+np.en;
}
function unpackAz(words){
 const groups=[];
 for(let i=0;i<words.length;){
  let group=null,used=0;
  for(let n=Math.min(6,words.length-i);n>0;n--){
   const np=azNP(words.slice(i,i+n));if(np){group=np;used=n;break;}
  }
  if(!group)return null;
  groups.push(group);i+=used;
 }
 return groups;
}
function renderEnVerb(subject,finite,question,wh,components,adv,gerund=false){
 const {tense,negative,row,person}=finite;
 const p=english.principal(firstMeaning(row));if(!p)return null;
 if(gerund)return [negative?'not':'',p.ing,...components.object,...components.other,...adv.map(a=>a.en)].filter(Boolean).join(' ');
 const he=person===2 && !/^(?:they|you|we)$/iu.test(subject);
 const be=subject==='I'?'am':he?'is':'are',pastBe=he||subject==='I'?'was':'were';
 const has=he?'has':'have',does=he?'does':'do';
 let main=he?p.third:p.base,helper='';
 const never=adv.some(a=>a.en==='never'),neg=negative&&!never;
 switch(tense){
  case 'imperative':
   if(person===3){helper="let's";subject='';}
   else if(person===1||person===4){subject='';if(neg)helper='do';}
   else if(person===0){helper='let me';subject='';}
   else return null;
   main=p.base;break;
  case 'past':main=p.past;if(question||neg){helper='did';main=p.base;}break;
  case 'future':helper='will';main=p.base;break;
  case 'perfect':helper=has;main=p.participle;break;
  case 'past_perfect':helper='had';main=p.participle;break;
  case 'past_continuous':helper=pastBe;main=p.ing;break;
  case 'ability_present':case 'ability_past':helper=tense==='ability_present'?'can':'could';main=p.base;break;
  case 'ability_future':helper='will';main='be able to '+p.base;break;
  case 'necessity':helper='must';main=p.base;break;
  case 'aorist':helper='will';main=p.base;break;
  case 'conditional':return null; // A conditional needs its matrix clause.
  default:
   if(adv.some(a=>a.en==='now'||a.en==='right now')&&!p.stative){helper=be;main=p.ing;}
   else if(question||neg){helper=does;main=p.base;}
 }
 if(p.base.startsWith('be ')&&!['imperative','conditional'].includes(tense)){
  const complement=p.base.slice(3);
  if(tense==='present'){helper=be;main=complement;}
  if(tense==='past'){helper=pastBe;main=complement;}
  if(tense==='perfect'||tense==='past_perfect')main='been '+complement;
  if(tense==='past_continuous')main='being '+complement;
 }
 if(!components.object.length&&['wait for','listen to','look at'].includes(p.base)){
  const particle=p.base.split(' ').at(-1);if(main.endsWith(' '+particle))main=main.slice(0,-particle.length-1);
 }
 const front=adv.filter(a=>!question&&tense!=='imperative'&&a.initial&&!a.tail&&!frequency.has(a.en)&&!['here','there','quickly','slowly'].includes(a.en));
 const middle=adv.filter(a=>frequency.has(a.en)),end=adv.filter(a=>!front.includes(a)&&!middle.includes(a));
 if(row[0]==='sual vermək'&&components.other.some(x=>x.startsWith('to '))){
  const i=components.other.findIndex(x=>x.startsWith('to ')),who=components.other.splice(i,1)[0].slice(3);
  main=main.replace(/ a question$/u,'');components.object.unshift(who,'a question');
 }
 if(wh==='who'&&subject==='who'&&helper===does&&!neg){helper='';main=p.third;}
 const invert=question&&subject!=='who';
 const chunks=[...front.map(a=>a.en),wh&&subject!=='who'?wh:'',...(invert?[helper,subject]:[subject,helper]),neg?'not':'',...middle.map(a=>a.en),main,...components.object,...components.other,...end.map(a=>a.en)];
 return chunks.filter(Boolean).join(' ')+(question?'?':'');
}
const prepByCase={dat:'to',loc:'in',abl:'from',ins:'with',for:'for',about:'about',before:'before',after:'after',until:'until',as:'as',by:'by'};
const bareObjectVerbs=new Set(['oxumaq','yazmaq','almaq','gətirmək','aparmaq','satmaq','içmək','yemək','görmək','sevmək','istəmək','tapmaq']);
// Adjectives of degree read as adverbs before a verb, as Azerbaijani allows.
const degree={'əməlli':'well','xeyli':'considerably','bərk':'really','ciddi':'seriously','yaxşıca':'thoroughly','lap':'really','tam':'completely','düzgün':'correctly','düz-əməlli':'properly','pis':'badly'};
function mannerOf(word){
 const low=lower(word,AZ);
 if(Object.hasOwn(degree,low))return degree[low];
 const adverb=fromAz(low,'a');
 return adverb?firstMeaning(adverb):null;
}
function azClause(body,question,gerund=false){
 const tokens=tokenize(body);if(!tokens?.length)return null;
 const {rest:words,adjuncts}=detachAdverbs(tokens,AZ);
 for(let i=0;i<words.length-1;i++){
  const t=lower(words[i+1],AZ).match(/^(\d{1,2}:\d{2})(?:-d[aə])?$/u);
  if(lower(words[i],AZ)==='saat'&&t){adjuncts.push({en:'at '+t[1],az:words[i]+' '+words[i+1],initial:i===0});words.splice(i,2);break;}
 }
 if(!words.length)return null;
 let last=words.at(-1);
 if(/^(?:var|yoxdur|yox)$/iu.test(last)&&words.length>1){
  const np=azNP(words.slice(0,-1));if(!np)return null;
  const has=lower(last,AZ)==='var';
  if(np.owner){
   const person=np.owner-1,sub=enPeople[person],object=np.en.replace(/^(?:my|your|their|our) /u,'');
   const obj=np.articleNeeded&&!np.quant?article(object)+' '+object:object;
   return [...adjuncts.map(a=>a.en),...(question?['do',sub]:[sub]),has?'have':question?'not have':'do not have',obj].join(' ')+(question?'?':'');
  }
  return [...adjuncts.map(a=>a.en),...(question?[np.plural?'are':'is','there']:['there',np.plural?'are':'is']),has?'':'no',has?nounText(np,'object'):np.en].filter(Boolean).join(' ')+(question?'?':'');
 }
 if(/^gəl(?:in)?$/iu.test(words[0])&&words.length>1&&readVerbs(last).some(f=>f.tense==='imperative'&&f.person===3))words.shift();
 let attached=/^(.+?)(m[ıiuü])$/iu.exec(last);
 if(/^m[ıiuü]$/iu.test(last)&&words.length>1){words.pop();question=true;}
 else if(attached&&readVerbs(attached[1]).length){words[words.length-1]=attached[1];question=true;}
 let wh='',whoSubject=false;
 const qwords=[['nə vaxt','when'],['haradan','where'],['harada','where'],['hara','where'],['niyə','why'],['necə','how'],['kimi','whom'],['kim','who'],['nə','what']];
 for(const [a,e] of qwords){
  const bits=a.split(' ');let idx=words.findIndex((w,i)=>lower(words.slice(i,i+bits.length).join(' '),AZ)===a);
  if(idx!==-1){wh=e;words.splice(idx,bits.length);question=true;whoSubject=e==='who';break;}
 }
 let finite=null,taken=0;
 const explicit=azPeople.indexOf(lower(words[0]||'',AZ));
 for(let n=Math.min(4,words.length);n>0;n--){
  const candidates=readVerbs(words.slice(-n).join(' '));
  const order=[...candidates.filter(f=>f.tense!=='imperative'),...candidates.filter(f=>f.tense==='imperative')];
  finite=order.find(f=>f.tense!=='conditional'&&(explicit<0||f.person===explicit||(explicit===5&&f.person===2)));
  if(finite){taken=n;break;}
 }
 if(!finite)return gerund?null:azCopula(words,adjuncts,question,wh);
 let input=words.slice(0,-taken),infinitive=null,innerNegative=false;
 if(finite.row[0]==='öyrənmək'&&input.length){
  for(let width=Math.min(4,input.length);width>0&&!infinitive;width--){
   const form=lower(input.slice(-width).join(' '),AZ);
   if(!/(?:mağı|məyi)$/u.test(form))continue;
   const lemma=form.replace(/mağı$/u,'maq').replace(/məyi$/u,'mək');
   for(const neg of [false,true]){
    const row=fromAz(neg?lemma.replace(/m[əa](m(?:aq|ək))$/u,'$1'):lemma,'v');
    if(!row||verbs.make(profile(row),'inf_accusative',0,neg)!==form)continue;
    infinitive=row;innerNegative=neg;
    input=input.slice(0,-width);break;
   }
  }
 }
 if(finite.row[0]==='istəmək'&&input.length){
  for(let n=Math.min(3,input.length);n>0;n--){
   infinitive=fromAz(input.slice(-n).join(' '),'v');
   if(infinitive){input=input.slice(0,-n);break;}
  }
 }
 let args=unpackAz(input);
 // A word before the verb that names no participant describes the action:
 // “əməlli-başlı işlədik” (we worked properly), “əməlli fərq atmışıq” (we have
 // pulled well ahead). Only an adverb, or an adjective of degree, qualifies.
 if(!args){
  const before=input.slice();
  while(before.length){
   const manner=mannerOf(before.at(-1));
   if(!manner)break;
   before.pop();
   const meaning=firstMeaning(finite.row),phrasal=/^(\S+) (ahead|up|down|out|off|away|back|over|behind|apart)$/u.exec(meaning);
   const state=/^(get|become|feel) (\S+)$/u.exec(meaning);
   if(phrasal&&/^(?:well|far|way)$/u.test(manner))finite={...finite,row:[finite.row[0],'v',phrasal[1]+' '+manner+' '+phrasal[2]]};
   else if(state&&/^(?:really|completely|seriously|very)$/u.test(manner))finite={...finite,row:[finite.row[0],'v',state[1]+' '+manner+' '+state[2]]};
   else adjuncts.push({en:manner,az:'',initial:false});
  }
  if(before.length<input.length){input=before;args=input.length?unpackAz(input):[];}
 }
 if(!args)return null;
 const groups=args.slice(),components={object:[],other:[]};
 if(finite.row[0]==='almaq'&&groups.some(g=>['letter','message','reply','news','email','answer'].includes(g.lemma))){
  finite={...finite,row:[finite.row[0],'v','receive']};
 }
 if(finite.row[0]==='etmək'&&groups.some(g=>g.lemma==='mistake')){
  finite={...finite,row:[finite.row[0],'v','make']};
 }

 const tv=finite.row[0]==='baxmaq'&&groups.some(n=>n.lemma==='television set'&&n.kase==='dat');
 if(tv)finite={...finite,row:['baxmaq','v','watch']};
 let subject=enPeople[finite.person];
 let idx=groups.findIndex(g=>g.kase==='nom'&&g.pronominal&&(g.person===finite.person||(g.person===5&&finite.person===2)));
 if(idx<0&&!whoSubject&&(finite.person===2||finite.person===5)){
  idx=groups.findIndex((g,i)=>g.kase==='nom' && (g.name||g.pronominal||i<groups.length-1||!bareObjectVerbs.has(finite.row[0])));
 }
 if(idx>=0){const g=groups.splice(idx,1)[0];subject=nounText(g,'subject');if(g.plural)finite={...finite,person:5};}
 if(whoSubject)subject='who';
 for(const np of groups){
  let s=nounText(np,'object');
  const k=np.kase;
  if(languageVerbs.has(finite.row[0])&&np.lemma==='tongue')s=s.replace(/\btongue(s?)$/u,'language$1');
  if(tv&&np.lemma==='television set'&&k==='dat')s='TV';
  if(np.en==='that'&&k==='dat'&&['kömək etmək','zəng etmək'].includes(finite.row[0]))s='them';
  if(k==='gen')return null;
  const gov=governed[(infinitive||finite.row)[0]];
  if(k==='nom'||k==='acc'||k===gov){components.object.push(s);continue;}
  if(!prepByCase[k])return null;
  let prep=prepByCase[k];
  if(k==='dat'&&finite.row[0]==='atmaq'&&np.lemma==='eggplant patch')prep='into';
  if(k==='loc'&&['work','school','home','station','bus stop'].includes(s.replace(/^the /u,'')))prep='at';
  if(k==='loc'&&['table','desk','shelf','wall','floor'].includes(np.lemma))prep='on';
  if(k==='dat'&&s==='home')prep='';
  components.other.push([prep,s].filter(Boolean).join(' '));
 }
 const direction=adjuncts.findIndex(a=>a.en===offTargetDirection[0]);
 if(direction!==-1){
  components.other.push(adjuncts.splice(direction,1)[0].en);
  if(finite.row[0]==='atmaq'&&!components.object.length)components.object.push('it');
 }
 if(infinitive)components.object.unshift((innerNegative?'not to ':'to ')+firstMeaning(infinitive));
 return renderEnVerb(subject,finite,question,wh,components,adjuncts,gerund);
}
function azCopula(words,adv,question,wh){
 const input=words.slice(),first=lower(input[0]||'',AZ);
 let person=azPeople.indexOf(first),sub=person>=0?enPeople[person]:null;
 if(sub)input.shift();
 if(!input.length)return null;
 let negative=false,past=false;
 const last=lower(input.at(-1),AZ),cop=['deyiləm','deyilsən','deyil','deyilik','deyilsiniz','deyillər'].indexOf(last);
 if(cop>=0){negative=true;person=person<0?cop:person;input.pop();}
 const was=['idim','idin','idi','idik','idiniz','idilər'].indexOf(last);
 if(was>=0){past=true;person=person<0?was:person;input.pop();}
 let pred='',readPerson=person;
 if(input.length){
  const raw=lower(input.at(-1),AZ);
  for(let i=raw.length;i>0&&!pred;i--){
   const stem=raw.slice(0,i),adj=fromAz(stem,'j');
   const np=readNouns(stem).find(f=>f.kase==='loc'&&!f.owner);
   if(!adj&&!np)continue;
   for(let p=0;p<6;p++){
    if(person>=0&&person!==p||person<0&&p===5)continue;
    const suffix=predicateSuffix(stem,p);
    if((cop>=0||was>=0)?raw!==stem:(raw!==stem+suffix&&!(p===2&&raw===stem+'d'+verbs.harmony(stem).I+'r')))continue;
    if(person<0&&raw===stem&&input.length===1&&!sub&&cop<0&&was<0)continue;
    readPerson=p;
    const place=np&&firstMeaning(np.row);
    pred=adj?firstMeaning(adj):place==='here'||place==='there'?place:place==='traffic jam'?'stuck in traffic':place==='house'?'at home':place==='work'||place==='school'?'at '+place:'in the '+place;
    break;
   }
  }
 }
 if(!pred)return null;
 input.pop();
 if(input.length){
  const np=azNP(input);if(!np||np.kase!=='nom'||sub)return null;
  sub=nounText(np,'subject');readPerson=np.person;
 }
 sub=sub||enPeople[readPerson];
 const he=readPerson===2&&sub!=='they',be=past?(sub==='I'||he?'was':'were'):sub==='I'?'am':he?'is':'are';
 return [wh, ...(question?[be,sub]:[sub,be]),negative?'not':'',...adv.filter(a=>frequency.has(a.en)).map(a=>a.en),pred,...adv.filter(a=>!frequency.has(a.en)).map(a=>a.en)].filter(Boolean).join(' ')+(question?'?':'');
}
const unfold={
 en:{'i think that':'düşünürəm ki,','i think':'düşünürəm ki,','as far as i know':'bildiyimə görə,','of course':'əlbəttə,','by the way':'yeri gəlmişkən,','to be honest':'düzünü desəm,','in short':'bir sözlə,'},
 az:{'məncə':'I think','mən düşünürəm ki':'I think','düşünürəm ki':'I think','bildiyimə görə':'as far as I know,','əlbəttə':'of course,','bir sözlə':'in short,','yeri gəlmişkən':'by the way,','yəqin ki':'probably','əslində':'actually,','yaxşı':'okay,'}
};
// Additional combinations outside the reviewed phrase pairs. Accept only
// an active predicate and a complete method with the same subject. Each
// clause supplies its own arguments and each can independently be negative.
function methodClause(body,lang,question){
 if(lang===EN){
  if(!/\bby (?:not )?\w+ing\b/iu.test(body))return null;
  const front=/^by ([^,]+),\s+([^,]+)$/iu.exec(body);
  const tail=!front&&/^([^,]+?) by ([^,]+)$/iu.exec(body);
  if(!front&&!tail)return null;
  const main=front?front[2]:tail[1],how=front?front[1]:tail[2];
  if(!/^(?:(?:can|could|do|does|did|will) )?(?:i|you|we|he|she|they) /iu.test(main))return null;
  if(/\b(?:am|is|are|was|were|been|standing|stood|sat) /iu.test(main+' '))return null;
  const tokens=tokenize(how);
  if(!tokens?.length)return null;
  const negative=lower(tokens[0],EN)==='not';
  if(negative)tokens.shift();
  const {rest,adjuncts}=detachAdverbs(tokens,EN);
  const action=enVerbAt(rest,0,['ing']);
  if(!action||adjuncts.some(a=>a.conjoined))return null;
  const args=enComplements(rest.slice(action.length),action.row);
  if(!args)return null;
  const sentence=englishClause(main,question);
  if(!sentence)return null;
  const [subject,...predicate]=sentence.split(' ');
  if(!azPeople.includes(lower(subject,AZ))||!predicate.length)return null;
  const method=verbs.make(profile(action.row),'by_doing',0,negative);
  // The possessive ending already marks the owner when it matches
  // the subject. Keep a distinct possessor explicit.
  const p=azPeople.indexOf(lower(subject,AZ));
  const parts=[...adjuncts.map(a=>a.az),...args,method,...predicate].join(' ').split(' ');
  const content=parts.filter((w,i)=>![0,1,3,4].includes(p)||w!==azOwners[p+1]||
   !parts[i+1]||!readNouns(parts[i+1]).some(n=>n.owner===p+1));
  return [subject,...content].join(' ');
 }
 if(!/(?:maqla|məklə) /iu.test(body))return null;
 const m=/^(.+?m(?:aqla|əklə)) (.+)$/iu.exec(body);
 if(!m||/^(?:yanaşı|bərabər|bağlı|kifayət|məşğul|deyil)(?: |$)/iu.test(m[2]))return null;
 const lead=tokenize(m[1]),matrix=finiteTail(m[2]);
 if(!lead||!matrix||['imperative','conditional'].includes(matrix.f.tense))return null;
 const person=azPeople.indexOf(lower(lead[0],AZ));
 if(person!==-1&&person!==matrix.f.person)return null;
 if(person!==-1)lead.shift();
 if(!lead.length||sharedSubject(m[2].split(' ')[0]))return null;
 for(let size=Math.min(4,lead.length);size;size--){
  const form=lower(lead.slice(-size).join(' '),AZ),inf=form.slice(0,-2);
  const row=fromAz(inf,'v')||fromAz(inf.replace(/m[əa](m(?:aq|ək))$/u,'$1'),'v');
  if(!row)continue;
  const negative=row[0]!==inf,p=profile(row);
  if(verbs.make(p,'by_doing',0,negative)!==form)continue;
  // Nominal yemək ('meal') plus ilə, for instance, is ambiguous on its own.
  if(!negative&&fromAz(inf,'n')&&size===lead.length)return null;
  const objects=lead.slice(0,-size);
  const {rest}=detachAdverbs(objects,AZ);
  const args=rest.length?unpackAz(rest):[];
  if(!args||args.some(g=>g.kase==='nom'&&(g.name||g.pronominal||!bareObjectVerbs.has(row[0]))))return null;
  // Gerunds have no overt subject here. Use first-person agreement for
  // the parser so it cannot silently consume a noun as a third-person actor.
  const method=azClause([...objects,verbs.make(p,'present',0,negative)].join(' '),false,true);
  if(!method)return null;
  const sentence=azClause(m[2],question);
  if(!sentence||sentence.endsWith('?')&&!question)return null;
  return sentence.replace(/\?$/u,'')+' by '+method+(question?'?':'');
 }
 return null;
}
// Only promote a whole, parsed action to the phone's first choice. A
// sentence containing "by" or a noun ending in -la alone is insufficient.
export function actionTranslation(text,lang){
 const end=text.match(/[.?!…]+$/u)?.[0]||'',body=text.slice(0,text.length-end.length);
 if(!body||/[.?!…;:\r\n]/u.test(body))return null;
 const question=end.includes('?');
 let parsed=methodClause(body,lang,question);
 if(!parsed){
  if(lang===EN){
   if(!/\blearn(?:s|t|ed|ing)? (?:how )?(?:not )?to \w/iu.test(body))return null;
   parsed=englishClause(body,question);
  }else{
   if(!/(?:mağı|məyi) öyrən\p{L}*$/iu.test(body))return null;
   parsed=azClause(body,question);
   if(!parsed||!/\blearn(?:s|t|ed|ing)? (?:not )?to /iu.test(parsed))return null;
  }
 }
 if(!parsed)return null;
 return initial(parsed,lang===EN?AZ:EN).replace(/[.?!…]+$/u,'')+end;
}
export function transfer(body,lang,question=false){
 // -maqla yanaşı means 'in addition to'. Do not reinterpret yanaşı
 // as an adjective modifying the following noun.
 if(lang===AZ&&/(?:maqla|məklə) (?:yanaşı|bərabər)(?: |$)/iu.test(body))return null;
 const parsed=methodClause(body,lang,question)||(lang===EN?englishClause(body,question):azClause(body,question));
 return parsed?initial(parsed,lang===EN?AZ:EN):null;
}
export function singleMeaning(text,lang){
 const en=lang===EN;
 if(en){
  const x=fromEnglish(text,'n')||fromEnglish(text,'j')||fromEnglish(text,'v')||fromEnglish(text,'a');
  if(x?.form==='plural')return nounForm(x.row,0,'plural','nom');
  return x?.form==='base'?x.row[0]:null;
 }
 const noun=fromAz(text,'n'),adjective=fromAz(text,'j'),verb=fromAz(text,'v'),adverb=fromAz(text,'a');
 if(noun||adjective||verb||adverb)return (noun||adjective?'':verb?'to ':'')+firstMeaning(noun||adjective||verb||adverb);
 const np=azNP([text]);if(!np||np.name)return null;
 return [prepByCase[np.kase],nounText(np,'object')].filter(Boolean).join(' ');
}
export {unfold};

const timingIds={when:'when',while:'while','as soon as':'as_soon_as',until:'until',if:'conditional',as:'as'};
function dependentEnglish(event,relation){
 const sentence=englishClause(event,false);
 if(!sentence)return null;
 const words=sentence.split(' ');
 for(let n=Math.min(4,words.length);n>0;n--){
  const f=readVerbs(words.slice(-n).join(' ')).find(f=>['present','past','future','aorist'].includes(f.tense));
  if(!f)continue;
  let prefix=words.slice(0,-n);
  return [...prefix,verbs.make(profile(f.row),timingIds[relation],f.person,f.negative)].join(' ');
 }
 return null;
}
function azSubjectPerson(words){
 for(const w of words){
  const p=azPeople.indexOf(lower(w,AZ));if(p>=0)return p;
  const readings=readNouns(w);
  const noun=readings.find(f=>f.kase==='nom'&&(!f.owner||!readings.some(g=>!g.owner&&g.kase!=='nom')));
  if(noun)return noun.number==='plural'?5:2;
  if(cap(w)&&properAz(w)&&!fromAz(w,'j'))return 2;
 }
 return null;
}

function postposedTime(body){
 const words=body.split(/\s+/u);
 // A final count such as bir neçə dəfə still modifies the main action.
 let edge=words.length;
 for(let index=Math.max(1,words.length-5);index<words.length-1;index++){
  const end=lower(words.slice(index).join(' '),AZ);
  if(end==='bir neçə dəfə'||azRepetition(words,index)?.[1]===end){edge=index;break;}
 }
 for(let split=1;split<edge;split++){
  const head=words.slice(0,split).join(' ').replace(/,$/u,'');
  const main=finiteTail(head);
  if(!main||['imperative','conditional'].includes(main.f.tense))continue;
  const event=words.slice(split,edge);
  for(let size=Math.min(4,event.length);size>0;size--){
   const form=readDependent(event.slice(-size).join(' ')).find(f=>f.relation==='when'||f.relation==='while');
   if(!form)continue;
   const argumentsBeforeVerb=event.slice(0,-size);
   const groups=unpackAz(detachAdverbs(argumentsBeforeVerb,AZ).rest);
   const first=groups?.[0];
   const namedActor=groups?.find(g=>g.kase==='nom'&&(g.name||g.pronominal));
   const nominalActor=first?.kase==='nom'&&(groups.length>1||!bareObjectVerbs.has(form.row[0]))?first:null;
   const actor=namedActor||nominalActor;
   const person=actor?.person??main.f.person;
   const tense=main.f.tense.startsWith('past')?'past':'present';
   const verb=verbs.make(profile(form.row),tense,person,form.negative);
   const eventText=azClause([...argumentsBeforeVerb,verb].join(' '),false,!actor&&form.relation==='while');
   if(!eventText)continue;
   return {main:[head,...words.slice(edge)].join(' '),render:answer=>{
    const ending=answer.match(/[.!?…]+$/u)?.[0]||'';
    return answer.slice(0,answer.length-ending.length)+' '+form.relation+' '+eventText+ending;
   }};
  }
 }
 return null;
}

export function timeComposition(body,lang){
 if(lang===EN){
  const lead=/^(as soon as|when|while|until|if|as) (.+?),\s*(.+)$/iu.exec(body);
  const tail=!lead&&/^(.+?) (as soon as|when|while|until|if) (.+)$/iu.exec(body);
  if(!lead&&!tail)return null;
  const relation=(lead?lead[1]:tail[2]).toLowerCase();
  const event=lead?lead[2]:tail[3],main=lead?lead[3]:tail[1];
  const az=dependentEnglish(event,relation);
  return az?{main,render:t=>{
   let rest=t;
   const who=/^(Mən|Sən|Biz|Siz|O|Onlar) /iu.exec(az);
   if(who&&lower(rest,AZ).startsWith(lower(who[0],AZ)))rest=rest.slice(who[0].length);
   if(!/^Müqəddəs (?:Ruh|Yazı)/u.test(rest))rest=rest.replace(/^([\p{L}-]+)/u,w=>{
    const k=lower(w,AZ);
    return azPeople.includes(k)||fromAz(k)||readNouns(k).length||readVerbs(k).length||['zəhmət','bir','yavaş-yavaş'].includes(k)?k:w;
   });
   return initial(az,AZ)+(relation==='if'?', ':' ')+rest;
  }}:null;
 }
 if(!/(?:[aə]nd[aə]|[aə]rkən|d[ıiuü][qk]c[aə]|s[aə](?:m|n|[qk]|n[ıi]z|l[aə]r)?|[aə]n kimi|[aə]n[aə] qədər)(?=[,\s]|$)/iu.test(body))return null;
 const cleaned=body.replace(/^əgər\s+/iu,'');
 const m=/^(.+?)(?:,\s*|\s+)([^,]+)$/u;
 if(!m.test(cleaned))return null;
 const tokens=cleaned.split(/\s+/u);
 for(let split=1;split<tokens.length;split++){
  const prefix=tokens.slice(0,split).join(' ').replace(/,$/u,'');
  const left=prefix.split(' '),right=tokens.slice(split);
  for(let n=Math.min(4,left.length);n>0;n--){
   const f=readDependent(left.slice(-n).join(' '))[0];if(!f)continue;
   const actor=left.slice(0,-n);
   const main=right.join(' '),mainVerb=finiteTail(main)?.f;
   const matrixPronoun=azPeople.indexOf(lower(right[0]||'',AZ));
   const person=f.person??azSubjectPerson(actor)??(matrixPronoun>=0?matrixPronoun:mainVerb?.person)??2;
   const tense=(f.relation==='when'||f.relation==='while')&&mainVerb?.tense.startsWith('past')?'past':'present';
   const verb=verbs.make(profile(f.row),tense,person,f.negative);
   const event=azClause([...actor,verb].join(' '),false);
   if(event)return {main,render:t=>initial(f.relation,EN)+' '+event+', '+t.replace(/^(You|We|They|He|She|It|The|My|Please|Call|Send|Give|Wait|Come|Go|Read|Open|Close|Take|Bring|Let|Do|Write)\b/u,w=>lower(w,EN))};
  }
 }
 return postposedTime(cleaned);
}

export function nounPhrase(text,lang){
 const words=tokenize(text);if(!words||words.length<2||words.length>10)return null;
 if(lang===EN){
  const w=lower(words[0],EN);
  if(own(places,w)){const pieces=enComplements(words,null);return pieces?.join(' ')||null;}
  const np=enNP(words);
  return np&&!words.every(cap)?np.text:null;
 }
 const np=azNP(words);if(!np||np.name)return null;
 return [prepByCase[np.kase],nounText(np,'object')].filter(Boolean).join(' ');
}

// Salvage independently readable groups when the enclosing syntax is unknown.
// Every intervening character stays aligned to the source. A collection of glosses
// can never promote an unsupported sentence to a complete reading.
export function partialGroups(text,lang){
 const words=Array.from(text.matchAll(token));
 if(words.length<4)return null;
 const pieces=[];
 let cursor=0;
 for(let i=0;i<words.length;){
  let hit=null,last=i;
  for(let j=Math.min(i+10,words.length);j>=i+2;j--){
   const a=words[i].index,b=words[j-1].index+words[j-1][0].length;
   const source=text.slice(a,b);
   if(/[,;.!?()]/u.test(source))continue;
   const finite=(lang===AZ||/^(?:I|we|you|they|he|she|it|the|my|our|these|those|their|this|that|who|where|when|which|can|could|did|will|is|are)\s/iu.test(source))&&transfer(source,lang,false);
   const phrase=finite||((j-i>=3||/^(?:the|this|that|their|with|from|for|without|my|our|your|bu|onun|mənim|sizin|bizim)\s/iu.test(source))&&nounPhrase(source,lang));
   if(!phrase)continue;
   hit={a,b,text:phrase};last=j;break;
  }
  if(!hit){i++;continue;}
  if(hit.a>cursor)pieces.push({source:text.slice(cursor,hit.a)});
  pieces.push({source:text.slice(hit.a,hit.b),text:hit.text});
  cursor=hit.b;i=last;
 }
 if(cursor<text.length)pieces.push({source:text.slice(cursor)});
 if(!pieces.some(p=>p.text)||!pieces.some(p=>!p.text&&/[\p{L}\p{N}]/u.test(p.source)))return null;
 return pieces;
}

const reporting=new Set(['demək','söyləmək','düşünmək','bilmək','bildirmək','görmək','anlamaq','eşitmək','ümid etmək','xatırlamaq','inanmaq','soruşmaq','göstərmək','yazmaq','oxumaq','izah etmək','öyrənmək']);
function finiteTail(s){
 const words=s.trim().split(/\s+/u);
 for(let n=Math.min(4,words.length);n>0;n--){
  const forms=readVerbs(words.slice(-n).join(' '));
  const f=forms.find(f=>!['imperative','conditional'].includes(f.tense))||forms[0];
  if(f)return {f,before:words.slice(0,-n),tail:words.slice(-n).join(' ')};
 }
 return null;
}
function ordinaryInitial(s,lang){
 if(lang==='en')return s.replace(/^([\p{L}]+)/u,w=>/^(The|My|He|She|They|We|You|It|Our|This|That)$/u.test(w)||fromEnglish(w,'n')&&!personalNames.has(lower(w,AZ))?lower(w,EN):w);
 return s.replace(/^([\p{L}-]+)/u,w=>azPeople.includes(lower(w,AZ))||fromAz(w)||readNouns(w).length?w.toLocaleLowerCase('az'):w);
}

function ownedMistakes(body){
 const change=body.replace(/(^|[ \t])(?:(mənim|sənin|onun|bizim|sizin|onların)[ \t]+)?(səhv\p{L}+)[ \t]+(ol\p{L}+)(?=[ \t]|$)/giu,
  (original,boundary,owner,object,predicate)=>{
   const person=owner?azOwners.indexOf(lower(owner,AZ)):0;
   const noun=readNouns(object).find(n=>n.row[0]==='səhv'&&n.kase==='nom'&&n.owner>0&&(!person||person===n.owner));
   const finite=readVerbs(predicate).find(f=>f.row[0]==='olmaq'&&[2,5].includes(f.person)&&['present','past','past_continuous','perfect','future','aorist'].includes(f.tense));
   if(!noun||!finite)return original;
   const verb=verbs.make(profile(fromAz('etmək','v')),finite.tense,noun.owner-1,finite.negative);
   return boundary+azPeople[noun.owner-1]+' '+(noun.number==='plural'?'səhvlər':'səhv')+' '+verb;
  });
 if(change===body)return null;
 const colloquial={make:'mess up',makes:'messes up',made:'messed up',making:'messing up'};
 return {main:change,render:answer=>answer.replace(/\b(make|makes|made|making) mistakes(?= a few times\b)/u,(_,verb)=>colloquial[verb])};
}

const learningByDoing=new Set(['öyrənmək','öyrəşmək','mənimsəmək','təkmilləşmək','inkişaf etmək','yadda saxlamaq']);
const sharedSubject=word=>azPeople.includes(lower(word,AZ))||cap(word)&&personalNames.has(lower(word,AZ));
function repeatedConverb(body){
 const match=/(^|\s)(\p{L}+[aə])(?:[-‐‑]|[ \t]+)\2(?=\s|$)/iu.exec(body);
 if(!match)return null;
 const lead=body.slice(0,match.index).trim().split(/\s+/u).filter(Boolean);
 const rest=body.slice(match.index+match[0].length).trim();
 const matrix=finiteTail(rest);
 if(!matrix||/[.;:?!]/u.test(rest))return null;
 const subject=sharedSubject(lead[0]||'')?lead.shift():null;
 const matrixLead=rest.split(/\s+/u)[0];
 const matrixSubject=sharedSubject(matrixLead)?matrixLead:null;
 const sameActor=!(subject&&matrixSubject&&lower(subject,AZ)!==lower(matrixSubject,AZ));
 let form,used=0;
 for(let width=Math.min(3,lead.length);width>=0;width--){
  const stem=[...lead.slice(lead.length-width),match[2]].join(' ');
  form=readShortConverb(stem);
  if(form){used=width;break;}
 }
 if(!form)return null;
 const actor=sameActor?matrix.f.person:azSubjectPerson([subject]);
 const tense=matrix.f.tense.startsWith('past')?'past_continuous':'present';
 const verb=verbs.make(profile(form.row),sameActor?'present':tense,actor,form.negative);
 const action=azClause([sameActor?null:subject,...lead.slice(0,lead.length-used),verb].filter(Boolean).join(' '),false,sameActor);
 if(!action)return null;
 const relation=sameActor&&learningByDoing.has(matrix.f.row[0])?'by':'while';
 const main=subject&&!matrixSubject?subject+' '+rest:rest;
 return {main,render:answer=>answer.replace(/[.!?…]+$/u,'')+' '+relation+' '+action};
}

function acceptablePlan(body,question){
 const match=/^(?:(.+?)\s+)?(?:ok(?:ay|ey)?|uyğun|münasib|məqbul) (ol\p{L}+)$/iu.exec(body);
 if(!match)return null;
 const finite=readVerbs(match[2]).find(f=>f.row[0]==='olmaq'&&f.person===2);
 if(!finite||!['aorist','future','past','present'].includes(finite.tense))return null;
 const nouns=match[1]?unpackAz(match[1].split(/\s+/u)):[],args=nouns&&nouns.filter(n=>n.kase==='dat');
 const subjects=nouns&&nouns.filter(n=>n.kase==='nom'&&!n.name);
 if(!nouns||args.length>1||subjects.length>1||args.length+subjects.length!==nouns.length)return null;
 const subject=subjects.length?nounText(subjects[0],'subject'):'it';
 const recipient=args[0],person=recipient&&(recipient.lemma==='everyone'?'everyone':nounText(recipient,'object'));
 const row=[finite.row[0],'v',person?'work':'be okay'];
 const reading=renderEnVerb(subject,{...finite,row,person:subjects[0]?.person??2},question,'',
  {object:[],other:person?['for '+person]:[]},[]);
 return reading&&initial(finite.tense==='aorist'?reading.replace(/\bwill\b/u,'would'):reading,EN);
}

const questionsWithinClauses=new Set(['bilmək','soruşmaq','dəqiqləşdirmək','yoxlamaq','öyrənmək']);
function whetherInChat(body,question){
 const match=/^(.+?)\s+(?:(?:və )?ya|yaxud) yox$/iu.exec(body);
 if(!match)return null;
 const words=match[1].split(/\s+/u);
 for(let end=1;end<=Math.min(4,words.length-1);end++){
  const lead=words.slice(0,end).join(' ').replace(/,$/u,'');
  const matrix=finiteTail(lead);
  if(!matrix||!questionsWithinClauses.has(matrix.f.row[0])||!matrix.before.every(sharedSubject))continue;
  const {f,before}=matrix;
  const stativePast=f.tense==='past_continuous'&&english.principal(firstMeaning(f.row))?.stative;
  const reportingClause=stativePast?[...before,verbs.make(profile(f.row),'past',f.person,f.negative)].join(' '):lead;
  const translated=azClause(reportingClause,question);
  if(!translated)continue;
  const main=words.slice(end).join(' '),prefix=initial(translated,EN)
   .replace(/\?$/u,'').replace(/\bdo not know\b/u,"don't know").replace(/\bdoes not know\b/u,"doesn't know").replace(/\bdid not know\b/u,"didn't know");
  return {main,render:answer=>prefix+' whether '+ordinaryInitial(answer,EN)};
 }
 const direct=question&&azClause(match[1],true);
 if(direct)return {answer:initial(direct.replace(/\?$/u,'')+' or not?',EN)};
 return null;
}

const activityNames={
 məşq:['practice session','practice'],qızınma:['warm-up','warm up'],fasilə:['break','take a break'],
 istirahət:['break','rest'],oyun:['game','play'],görüş:['meeting','meet'],söhbət:['chat','chat'],
 dərs:['lesson','study'],təlim:['training session','train']
};
const quantityWords=new Map(Array.from({length:100},(_,n)=>[globalThis.SozTimeLanguage.numberWords(n),String(n)]));
function activityDuration(text){
 const match=/^(.+?) (saat|dəqiqə|dəq\.?|gün)(?:l[ıi][qk])? (\p{L}+)$/iu.exec(lower(text,AZ).trim());
 if(!match||!own(activityNames,match[3]))return null;
 const amounts=match[1].split(/\s*[-–—]\s*/u).map(amount=>/^\d+$/u.test(amount)?amount:quantityWords.get(amount));
 if(amounts.length>2||amounts.some(amount=>amount===undefined))return null;
 const amount=amounts.join('–'),unit=match[2]==='saat'?'hour':match[2]==='gün'?'day':'minute';
 const [event,action]=activityNames[match[3]];
 const determiner=/^(?:8|11|18|8[0-9]|8[0-9]{2})$/u.test(amounts[0])?'an':'a';
 return {noun:determiner+' '+amount+'-'+unit+' '+event,
  duration:amount+' '+unit+(amount==='1'?'':'s'),action};
}

const plannedTimes=new Map([
 ['bu səhər','this morning'],['bu axşam','this evening'],['sabah səhər','tomorrow morning'],['sabah axşam','tomorrow evening'],
 ['sabah','tomorrow'],['bu gün','today'],['birigün','the day after tomorrow'],
 ...days.flatMap(([en,az])=>[['on '+initial(en,EN),az+' günü'],...Object.entries({səhər:'morning',axşam:'evening',günorta:'afternoon'})
  .flatMap(([period,label])=>[az+' '+period,az+' günü '+period].map(date=>['on '+initial(en,EN)+' '+label,date]))]
  .map(([english,date])=>[date,english]))
]);
const longestTimesFirst=[...plannedTimes].sort((a,b)=>b[0].length-a[0].length);
function recurringThought(body){
 const match=/^(?:(niyəsə) )?(?:(mənim|sənin|onun|bizim|sizin|onların) )?(ağl\p{L}+) (.+?) (fırlanır(?:dı)?)(?: (niyəsə))?$/iu.exec(body);
 if(!match)return null;
 const owner=match[2]?azOwners.indexOf(lower(match[2],AZ)):0;
 const candidates=readNouns(match[3]).filter(n=>n.row[0]==='ağıl'&&n.owner&&n.kase==='loc'&&(!owner||n.owner===owner));
 const possessor=candidates.find(n=>n.owner===3)||candidates[0];
 if(!possessor)return null;
 const content=lower(match[4],AZ);
 const time=longestTimesFirst.find(([date])=>content.startsWith(date+' '));
 const description=time?match[4].slice(time[0].length+1):match[4];
 const planned=activityDuration(description);
 const candidate=!planned&&azNP(description.split(/\s+/u));
 if(!planned&&(!candidate||candidate.kase!=='nom'||candidate.name))return null;
 const subject=enPeople[possessor.owner-1];
 const keeps=lower(match[5],AZ).endsWith('dı')?'kept':'keep';
 const reason=match[1]||match[6]?'For some reason, ':'';
 return initial(reason+subject+' '+keeps+' thinking about '+(planned?.noun||nounText(candidate,'object'))+(time?' '+time[1]:''),EN);
}

const gameManner={vəhşicəsinə:'play hard',sadəcə:'just play',rahat:'play casually'};
function allocateTime(body){
 const hedge=/^(.+?) kimi (düşün\p{L}+)$/iu.exec(body);
 const match=/^(.+?)(?:,\s*| )qalan(?:ı| vaxtı| vaxtda) (.+)$/iu.exec(hedge?hedge[1]:body);
 if(!match)return null;
 const first=activityDuration(match[1]);
 if(!first)return null;
 const remainder=lower(match[2],AZ);
 const game=/^(?:(vəhşicəsinə|sadəcə|rahat) )?(?:oyun|matç) (?:gedər|gedəcək)$/u.exec(remainder);
 const verb=!game&&readVerbs(remainder).find(f=>!f.negative&&['future','aorist'].includes(f.tense));
 if(!game&&!verb)return null;
 const next=game?(gameManner[game[1]]||'play'):firstMeaning(verb.row);
 const participants=verb?enPeople[verb.person]:'we';
 let lead=initial(participants,EN)+' will ';
 if(hedge){
  const thinking=readVerbs(hedge[2]).find(f=>f.row[0]==='düşünmək'&&!f.negative&&['present','past'].includes(f.tense));
  if(!thinking)return null;
  const speaker=enPeople[thinking.person],verbal=thinking.tense==='past'?'thought':'think';
  lead=initial(speaker,EN)+' '+verbal+' '+participants+' could ';
 }
 return lead+first.action+' for '+first.duration+' and '+next+' for the rest of the time';
}

export function conversationalGrammar(body,question=false){
 const frame=ownedMistakes(body)||repeatedConverb(body)||whetherInChat(body,question);
 if(frame)return frame;
 const answer=acceptablePlan(body,question)||(!question&&(recurringThought(body)||allocateTime(body)));
 return answer?{answer}:null;
}

export function reportingFrame(body,lang){
 const marker=lang===EN?/\s+that\s+/iu:/\s+ki,?\s+/iu;
 const m=marker.exec(body);
 if(m){
  const left=body.slice(0,m.index),main=body.slice(m.index+m[0].length);
  const translated=transfer(left,lang);
  const f=finiteTail(lang===EN?translated||'':left);
  if(translated&&f&&reporting.has(f.f.row[0]))return {main,render:t=>translated+(lang===EN?' ki, ':' that ')+ordinaryInitial(t,lang===EN?AZ:EN)};
 }
 if(lang===AZ){
  if(!/(?:d[ıiuü]|[aə]c[aə])[\p{L}-]*[ıiuü]\s/iu.test(body))return null;
  const matrix=finiteTail(body);if(!matrix||!reporting.has(matrix.f.row[0]))return null;
  const args=matrix.before.slice(),token=args.pop();
  if(!token)return null;
  let subject='';
  if(azPeople.includes(lower(args[0]||'',AZ)))subject=args.shift();
  const owner=azOwners.indexOf(lower(args[0]||'',AZ));
  if(owner>0)args.shift();
  const wh=Object.entries({harada:'where',hara:'where',niyə:'why',necə:'how','nə vaxt':'when'}).find(([az])=>lower(args.join(' '),AZ).startsWith(az));
  if(wh)args.splice(0,wh[0].split(' ').length);
  const options=readEmbedded(token).filter(f=>owner<=0||f.person===owner-1);
  if(!options.length||new Set(options.map(f=>f.person)).size!==1)return null;
  const e=options[0];
  const predicate=verbs.make(profile(e.row),e.tense,e.person,e.negative);
  const sub=azClause([...args,predicate].join(' '),false);
  const main=azClause([subject,matrix.tail].filter(Boolean).join(' '),false);
  if(!sub||!main)return null;
  return {answer:initial(main,EN)+' '+(e.whether?'whether':wh?wh[1]:'that')+' '+ordinaryInitial(sub,EN)};
 }
 const embedded=/^(.+?)\s+(where|when|how|why|whether|if)\s+(.+)$/iu.exec(body);
 if(!embedded)return null;
 const left=englishClause(embedded[1],false),sub=englishClause(embedded[3],false);
 const matrix=left&&finiteTail(left),event=sub&&finiteTail(sub);
 if(!matrix||!event||!reporting.has(matrix.f.row[0]))return null;
 const {f,before}=event,wh=lower(embedded[2],EN),whether=wh==='whether'||wh==='if';
 const person=f.person,azSubject=azPeople.indexOf(lower(before[0]||'',AZ));
 if(azSubject<0||!['present','past','future','present_continuous','aorist'].includes(f.tense))return null;
 const p=profile(f.row),id=f.tense==='future'?'possessive_future':'possessive_past';
 const owned=verbs.make(p,id,person,whether||f.negative);
 const embeddedVerb=(whether?verbs.make(p,'converb_ip',person,false)+'-':'')+nounForm([owned,'n',''],0,'singular','acc');
 const answer=[...matrix.before,azOwners[azSubject+1],whether?'':whEn[wh],...before.slice(1),embeddedVerb,matrix.tail].filter(Boolean).join(' ');
 return {answer:initial(answer,AZ)};
}
export function relativeReading(body,lang){
 if(lang!==EN)return null;
 const m=/^(.+?)\s+(?:who|that|which)\s+(.+)$/iu.exec(body);if(!m)return null;
 const headWords=tokenize(m[1]),rest=tokenize(m[2]);if(!headWords||!rest||rest.length>26)return null;
 const head=enNP(headWords);if(!head||!enVerbAt(rest,0))return null;
 for(let i=1;i<rest.length;i++){
  const relative=englishClause('they '+rest.slice(0,i).join(' '),false);
  const tail=relative&&finiteTail(relative);
  if(!tail||tail.before.shift()!=='onlar'||!['present','past'].includes(tail.f.tense))continue;
  const matrix=englishClause(m[1]+' '+rest.slice(i).join(' '),false);
  if(!matrix||!matrix.startsWith(head.text+' '))continue;
  const participle=verbs.make(profile(tail.f.row),'participle_present',2,tail.f.negative);
  return initial([...tail.before,participle,matrix].join(' '),AZ);
 }
 return null;
}
