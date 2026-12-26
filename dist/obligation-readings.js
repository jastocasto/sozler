// The scope of "not" determines whether the action is optional, discouraged
// or forbidden. Azerbaijani marks this on the predicate or on the action.
(function(root){
'use strict';
if(root.SozObligationReadings)return;
const {make}=root.ConjugationEngine||(typeof require==='function'&&require('./conjugation-engine.js'));
const {azKey}=root.SozReadingMatches;
const who=['I','you','they','we','you','they'];
const subjects=['mən','sən','o','biz','siz','onlar'];
const negative=['deyiləm','deyilsən','deyil','deyilik','deyilsiniz','deyillər'];
const join=(...words)=>words.filter(Boolean).join(' ');
const cap=(word,lang)=>word[0].toLocaleUpperCase(lang)+word.slice(1);
const times=[['bu gün','today'],['sabah','tomorrow'],['bu axşam','tonight'],['indi','now'],
 ['hər dəfə','every time'],['hər gün','every day'],['sabah səhər','tomorrow morning'],['hələ','yet']];
const actions=[
 ['come','gəl'],['go','get'],['stay','qal'],['leave','çıx'],['wait','gözlə'],['work','işlə'],
 ['pay','ödə'],['hurry','tələs'],['stop','dayan'],['start','başla'],['answer','cavab ver'],
 ['worry','narahat ol'],['help','kömək et'],['be late','gecik'],['drive','maşın sür'],
 ['do this','bunu et'],['do that','onu et'],['do it','bunu et'],['say this','bunu de'],
 ['say that','onu de'],['forget this','bunu unut'],['forget that','onu unut'],
 ['wait here','burada gözlə'],['stay here','burada qal'],['stay home','evdə qal'],
 ['stay at home','evdə qal'],['work from home','evdən işlə'],['go there alone','oraya tək get']
];
for(const [name,place] of [['home','evə'],['to school','məktəbə'],['to work','işə'],
 ['to practice','məşqə'],['to the meeting','görüşə'],['to class','dərsə'],['to the office','ofisə']]){
 actions.push(['come '+name,place+' gəl'],['go '+name,place+' get']);
}
for(const [object,dat,acc] of [['me','mənə','məni'],['us','bizə','bizi'],['you','sənə','səni'],
 ['them','onlara','onları'],['him','ona','onu'],['her','ona','onu']]){
 actions.push(['call '+object,dat+' zəng et'],['help '+object,dat+' kömək et'],
  ['tell '+object,dat+' de'],['wait for '+object,acc+' gözlə'],['write to '+object,dat+' yaz']);
}
const enActions=new Map(),azActions=new Map(),endings=new Map();
function index(){
 for(const [en,az] of actions){
  const parts=az.split(' '),stem=parts.pop(),prefix=parts.join(' ');
  const row={en,stem,prefix};
  enActions.set(en,row);
  const key=azKey(az);
  // Onu and ona carry no gender.
  if(!azActions.has(key))azActions.set(key,{...row,en:en.replace(/ (?:him|her)$/u,' them')});
 }
 for(const stem of new Set([...enActions.values()].map(a=>a.stem))){
  for(const p of [0,1,2,3,4,5]){
   for(const kind of ['optional','advice','need','compelled']){
    const value=predicate(stem,p,kind),key=azKey(value);
    if(!endings.has(key))endings.set(key,[]);
    endings.get(key).push({p,stem,kind,value});
   }
  }
 }
}
function predicate(stem,p,kind){
 const form=id=>make({stem},id,p,false);
 if(kind==='optional')return join(form('inf_dative'),'məcbur',negative[p]);
 if(kind==='compelled')return join(form('infinitive'),'məcburiyyətində',negative[p]);
 if(kind==='need')return join(form('owned_inf_dat'),'ehtiyac yoxdur');
 return make({stem},'necessity',p,true);
}
function englishModal(text){
 const match=/^(i|you|we|they|he|she) (must not|mustn't|should not|shouldn't|need not|needn't|(?:do|does)(?: not|n't) (?:need|have) to) (.+)$/u.exec(text.toLowerCase().replaceAll('’',"'"));
 if(!match)return;
 const [,subject,modal,action]=match;
 const p={i:0,you:1,he:2,she:2,we:3,they:5}[subject];
 if(/^do/u.test(modal)&&modal.startsWith('does')!==(p===2))return;
 const kind=modal.startsWith('must')?'ban':modal.startsWith('should')?'advice':modal.includes('need')?'need':'optional';
 return {action,p,kind};
}
function english(row,p,kind,time){
 const modal=kind==='ban'?'must not':kind==='advice'?"shouldn't":kind==='need'?"don't need to":"don't have to";
 return join(who[p],modal,row.en,time);
}
function obligationReading(text,lang){
 if(!text||text.length>160||!/^[\p{L} ’']+[.!…]*$/u.test(text.trim()))return;
 const end=text.trim().match(/[.!…]+$/u)?.[0]||'';
 let body=text.trim().replace(/[.!…]+$/u,'').replace(/ +/gu,' ');
 if(lang==='az'&&!/m[eə]cbur|ehtiyac|m[aeə]m[aeə]l/iu.test(body))return;
 const parsed=lang==='en'&&englishModal(body);
 if(lang!=='az'&&!parsed)return;
 if(!enActions.size)index();
 let az,en,row;
 if(parsed){
  const {p,kind,action}=parsed;
  const time=times.find(([,t])=>action.endsWith(' '+t));
  row=enActions.get(time?action.slice(0,-time[1].length-1):action);
  if(!row)return;
  az=join(time?.[0],kind==='ban'&&'qətiyyən',row.prefix,predicate(row.stem,p,kind));
  en=body;
 }else{
  const words=azKey(body).split(' ');
  const subject=subjects.findIndex(s=>azKey(s)===words[0]);
  if(subject>=0)words.shift();
  const time=times.find(([t])=>words.join(' ').startsWith(azKey(t)+' '));
  if(time)words.splice(0,time[0].split(' ').length);
  const emphatic=words[0]==='qetiyyen';
  if(emphatic)words.shift();
  const size=words.length>=3&&endings.has(words.slice(-3).join(' '))?3:1;
  const candidates=endings.get(words.slice(-size).join(' '))?.filter(x=>subject<0||x.p===subject);
  if(candidates?.length!==1)return;
  const {p,kind,stem,value}=candidates[0];
  // The subject of an owned infinitive would use the genitive.
  if((kind==='need'&&subject>=0)||(emphatic&&kind!=='advice'))return;
  row=azActions.get(join(...words.slice(0,-size),azKey(stem)));
  if(!row)return;
  az=join(subject>=0&&subjects[p],time?.[0],emphatic&&'qətiyyən',row.prefix,value);
  en=english(row,p,emphatic?'ban':kind,time?.[1]);
 }
 const aux=row.prefix.split(' ').at(-1);
 const verb=make({stem:row.stem},'infinitive',2,false);
 const word=['zəng','kömək','cavab','narahat'].includes(aux)?join(aux,verb):verb;
 return {az:cap(az,'az')+end,en:cap(en,'en')+end,word,obligation:true};
}

// In an open complement keep the model's object and its case. A final
// "lazım deyil" can wrongly make a prohibition sound optional. Repair
// only an attested positive infinitive in a single, unambiguous clause.
function protectObligation(source,answer,verbLookup){
 const parsed=englishModal(source.trim());
 if(!parsed||!['advice','ban'].includes(parsed.kind))return answer;
 const {action,p,kind}=parsed;
 if(/^(?:only|just|be|have|know|think|believe|seem)\b|\b(?:and|or|but|if|unless|because|that is|not|never|yet|until)\b|[,:;?"“”\n]|[.!]\s/iu.test(action))return answer;
 const result=/^([\p{L} \d-]*?)(\p{L}+m(?:aq|ək)) lazım deyil([.!]?)$/u.exec(answer);
 if(!result||result[1]&&!result[1].endsWith(' '))return answer;
 const [,before,inf,end]=result;
 const stem=inf.toLocaleLowerCase('az').slice(0,-3);
 if(!verbLookup(inf,'v')||/(?:^| )(?:qətiyyən|heç vaxt|və|amma|yaxud) /iu.test(before))return answer;
 const explicit=subjects.indexOf(before.split(' ')[0].toLocaleLowerCase('az'));
 const person=p===1&&explicit===4?4:p;
 if(explicit>=0&&explicit!==person)return answer;
 // Keep light verbs together (qəbul etmək, zəng etmək).
 const word=make({stem},'necessity',person,true);
 if(kind==='ban'&&p===1&&explicit<0)return before+inf+' olmaz'+end;
 return cap(before+word,'az')+end;
}
root.SozObligationReadings={obligationReading,protectObligation};
})(globalThis);
