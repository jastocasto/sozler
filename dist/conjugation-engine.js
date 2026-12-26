/* Azerbaijani inflection rules, gated by dictionary infinitive entries. */
(function(root){'use strict';
const definitions=[
 ['infinitive','Məsdər','Infinitive','form',false,['infinitive']],
 ['present','İndiki zaman','Present','tense',true,['indicative','present']],
 ['past','Şühudi keçmiş','Definite past','tense',true,['indicative','past']],
 ['past_continuous','İndiki zamanın hekayəsi','Past continuous','tense',true,['continuative','indicative','past']],
 ['past_perfect','Nəqli keçmişin hekayəsi','Past perfect','tense',true,['indicative','past','perfect']],
 ['perfect','Nəqli keçmiş','Reported / perfect past','tense',true,['indicative','perfect','perfect-i','present']],
 ['future','Qəti gələcək','Definite future','tense',true,['definite','future','indicative']],
 ['aorist','Qeyri-qəti gələcək','Indefinite future','tense',true,['future','indefinite','indicative']],
 ['necessity','Vacib şəkli','Necessity','mood',true,['obligative','present']],
 ['past_necessity','Vacib şəklinin hekayəsi','Past necessity','mood',true,['obligative','past']],
 ['conditional','Şərt şəkli','Conditional','mood',true,['conditional','present']],
 ['imperative','Əmr şəkli','Imperative','mood',true,['imperative']],
 ['optative','Arzu şəkli','Optative','mood',true,['subjunctive']],
 ['hortative','Lazım şəkli','Obligation / intended action','mood',true,['hortative']],
 ['past_conditional','Şərt şəklinin hekayəsi','Past conditional','mood',true,['conditional','past']],
 ['future_past','Qəti gələcəyin hekayəsi','Definite future in the past','tense',true,['definite','indicative','past-future']],
 ['aorist_past','Qeyri-qəti gələcəyin hekayəsi','Indefinite future in the past','tense',true,['indefinite','indicative','past-future']],
 ['evidential_present','İndiki zamanın rəvayəti','Reported present','tense',true,['evidential','present']],
 ['evidential_past','Keçmiş zamanın rəvayəti','Reported past','tense',true,['evidential','past']],
 ['ability_present','Bacarıq · indiki zaman','Ability · present','mood',true,[]],
 ['ability_past','Bacarıq · keçmiş zaman','Ability · past','mood',true,[]],
 ['ability_future','Bacarıq · gələcək zaman','Ability · future','mood',true,[]],
 ['participle_present','Feli sifət · indiki','Present participle','form',false,['non-past','participle','subjective']],
 ['participle_past','Feli sifət · keçmiş','Past participle','form',false,['participle','past','subjective']],
 ['participle_future','Feli sifət · gələcək','Future participle','form',false,['definite','future','participle','subjective']],
 ['converb_ip','Feli bağlama · -ıb','Converb · -ıb / -ib / -ub / -üb','form',false,['converb']],
 ['converb_araq','Feli bağlama · -araq','Converb · manner','form',false,['modal','participle']],
 ['when','Feli bağlama · -anda','When / on doing','form',false,['general','participle','temporal']],
 ['while','Feli bağlama · -arkən','While doing','form',false,['participle','specific','temporal']],
 ['as','Feli bağlama · -dıqca','As / the more one does','form',false,['intensifier','participle']],
 ['without','Feli bağlama · -madan','Without doing','form',false,[],true],
 ['verbal_noun','Hərəkət adı · -ma','Verbal noun','form',false,['noun-from-verb']],
 ['inf_genitive','Məsdər · yiyəlik hal','Infinitive · genitive','case',false,[]],
 ['inf_dative','Məsdər · yönlük hal','Infinitive · dative','case',false,[]],
 ['inf_accusative','Məsdər · təsirlik hal','Infinitive · accusative','case',false,[]],
 ['inf_locative','Məsdər · yerlik hal','Infinitive · locative','case',false,[]],
 ['inf_ablative','Məsdər · çıxışlıq hal','Infinitive · ablative','case',false,[]],
 ['possessive_past','Feli sifət · -dığım','Possessed past participle','form',true,[]],
 ['possessive_future','Feli sifət · -acağım','Possessed future participle','form',true,[]]
];
const possessedCases=[
 ['nom','adlıq','nominative'],['gen','yiyəlik','genitive'],['dat','yönlük','dative'],
 ['acc','təsirlik','accusative'],['loc','yerlik','locative'],['abl','çıxışlıq','ablative']
];
const rows=definitions.map(([id,az,en,group,personal,tags,negativeOnly])=>({id,az,en,group,personal,tags,negativeOnly:!!negativeOnly}));
// Append the owned forms so links to the existing numeric rows still open the same form.
for(const [kase,az,en] of possessedCases)rows.push({id:'owned_inf_'+kase,bareId:'inf_'+en,az:'Mənsubiyyət · '+az+' hal',en:'Possessed infinitive · '+en,group:'case',personal:true,possessed:true,tags:[],negativeOnly:false});
// Keep the numeric indices used by saved wheel links stable.
for(const [id,az,en] of [
 ['as_soon_as','-an / -ən kimi','As soon as'],
 ['until','-ana / -ənə qədər','Until']
])rows.push({id,az,en,group:'form',personal:false,temporalPhrase:true,tags:[],negativeOnly:false});
// Like the other non-personal forms this also applies to compound verbs.
// Append the row so a saved wheel link still points to the same tense.
rows.push({id:'by_doing',az:'Məsdər · -maqla / -məklə',en:'By doing',group:'form',personal:false,tags:[],negativeOnly:false});
const vowels='aıouəeiöü',lastVowel=s=>[...s].reverse().find(c=>vowels.includes(c))||'ə',endsVowel=s=>vowels.includes(s.slice(-1));
function harmony(s){const v=lastVowel(s),front='əeiöü'.includes(v);return {A:front?'ə':'a',I:'aı'.includes(v)?'ı':'ou'.includes(v)?'u':'öü'.includes(v)?'ü':'i',Q:front?'k':'q',front};}
function pred(s,p,copula=false){const h=harmony(s);return s+[ (endsVowel(s)?'y':'')+h.A+'m','s'+h.A+'n',copula?'d'+h.I+'r':'',(endsVowel(s)?'y':'')+h.I+h.Q,'s'+h.I+'n'+h.I+'z',(copula?'d'+h.I+'r':'')+'l'+h.A+'r'][p];}
function past(s,p){const h=harmony(s);return s+['m','n','',h.Q,'n'+h.I+'z','l'+h.A+'r'][p];}
const soften=s=>s.endsWith('q')?s.slice(0,-1)+'ğ':s.endsWith('k')?s.slice(0,-1)+'y':s;
function futurePersonal(s,p){return pred(p===0||p===3?soften(s):s,p);}
function ownedInfinitive(inf,p,kase){
 const {A,I}=harmony(inf),third=p===2||p===5;
 const stem=p===5?inf+'l'+A+'r'+harmony(A).I:soften(inf)+I+['m','n','','m'+I+'z','n'+I+'z'][p];
 const h=harmony(stem),link=third?'n':'';
 const endings={nom:'',gen:link+h.I+'n',dat:link+h.A,acc:link+h.I,loc:link+'d'+h.A,abl:link+'d'+h.A+'n'};
 return stem+endings[kase];
}
function make(profile,id,p,n){
 const phrase=profile.phrase;
 if(phrase){
  const person=phrase.possessor?2:p;
  // In these idioms the third-person narrative commonly ends in -ıb/-ib/-ub/-üb.
  const row=phrase.possessor&&id==='perfect'?'converb_ip':id;
  return phrase.prefixes[p]+' '+make(phrase.verb,row,person,n||phrase.negativeOnly);
 }
 const s=profile.stem,v=profile.vowelStem||s,h=harmony(s),neg=s+'m'+h.A,b=n?neg:s,alt=n?neg:v,join=t=>alt+(endsVowel(alt)?'y':'')+t,H=harmony(b),inf=b+'m'+H.A+H.Q;
 if(id.startsWith('owned_inf_'))return ownedInfinitive(inf,p,id.slice(10));
 const present=n?s+'m'+h.I+'r':join(h.I+'r'),perfect=b+'m'+H.I+'ş',future=join(H.A+'c'+H.A+H.Q),aorist=n?neg+((p===0||p===3)?'r':'z'):join(h.A+'r'),conditional=b+'s'+H.A,necessity=b+'m'+H.A+'l'+harmony(H.A).I,hortative=join(H.A+'s'+H.I),converb=join(H.I+'b');
 switch(id){
 case 'infinitive':return inf;
 case 'present':return pred(present,p);
 case 'past':return past(b+'d'+H.I,p);
 case 'past_continuous':return past(present+'d'+harmony(present).I,p);
 case 'past_perfect':return past(perfect+'d'+harmony(perfect).I,p);
 case 'perfect':return pred((p===1||p===4)?perfect.slice(0,-1):perfect,p,p===2);
 case 'future':return futurePersonal(future,p);
 case 'aorist':return pred(aorist,p);
 case 'necessity':return pred(necessity,p,true);
 case 'past_necessity':return past(necessity+'yd'+harmony(necessity).I,p);
 case 'conditional':return past(conditional,p);
 case 'past_conditional':return past(conditional+'yd'+harmony(conditional).I,p);
 case 'future_past':return past(future+'d'+harmony(future).I,p);
 case 'aorist_past':{const a=n?neg+'z':join(h.A+'r');return past(a+'d'+harmony(a).I,p);}
 case 'evidential_present':return pred(present+'m'+harmony(present).I+'ş',p);
 case 'evidential_past':return pred(converb+'m'+harmony(converb).I+'ş',p);
 case 'hortative':return pred(hortative,p,true);
 case 'optative':{const a=join(H.A),{I}=harmony(a);return a+['m','s'+H.A+'n','',H.Q,'s'+I+'n'+I+'z','l'+H.A+'r'][p];}
 case 'imperative':return [join(H.I+'m'),b,b+'s'+H.I+'n',join(H.A+H.Q),join(H.I+'n'),b+'s'+H.I+'nl'+H.A+'r'][p];
 case 'ability_present':case 'ability_past':case 'ability_future':{const a=v+(endsVowel(v)?'y':'')+h.A;return a+' '+make({stem:'bil'},id.replace('ability_',''),p,n);}
 case 'as_soon_as':return join(H.A+'n kimi');
 case 'until':return join(H.A+'n'+H.A+' qədər');
 case 'participle_present':return join(H.A+'n');
 case 'participle_past':return perfect;
 case 'participle_future':return future;
 case 'converb_ip':return converb;
 case 'converb_a':return join(H.A);
 case 'converb_araq':return join(H.A+'r'+H.A+H.Q);
 case 'when':return join(H.A+'nd'+H.A);
 case 'while':return join(H.A+'r')+'kən';
 case 'as':return b+'d'+H.I+H.Q+'c'+H.A;
 case 'without':return neg+'d'+h.A+'n';
 case 'by_doing':return inf+'l'+H.A;
 case 'verbal_noun':return b+'m'+H.A;
 case 'inf_genitive':return soften(inf)+harmony(inf).I+'n';
 case 'inf_dative':return soften(inf)+harmony(inf).A;
 case 'inf_accusative':return soften(inf)+harmony(inf).I;
 case 'inf_locative':return inf+'d'+harmony(inf).A;
 case 'inf_ablative':return inf+'d'+harmony(inf).A+'n';
 case 'possessive_past':case 'possessive_future':{const a=id==='possessive_past'?b+'d'+H.I+H.Q:future,z=soften(a),hh=harmony(a);return p===5?a+'l'+hh.A+'r'+harmony(hh.A).I:z+[hh.I+'m',hh.I+'n',hh.I,hh.I+'m'+hh.I+'z',hh.I+'n'+hh.I+'z'][p];}
 default:throw Error('Unknown conjugation row');
 }
}
function phraseProfile(word,profile,verbs){
 if(profile.phrase||profile.blocked||!word.includes(' '))return profile;
 const rules=root.ConjugationPhrases??require('./conjugation-phrases.js');
 const nominal=root.SozMorphology??require('./morphology.js');
 const phrase=rules.review(word,nominal.declension,verbs);
 return phrase?{...profile,phrase,verified:undefined}:profile;
}
function create(data){const cache=new Map();function get(word){if(typeof word!=='string'||!Object.prototype.hasOwnProperty.call(data.verbs,word))return null;if(cache.has(word))return cache.get(word);const profile=phraseProfile(word,data.verbs[word],data.verbs);if(profile.blocked)return profile;const entry={...profile,forms:rows.map(t=>[false,true].map(n=>Array.from({length:6},(_,p)=>make(profile,t.id,p,t.negativeOnly||n))))};cache.set(word,entry);return entry;}
 function form(word,index,person,negative,question=false){
  const entry=get(word),row=rows[index];if(!entry||entry.blocked||!row||person<0||person>5)return null;
  const n=row.negativeOnly||entry.phrase?.negativeOnly||negative;
  let full=entry.forms[index][n?1:0][person];if(question&&row.personal&&!row.possessed)full+='m'+harmony(full).I+'?';
  const phrase=entry.phrase,verb=phrase?.verb||entry;
  const prefix=phrase?.prefixes[person]||'',rest=prefix?full.slice(prefix.length+1):full;
  const base=verb.vowelStem&&rest.startsWith(verb.vowelStem)?verb.vowelStem:verb.stem,space=base.lastIndexOf(' ');
  return {full,stem:base.slice(space+1),prefix:prefix||base.slice(0,space+1).trim(),suffix:rest.slice(base.length),negative:Boolean(n),documented:!question&&!!((entry.verified?.[index]?.[n?1:0]||0)&(1<<person)),source:entry.source,stemSource:entry.stemSource,altered:base!==verb.stem};
 }
 return {get,form,rows};
}
function withDictionary(data,model){
 const evidence=model.verbEvidence||{},stemReview=data.stemReview,vowelStems=stemReview?.vowelStems||{};
 const nodes=model.nodes.filter(node=>(node.pos==='verb'||Object.hasOwn(evidence,node.w))&&/(maq|mək)$/.test(node.w));
 const order=nodes.map(node=>node.w).sort((a,b)=>a.localeCompare(b,'az'));
 const verbs=Object.create(null);
 function profileFor(word,node){
  if(data.verbs[word])return data.verbs[word];
  const stem=word.slice(0,-3),tail=word.split(/[- ]/).at(-1);
  const tailVowelStem=data.verbs[tail]?.vowelStem||vowelStems[tail]||evidence[tail]?.vowelStem;
  const inherited=tailVowelStem&&tail!==word?word.slice(0,-tail.length)+tailVowelStem:stem;
  const reviewed=vowelStems[word];
  const source=node.source;
  const citation=stemReview?.wordSources?.[word]||evidence[word]?.source||source?.url||(source?.head?'https://'+(source.edition||'en')+'.wiktionary.org/wiki/'+encodeURIComponent(source.head)+'#Azerbaijani':null);
  return {stem,vowelStem:reviewed||evidence[word]?.vowelStem||inherited,source:citation,stemSource:reviewed?stemReview.source:evidence[word]?.stemSource};
 }
 for(const node of nodes)verbs[node.w]=profileFor(node.w,node);
 for(const word of order)verbs[word]=phraseProfile(word,verbs[word],verbs);
 // A reviewed alternate infinitive can be conjugated for lookup. The study list
 // and the learner's saved words continue to use the dictionary headword.
 for(const node of nodes){
  for(const alias of node.searchAliases||[]){
   if(!/(maq|mək)$/u.test(alias)||model.byWord.has(alias)||model.lookupAlias?.(alias)!==node)continue;
   const profile=phraseProfile(alias,profileFor(alias,node),verbs);
   if(profile.blocked||verbs[node.w].blocked||(verbs[node.w].phrase&&!profile.phrase))continue;
   verbs[alias]={...profile,headword:node.w};
  }
 }
 return {...data,order,verbs};
}
const api={create,make,rows,harmony,withDictionary};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ConjugationEngine=api;
})(typeof window!=='undefined'?window:globalThis);
