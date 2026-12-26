// The suffix on üçümüz identifies the group. In heç birimiz gəlmədik
// the verb must also be negative, while "none of us came" has one negative.
import {nounForm,verbs,lower,initial} from './transfer-lexicon.js?v=c9519a4a802bf258';
import {journeyDestinations} from './journeys.js?v=3874e0ac1579b7b6';

const actors=[
 ['bizim','biz','we','us',4,3],
 ['sizin','siz','you','you',5,4],
 ['onların','onlar','they','them',3,2]
];
const counts=[
 ['iki','two'],['üç','three'],['dörd','four'],['beş','five'],['altı','six'],
 ['yeddi','seven'],['səkkiz','eight'],['doqquz','nine'],['on','ten']
];
const join=(...parts)=>parts.filter(Boolean).join(' ');
const times=[
 // Longer phrases must match before a prefix like dünən.
 ['dünən axşam','last night','past'],['dünən','yesterday','past'],
 ['keçən həftə','last week','past'],['sabah','tomorrow','future'],
 ['gələn həftə','next week','future'],['bu gün','today'],['bu axşam','tonight']
];
const tasks=[
 ['get','go','went'],['gəl','come','came'],['qayıt','return','returned'],
 ['işlə','work','worked',''],['oyna','play','played',''],['qal','stay','stayed',''],
 ['gözlə','wait','waited',''],['gecik','be late','were late',''],
 ['qazan','win','won',''],['uduz','lose','lost',''],['razılaş','agree','agreed',''],
 ['et','participate','participated','iştirak'],['et','help','helped','kömək'],
 ['başla','start working','started working','işləməyə'],
 ['et','keep playing','kept playing','oynamağa davam'],
 ['et','keep working','kept working','işləməyə davam']
];
const objects=[
 ['ver','cavab','answer','answered',[['suala','the question'],['məktuba','the letter'],['mesaja','the message']]],
 ['al','','buy','bought',[['bileti','the ticket'],['biletləri','the tickets'],['kitabı','the book']]],
 ['gör','','see','saw',[['bunu','this'],['filmi','the movie'],['oyunu','the game']]],
 ['eşit','','hear','heard',[['bunu','this'],['xəbəri','the news']]],
 ['başa düş','','understand','understood',[['bunu','this'],['sualı','the question']]],
 ['bitir','','finish','finished',[['işi','the work'],['tapşırığı','the assignment']]],
 ['göndər','','send','sent',[['mesajı','the message'],['məktubu','the letter']]],
 ['bax','','watch','watched',[['filmə','the movie'],['oyuna','the game']]]
];
let table;
function build(){
 const groups=[],actions=new Map(),spellings=[];
 for(const [owner,subject,agent,them,possessor,p] of actors){
  const possess=stem=>nounForm([stem],possessor,'singular','nom');
  function add(az,en,neg=false,singular=false){
   const forms=az.flatMap(text=>[text,owner+' '+text,subject+' '+text]);
   spellings.push(...forms);
   groups.push({az:forms,en,p,neg,singular});
  }
  const everyone=possess('hamı');
  add([everyone],['all of '+them,agent+' all']);
  const one=possess('bir');
  add(['heç '+one],['none of '+them],true);
  add(['hər '+one],['each of '+them],false,true);
  // In bizdən biri the head of the subject is singular.
  const from=subject+(p===2?'dan':'dən');
  for(const only of [false,true]){
   const az=only?[from+' yalnız biri',from+' təkcə biri','yalnız '+from+' biri']:[from+' biri'];
   spellings.push(...az);
   groups.push({az,en:[(only?'only ':'')+'one of '+them],p:2,neg:false,singular:true});
  }
  for(const [stem,word] of counts){
   const value=possess(stem),both=stem==='iki';
   const emphatic=value+' d'+verbs.harmony(value).A;
   const en=both?['both of '+them,agent+' both']:['all '+word+' of '+them];
   add([emphatic,'hər '+value,'hər '+emphatic],en.concat('the '+word+' of '+them));
  }
 }
 const routes=[['',''],...journeyDestinations()];
 const all=tasks.slice();
 for(const [stem,extra,base,past,pairs] of objects){
  for(const [noun,target] of pairs)all.push([stem,base+' '+target,past+' '+target,join(noun,extra)]);
 }
 for(const p of [2,3,4,5])for(const neg of [true,false]){
  const az=new Map(),en=new Map();
  for(const [stem,base,past,object] of all){
   const profile={stem,vowelStem:({get:'ged',qayıt:'qayıd',et:'ed',eşit:'eşid'})[stem]};
   for(const [tense,form] of [['past',past],['future','will '+base]]){
    const verb=verbs.make(profile,tense,p,neg);
    spellings.push(verb);
    for(const [prefix,to] of object===undefined?routes:[[object,'']]){
     const key=join(prefix,verb),word=join(form,to);
     az.set(key,{word,tense});
     en.set(word,{word:key,tense});
    }
   }
  }
  actions.set(p*2+Number(neg),{az,en});
 }
 spellings.push(...routes.map(r=>r[0]),...all.map(t=>t[3]||''),...times.map(t=>t[0]));
 return {groups,actions,spellings};
}
export function groupForms(){return (table??=build()).spellings}
export function groupReading(text,lang){
 if(text.length>140||!/^[\p{L} ]+[.!]?$/u.test(text))return;
 const dest=lang==='az'?'en':'az';
 const end=text.match(/[.!]$/u)?.[0]||'';
 const body=lower(text.slice(0,text.length-end.length),lang).replace(/ +/gu,' ');
 if(lang==='en'?!/\b(?:both|all|none|of (?:us|them|you))\b/u.test(body):
  !/(?:imiz|ımız|ümüz|umuz|iniz|ınız|ünüz|unuz|heç biri| biri |hamısı|hər | də | da )/u.test(body))return;
 table??=build();
 for(const group of table.groups){
  const name=group[lang].find(s=>body.startsWith(s+' '));
  if(!name)continue;
  let rest=body.slice(name.length+1);
  const when=times.find(([az,en])=>lang==='az'?rest.startsWith(az+' '):rest.endsWith(' '+en));
  if(when)rest=lang==='az'?rest.slice(when[0].length+1):rest.slice(0,-when[1].length-1);
  // Third-person human groups can take a plural predicate as well.
  if(group.singular&&lang==='en'){
   if(rest==='were late')continue;
   if(rest==='was late')rest='were late';
  }
  const read=p=>table.actions.get(p*2+Number(group.neg))[lang].get(rest);
  const event=read(group.p)||(lang==='az'&&group.p===2&&!group.neg&&!group.singular&&read(5));
  if(!event||when?.[2]&&when[2]!==event.tense)continue;
  const subject=group[dest][0];
  const word=group.singular&&event.word==='were late'?'was late':event.word;
  const answer=dest==='az'?join(subject,when?.[0],word):join(subject,word,when?.[1]);
  return initial(answer,dest)+end;
 }
}
