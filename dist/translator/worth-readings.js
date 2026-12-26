// The dative infinitive in "oxumağa dəyər" describes an activity.
// Leave prices, literal contact and the standalone reply "Dəyməz" alone.
import {verbs,english,nounForm,lower,initial} from './transfer-lexicon.js?v=c9519a4a802bf258';

let activities;
function build(){
 const az=new Map(),en=new Map(),subjects=new Map();
 function pair(left,right){
  if(!az.has(left))az.set(left,right);
  if(!en.has(right))en.set(right,left);
 }
 const inf=stem=>verbs.make({stem},'inf_dative',2,false);
 function add(stem,base,objects){
  const verb=inf(stem),ing=english.principal(base).ing;
  for(const [left,right] of objects)pair([left,verb].filter(Boolean).join(' '),[ing,right].filter(Boolean).join(' '));
 }
 const simple=[['','']],things=[['bunu','this'],['onu','it']];
 for(const [stem,base] of [['gözlə','wait'],['sına','try'],['get','go'],['qal','stay'],['soruş','ask'],['gəl','come']])add(stem,base,simple);
 for(const [stem,base] of [['sına','try'],['yoxla','check'],['al','buy'],['oxu','read'],['dəyiş','change']])add(stem,base,things);
 add('gəl','come',[['bura','here'],['buraya','here']]);
 add('get','go',[['ora','there'],['oraya','there']]);
 add('bax','look',[['buna','at this'],['ona','at it']]);
 add('qayıt','return',[['evə','home'],['ora','there']]);
 add('ödə','pay',[['bunun üçün pul','for this'],['onun üçün pul','for it']]);
 add('danış','talk',[['onlarla','to them'],['onunla','to them'],['müəllimlə','to the teacher']]);
 for(const who of ['him','her'])en.set('talking to '+who,'onunla '+inf('danış'));
 add('ol','be',[['hazır','ready']]);
 pair('narahat '+inf('ol'),'worrying');
 for(const [topic,object] of [['bu','this'],['o','that'],['bunun','this'],['onun','it']]){
  const about=topic+(topic.endsWith('n')?' barəsində':' barədə');
  for(const [stem,base] of [['danış','talk'],['düşün','think']]){
   add(stem,base,[[about,'about '+object],[topic+' haqqında','about '+object]]);
  }
  pair(about+' mübahisə '+inf('et'),'arguing about '+object);
 }
 pair('mübahisə '+inf('et'),'arguing');
 for(const [quant,amount] of [['bu qədər','this much'],['o qədər','that much'],['bu qədər çox','so much']]){
  add('xərclə','spend',[[quant+' pul',amount+' money']]);
  add('sərf et','spend',[[quant+' vaxt',amount+' time']]);
 }
 // Baxmaq takes a dative object. A definite object of oxumaq or
 // almaq takes the accusative, even with the infinitive in the dative.
 const books=[['kitab','book'],['məqalə','article'],['hekayə','story'],['roman','novel']];
 const screens=[['film','film'],['film','movie'],['video','video'],['oyun','game'],['serial','series']];
 for(const [stem,base,kase,items] of [
  ['bax','watch','dat',screens],['oxu','read','acc',books],
  ['al','buy','acc',[...books,['telefon','phone'],['bilet','ticket'],['maşın','car']]],
  ['dinlə','listen','acc',[['podkast','podcast'],['müsahibə','interview']]]
 ]){
  for(const [noun,target] of items){
   const object=nounForm([noun],0,'singular',kase);
   const action=english.principal(base).ing+(base==='listen'?' to':'');
   for(const [det,article] of [['bu ','this '],['o ','that '],['','the ']]){
    const phrase=det+object+' '+inf(stem),subject=article+target;
    pair(phrase,action+' '+subject);
    subjects.set(subject+'|'+action,phrase);
   }
  }
 }
 return {az,en,subjects};
}
function toEnglish(text,question){
 const parts=/^(?:(məncə|fikrimcə|səncə|sizcə),? )?(.+) (dəyər|dəyməz)(mi)?$/u.exec(text);
 if(!parts)return;
 const [,opinion,activity,form,mi]=parts;
 const action=activities.az.get(activity);
 if(!action)return;
 const ask=opinion==='səncə'||opinion==='sizcə',negative=form==='dəyməz';
 if(ask||mi||question){
  if(opinion&&!ask)return;
  const lead=ask?(negative?"Do you think it's not":"Do you think it's"):(negative?"Isn't it":"Is it");
  return lead+' worth '+action+'?';
 }
 const lead=opinion?(negative?"I don't think it's":"I think it's"):(negative?"It's not":"It's");
 return lead+' worth '+action;
}
function toAzerbaijani(text,question){
 const split=text.split(' worth ');
 if(split.length!==2)return;
 const [left,right]=split;
 const basic=/^(?:(i think|i don't think|do you think) )?(it is|it's|it isn't|it's not|it is not|is it|isn't it)$/u.exec(left);
 const predicate=/^(.+) (is|is not|isn't)$/u.exec(left);
 const action=basic?activities.en.get(right):predicate&&activities.subjects.get(predicate[1]+'|'+right);
 if(!action)return;
 const opinion=basic?.[1]||'';
 const ask=opinion.includes('you')||/^is/u.test(left);
 if((question&&!ask)||(opinion&&/^is/u.test(basic[2])))return;
 const negative=/(?:n't| not)/u.test(left);
 if(opinion.includes("don't")&&/(?:n't| not)/u.test(basic[2]))return;
 const prefix=opinion?(ask?'Səncə, ':'Məncə, '):'';
 return initial(prefix+action+(negative?' dəyməz':' dəyər')+(ask?'mi?':''),'az');
}
export function worthForms(){
 activities??=build();
 return [...activities.az.keys(),'məncə fikrimcə səncə sizcə dəyər dəyməz dəyərmi dəyməzmi'];
}
export function worthReading(text,lang){
 if(text.length>148||!/^([^.!?\n]+)[.?!]?$/u.test(text))return;
 if(lang==='az'?!/dəyər|dəyməz/iu.test(text):!/\bworth\b/iu.test(text))return;
 const end=text.match(/[.?!]$/u)?.[0]||'';
 const body=lower(text.slice(0,text.length-end.length),lang).replace(/ +/gu,' ');
 activities??=build();
 const result=(lang==='az'?toEnglish:toAzerbaijani)(body,end==='?');
 if(result)return result.endsWith('?')?result:result+end;
}
