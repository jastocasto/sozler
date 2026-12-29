// Subjects and inflected participants. Spoken English 'you' maps
// to sən by default. Accept both sən and siz in the other direction.
import '../reading-matches.js?v=5e16978f33ef6149';
import {initial,lower,nominal,personalNames} from './transfer-lexicon.js?v=3198bdf977e6defc';
const {azKey}=globalThis.SozReadingMatches;
const people=[
 ['mən','məndən','mənə','I','me'],['sən','səndən','sənə','you','you'],
 ['o','ondan','ona','they','them'],['biz','bizdən','bizə','we','us'],
 ['siz','sizdən','sizə','you','you'],['onlar','onlardan','onlara','they','them'],
 ['müəllim','müəllimdən','müəllimə','the teacher'],
 ['məşqçi','məşqçidən','məşqçiyə','the coach'],
 ['həkim','həkimdən','həkimə','the doctor'],
 ['müdir','müdirdən','müdirə','the manager'],
 ['anam','anamdan','anama','my mother'],['atam','atamdan','atama','my father'],
 ['uşaqlar','uşaqlardan','uşaqlara','the children',null,5],
 ['valideynlərim','valideynlərimdən','valideynlərimə','my parents',null,5],
 ['qardaşım','qardaşımdan','qardaşıma','my brother'],
 ['bacım','bacımdan','bacıma','my sister'],
 ['dostum','dostumdan','dostuma','my friend'],
 ['oğlum','oğlumdan','oğluma','my son'],['qızım','qızımdan','qızıma','my daughter'],
 ['məşqçim','məşqçimdən','məşqçimə','my coach'],
 ['müəllimim','müəllimimdən','müəllimimə','my teacher'],
 ['sürücü','sürücüdən','sürücüyə','the driver'],
 ['tələbə','tələbədən','tələbəyə','the student'],
 ['tələbələr','tələbələrdən','tələbələrə','the students',null,5],
 ['şagird','şagirddən','şagirdə','the pupil'],
 ['şagirdlər','şagirdlərdən','şagirdlərə','the pupils',null,5],
 ['həkimlər','həkimlərdən','həkimlərə','the doctors',null,5],
 ['müəllimlər','müəllimlərdən','müəllimlərə','the teachers',null,5],
 ['işçilər','işçilərdən','işçilərə','the workers',null,5],
 ['dostlarım','dostlarımdan','dostlarıma','my friends',null,5],
 ['anan','anandan','anana','your mother'],['atan','atandan','atana','your father'],
 ['qardaşın','qardaşından','qardaşına','your brother'],['bacın','bacından','bacına','your sister'],
 ['dostun','dostundan','dostuna','your friend']
].map(([az,abl,dat,subject,object,p],i)=>({az,abl,dat,subject,object:object||subject,p:p??(i<6?i:2)}));
for(const [i,row] of people.entries()){
 row.acc=['məni','səni','onu','bizi','sizi','onları'][i]||
  nominal.declension(row.az)[0].rows.find(r=>r.id==='acc').singular;
 row.gen=['mənim','sənin','onun','bizim','sizin','onların'][i]||
  nominal.declension(row.az)[0].rows.find(r=>r.id==='gen').singular;
}
const subjects=new Map(),listeners=new Map();
const byCase=Object.fromEntries(['az','dat','gen','abl','acc'].map(role=>[
 role,new Map(people.map(r=>[azKey(r[role]),r]))
]));
for(const person of people){
 if(person===people[2]||person===people[4])continue;
 subjects.set(person.subject.toLowerCase(),person);
 listeners.set(person.object,person);
}
for(const [subject,object] of [['he','him'],['she','her']]){
 subjects.set(subject,people[2]);listeners.set(object,people[2]);
}
// Verify the full case ending against the dictionary. Never guess a name
// by replacing letters in the stem. Nothing from a message is retained.
function named(base){
 if(!/^\p{Lu}\p{Ll}{1,24}$/u.test(base)||!personalNames.has(lower(base,'az')))return;
 const forms=nominal.declension(base)[0].rows;
 const get=id=>initial(forms.find(r=>r.id===id).singular,'az');
 return {az:base,dat:get('dat'),abl:get('abl'),gen:get('gen'),acc:get('acc'),subject:base,object:base,p:2};
}
export function englishPerson(key,body,subject=false){
 if(!key)return;
 const known=(subject?subjects:listeners).get(key);
 if(known)return known;
 const word=body.split(' ').find(w=>w.replaceAll('İ','i').toLowerCase()===key);
 if(word)return named(word);
}
export function azPerson(word,role='az'){
 if(!word)return;
 const key=azKey(word);
 const known=byCase[role].get(key);
 if(known)return known;
 if(role==='az')return named(word);
 if(!/^\p{Lu}\p{Ll}{2,27}$/u.test(word))return;
 const forms=[],typed=[];
 for(const n of role==='dat'||role==='acc'?[1,2]:role==='gen'?[2,3]:[3]){
  const name=named(word.slice(0,-n));
  if(name?.[role]===word)forms.push(name);
  // Muradin can be Muradın on an English keyboard. Keep the exact
  // name stem and fold only the generated ending, never the whole name.
  else if((role==='gen'||role==='acc')&&name&&name[role].startsWith(name.az)&&
          name[role].slice(name.az.length).replaceAll('ı','i').replaceAll('ü','u')===word.slice(-n))typed.push(name);
 }
 if(forms.length===1)return forms[0];
 if(!forms.length&&typed.length===1&&!named(word))return typed[0];
}
export {people};
