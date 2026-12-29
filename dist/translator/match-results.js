// A score, a margin and an amount won are different constructions.
// Parse a complete result before reading hesab as an account, top as a
// ball or a colon as a clock. Never infer the winner from the score order.
import {numberNames} from './clock-readings.js?v=8e222b5bd698832b';
import '../reading-matches.js?v=5e16978f33ef6149';
const {azKey}=globalThis.SozReadingMatches;
const persons=['mən','sən','o','biz','siz','onlar'];
const enSubjects=['I','you','they','we','you','they'];
const forms={
 win:['qalib gəldim','qalib gəldin','qalib gəldi','qalib gəldik','qalib gəldiniz','qalib gəldilər'],
 lose:['uduzdum','uduzdun','uduzdu','uduzduq','uduzdunuz','uduzdular'],
 draw:['heç-heçə etdim','heç-heçə etdin','heç-heçə etdi','heç-heçə etdik','heç-heçə etdiniz','heç-heçə etdilər'],
 tie:['hesabı bərabərləşdirdim','hesabı bərabərləşdirdin','hesabı bərabərləşdirdi','hesabı bərabərləşdirdik','hesabı bərabərləşdirdiniz','hesabı bərabərləşdirdilər'],
 ahead:['öndəyəm','öndəsən','öndədir','öndəyik','öndəsiniz','öndədirlər'],
 behind:['geridəyəm','geridəsən','geridədir','geridəyik','geridəsiniz','geridədirlər']
};
const past=['idim','idin','idi','idik','idiniz','idilər'];
const verbs=new Map();
for(const [outcome,items] of Object.entries(forms)){
 for(const [i,az] of items.entries())verbs.set(azKey(az),{outcome,i,az});
}
for(const [i,ending] of past.entries()){
 for(const [outcome,stem] of [['ahead','öndə'],['behind','geridə']]){
  const az=stem+' '+ending;
  verbs.set(azKey(az),{outcome,i,az,was:true});
 }
}
const numbers={az:new Map(),en:new Map([['a',1]])};
for(const [i,{en,az}] of numberNames.entries()){
 if(!i)continue;
 numbers.az.set(azKey(az),i);
 numbers.en.set(en.replace('-',' '),i);
}
function margin(raw,lang){
 const m=lang==='az'?/^(.+) (xal|top|qol)$/u.exec(raw):/^(.+) (points?|goals?)$/u.exec(raw);
 if(!m)return;
 const digits=/^[1-9]\d{0,2}$/u.test(m[1]);
 const count=digits?Number(m[1]):numbers[lang].get(m[1].replace('-',' '));
 if(!count)return;
 const points=/^(?:xal|points?)$/u.test(m[2]);
 return {
  az:(digits?m[1]:numberNames[count].az)+' '+(points?'xal':lang==='az'?m[2]:'qol'),
  en:(digits?m[1]:numberNames[count].en)+' '+(points?'point':'goal')+(count===1?'':'s')
 };
}
function score(raw){
 const m=/^(0|[1-9]\d{0,2})\s*[:–-]\s*(0|[1-9]\d{0,2})$/u.exec(raw);
 if(m)return {az:m[1]+':'+m[2]+' hesabı ilə',en:m[1]+'–'+m[2],tied:m[1]===m[2]};
}
const lead=outcome=>outcome==='ahead'||outcome==='behind';
const personIndex={i:0,you:1,he:2,she:2,we:3,they:5};
const copula=(i,was)=>was?(i===0||i===2?'was':'were'):i===0?'am':i===2?'is':'are';
function stateForm(i,outcome,was){
 return was?(outcome==='ahead'?'öndə ':'geridə ')+past[i]:forms[outcome][i];
}
function parseEn(s){
 const full=s.replace(/^i'm /u,'i am ').replace(/^(we|you|they)'re /u,'$1 are ').replace(/^(he|she)'s /u,'$1 is ');
 const match=/^(i|you|we|they|he|she) (.+)$/u.exec(full);
 if(!match)return;
 const [,person,phrase]=match;
 const i=personIndex[person];
 const yesterday=phrase.endsWith(' yesterday');
 const body=phrase.replace(/ yesterday$/u,'');
 let outcome,amount,was=false;
 const state=/^(am|is|are|was|were) (up|ahead|leading|down|behind|trailing) (.+)$/u.exec(body);
 const result=/^(won|lost|drew|tied) (.+)$/u.exec(body);
 if(state){
  was=/^w/u.test(state[1]);
  if(state[1]!==copula(i,was)||yesterday&&!was)return;
  outcome=/^(?:up|ahead|leading)$/u.test(state[2])?'ahead':'behind';
  amount=score(state[3])||margin(state[3].replace(/^by /u,''),'en');
 }else if(/^(?:tied the (?:game|score|match)|equali[sz]ed)$/u.test(body)){
  outcome='tie';
 }else if(result){
  outcome=({won:'win',lost:'lose',drew:'draw',tied:'draw'})[result[1]];
  amount=score(result[2])||(result[2].startsWith('by ')?margin(result[2].slice(3),'en'):null);
 }else return;
 if(outcome!=='tie'&&(!amount||!!amount.tied!==(outcome==='draw')))return;
 const verb=stateForm(i,outcome,was);
 const detail=amount?amount.az+(amount.tied===undefined&&!state?' fərqi ilə ':' '):'';
 return (yesterday?'dünən ':'')+detail+verb;
}
function parseAz(s){
 const m=/^(dunen )?(?:(men|sen|o|biz|siz|onlar) )?(.+)$/u.exec(s);
 if(!m)return;
 const [,day,pronoun,body]=m;
 const pieces=body.split(' ');
 const verb=verbs.get(pieces.slice(-2).join(' '))||verbs.get(pieces.at(-1));
 if(!verb||pronoun&&azKey(persons[verb.i])!==pronoun)return;
 const {i,outcome,az,was}=verb;
 const raw=pieces.slice(0,-az.split(' ').length).join(' ');
 const state=lead(outcome);
 if(state&&day&&!was)return;
 let amount;
 if(raw.endsWith(' hesabi ile'))amount=score(raw.slice(0,-' hesabi ile'.length));
 else if(state)amount=margin(raw,'az');
 else if(/ (?:ferqi ile|ferqle)$/u.test(raw))amount=margin(raw.replace(/ (?:ferqi ile|ferqle)$/u,''),'az');
 if(raw&&!amount||!amount&&!['tie','draw'].includes(outcome))return;
 if(amount&&(outcome==='tie'||!!amount.tied!==(outcome==='draw')))return;
 const subject=enSubjects[i];
 let action=({win:'won',lose:'lost',draw:'drew',tie:'tied the game'})[outcome];
 if(state)action=copula(i===2?5:i,was)+' '+outcome;
 const detail=amount?(amount.tied===undefined?' by ':' ')+amount.en:'';
 return subject+' '+action+detail+(day?' yesterday':'');
}
function finish(s,lang){
 const m=(lang==='en'?/^(?:the )?(?:game|match) ended (.+)$/u:/^(?:oyun|matc) (.+) (?:bitdi|basa catdi)$/u).exec(s);
 if(!m)return;
 if(lang==='en'&&/^in a (?:tie|draw)$/u.test(m[1]))return 'oyun heç-heçə bitdi';
 if(lang==='az'&&/^hec-hece(?: ile)?$/u.test(m[1]))return 'the game ended in a draw';
 const value=score(lang==='az'?m[1].replace(/ hesabi ile$/u,''):m[1]);
 if(value)return lang==='az'?'the game ended '+value.en:'oyun '+value.az+' başa çatdı';
}
// "How many points did we win?" asks for the points received.
// Only a margin question licenses fərqi ilə.
function question(key,lang){
 if(lang==='en'){
  if(/^what(?: is|'s) the score$/u.test(key))return 'hesab neçədir';
  const m=/^how many (points|goals) (am|is|are|was|were|did) (i|you|we|they|he|she) (ahead|behind|win|lose)( by)?$/u.exec(key);
  if(!m)return;
  const [,unit,aux,who,action,by]=m;
  const i=personIndex[who],was=aux.startsWith('w'),state=lead(action);
  if(state?aux!==copula(i,was):aux!=='did'||!by)return;
  return 'neçə '+(unit==='points'?'xal':'qol')+(state?' ':' fərqi ilə ')+stateForm(i,action,was);
 }
 if(key==='hesab necedir')return 'what is the score';
 const m=/^(?:(men|sen|o|biz|siz|onlar) )?nece (xal|qol|top)( ferqi ile| ferqle)? (.+)$/u.exec(key);
 if(!m)return;
 const verb=verbs.get(m[4]);
 if(!verb||m[1]&&azKey(persons[verb.i])!==m[1])return;
 const {i,outcome,was}=verb;
 const state=lead(outcome);
 if(state?m[3]:!m[3]||!['win','lose'].includes(outcome))return;
 const aux=state?copula(i===2?5:i,was):'did';
 return 'how many '+(m[2]==='xal'?'points':'goals')+' '+aux+' '+enSubjects[i]+' '+outcome+(state?'':' by');
}
export function matchResult(body,lang,end){
 const key=lang==='az'?azKey(body):body.toLowerCase().replaceAll('’',"'");
 const ask=question(key,lang);
 if(!ask&&end.includes('?'))return;
 const out=ask||finish(key,lang)||(lang==='az'?parseAz(key):parseEn(key));
 if(!out)return;
 const to=lang==='az'?'en':'az';
 const row={[lang]:body+end,[to]:out[0].toLocaleUpperCase(to)+out.slice(1)+(end||(ask?'?':'')),word:'hesab',completeClause:true};
 // Restore only exact folded forms, keeping the caller's word order.
 if(lang==='az')row.az=row.az.replace(/\p{L}+/gu,w=>{
  const fixed=spellings.get(azKey(w));
  if(!fixed)return w;
  return /^\p{Lu}/u.test(w)?fixed[0].toLocaleUpperCase('az')+fixed.slice(1):fixed;
 });
 return row;
}
const spellings=new Map();
for(const words of [...Array.from(verbs.values(),v=>v.az),...persons,...numberNames.map(n=>n.az),
 'dünən fərqi fərqlə ilə hesabı oyun matç heç-heçə başa çatdı neçə neçədir']){
 for(const w of words.split(/[- ]/u))spellings.set(azKey(w),w);
}
