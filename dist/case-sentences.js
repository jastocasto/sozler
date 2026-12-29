// One set of teaching frames for Formanı seç and the on-device translator.
// Each verb describes one reading, not every possible use of its headword.
(function(root){
'use strict';
const subjects=['mən','sən','o','biz','siz','onlar'];
const english=['I','you','they','we','you','they'];
const targets={
 // object, accusative, dative, ablative, ilə, possessor, action suffix (front vowels last)
 sən:['you','sən·i','sən·ə','sən·dən','sənin·lə','sənin','n·a','n·ə'],
 mən:['me','mən·i','mən·ə','mən·dən','mənim·lə','mənim','m·a','m·ə'],
 onlar:['them','onlar·ı','onlar·a','onlar·dan','onlar·la','onların','sı·na','si·nə'],
 o:['them','o·nu','o·na','o·ndan','onun·la','onun','sı·na','si·nə'],
 biz:['us','biz·i','biz·ə','biz·dən','bizim·lə','bizim','mız·a','miz·ə'],
 siz:['you','siz·i','siz·ə','siz·dən','sizin·lə','sizin','nız·a','niz·ə'],
 qızım:['my daughter','qızım·ı','qızım·a','qızım·dan','qızım·la','qızımın','sı·na','si·nə'],
 dostum:['my friend','dostum·u','dostum·a','dostum·dan','dostum·la','dostumun','sı·na','si·nə'],
 komandamız:['our team','komandamız·ı','komandamız·a','komandamız·dan','komandamız·la','komandamızın','sı·na','si·nə']
};
const actions={
 danışmaq:['danış','ma','speak'],
 gəlmək:['gəl','mə','come'],
 oynamaq:['oyna','ma','play'],
 getmək:['get','mə','leave']
};
// English predicates use ~ for the appropriate form of be.
const verbs={
 'fəxr etmək':['with','fəxr edir','~ proud of','The person you are proud of goes with ilə. This is a postposition.'],
 'görmək':['acc','görür','see','The person you see is a specific direct object.'],
 'güvənmək':['dat','güvənir','trust','Mark the person you trust with the dative.'],
 'qorxmaq':['abl','qorxur','~ afraid of','The source of fear takes the ablative.'],
 'dinləmək':['acc','dinləyir','~ listening to','With dinləmək, the person you listen to is a direct object. Compare qulaq asmaq.'],
 'qulaq asmaq':['dat','qulaq asır','~ listening to','Qulaq asmaq takes the dative. Dinləmək takes a direct object.'],
 'kömək etmək':['dat','kömək edir','~ helping','The person receiving help takes the dative.'],
 'gözləmək':['acc','gözləyir','~ waiting for','English uses “for”. The specific person you wait for is a direct object here.'],
 'inanmaq':['dat','inanır','believe','The person you believe takes the dative.'],
 'zəng etmək':['dat','zəng edir','~ calling','Use the dative for the person receiving a phone call.'],
 'danışmaq':['with','danışır','~ talking to','İlə identifies your conversation partner. Haqqında identifies the topic.'],
 'razılaşmaq':['with','razılaşır','agree with','Use ilə for the person you agree with.'],
 'baxmaq':['dat','baxır','~ looking at','The person you look at takes the dative. Compare görmək, “to see”.'],
 'axtarmaq':['acc','axtarır','~ looking for','The person you are trying to find is a direct object.'],
 'başa düşmək':['acc','başa düşür','understand','The person you understand takes the accusative.'],
 'sevmək':['acc','sevir','love','A particular person you love is a direct object.'],
 'bənzəmək':['dat','bənzəyir','resemble','Use the dative for the person you resemble. Compare fərqlənmək, which takes the ablative.'],
 'fərqlənmək':['abl','fərqlənir','differ from','Use the ablative for the person you differ from. Compare sənə bənzəyirəm, “I resemble you”.'],
 'dəstəkləmək':['acc','dəstəkləyir','support','The person or team you support takes the accusative.'],
 'xatırlamaq':['acc','xatırlayır','remember','A specific person you remember takes the accusative. Xatırlatmaq means to remind.'],
 'qarşılaşmaq':['with','qarşılaşır','run into','Use ilə for someone you meet by chance. Compare sənə rast gəlmək.'],
 'görüşmək':['with','görüşür','~ meeting','Use ilə for the other person in a meeting. Compare səni görürəm, “I see you”.'],
 'qoşulmaq':['dat','qoşulur','~ joining','The person or group you join takes the dative.'],
 'yaxınlaşmaq':['dat','yaxınlaşır','~ approaching','Move towards a person with the dative. Compare ondan uzaqlaşıram, “I’m moving away from them”.'],
 'ayrılmaq':['abl','ayrılır','~ parting ways with','Use the ablative for someone you leave or part ways with.'],
 'gizlənmək':['abl','gizlənir','~ hiding from','Use the ablative for the person you hide from.'],
 'sual vermək':['dat','sual verir','~ asking {person} a question','Direct your question to someone with -a or -ə. Compare sənə sual verirəm and səndən soruşuram.'],
 'xəbər vermək':['dat','xəbər verir','~ letting {person} know','Mark who gets the news with the dative. Compare sənə xəbər verirəm and səni xəbərdar edirəm.'],
 'xəbərdar etmək':['acc','xəbərdar edir','~ informing','The person being informed takes the accusative.'],
 'məsləhət vermək':['dat','məsləhət verir','~ giving {person} advice','Use the dative for the person getting your advice.'],
 'dərs vermək':['dat','dərs verir','~ teaching','Use the dative for the student.'],
 'dərs almaq':['abl','dərs alır','~ taking lessons from','Use the ablative for the teacher you learn from.'],
 'işə götürmək':['acc','işə götürür','~ hiring','The person getting the job takes the accusative. İşə stays the same.'],
 'vaxt ayırmaq':['dat','vaxt ayırır','~ making time for','Use the dative for the person you make time for.'],
 'çay süzmək':['dat','çay süzür','~ pouring {person} some tea','Use the dative for the person receiving the tea.'],
 'şəkil çəkdirmək':['with','şəkil çəkdirir','~ having a photo taken with','Use ilə for the person in the photo with you.'],
 'imkan vermək':['action','imkan verir','~ giving','The whole action takes the dative. The possessive ending tells you who acts.'],
 'icazə vermək':['action','icazə verir','~ allowing','Permission concerns an action. The dative follows the ending for the person performing it.']
};
const labels={acc:'Kimi?',dat:'Kimə?',abl:'Kimdən?',with:'Kimlə?',action:'Nəyə?'};
const cap=(text,lang='az')=>text[0].toLocaleUpperCase(lang)+text.slice(1);
const endings={
 i:['əm','sən','','ik','siniz','lər'],ı:['am','san','','ıq','sınız','lar'],
 ü:['əm','sən','','ük','sünüz','lər'],u:['am','san','','uq','sunuz','lar']
};
function allowed(subject,object){
 const a=subjects.indexOf(subject),b=subjects.indexOf(object);
 return a>=0&&Object.hasOwn(targets,object)&&(b<0||a%3!==b%3);
}
function build(verb,subject,object,action='danışmaq'){
 if(!Object.hasOwn(verbs,verb)||!allowed(subject,object))return;
 const [slot,stem,meaning,why]=verbs[verb],target=targets[object],person=subjects.indexOf(subject);
 const name=cap(subject)+(subject==='o'&&!subjects.includes(object)?',':'');
 const endingAz=endings[stem.at(-2)][person],predicate=stem+endingAz;
 const subjectEn=english[person],be=person===0?'am':'are';
 const enVerb=meaning.replace('~',be);
 const phrase=enVerb.includes('{person}')?enVerb.replace('{person}',target[0]):enVerb+' '+target[0];
 let en=cap(subjectEn+' '+phrase,'en');
 let owner='',parts,choices,command;
 if(slot==='action'){
  if(!Object.hasOwn(actions,action))return;
  const [base,noun,englishAction]=actions[action],idx=noun==='ma'?6:7;
  owner=target[5]+' ';
  parts=[base,noun,...target[idx].split('·')];
  choices=[...new Set(subjects.map(s=>base+noun+targets[s][idx].replace('·','')))];
  if(subject==='sən'&&verb==='imkan vermək'){
   command=[cap(owner)+parts.join('')+' imkan ver','Let '+target[0]+' '+englishAction];
  }
  en+=(verb==='imkan vermək'?' a chance':'')+' to '+englishAction;
 }else{
  parts=target[{acc:1,dat:2,abl:3,with:4}[slot]].split('·');
  choices=target.slice(1,5).map(item=>item.replace('·',''));
 }
 const alternatives=slot==='action'?null:Object.fromEntries(['acc','dat','abl','with'].map((key,i)=>[key,choices[i]]));
 const answer=parts.join(''),az=name+' '+owner+answer+' '+predicate;
 return {verb,subject,object,objectEn:target[0],action,slot,why,question:labels[slot],name,owner,parts,choices,answer,alternatives,stem,endingAz,predicate,az,en,command};
}
// Keep the question and the exercise tied to the same reading of each verb.
function slotFor(verb){return Object.hasOwn(verbs,verb)?verbs[verb][0]:undefined;}
function objectForm(person,slot){
 if(!Object.hasOwn(targets,person))return;
 if(slot==='for'&&person==='onlar')return 'onlar üçün';
 const i={acc:1,dat:2,abl:3,with:4,for:5}[slot];
 if(i)return targets[person][i].replace('·','')+(slot==='for'?' üçün':'');
}
const api={subjects,objects:Object.keys(targets),verbs:Object.keys(verbs),actions:Object.keys(actions),allowed,build,slotFor,objectForm};
root.SozCaseSentences=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
