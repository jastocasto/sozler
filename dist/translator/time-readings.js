// The time clause has no person or tense ending in Azerbaijani. Keep the
// participants of the two clauses separate and inflect the event in English.
const events = [
 // English base, Azerbaijani infinitive, complement, possible subjects, English variants
 ['arrive','gəlmək','','person transit guests'],
 ['come','gəlmək','','person guests'],
 ['get home','çatmaq','evə','person',['arrive home','come home']],
 ['get there','çatmaq','ora','person',['arrive there']],
 ['get here','çatmaq','bura','person',['arrive here']],
 ['come back','qayıtmaq','','person guests',['get back','return']],
 ['leave','getmək','','person guests'],
 ['leave','düşmək','yola','transit',['depart']],
 ['stop','dayanmaq','','weather transit'],
 ['stop','kəsmək','','weather'],
 ['end','bitmək','','occasion',['finish']],
 ['start','başlamaq','','occasion',['begin']],
 ['open','açılmaq','','shop'],
 ['close','bağlanmaq','','shop'],
 ['fall asleep','getmək','yuxuya','person guests'],
 ['be ready','olmaq','hazır','meal'],
 ['rise','çıxmaq','','sun',['come out']]
];
const actors=[
 ['I','mən','person'],['we','biz','person'],['you','sən','person'],['you','siz','person'],
 ['they','onlar','person'],['he','o','person'],['she','o','person'],
 ['the bus','avtobus','transit'],['the train','qatar','transit'],
 ['the rain','yağış','weather'],['the snow','qar','weather'],
 ['the guests','qonaqlar','guests',true],['the children','uşaqlar','guests',true],
 ['the meeting','iclas','occasion'],['the meeting','görüş','occasion'],
 ['the lesson','dərs','occasion'],['the class','dərs','occasion'],
 ['the film','film','occasion'],['the shop','mağaza','shop'],['the store','mağaza','shop'],
 ['the food','yemək','meal'],['the sun','günəş','sun']
];
const excluded=/[\n;:“”«»"`]|https?:\/\//u;
const immediate='as soon as',until='until';
const enCue=/\b(as soon as|until|till)\b/iu;
const azCue=/(?:[aə]n kimi|[aə]n[aə] (?:kimi|qədər)|[aə]r-[\p{L}]+m[aə]z)(?=[\s,])/iu;
const cap=(s,lang)=>s.charAt(0).toLocaleUpperCase(lang)+s.slice(1);
const key=(s,lang)=>s.trim().normalize('NFC').toLocaleLowerCase(lang).replace(/\s+/gu,' ');
let loading;
async function grammar(){
 if(!loading)loading=build().catch(()=>{loading=null;return null;});
 return loading;
}

async function build(){
 const [azModule,enModule]=await Promise.all([import('../conjugation-engine.js?v=6c8a3da80ae90327'),import('../conjugation-english.js?v=c308cdab4d85715e')]);
 if(!globalThis.WORD_CONJUGATIONS)await import('../conjugation-data.js?v=03c5d75d8e812970');
 const az=globalThis.ConjugationEngine||azModule.default,en=globalThis.ConjugationEnglish||enModule.default;
 const profiles=globalThis.WORD_CONJUGATIONS.verbs;
 const english=new Map(),azerbaijani=new Map(),phrases=new Map();
 const add=(map,k,value)=>{if(!map.has(k))map.set(k,value);};
 for(const [base,infinitive,object,allowed,aliases=[]] of events){
  const stem=infinitive.slice(0,-3),profile=profiles[infinitive]||{stem};
  const now=az.make(profile,'as_soon_as',2,false),limit=az.make(profile,'until',2,false);
  const repeated=az.make(profile,'aorist',2,false)+'-'+az.make(profile,'aorist',2,true);
  // Olar-olmaz also has a lexical meaning. Only the larger hazır olan kimi
  // phrase unambiguously identifies a time clause in this set.
  const markers=[[now,immediate,repeated],[limit,until,limit.replace(/qədər$/u,'kimi')]];
  if(stem!=='ol')markers.push([repeated,immediate,now]);
  markers.push([limit.replace(/qədər$/u,'kimi'),until,limit]);
  for(const [marker,relation,alternate] of markers)phrases.set(marker,{relation,alternate:stem==='ol'?null:alternate});
  const principal=en.principal(base);
  const entry={now,limit,object,principal,base,aliases,repeated};
  for(const [actor,azActor,kind,plural] of actors){
   if(!allowed.split(' ').includes(kind))continue;
   const singular=!plural&&!/^(?:I|we|they|you)$/u.test(actor);
   for(const verb of [base,...aliases]){
    const v=en.principal(verb);
    const present=v.head==='be'?({I:'am',you:'are',we:'are',they:'are'}[actor]||(plural?'are':'is'))+v.tail:singular?v.third:v.base;
    for(const form of [present,v.head==='be'&&!singular&&actor!=='I'?'were'+v.tail:v.past]){
     add(english,key(actor+' '+form,'en'),{...entry,actor,azActor});
    }
   }
   for(const [marker,relation] of markers){
    const rest=[object,marker].filter(Boolean).join(' ');
    const item={...entry,actor:azActor==='o'?'they':actor,neutral:azActor==='o',plural:azActor==='o'||plural,relation};
    add(azerbaijani,azActor+' '+rest,item);
    if(kind==='person')add(azerbaijani,rest,{...item,actor:null});
   }
  }
 }
 // Other dictionary verbs support the connector and its alternative, even
 // when the rest of the event needs an unrestricted model translation.
 for(const [lemma,profile] of Object.entries(profiles)){
  if(profile.blocked||profile.phrase||!profile.stem||lemma.includes(' '))continue;
  const now=az.make(profile,'as_soon_as',2,false),limit=az.make(profile,'until',2,false);
  const twin=az.make(profile,'aorist',2,false)+'-'+az.make(profile,'aorist',2,true);
  const limitKimi=limit.replace(/qədər$/u,'kimi');
  add(phrases,now,{relation:immediate,alternate:null});
  add(phrases,limit,{relation:until,alternate:limitKimi});
  add(phrases,limitKimi,{relation:until,alternate:limit});
  if(!['istəmək','olmaq'].includes(lemma))add(phrases,twin,{relation:immediate,alternate:now});
 }
 return {english,azerbaijani,phrases,orderBuilder:()=>eventOrder(az,en,profiles)};
}

function englishParts(text){
 const matches=[...text.matchAll(/\b(as soon as|until|till)\b/giu)];
 if(matches.length!==1)return null;
 const match=matches[0],left=text.slice(0,match.index).trim(),right=text.slice(match.index+match[0].length).trim();
 let event,main;
 if(left){event=right;main=left.replace(/,$/u,'');}
 else{
  const split=right.indexOf(',');
  if(split<1)return null;
  event=right.slice(0,split);main=right.slice(split+1).trim();
 }
 if(!main||main.includes(',')||!/\p{L}/u.test(main)||/\b(?:because|although|whether|until|while|unless|when|said|believe|thinks?)\b/iu.test(main))return null;
 if(!/\s/u.test(event.trim()))return null;
 return {event:key(event,'en').replace(/[?!.…]+$/u,''),main,relation:match[1].toLowerCase()===immediate?immediate:until};
}

function azParts(text,g){
 // A comparison with kimi or a calendar limit can precede the real event.
 // Require exactly one known verbal marker, with a main clause after it.
 const words=Array.from(text.matchAll(/(?:^|\s)([\p{L}]+(?:-[\p{L}]+| (?:kimi|qədər)))(?=,?\s|$)/giu))
  .filter(m=>g.phrases.has(key(m[1],'az')));
 if(words.length!==1)return null;
 const hit=words[0],start=hit.index+hit[0].length-hit[1].length,end=start+hit[1].length;
 const main=text.slice(end).replace(/^,?\s+/u,'');
 if(!main||/^(?:görün|davran|özünü apar)/iu.test(main))return null;
 const marker=g.phrases.get(key(hit[1],'az'));
 return {start,end,main,marker,event:g.azerbaijani.get(key(text.slice(0,end),'az'))};
}

function enFrame(parts,event,punctuation){
 const {main,relation}=parts;
 const mainSubject=/^(I|we|you|they|he|she)\b/iu.exec(main)?.[1].toLowerCase();
 const command=/^(?:please |don't |do not )?(?:wait|call|send|let|tell|leave|open|close|start|stay|come|go|text|write|keep|give|stop|turn|bring|read|finish|take|ask|check|meet)\b/iu.test(main);
 const actor=event.actor.toLowerCase();
 // A dative such as mənə in the main clause is not the actor who arrives.
 const share=actor===mainSubject||(actor==='you'&&command);
 const directive=main.replace(/[.?!…]+$/u,'').trim();
 const input=/^call me$/iu.test(directive)?'Give me a call.':cap(directive,'en')+(punctuation||'.');
 return {input,review(answer){
  const target=key(answer,'az'),form=relation===immediate?event.now:event.limit;
  const choices=relation===immediate?[form,event.repeated]:[form,form.replace(/qədər$/u,'kimi')];
  const at=choices.map(s=>target.indexOf([event.object,s].filter(Boolean).join(' '))).find(i=>i>=0);
  if(at===undefined)return null;
  const prefix=target.slice(0,at).trim();
  const noun=prefix.split(' ').at(-1);
  if(!share&&noun!==event.azActor&&!(actor==='you'&&noun==='siz'))return null;
  if(/^call me$/iu.test(directive)&&!/mənə zəng (?:et|ed|vur|elə)/iu.test(target))return null;
  if(/^don['’]t leave$/iu.test(directive)&&/tərk etmə/u.test(target))return null;
  if(/^can we talk$/iu.test(directive)&&!/danışa bilərik/iu.test(target))return null;
  return answer;
 },render(translation){
  if(!translation||/[\n;]/u.test(translation))return null;
  let rest=translation.trim().replace(/^[-–—]\s*/u,'').replace(/[?!.…]+$/u,'');
  if(/^can we talk$/iu.test(directive))rest='Danışa bilərikmi';
  if(!rest||/^(?:please|call|wait|don't|I'll)\b/u.test(rest))return null;
  if((main.match(/\d+/gu)||[]).some(n=>!rest.includes(n)))return null;
  if(/^(?:don't|do not)\s/iu.test(main)&&!/[mM][aə](?:y[ıi]n|y[ıi]n[ıi]z)?$/u.test(rest))return null;
  let azActor=event.azActor;
  if(actor==='you'&&/siz[əi]?\b|sin[iı]z|iniz|ınız/iu.test(rest))azActor='siz';
  const prefix=[share?'':azActor,event.object,relation===immediate?event.now:event.limit].filter(Boolean).join(' ');
  // After the time clause, avoid capitalizing an ordinary sentence-opening
  // word. Keep names and acronyms when the main clause contains them.
  const content=main.replace(/^(?:I|We|You|They|He|She|The|A|An|Please|Can|Could|Will|Do|Don't|Wait|Call|Send|Let|Tell|Leave|Open|Close|Start|Stay|Come|Go|Text|Write|Keep|Give|Stop|Turn|Bring|Read|Finish|Take|Ask|Check|Meet)\b/iu,'');
  if(!/\b(?!I\b)[A-Z][A-Za-z]+/u.test(content))rest=rest.replace(/^\p{Lu}(?=\p{Ll})/u,c=>c.toLocaleLowerCase('az'));
  return cap(prefix,'az')+' '+rest+punctuation;
 }};
}

function azFrame(parts,punctuation){
 const {main,event}=parts;
 const plain=main.replace(/[?!.…]+$/u,'');
 const past=/(?:d[ıiuü](?:m|n|q|k|n[ıiuü]z|l[aə]r)?|m[ıiuü]şd[ıiuü][\p{L}]*)$/iu.test(plain);
 // Without an explicit actor, only carry the subject across from a first-
 // person main clause or a clear directive. Other subjects can be different.
 return {input:cap(plain,'az')+(punctuation||'.'),review(answer){
  const result=timeWording(parts,answer);
  const at=result.toLowerCase().indexOf(event.relation+' ');
  if(at<0)return null;
  const sub=result.slice(at+event.relation.length+1).toLowerCase().split(/[,;.!?]/u)[0];
  const expected=event.actor?.toLowerCase();
  if(expected&&expected!=='they'&&!sub.startsWith(expected+' '))return null;
  if(expected==='they'&&!(event.neutral?/^(?:they|he|she) /u:/^they /u).test(sub))return null;
  if(event.base==='stop'&&/\b(?:rain|snow)/u.test(expected||'')&&!/\b(?:stop|stopp|let|end)/u.test(sub))return null;
  if(/bilərik[.!?]*$/u.test(main)&&!/(?:we can|can we|we (?:might|may))/iu.test(result))return null;
  if(/(?:^|\s)(?:başlama|getmə|açma)[.!?]*$/iu.test(main)&&!/(?:don't|do not|mustn['’]t|must not)/iu.test(result))return null;
  if(/(?:^|\s)gedə bilmərəm[.!?]*$/iu.test(main)&&/go back/iu.test(result.slice(0,at)))return null;
  if(/\bI'd woke\b/iu.test(result))return null;
  return result;
 },render(answer){
  let matrix=answer.trim().replace(/^[-–—]\s*/u,'').replace(/[?!.…]+$/u,'');
  if(!matrix)return null;
  if((plain.match(/\d+/gu)||[]).some(n=>!matrix.includes(n)))return null;
  if(/^başlama$/iu.test(plain))matrix="Don't start";
  if(/^oyandım$/iu.test(plain)&&/^I['’]d woke/iu.test(matrix))matrix='I woke up';
  const imper=/^(?:please |don't |do not )?(?:call|wait|send|tell|let|open|close|turn|stay|start|write|come|go|leave|stop|give|read)\b/iu.test(matrix);
  let who=event.actor;
  if(!who)who=/^(I|we)\b/iu.exec(matrix)?.[1]||(imper?'you':null);
  if(!who)return null;
  if(!event.actor&&/\b(?:because|that|whether|if)\b/iu.test(matrix))return null;
  if(who!=='I')who=who.toLowerCase();
  const third=!event.plural&&!/^(?:I|you|we|they)$/u.test(who);
  const v=event.principal;
  let verb=past?v.past:third?v.third:v.base;
  if(v.head==='be')verb=(past?(third||who==='I'?'was':'were'):who==='I'?'am':third?'is':'are')+v.tail;
  return matrix+' '+event.relation+' '+who+' '+verb+punctuation;
 }};
}

// Keep the actors separate. In "sən gələndə mən artıq getmişdim", the
// first event is the reference time and the second happened earlier.
// Generate each clause independently so different verb pairs can combine.
function eventOrder(az,en,profiles){
 const reference={az:new Map(),en:new Map()},earlier={az:new Map(),en:new Map()};
 const add=(map,k,v)=>{if(!map.has(k))map.set(k,v);};
 const person={mən:0,sən:1,o:2,biz:3,siz:4,onlar:5};
 const join=(...parts)=>parts.filter(Boolean).join(' ');
 const extra=[
  ['go home','getmək','evə','person guests'],
  ['wake up','oyanmaq','','person guests'],
  ['sit down','oturmaq','','person guests'],
  ['leave the house','çıxmaq','evdən','person guests'],
  ['get to work','çatmaq','işə','person',['arrive at work']],
  ['finish work','bitirmək','işi','person'],
  ['read the book','oxumaq','kitabı','person'],
  ['write the letter','yazmaq','məktubu','person'],
  ['send the message','göndərmək','mesajı','person'],
  ['buy the tickets','almaq','biletləri','person'],
  ['make dinner','hazırlamaq','axşam yeməyini','person',['prepare dinner','cook dinner']],
 ];
 for(const [base,lemma,object,allowed,aliases=[]] of [...events,...extra]){
  const profile=profiles[lemma]||{stem:lemma.slice(0,-3)};
  const when=az.make(profile,'when',2,false);
  for(const [subject,actor,kind,many] of actors){
   if(!allowed.split(' ').includes(kind))continue;
   const p=person[actor]??(many?5:2);
   const english=actor==='o'?'they':subject;
   const ref=join(actor,object,when);
   for(const verb of [base,...aliases]){
    const v=en.principal(verb);
    const copula=v.head==='be'&&(many||['you','we','they'].includes(subject));
    const past=copula?'were'+v.tail:v.past;
    add(reference.en,key(subject+' '+past,'en'),ref);
    add(reference.az,ref,english+' '+(actor==='o'&&v.head==='be'?'were'+v.tail:past));
    for(const negative of [false,true]){
     const perfect=az.make(profile,'past_perfect',p,negative);
     const marker=negative?'hələ':'artıq';
     const azClause=join(actor,marker,object,perfect);
     const predicate=negative?'had not yet ':'had already ';
     const enClause=english+' '+predicate+v.participle;
     add(earlier.az,azClause,enClause);
     if(object)add(earlier.az,join(actor,object,marker,perfect),enClause);
     add(earlier.en,key(subject+' '+predicate+v.participle,'en'),azClause);
     if(negative)add(earlier.en,key(subject+' had not '+v.participle+' yet','en'),azClause);
    }
   }
  }
 }
 return {reference,earlier};
}

export async function earlierEvent(text,lang){
 if(excluded.test(text)||text.length>200||/[?]/u.test(text))return null;
 if(lang==='az'?!/(?:anda|əndə),? .+ (?:artıq|hələ) /iu.test(text):
    !/\b(?:by the time|when)\b/iu.test(text)||!/\b(?:already|yet)\b/iu.test(text))return null;
 const g=await grammar();
 if(!g)return null;
 const {reference,earlier}=g.order??=g.orderBuilder();
 const end=text.match(/[.!…]+$/u)?.[0]||'';
 let body=key(text.slice(0,text.length-end.length),lang);
 if(lang==='en'){
  body=body.replace(/\bhadn['’]t\b/gu,'had not').replace(/\b(i|you|we|they|he|she)['’]d already\b/gu,'$1 had already');
  const first=/^(?:when|by the time) ([^,]+), (.+)$/u.exec(body);
  const last=!first&&/^([^,]+) (?:when|by the time) ([^,]+)$/u.exec(body);
  if(!first&&!last)return null;
  const left=reference.en.get(first?first[1]:last[2]);
  const right=earlier.en.get(first?first[2]:last[1]);
  return left&&right?cap(left,'az')+' '+right+end:null;
 }
 const m=/^(.+?(?:anda|əndə)),? (.+)$/u.exec(body);
 if(!m)return null;
 const left=reference.az.get(m[1]),right=earlier.az.get(m[2]);
 return left&&right?'By the time '+left+', '+right+end:null;
}

export async function timeFrame(text,lang){
 if(excluded.test(text)||!(lang==='en'?enCue:azCue).test(text))return null;
 const english=lang==='en'?englishParts(text):null;
 if((lang==='en'&&!english)||(lang==='az'&&/(?:^|\s)nə (?:vaxt|zaman|qədər)(?=[\s,.!?]|$)/iu.test(text)))return null;
 const g=await grammar();
 if(!g)return null;
 const punctuation=text.match(/[.!?…]+$/u)?.[0]||'';
 if(lang==='en'){
  const event=g.english.get(english.event);
  return event?enFrame(english,event,punctuation):null;
 }
 const parts=azParts(text,g);
 if(!parts)return null;
 if(parts.event)return azFrame(parts,punctuation);
 return {review:answer=>timeWording(parts,answer)};
}

function timeWording(parts,answer){
 if(/\b(?:as soon as|until|the moment)\b/iu.test(answer))return answer;
 const connections=[...answer.matchAll(/\bwhen\b/giu)];
 if(connections.length!==1||/\b(?:know|wonder|ask|remember|decide) when\b/iu.test(answer))return answer;
 const m=connections[0];
 const connector=m[0]==='When'?cap(parts.marker.relation,'en'):parts.marker.relation;
 return answer.slice(0,m.index)+connector+answer.slice(m.index+m[0].length);
}

export async function timeAlternative(text,lang){
 if(excluded.test(text)||!(lang==='en'?enCue:azCue).test(text))return null;
 const g=await grammar();
 if(!g)return null;
 if(lang==='en'){
  const parts=englishParts(text);
  if(parts?.relation!==immediate||!g.english.has(parts.event))return null;
  return {label:'Alternative',text:text.replace(/as soon as/iu,m=>m[0]==='A'?'The moment':'the moment')};
 }
 const parts=azParts(text,g);
 if(!parts?.event||!parts.marker.alternate)return null;
 const original=text[parts.start],replacement=parts.marker.alternate;
 return {label:'Alternative',text:text.slice(0,parts.start)+(original===original.toLocaleUpperCase('az')?cap(replacement,'az'):replacement)+text.slice(parts.end)};
}
