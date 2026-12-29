// Short answers that often occur after a discourse marker. Index both
// directions from the same inflections, including omitted Azerbaijani subjects.
const speakers=[
 ['mən','I','am','am','əm','dim'],
 ['sən','you','are','san','sən','din'],
 ['o','they','are','dır','dir','di'],
 ['biz','we','are','ıq','ik','dik'],
 ['siz','you','are','sınız','siniz','diniz'],
 ['onlar','they','are','dırlar','dirlər','dilər'],
 ['o','he','is','dır','dir','di'],
 ['o','she','is','dır','dir','di']
];
const states=[
 ['haqlı','right',true],['hazır','ready'],['məşğul','busy'],
 ['evdə','at home',true],['işdə','at work',true],['yolda','on the way',true],
 ['məktəbdə','at school',true],['ofisdə','at the office',true],
 ['burada','here',true],['orada','there',true],['yaxşı','fine',true]
];
const adverbs=[['',''],['hələ də','still'],['artıq','already'],['indi','now'],['hələlik','for now']];
const prices=new Map([['bilet','ticket'],['gediş haqqı','fare'],['kirayə','rent'],['çatdırılma','delivery'],['giriş haqqı','admission fee'],['kitab','book'],['otaq','room']]);
const join=(...words)=>words.filter(Boolean).join(' ');
const cap=(s,lang)=>s[0].toLocaleUpperCase(lang)+s.slice(1);
const index={az:new Map(),en:new Map()};
function record(az,en,question=false){
 const item={az:cap(az,'az'),en:cap(en,'en')};
 if(question)item.ask=true;
 for(const lang of ['az','en']){
  const key=item[lang].toLocaleLowerCase(lang);
  if(!index[lang].has(key))index[lang].set(key,item);
 }
}
function build(){
 for(const [person,subject,be,back,front,past] of speakers){
  // They can be either plural or a gender-neutral rendering of “o”.
  for(const name of [person==='o'?'o,':person,person,'']){
   for(const [stem,meaning,vowel] of states){
    const ending=stem==='məşğul'?back.replaceAll('ı','u'):/[əiöü]/u.test(stem)?front:back;
    const link=vowel&&/^[əaıi]/u.test(ending)?'y':'';
    for(const [az,en] of adverbs){
     const predicate=join(name,az,stem+link+ending);
     const rest=en==='for now'?join(meaning,en):join(en,meaning);
     record(predicate,join(subject,be,rest));
     // Question inflection is carried by punctuation in colloquial writing.
     const question=join(be,subject,rest).toLowerCase();
     if(!index.en.has(question))index.en.set(question,{az:cap(predicate,'az'),ask:true});
    }
   }
   for(const [object,meaning] of [['',''],['bunu','this'],['onu','that']]){
    for(const negative of [false,true]){
     record(join(name,object,'bil'+(negative?'mir':'ir')+past),join(subject,negative?"didn't know":'knew',meaning));
    }
   }
  }
 }
 for(const [az,en] of [['hamı','everyone'],['hər kəs','everyone']]){
  for(const [stem,meaning] of [['yaxşı','fine'],['hazır','ready'],['burada','here'],['evdə','at home'],['işdə','at work']]){
   record(az+' '+stem+(/[ə]/u.test(stem)?'dir':'dır'),en+' is '+meaning);
  }
 }
 for(const [az,en] of prices){
  for(const [a,e] of [['','the'],['bu','this'],['o','that']]){
   const item=join(a,az),what=join(e,en);
   record(item+' nə qədərdir','how much is '+what,true);
   record(item+' neçəyədir','how much does '+what+' cost',true);
  }
 }
}
export function chatState(text,lang){
 if(!text||text.length>70||!['en','az'].includes(lang))return;
 const raw=text.trim().normalize('NFC'),end=raw.match(/[.!?…]+$/u)?.[0]||'';
 const body=raw.slice(0,raw.length-end.length);
 let key=body.toLocaleLowerCase(lang);
 if(lang==='en')key=key.replace(/’/gu,"'").replace(/^i'm /u,'i am ').replace(/^(he|she)'s /u,'$1 is ').replace(/^(we|they|you)'re /u,'$1 are ').replace(' did not know '," didn't know ");
 if(!index.az.size)build();
 const row=index[lang].get(key);
 if(!row)return;
 const mark=row.ask&&!end?'?':end;
 let target=lang==='az'?row.en:row.az;
 if(lang==='az'&&end.includes('?')&&!row.ask){
  if(/\b(?:knew|didn't know)\b/u.test(target)){
   target=target.replace(/^(\w+) (knew|didn't know)/u,(_,who,v)=>(v==='knew'?'Did ':"Didn't ")+(who==='I'?who:who.toLowerCase())+' know');
  }else target=target.replace(/^(\w+) (am|is|are) /u,(_,who,v)=>cap(v,'en')+' '+(who==='I'?who:who.toLowerCase())+' ');
 }
 // Keep the familiar contracted first-person reply in conversation.
 if(lang==='az'&&!end.includes('?'))target=target.replace(/^I am /u,"I'm ");
 return {completeClause:true,[lang]:raw,[lang==='az'?'en':'az']:target+mark};
}
