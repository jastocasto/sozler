/* Small dependency-free data layer, also usable by Node for verification. */
(function (root) {
'use strict';
// Fold to plain lowercase letters for search. Azerbaijani-specific lowercasing
// only differs for I/İ, and both end as "i" after folding, so the faster
// toLowerCase gives the same result (scripts/build_runtime.cjs checks this).
const FOLD={'ı':'i','ə':'e','ö':'o','ü':'u','ğ':'g','ş':'s','ç':'c'};
const normalize = s => {const folded=String(s || '').toLowerCase().replace(/[ıəöüğşç]/g,c=>FOLD[c]);return /[^\x00-\x7f]/.test(folded)?folded.normalize('NFKD').replace(/[\u0300-\u036f]/g,''):folded;};
const usageEvidence=typeof module==='object'&&module.exports?require('./usage-evidence.js'):root.SozUsageEvidence;
// Only offer whole spellings observed for a reviewed word. Literal dictionary entries keep priority.
function chatReading(query) {
 const text=query.trim().normalize('NFC'), forms=usageEvidence?.chatSpellings;
 if(!forms)return null;
 for(const key of [text.toLocaleLowerCase('az'),text.toLowerCase()]){
  if(Object.hasOwn(forms,key))return forms[key];
 }
 return null;
}
// A lookup spelling points to an existing word without adding a dictionary entry or connection.
const lookupSpellings=new Map([
 ['vehdeti-vucud','vəhdəti-vücud'],['guzel','gözəl'],['gozel','gözəl'],['geci tezi','geci-tezi'],['geci tezi olmaq','geci-tezi olmaq'],['gec tez','gec-tez'],
 ['nagayirmaq','nağayırsan'],['ne qayirirsan','nağayırsan'],['qadan alim','qadanı alım'],['qadan alaram','qadanı alaram'],
 ['qurbanin olum','qurban olum'],['sene qurban olum','qurban olum'],['neynirsen','neynirsən'],['ne var ne yox','nə var, nə yox'],
 ['elemik','eləmək'],['etmik','etmək'],['hemd elemik','həmd etmək'],['hemd elemek','həmd etmək'],['hemd etmik','həmd etmək'],
 ['haqq-talaa','Haqq-Taala'],['haqq teala','Haqq-Taala'],['haqq taala','Haqq-Taala'],['haqq-teala','Haqq-Taala'],
 ['haqq-taala','Haqq-Taala'],['xudavend rebb','Xudavənd Rəbb'],['yehova','Yahve'],['adonay','xudavənd'],
 ['el-sadday','Külli-İxtiyar Allah'],['elyon','Haqq-Taala'],['himdem','həmdəm'],
 // Loanword spellings and spoken forms of words the atlas already defines.
 ['meylli','meyilli'],['aksessuar','aksesuar'],['qoroskop','horoskop'],['kopyalamaq','kopiyalamaq'],['dietoloq','diyetoloq'],['stamm','ştam'],
 ['ekspress','ekspres'],['sosse','şose'],['antioksidan','antioksidant'],['brokkoli','brokoli'],['tsikl','sikl'],['hissiyat','hissiyyat'],
 ['atraksion','attraksion'],['xokkey','hokkey'],['itgi','itki'],['litsey','lisey'],['kurrikulum','kurikulum'],['kross','kros'],['cesus','casus'],
 ['multimediya','multimedia'],['xaker','haker'],['kopiya','kopya'],['genefond','genofond'],['hesarat','həşərat'],['loqistika','logistika'],
 ['eliptik','elliptik'],['kuryoz','kurioz'],['rominq','rouminq'],['nakaut','nokaut'],['kompress','kompres'],['kargo','karqo'],['istah','iştaha'],
 ['stress','stres'],['router','ruter'],['spazm','spazma'],['eseblesdirmek','əsəbiləşdirmək'],['ayaquste','ayaqüstü'],['paqon','poqon'],
 ['behmez','bəkməz'],['kist','kista'],['kabina','kabinə'],['epitel','epiteli'],['orientasiya','oriyentasiya'],['cagrilmaq','çağırılmaq'],
 ['diqte','diktə'],['viklyucatel','vklyuçatel'],['udlinitel','udinitel'],['podval','padval'],
 ['mikrovolnovka','mikrovalnovka'],['xolodilnik','xolodelnik'],['xoladilnik','xolodelnik'],['kalonka','kolonka'],['rastamojka','rastamoşka'],
 ['buxqalter','buxalter'],['krossovka','krosovka'],['krasovka','krosovka'],['krossovki','krosovka'],['pamidor','pomidor'],['koment','komment'],
 ['kament','komment'],['vloqer','vloger'],['bloger','bloqer'],['qantel','hantel'],['qutarmaq','qurtarmaq'],['asvalt','asfalt'],['yupka','yubka'],
 ['kiprik','kirpik'],['biyabir','biabır'],['papagan','papaqan'],['mindar','mundar'],['savet','sovet'],['mator','motor'],['krovat','kravat'],
 ['jaluzi','jalüz'],['trusi','trusu'],['deyqe','dəqiqə'],['seyfe','səhifə'],['mehle','məhəllə'],['qesey','qəşəng'],['razetka','rozetka'],
 ['razekta','rozetka'],['razdvelka','razdevalka'],['yesla','yeşka'],['sehman','sahman']
]);
// A misspelling can find the idiom without changing how a printed passage is read.
const searchSpellings=new Map([
 ['yolla salmaq','yola salmaq'],['sozunden goturulmusdur','sözündən götürülmək'],
 ['sozden goturulmek','sözündən götürülmək'],['sadligindan siti etmek','şadlığından şitlik etmək']
]);
const helperSpellings=new Set(['eləmək','etmək','eləmık','etmık','elemek','elemik','etmek','etmik','elemık']);
function actionSpellings(query,folded) {
 if(!helperSpellings.has(query.split(/\s+/u).at(-1)))return [];
 const match=folded.match(/^(.*\s+)?(elemek|elemik|etmek|etmik)$/u);
 if(!match)return [];
 const prefix=match[1]?.trim().replace(/\s+/g,' ')||'';
 const only=match[2].startsWith('ele')?['elemek','etmek']:['etmek','elemek'];
 return prefix?only.map(word=>prefix+' '+word):only;
}
function actionPriority(node,action,otherAction) {
 if(node.key!==action&&node.key!==otherAction)return 0;
 if(!/(?:^| )(eləmək|etmək)$/u.test(node.lower))return 0;
 return node.key===action?2:1;
}
function isPreferredSearchResult(query,node) {
 const spelling=query.trim().toLocaleLowerCase('az'),folded=normalize(spelling);
 return node.w===chatReading(query)||node.w===searchSpellings.get(folded)||actionPriority(node,...actionSpellings(spelling,folded))>0||typedMatch(query,folded,node);
}
// The query names this headword in another script, with a keyboard habit, or
// with its hyphen typed as a space or left out.
function typedMatch(query,folded,node) {
 if(node.key===folded)return false;
 if(/[ -]/u.test(node.key)&&compactKey(node.key)===compactKey(folded))return true;
 return Boolean(typedAzerbaijani)&&typedAzerbaijani.searchForms(query).some(form=>normalize(form)===node.key);
}
// Another way of typing a headword: another script or keyboard habit
// (typed-azerbaijani.js), or a compound typed with a space or run together
// instead of its hyphen (“əməlli başlı”, “əməllibaşlı” for əməlli-başlı).
const typedAzerbaijani=typeof module==='object'&&module.exports?require('./typed-azerbaijani.js'):root.SozTypedAzerbaijani;
const compactKey=key=>key.replace(/[ -]/gu,'');
function compactEntryLookup(nodes){
 let table=null;
 return key=>{
  if(!table){table=new Map();for(const node of nodes)if(/[ -]/u.test(node.key)){const k=compactKey(node.key);if(!table.has(k))table.set(k,node);}}
  return table.get(key);
 };
}
const noTypedForms={keys:new Set(),node:null,prefix:()=>false};
// Compare the spelling people typed, including the first letter. Distance is in
// tenths of an edit. A swap is one slip, and a doubled letter or a familiar
// sound substitution should cost less than replacing an unrelated letter.
// Look up the costs in the inner loop without allocating strings per letter.
function substitutionTable(az){
 const costs=new Uint8Array(26*26).fill(10);
 const pair=(a,b,cost)=>{costs[a*26+b]=costs[b*26+a]=cost;};
 for(let i=0;i<26;i++)pair(i,i,0);
 for(const row of ['qwertyuiop','asdfghjkl','zxcvbnm']){
  for(let i=1;i<row.length;i++)pair(row.charCodeAt(i-1)-97,row.charCodeAt(i)-97,8);
 }
 if(az)for(const p of ['ae','gq','kq','hx','cj','bp','dt','kx','vf','sz'])pair(p.charCodeAt(0)-97,p.charCodeAt(1)-97,5);
 return costs;
}
const azCosts=substitutionTable(true),enCosts=substitutionTable(false);
const gapCost=(s,i)=>s[i]===s[i-1]?4:'aeiou'.includes(s[i])?9:10;
function editCost(a,b,limit,rows,costs){
 let before=rows[0],prev=rows[1],row=rows[2];
 const insert=rows[3];
 prev[0]=0;
 for(let j=1;j<=b.length;j++){
  insert[j]=gapCost(b,j-1);
  prev[j]=prev[j-1]+insert[j];
 }
 for(let i=1;i<=a.length;i++){
  const remove=gapCost(a,i-1),offset=(a.charCodeAt(i-1)-97)*26-97;
  let best=row[0]=prev[0]+remove;
  for(let j=1;j<=b.length;j++){
   let cost=prev[j-1]+costs[offset+b.charCodeAt(j-1)];
   if(prev[j]+remove<cost)cost=prev[j]+remove;
   if(row[j-1]+insert[j]<cost)cost=row[j-1]+insert[j];
   if(i>1&&j>1&&before[j-2]+6<cost){
    // A transposition may also involve a sound-alike (maulim → müəllim).
    const swap=costs[offset+b.charCodeAt(j-2)]+costs[(a.charCodeAt(i-2)-97)*26+b.charCodeAt(j-1)-97];
    if(swap<=5&&before[j-2]+6+swap<cost)cost=before[j-2]+6+swap;
   }
   row[j]=cost;
   if(cost<best)best=cost;
  }
  if(best>limit)return limit+1;
  const temp=before;before=prev;prev=row;row=temp;
 }
 return prev[b.length];
}

// A letter mask rejects unrelated candidates before the edit calculation.
// Repeated letters share a bit. Their actual count and order still matter above.
function letterMask(key){
 let mask=0;
 for(let i=0;i<key.length;i++)mask|=1<<(key.charCodeAt(i)-97);
 return mask;
}
function tooMany(bits,max){
 while(bits&&max>0){bits&=bits-1;max--;}
 return bits!==0;
}
const plainSpelling=key=>key.replace(/[\s,'’‐‑–-]/gu,'');
// Look up short, independent English senses, not words lifted out of a
// definition. Primary text is always available once the text index arrives.
// Reading extra meaning shards here would make results depend on tap history.
function englishTerms(n){
 if(n.nameOnly||!n.en)return [];
 const terms=[];
 for(const part of n.en.toLowerCase().replace(/\s*\([^()]*\)/gu,'').split(/[,;]/u,6)){
  const key=part.trim().replace(/^(?:to|a|an|the) /u,'').replace(/[.!]$/u,'');
  if(/^[a-z]{3,32}(?: [a-z]+){0,2}$/u.test(key)&&
     !/^(?:used|having|someone|something|who|which|one|that|with|from|are|and|for|see|not|such|the|including) /u.test(key)&&
     !terms.includes(key))terms.push(key);
 }
 return terms;
}
function spellingIndex(nodes){
 const heads=[],glosses=[];
 let prepared=0,translated=0;
 function add(table,node,key,form=null,term=null,secondary=false){
  if(!key||!/^[a-z]{3,40}$/.test(key))return;
  (table[key.length]??=[]).push({node,key,mask:letterMask(key),form,term,secondary});
 }
 function addGloss(n){
  englishTerms(n).forEach((term,i)=>add(glosses,n,plainSpelling(term),null,term,i>0));
 }
 // Follow prepareSearch's idle slices. Meanings can arrive after the headwords.
 function prepare(end=nodes.length,textEnd=nodes.length){
  for(;prepared<end;prepared++){
   const n=nodes[prepared];add(heads,n,plainSpelling(n.key));
  }
  for(;translated<textEnd;translated++){
   addGloss(nodes[translated]);
  }
 }
 function refreshGloss(n,previous){
  if(!translated||nodes.indexOf(n)>=translated)return;
  for(const term of previous){
   const bucket=glosses[plainSpelling(term).length];
   const i=bucket?.findIndex(entry=>entry.node===n&&entry.term===term);
   if(i>=0)bucket.splice(i,1);
  }
  addGloss(n);
 }
 // The forms archive contains attested inflections, each linked to a headword.
 // Index them only once, and show the corrected form alongside its base word.
 function addForms(forms,byWord){
  for(const [word,records] of forms){
   if(word.length<5||byWord.has(word))continue;
   for(const record of records){
    const base=byWord.get(record.lemma||record.base);
    if(base)add(heads,base,plainSpelling(record.key||normalize(word)),word);
   }
  }
 }
 function closest(query,folded,typed,accept,commonness,hasPrefix){
  if(query.length>55)return [];
  const words=query.split(/\s+/u).length;
  if(words>5)return [];
  const forms=new Set([folded,...typed.keys].map(plainSpelling).filter(s=>/^[a-z]{3,36}$/.test(s)));
  if(!forms.size)return [];
  // Retain evidence from letters the user *did* type on an Azerbaijani
  // keyboard. Missing accents stay optional for Latin-only input.
  const accents=new Set(query.toLowerCase().match(/[ıəöüğşç]/g));
  const matches=new Map(),rows=Array.from({length:4},()=>new Uint16Array(41));
  function compare(s,english){
   const length=s.length,mask=letterMask(s);
   const skeleton=!english&&length<8&&!/[aeiou]/.test(s);
   const edits=length<=4?1:length<=7?2:length<=12?3:4;
   const limit=english?(length<5?6:length<8?10:16):
    length===3?10:length===4?12:length===5?16:length<=7?20:length<=10?24:length<=14?30:36;
   const table=english?glosses:heads,costs=english?enCosts:azCosts;
   const different=english?Math.floor(limit/8):Math.max(2,edits);
   for(let size=Math.max(3,length-edits);size<=length+(skeleton?length:edits);size++){
    for(const {node,key,mask:bits,form,term,secondary} of table[size]||[]){
     if(tooMany(mask&~bits,different)||tooMany(bits&~mask,skeleton?4:different))continue;
     if(!english&&size>length&&key.startsWith(s)&&(form||node.key.startsWith(s)))continue;
     if(node.nameOnly&&length<4||form&&length<5)continue;
     const consonants=skeleton&&size>length&&!(mask&~bits)&&key.replace(/[aeiou]/g,'')===s;
     if(size>length+edits&&!consonants)continue;
     const cost=consonants?5+size-length+(s[0]===key[0]?0:3):editCost(s,key,limit,rows,costs);
     if(cost>limit||form&&cost>10||node.nameOnly&&cost>10||accept&&!accept(node))continue;
     // Don't turn a short sentence like "I am" into a guessed single word.
     if(english&&(term.split(' ').length!==words||secondary&&cost>10))continue;
     if(words>1&&cost&&((term||form||node.w).split(/\s+/u).length!==words||length<8&&cost>10))continue;
     const rank=commonness(node);
     if(english&&cost&&rank>10000&&node.quality!=='curated')continue;
     const usage=rank<=500?-2:rank<=2000?-1:rank<=5000?0:rank<=15000?1:3;
     let score=cost+usage+(node.nameOnly?3:0)+(english&&cost?1:0)+(secondary?3:0)+(form?4:0);
     for(const c of accents)if(!(form||node.lower).includes(c))score+=3;
     // An omitted letter inside a word is more likely than changing both ends.
     if(!skeleton&&size===length+1&&s[0]===key[0]&&s[length-1]===key[size-1]&&cost<=10)score-=2;
     const old=matches.get(node);
     if(!old||old.score>score)matches.set(node,{node,cost,score,rank,spelling:term||form||node.w});
    }
   }
  }
  for(const form of [...forms].slice(0,4))compare(form,false);
  if(/^[A-Za-z]{3,32}(?: [A-Za-z]+){0,2}$/u.test(query)&&folded.length<=36)compare(plainSpelling(folded),true);
  // The query can itself be an unfinished word with a typo. Only retry
  // longer completions when both literal prefixes and whole words failed.
  if(!hasPrefix&&!matches.size&&/^[a-z]{6,30}$/.test(folded)){
   const start=folded.slice(0,3),end=folded.slice(-3);
   const len=folded.length,mask=letterMask(folded);
   for(const bucket of heads.slice(len+2))for(const {key,mask:bits,node,form} of bucket||[]){
    if(form||tooMany(mask&~bits,1)||accept&&!accept(node))continue;
    if(!key.startsWith(start)&&!key.slice(0,len+1).includes(end))continue;
    const cost=Math.min(...[-1,0,1].map(d=>editCost(folded,key.slice(0,len+d),10,rows,azCosts)));
    if(cost<=10)matches.set(node,{node,cost,score:cost+key.length-len,rank:commonness(node),spelling:node.w});
   }
  }
  const sorted=[...matches.values()].sort((a,b)=>Number(!!a.cost)-Number(!!b.cost)||
   a.score-b.score||a.cost-b.cost||a.rank-b.rank||a.node.w.length-b.node.w.length);
  if(!sorted.length)return [];
  return sorted.filter(match=>sorted[0].cost?match.score<=sorted[0].score+7:!match.cost).slice(0,5);
 }
 return {prepare,refreshGloss,closest,addForms};
}

// The build-time dictionary and the compact browser model share the same
// precedence. Guesses belong to the search results only, never resolveWord.
function makeSearch({nodes,byWord,formsByWord,aliases,lookupAlias,compactLookup,index,prepare,compare,commonness=()=>Infinity}){
 index.addForms(formsByWord,byWord);
 return function search(q,limit=10,accept=null,hints=null){
  const query=q.trim().normalize('NFC'),s=normalize(query),exact=query.toLocaleLowerCase('az');
  if(!s||limit<=0)return [];
  prepare();
  const typed=typedSearch(query,s,lookupAlias,byWord,compactLookup);
  const alternate=lookupAlias(query)||byWord.get(searchSpellings.get(s)||lookupSpellings.get(s)||aliases[exact]||chatReading(query))||typed.node;
  const [action,otherAction]=actionSpellings(exact,s);
  const buckets=Array.from({length:4},()=>[]);
  for(const n of nodes){
   const score=n.lower===exact?0:n.key===s||n===alternate||typed.keys.has(n.key)||actionPriority(n,action,otherAction)>0?1:
    n.key.startsWith(s)||typed.prefix(n.key)?2:n.key.includes(s)?3:4;
   if(score<4&&(!accept||accept(n)))buckets[score].push(n);
  }
  const results=[];
  // In a folded tie respect the letters the user actually wrote. For
  // example aci needs one missing mark for acı, but two for açı.
  function marks(n){
   if(n.key!==s)return 0;
   let cost=0;
   for(let i=0;i<exact.length;i++)if(n.lower[i]!==exact[i])cost+=exact[i]===s[i]?1:3;
   return cost;
  }
  function append(bucket){
   if(results.length>=limit)return;
   bucket.sort((a,b)=>actionPriority(b,action,otherAction)-actionPriority(a,action,otherAction)||
    (bucket===buckets[1]&&a.key===s&&b.key===s?marks(a)-marks(b):0)||
    Number(a.quality!=='curated')-Number(b.quality!=='curated')||Number(a.pos==='form')-Number(b.pos==='form')||
    commonness(a)-commonness(b)||a.w.length-b.w.length||compare(a,b));
   for(const n of bucket){
    if(!results.includes(n))results.push(n);
    if(results.length>=limit)break;
   }
  }
  append(buckets[0]);append(buckets[1]);
  // A dropped double consonant can itself be a real word (sir / sirr).
  // Offer the other spelling without redirecting the exact word or its ID.
  if(results.length&&results.length<limit&&/^[a-zəğıöüşç]{3,20}$/u.test(exact)){
   const nearby=[];
   for(let i=0;i<exact.length;i++){
    if(/[aeəıioöuü]/u.test(exact[i]))continue;
    if(exact[i]===exact[i-1])continue;
    const delta=exact[i]===exact[i+1]?1:0;
    const other=byWord.get(exact.slice(0,i)+exact[i]+exact.slice(i+2*delta));
    if(other&&!other.nameOnly&&!results.includes(other)&&!nearby.includes(other)&&(!accept||accept(other)))nearby.push(other);
   }
   append(nearby);
  }
  const prefixes=buckets[2];
  if(!results.length){
   const near=index.closest(query,s,typed,accept,commonness,prefixes.length>0);
   // Keep ordinary autocomplete useful. A close correction can beat a
   // distant completion, but still leave room for words starting this way.
   if(near.length&&prefixes.length&&near[0].cost){
    prefixes.sort((a,b)=>commonness(a)-commonness(b)||a.w.length-b.w.length||compare(a,b));
    const strong=near[0].score<=4&&prefixes[0].key.length>s.length+2;
    if(!strong)results.push(...prefixes.splice(0,Math.min(limit,prefixes.length>=4&&near[0].score>6?2:1)));
    near.length=Math.min(near.length,3);
   }
   for(const match of near){
    if(results.length>=limit)break;
    if(results.includes(match.node))continue;
    results.push(match.node);
    if(match.cost)hints?.set(match.node,match.spelling);
   }
  }
  append(prefixes);append(buckets[3]);
  // A full scan of definitions is only needed when the word hits don't fill
  // the menu. In particular, typing the first few letters stays inexpensive.
  if(results.length<limit){
   const starts=[],contains=[];
   for(const n of nodes){
    const az=n.azerbaijani||'',en=n.english||'';
    if(!en.includes(s)&&!az.includes(s)||accept&&!accept(n))continue;
    (en.startsWith(s)||az.startsWith(s)?starts:contains).push(n);
   }
   append(starts);append(contains);
  }
  return results;
 };
}
function typedSearch(query,folded,lookupAlias,byWord,compactLookup){
 const forms=typedAzerbaijani?typedAzerbaijani.searchForms(query):[];
 const keys=new Set(forms.map(normalize).filter(key=>key&&key!==folded));
 let node=compactLookup(compactKey(folded))||null;
 for(const form of forms){
  if(node)break;
  node=lookupAlias(form)||byWord.get(lookupSpellings.get(normalize(form)))||compactLookup(compactKey(normalize(form)))||null;
 }
 if(!keys.size&&!node)return noTypedForms;
 const starts=[...keys].filter(key=>key.length>=3).slice(0,4);
 return {keys,node,prefix:key=>starts.some(start=>key.startsWith(start))};
}
function buildEntryLookup(nodes){
 const key=text=>normalize(text.trim().replace(/\s+/gu,' ')),aliases=new Map();
 for(const node of nodes){
  if(!node.searchAliases)continue;
  for(const alias of node.searchAliases){
   const spelling=key(alias),previous=aliases.get(spelling);
   if(previous&&previous!==node)throw new Error('Conflicting entry lookup: '+alias);
   aliases.set(spelling,node);
  }
 }
 return query=>aliases.get(key(query));
}
// Generated descriptions of a word's parts provide no lexical sense.
const formationOnly=/^(?:(?:the )?(?:recessive|reflexive|reciprocal|middle)(?: voice)? form of|(?:reflexive|recessive) of)\b|^[«“][^»”]+[»”] (?:felinin|feilinin) (?:qayıdış|qarşılıq-birgəlik) (?:növü|forması)|sözlərindən\s+(?:düzələn|yaranan|əmələ gələn)\s+(?:mürəkkəb|qoşa)\s+söz\b|sözlərindən ibarət birləşmə|ön hissəsi artırılmaqla düzələn söz|şəkilçisi ilə düzələn (?:isim|sifət|zərf)(?:[.!?]|$)|^(?:\(?[\w /-]+: )?(?:paired compound of|compound of|compound (?:word )?(?:formed|made) (?:from|of)|phrase made of|combination of|(?:verbal|action) noun of|passive(?: form)? of|causative(?: form)? of|(?:past |present )?participle of|(?:forceful |imperative )?(?:imperative|forceful form) of|[a-z]+ formed from)\b|\b(?:verbal noun of|passive(?: form)? of|causative(?: form)? of)\b|\b(?:being|turn into|made of) (?:a )?compound of\b|felinin (?:məchul(?: və ya qayıdış)?|icbar) (?:növü|forması)|felindən düzələn feli (?:isim|sifət|bağlama)|felinin bildirdiyi hərəkət və ya proses|hərəkətinə (?:məruz qalmaq|səbəb olmaq)|şifahi (?:ad[ıi]|isim|ismi)(?=\W|$)|^(?:passiv (?!olmaq|qalmaq)|səbəbkarı )\S+m[əa][kq]\b|\S+m[əa][kq](?:[ıiuü]n)?(?:\s+\([^)]*\))? (?:passiv|səbəbkarı)\b/iu;
const repeatedWord=/^\s*[«“][^»”]+[»”]\s+sözünün təkrarı ilə düzələn (?:qoşa söz|zərf|sifət|isim):\s*/iu;
// A semicolon inside a quoted glossary gloss is not the start of a new sense.
const senseBreak=/;\s*(?![^()]*\))/u;
// Dictionary templates can point back to the component words of a literal expression.
const componentPointer=/(?:^|;\s*)(?:used other than figuratively or idiomatically\s*:\s*see\s|məcazi və ya idiomatik mənadan başqa işlənir\s*:\s*bax\s)/iu;
// Printed/generated layers sometimes put the actual meaning after a word-formation label.
const formationLead=/^[«“][^»”]+[»”](?: və [«“][^»”]+[»”])? söz(?:ündən|lərindən)(?: -[\p{L}-]+ şəkilçisi ilə)? düzələn (?:sifət|fel|isim|zərf|kiçiltmə|söz):\s*/u;
const bareAbstract=/^[«“][^»”]+[»”] sözündən düzələn mücərrəd isim[.]?$/u;
function meaningText(value) {
 if (!value) return value;
 if(bareAbstract.test(value.trim())||/^(?:abstract noun from\s|\S+m(?:aq|ək)(?:[ıiuü]n)? (?:fel[i]? adı|səbəbkarı)(?=[\s.:“(]|$))/iu.test(value.trim()))return '';
 const text=value.replace(repeatedWord,'').replace(formationLead,'').trim()
  .replace(/^(?:the )?(?:act(?: or process)?|process) of\s+(?=[a-z-]+ing\b)/iu,'')
  .replace(/, with the (?:prefix|suffix) [a-z-]+\.?$/iu,'');
 if(!formationOnly.test(text)&&!componentPointer.test(text))return text;
 return text.split(senseBreak).filter(part=>!formationOnly.test(part.trim())&&!componentPointer.test(part.trim())&&!/^bu hərəkət/iu.test(part.trim())).join('; ');
}
const derivationLabels={
 action:/^(?:verbal noun of|(?:the )?act or process of)\b|feli isim; bu hərəkətin|felindən düzələn feli isim|felinin bildirdiyi hərəkət və ya proses|şifahi (?:ad[ıi]|isim|ismi)(?=\W|$)/imu,
 passive:/\bpassive(?: form)? of\b|felinin məchul|hərəkətinə məruz qalmaq|(?:^|\s)passiv ?(?: |$)/iu,
 causative:/\bcausative(?: form)? of\b|felinin icbar|hərəkətinə səbəb olmaq|səbəbkarı/iu
};
function lexicalVerbGloss(value,englishRules){
 if(!value||!englishRules)return null;
 const first=value.replace(/\([^)]*\)/g,'').split(/[;,.:!?]/u)[0].trim();
 // Keep the action after an object such as "someone or something".
 const direct=first.replace(/\b(?:someone or something|somebody or something)\b/gi,'someone')
  .replace(/\bsomeone else\b/gi,'someone').split(/ or to | and to /iu)[0];
 if(/^(?:to |)(?:of|from|in|by|for|with|an?|the|someone|something)\b/iu.test(direct))return null;
 const phrase=/^to\s+/i.test(direct)?direct.slice(3):direct;
 if(!/^[a-z]+(?:[ '-][a-z][a-z'’-]*)*$/i.test(phrase))return null;
 if(!/^to\s/i.test(direct)&&phrase.includes(' '))return englishRules.baseFromGloss('to '+phrase);
 return phrase.toLowerCase();
}
const passiveHeads={
 'almaq':'alınmaq','atmaq':'atılmaq','asmaq':'asılmaq','baxmaq':'baxılmaq','bildirmək':'bildirilmək',
 'bağlamaq':'bağlanmaq','bölmək':'bölünmək','buraxmaq':'buraxılmaq','çəkmək':'çəkilmək','deyilmək':'deyilmək',
 'demək':'deyilmək','etmək':'edilmək','eşitmək':'eşidilmək','gətirmək':'gətirilmək','görmək':'görülmək',
 'götürmək':'götürülmək','göndərmək':'göndərilmək','göstərmək':'göstərilmək','hazırlamaq':'hazırlanmaq',
 'kəsmək':'kəsilmək','oxumaq':'oxunmaq','qilmaq':'qılınmaq','qılmaq':'qılınmaq','qoymaq':'qoyulmaq',
 'qurmaq':'qurulmaq','salmaq':'salınmaq','saxlamaq':'saxlanmaq','söyləmək':'söylənmək','tapmaq':'tapılmaq',
 'tapşırmaq':'tapşırılmaq','tikmək':'tikilmək','tökmək':'tökülmək','tutmaq':'tutulmaq','vermək':'verilmək',
 'vurmaq':'vurulmaq','yapmaq':'yapılmaq','yazmaq':'yazılmaq','yemək':'yeyilmək','yerləşdirmək':'yerləşdirilmək',
 'yığmaq':'yığılmaq','yumaq':'yuyulmaq','çatdırmaq':'çatdırılmaq','endirmək':'endirilmək','yönəltmək':'yönəldilmək'
};
function semanticDerivations(nodes,byWord,englishRules){
 const seen=new Set(),active=new Set(),lower=s=>s.toLocaleLowerCase('az');
 const cap=s=>s.charAt(0).toLocaleUpperCase('az')+s.slice(1);
 function repair(node){
  if(seen.has(node)||active.has(node))return;
  active.add(node);
  const text=[node.en,node.az].join('\n');
  const kind=Object.keys(derivationLabels).find(k=>derivationLabels[k].test(text));
  if(kind){
   const match=node.en?.match(/\b(?:noun|passive(?: form)?|causative(?: form)?) of\s+([^;“"‘’()]+?m[əa][kq])(?=[\s;()“"'.,]|$)/iu)
      ||node.az?.match(/[«“]([^»”]+m[əa][kq])[»”]/iu);
   const baseWord=node.definitionBase||match?.[1]?.trim();
   const base=byWord.get(baseWord)||byWord.get(baseWord&&lower(baseWord));
   if(base&&base!==node&&base.pos==='verb'){
    repair(base);
    const en=meaningText(base.en),az=formationLead.test(base.az||'')?'':meaningText(base.az);
    const plain=lexicalVerbGloss(en,englishRules);
    const forms=plain&&englishRules?.principal(plain);
    const hasSense=language=>meaningText(node[language])||node.bilingualSenses?.some(sense=>meaningText(sense[language]));
    if(forms&&!hasSense('en')){
     if(kind==='action'){
      const verbs=plain.match(/^([a-z-]+) (or|and) ([a-z-]+)$/u);
      node.en=verbs?englishRules.principal(verbs[1]).ing+' '+verbs[2]+' '+englishRules.principal(verbs[3]).ing:forms.ing;
     }
     else if(kind==='causative')node.en='to make '+(/^(?:become|dry|flow|melt|rise|sink|stop)$/u.test(forms.head)?'something ':'someone ')+forms.base;
     else if(forms.head!=='be'&&!/^(?:become|go|come|arrive|fall|die|happen|occur|seem|sleep|sneeze|faint)$/u.test(forms.head)){
      const made=plain.match(/^make (?:someone|something) (.+)$/u);
      if(made)node.en='to be made to '+made[1];
      else if(forms.head!=='have'){
       const participle=forms.participle.replace(/ (?:someone|something|somebody|it|them)(?= |$)/i,'');
       node.en='to be '+participle;
      }
     }
    }
    // An action noun can inherit a whole verbal gloss. Use its first complete
    // clause, preserving any argument or modifier (e.g. "iştahasını açmaq").
    const sourceBacked=base.definitionSources?.length&&!['rule','meaning','authored'].includes(base.definitionMethod)&&base.definitionConfidence!=='low';
    if(kind==='action'&&sourceBacked&&node.w===base.w.slice(0,-1)&&az&&!hasSense('az')){
     const first=az.split(/[.,;:()]/u)[0].trim();
     if(/m(?:aq|ək)$/iu.test(first)&&!/[«»“”]/u.test(first)&&!first.slice(0,-3).match(/m(?:aq|ək)\s/iu)&&lower(first)!==lower(base.w)){
      node.az=cap(first.slice(0,-1))+'.';
     }
    }
    if(!hasSense('az')&&az){
     let sense=az.split(/[.;]/u)[0].trim();
     // Only transform a complete, single verb phrase, never a multi-clause explanation.
     const head=sense.match(/(?:^| )([a-zçğıöşüə]+m[əa][kq])$/iu);
     if(head&&!/[,():]| və | yaxud | ya da /iu.test(sense)&&lower(sense)!==lower(base.w)){
      if(kind==='action')node.az=cap(sense.slice(0,-1))+'.';
      else if(kind==='causative')node.az=cap(sense.slice(0,-1)+(head[1].endsWith('maq')?'ğa':'yə'))+' səbəb olmaq.';
      else if(passiveHeads[lower(head[1])]){
       sense=sense.slice(0,-head[1].length)+passiveHeads[lower(head[1])];
       sense=sense.replace(/^bir(?:ini| şeyi| şəxsi| adamı| kəsi) /iu,'');
       if(!/(?:[ıyiuü]n[ıiuü]|ların[ı]|lərin[i]) /iu.test(sense))node.az=cap(sense)+'.';
      }
     }
    }
    if(node.bilingualSenses?.length&&
       (derivationLabels[kind].test(node.bilingualSenses[0].az||'')||derivationLabels[kind].test(node.bilingualSenses[0].en||''))&&
       (meaningText(node.az)||meaningText(node.en))){
     node.bilingualSenses=[{...node.bilingualSenses[0],az:node.az,en:node.en},...node.bilingualSenses.slice(1)];
    }
    node.english=normalize([node.en,...(node.bilingualSenses||[]).map(s=>s.en)].join('; '));
    node.azerbaijani=normalize([node.az,...(node.bilingualSenses||[]).map(s=>s.az)].join('; '));
   }
  }
  active.delete(node);seen.add(node);
 }
 for(const node of nodes)repair(node);
}
const glossKey=text=>text.toLocaleLowerCase('az').normalize('NFC').match(/[\p{L}\p{N}]+/gu)?.join(' ')||'';
function repeatsWord(key,headword){
 if(!key||!headword)return false;
 while(key.startsWith(headword+' '))key=key.slice(headword.length+1);
 return key===headword;
}
function azerbaijaniGloss(value,headword){
 const text=meaningText(value);
 if(!text)return text;
 if(repeatsWord(glossKey(text),headword))return '';
 const parts=text.split(/([,;])\s*(?![^()]*\))/u);
 if(parts.length===1)return text;
 const keys=parts.filter((_,index)=>index%2===0).map(glossKey);
 if(keys.some(key=>key.split(' ').length>4))return text;
 const kept=[],seen=new Set();
 for(const [index,key] of keys.entries()){
  if(!key||repeatsWord(key,headword)||seen.has(key))continue;
  kept.push((kept.length?parts[index*2-1]+' ':'')+parts[index*2].trim());seen.add(key);
 }
 return kept.length===keys.length?text:kept.join('');
}
// Change only the referenced sense. For example, the imperative at! and the noun at
// share a spelling. Neither should replace the other in the bilingual sense list.
const equivalentSense=/^(?:(?:alternative(?: letter-case)?|nonstandard|standard|obsolete|archaic|dialectal(?: or colloquial)?|dated|pronunciation|Yañalif|Derbent|Hamamlı and Qakh|superseded) (?:spelling|form)|misspelling|synonym|abbreviation|initialism|ellipsis|clipping|contraction|form) of (.+?)(?:\s*\([“"](.+?)[”"]\))?[.!]?$/iu;
const editorialForm=/^(?:.*?\b(?:compound of|intensive form of|diminutive (?:of|or endearing form of)|(?:broken )?plural of|agent noun of|alternative form of)|alternativing form of|the singular imperative of|a variant spelling of|(?:subject |second-person ).*(?:participle|imperative) of)/iu;
function resolveSenseReferences(nodes,byWord,readings,englishRules){
 const finished=new Set(),visiting=new Set();
 function repair(node){
  if(finished.has(node)||visiting.has(node))return;
  visiting.add(node);
  function reading(pair){
   const en=pair.en||'',az=pair.az||'',match=en.match(equivalentSense);
   if(Object.hasOwn(readings,node.w)&&/; colloquially, a shortened form of /iu.test(en)){
    const [spokenAz,spokenEn]=readings[node.w];
    return {az:az.split(';')[0]+'; '+spokenAz,en:en.split(';')[0]+'; '+spokenEn};
   }
   if(Object.hasOwn(readings,node.w)&&(match||editorialForm.test(en)||
      /^(?:a colloquial shortened form|an informal short form) of|synonym(?:ing)? of|repeatedly, as in .+? \((?:passive|causative) of/iu.test(en))){
    const [az,en]=readings[node.w];return {az,en};
   }
   if(match){
    const base=byWord.get(match[1]),quoted=match[2];
    if(base&&base!==node&&!visiting.has(base)){
     repair(base);
     const source=[base,...(base.bilingualSenses||[])].find(s=>s.en&&quoted&&s.en.toLowerCase().split(/[,;]/).some(t=>t.trim()===quoted.toLowerCase()));
     const target=source||base;
     if(target.en&&!equivalentSense.test(target.en)){
      // A quoted gloss identifies this particular use of a polysemous base.
      return {az:source?.az||(!quoted?target.az:'')||match[1],en:quoted||target.en};
     }
    }
    if(quoted)return {az:match[1],en:quoted};
   }
   const verb=az.match(/^[«“]([^»”]+m[əa][kq])[»”] (?:felindən|felinin)/u)?.[1];
   if(verb){
    const stem=verb.slice(0,-3),form=node.w.split('-');
    if(form.length===2&&form[0]===form[1]&&/[aə]$/u.test(form[0])){
     const manner=form[0]+(form[0].endsWith('a')?'raq':'rək');
     const printed=en.match(/^repeatedly, as in .+? \((.+)\)$/iu);
     let english=en;
     if(printed){const phrase=printed[1].replace(/^to /iu,'');english=englishRules?.principal(phrase)?.ing;
      english=english?'while '+english:'to '+phrase+' repeatedly';}
     return {az:'Davamlı və ya təkrar '+manner+'.',en:english};
    }
    if(/bu işi görən şəxs və ya vasitə/u.test(az)){
     const front=verb.endsWith('mək');
     const alternant=({'et':'ed','get':'ged','güt':'güd','dad':'dad','eşit':'eşid','qayıt':'qayıd','yarat':'yarad'})[stem]||stem;
     return {az:alternant.charAt(0).toLocaleUpperCase('az')+alternant.slice(1)+(/[aeəıioöuü]$/u.test(stem)?'y':'')+(front?'ən':'an')+' şəxs və ya vasitə.',en};
    }
    if(/bu hərəkət və ya onun tərzi/u.test(az))return {az:verb.slice(0,-1)+(verb.endsWith('maq')?'ğın':'yin')+' özü və ya tərzi.',en};
    if(/bu hərəkətin nəticəsi və ya qalığı/u.test(az))return {az:verb.slice(0,-1)+(verb.endsWith('maq')?'ğın':'yin')+' nəticəsində yaranan və ya qalan şey.',en};
    if(/bu hərəkəti etməyən və ya ona uğramayan/u.test(az))return {az:stem+(verb.endsWith('maq')?'mayan':'məyən')+'.',en};
   }
   return pair;
  }
  const main=reading(node),senses=node.bilingualSenses?.map(reading);
  if(main!==node||senses?.some((row,i)=>row!==node.bilingualSenses[i])){
   node.az=main.az;node.en=main.en;
   if(senses)node.bilingualSenses=senses;
   node.english=normalize([node.en,...(senses||[]).map(s=>s.en)].join('; '));
   node.azerbaijani=normalize([node.az,...(senses||[]).map(s=>s.az)].join('; '));
  }
  visiting.delete(node);finished.add(node);
 }
 for(const node of nodes)repair(node);
}

function englishGloss(value) {
 const text=meaningText(value);
 if(!text)return text;
 // Drop exact repeats. Keep capitalization contrasts such as God vs god.
 return text.replace(/^turning into or become like /u,'turning into or becoming like ').replace(/^([^,;()]+)(?:, \1)+([.!?]?)$/u,'$1$2');
}
// Imported dictionaries sometimes list a grammatical instruction ahead of a
// translation. Only prefer another sense when it supplies both languages.
const grammarInstruction=/^(?:forms? (?:the |a )?|(?:is )?used to (?:form|mark) (?:the |a )?)(?:comparative|superlative|plural|past tense|present tense|future tense|imperative|conditional|possessive|genitive|dative|accusative)\b[^;]*$/iu;
function cleanDefinition(node) {
 const headword=glossKey(node.w),cleanAz=value=>azerbaijaniGloss(value,headword);
 const az=cleanAz(node.az),en=englishGloss(node.en),senses=node.bilingualSenses;
 const cleaned=senses?.map(s=>{
  const az=cleanAz(s.az),en=englishGloss(s.en);
  return az===s.az&&en===s.en?s:{...s,az,en};
 });
 if(grammarInstruction.test(en)){
  const lexical=cleaned?.find(s=>s.az&&s.en&&!grammarInstruction.test(s.en));
  if(lexical){
   node.az=lexical.az;node.en=lexical.en;
   node.bilingualSenses=cleaned.filter(s=>(s.az||s.en)&&!grammarInstruction.test(s.en));
   return true;
  }
 }
 if(az===node.az&&en===node.en&&!cleaned?.some((s,i)=>s!==senses[i]))return false;
 const remaining=(cleaned||[]).filter(s=>s.az||s.en);
 // Fill from a single compatible sense so the two languages never describe different readings.
 const fallback=remaining.find(s=>s.az&&s.en&&(!az||s.az===az)&&(!en||s.en===en))
    ||(!az&&!en&&remaining[0]);
 node.az=az||fallback?.az||'';
 node.en=en||fallback?.en||'';
 if(senses)node.bilingualSenses=remaining;
 return true;
}
function applyGapReadings(review,byWord,englishRules){
 const repaired=new Set();
 const uniqueRefs=refs=>[...new Map(refs.map(ref=>[ref.url,ref])).values()];
 function setReadings(node,senses,refs){
  // Older sources can document a different sense of the same spelling.
  const seen=new Set(senses.map(s=>s.az+'|'+s.en));
  for(const old of node.bilingualSenses||[]){
   const az=azerbaijaniGloss(old.az,glossKey(node.w)),en=englishGloss(old.en);
   if(az&&en&&!(az===node.az&&en===node.en)&&!seen.has(az+'|'+en)){senses.push({...old,az,en});seen.add(az+'|'+en);}
  }
  Object.assign(node,{az:senses[0].az,en:senses[0].en,bilingualSenses:senses,
   definitionSources:uniqueRefs([...refs,...(node.definitionSources||[])]),
   english:normalize(senses.map(s=>s.en).join('; ')),azerbaijani:normalize(senses.map(s=>s.az).join('; '))});
  delete node.definitionConfidence;
 }
 for(const entry of review.revisions){
  const node=byWord.get(entry.word);
  // Preserve newer, sourced readings when applying the earlier gap review.
  if(!node||node.definitionMethod==='traffic-law')continue;
  setReadings(node,[...entry.senses],entry.sources);
  if(node.quality==='generated'||node.quality==='wiktionary-form')node.retainedLexicalSense=true;
  Object.assign(node,{pos:entry.pos,definitionMethod:entry.editorial?'authored':'paraphrase',
   definitionAuditStatus:entry.editorial?'editorial':'source-compared',bilingualMethod:'edited'});
 }
 // A shared English gloss disambiguates the reading of a printed equivalent.
 const key=value=>(value||'').trim().toLowerCase().replace(/[.!]$/u,'');
 const recovered=new Map();
 for(const [a,b,kind,proofs] of review.links){
  if(kind!=='syn')continue;
  for(const [word,other] of [[a,b],[b,a]]){
   const node=byWord.get(word),target=byWord.get(other);
   if(!node||node.az||!node.en||!target||target.pos!==node.pos||key(node.en)!==key(target.en))continue;
   if(!target.definitionSources?.length||['authored','meaning','rule'].includes(target.definitionMethod)||target.definitionConfidence==='low')continue;
   const head=glossKey(word);
   const clauses=(target.az||'').split(/;\s*/u).filter(clause=>glossKey(clause)!==head);
   const gloss=azerbaijaniGloss(clauses.join('; '),head);
   if(!gloss||gloss.split(/\s+/u).length<3||!proofs.length||recovered.has(word))continue;
   recovered.set(word,{node,gloss,other,refs:[...proofs.flatMap(p=>p.refs),...target.definitionSources]});
  }
 }
 for(const {node,gloss,other,refs} of recovered.values()){
  setReadings(node,[{az:gloss,en:node.en}],refs);
  Object.assign(node,{definitionMethod:'cross-reference',definitionBase:other,bilingualMethod:'linked'});
 }
 for(const [word,baseWord,volume,page] of review.actions){
  const node=byWord.get(word),base=byWord.get(baseWord);
  if(!node||node.pos!=='noun'||node.az&&node.en||!base||base.pos!=='verb'||!base.definitionSources?.length)continue;
  if(['rule','meaning','authored'].includes(base.definitionMethod)||base.definitionConfidence==='low'||base.definitionAuditStatus==='needs-review')continue;
  // Use matching first senses when both languages explicitly mark sense boundaries.
  const paired=base.az?.includes(';')&&base.en?.includes(';');
  const az=(paired?base.az.split(';')[0]:base.az)?.replace(/[.!]$/u,'').trim();
  const english=(paired?base.en.split(';')[0]:base.en)?.trim();
  const en=english?.replace(/^to /iu,'').split(/,\s*to /u)[0].replace(/[.!]$/u,'').toLowerCase().trim();
  if(!az||!en||!/m(?:aq|ək)$/u.test(az)||/[;():«»“”]/u.test(az)||!/^to /iu.test(base.en))continue;
  if(/(?:verbal noun|passive of|form of|be been|cause to cause|make someone cause)/u.test(en)||/[;(),:]/u.test(en))continue;
  // Only nominalize infinitives that end a complete phrase or precede a coordinating conjunction.
  const nominal=az.replace(/m(aq|ək)(?=$|\s+(?:və ya|və|yaxud|ya da)\s)/gu,m=>m.slice(0,-1));
  if(/m(?:aq|ək)(?![\p{L}])/u.test(nominal)||glossKey(nominal)===glossKey(word)||nominal===az)continue;
  let gloss;
  if(/\b(?:and|or)\b/u.test(en)){
   const coordinated=en.match(/^([a-z]+) (and|or) ([a-z]+)( .*)?$/u);
   if(!coordinated)continue;
   const [,first,join,second,tail='']=coordinated;
   const left=englishRules?.principal(first),right=englishRules?.principal(second);
   if(!left||!right)continue;
   gloss=left.ing+' '+join+' '+right.ing+tail;
  }else gloss=englishRules?.principal(en)?.ing;
  if(!gloss||/^(?:making|being|having|getting)$/u.test(gloss))continue;
  // A dictionary may give a different lexicalized noun sense, e.g. an object.
  // Only extend an existing English hint when it anchors the same action.
  const hint=node.en?.toLowerCase().replace(/[.!]$/u,'').trim();
  if(hint&&hint!==gloss&&!gloss.startsWith(hint+' '))continue;
  if(node.az&&glossKey(node.az)!==glossKey(nominal))continue;
  const ref=printedPage(volume,page);
  setReadings(node,[{az:nominal+'.',en:gloss}], [ref,...base.definitionSources]);
  Object.assign(node,{definitionBase:baseWord,definitionMethod:'derivation',bilingualMethod:'derived'});
  repaired.add(word);
 }
 // Ordered teaching entries use a stable (headword, sense ID) pair. Keep
 // source metadata on the node, separate from each new example's evidence.
 for(const [word,senses] of Object.entries(review.contexts||{})){
  const node=byWord.get(word);
  if(!node)continue;
  const {az,en,example}=senses[0];
  Object.assign(node,{az,en,bilingualSenses:senses,definitionExample:example,
   definitionMethod:'authored',definitionAuditStatus:'needs-review',bilingualMethod:'edited',
   english:searchText(en,senses,'en'),azerbaijani:searchText(az,senses,'az')});
 }
 return repaired;
}
// Compute root families from the established lexicon before changing a
// teaching part of speech. A preferred verb reading can also be a noun.
function applyRankedReadings(decisions,byWord){
 const uniqueRefs=refs=>[...new Map(refs.map(ref=>[ref.url,ref])).values()];
 // A decision belongs to the exact bilingual text inspected. A later
 // correction, personal edit or alternative sense must never inherit it.
 for(const [word,status,az,en,senses,refs] of decisions){
  const n=byWord.get(word);
  if(!n||n.personalEdit||az&&(n.az!==az||n.en!==en))continue;
  if(senses.length){
   const primary=senses[0];
   Object.assign(n,{az:primary.az,en:primary.en,pos:primary.pos,bilingualSenses:senses,
    bilingualMethod:'edited',english:searchText(primary.en,senses,'en'),
    azerbaijani:searchText(primary.az,senses,'az')});
   if(primary.example)n.definitionExample=primary.example;
   else delete n.definitionExample;
  }
  const pending=status==='draft';
  n.definitionSources=uniqueRefs([...refs,...(n.definitionSources||[])]);
  n.definitionMethod=pending?'authored':'paraphrase';
  n.definitionAuditStatus=pending?'needs-review':status==='form'?'editorial':'source-compared';
  if(!pending)delete n.definitionConfidence;
 }
}
function printedPage(volume,page){
 return {title:'Azərbaycan dilinin izahlı lüğəti (2006), cild '+volume+', s. '+page,
  url:'https://www.urmu.eu/Azerbaycan_dilinin_izahli_lugeti_'+volume+'.pdf#page='+page};
}

function expandLinkedDefinitions(nodes,byWord,adjacency,redirects){
 const printTargets=new Map(redirects.map(([from,to])=>[from,to]));

 // Reuse a definition only when a sourced synonym supports the same English sense.
 const key=text=>text?.trim().replace(/[.!?]+$/u,'').toLocaleLowerCase('az');
 const updates=[];
 for(const node of nodes){
  const target=byWord.get(key(node.az)||printTargets.get(node.w));
  if(!target||target===node||target.pos!==node.pos||!target.definitionSources?.length||!node.en||node.en.toLowerCase()!==target.en?.toLowerCase())continue;
  if(!target.az||target.az.trim().split(/\s+/u).length<4||byWord.has(key(target.az)))continue;
  const edge=adjacency.get(node.id).find(link=>link.node===target&&link.edge.type==='syn'&&link.edge.evidence.length)?.edge;
  const gloss=azerbaijaniGloss(target.az,glossKey(node.w));
  if(!edge||!gloss||gloss.split(/\s+/u).length<4)continue;
  updates.push([node,target,gloss,edge]);
 }
 for(const [node,target,gloss,edge] of updates){
  const previous=node.az;
  node.az=gloss;
  if(node.bilingualSenses)node.bilingualSenses=node.bilingualSenses.map(s=>s.az===previous&&s.en===node.en?{...s,az:node.az}:s);
  node.azerbaijani=normalize([node.az,...(node.bilingualSenses||[]).map(s=>s.az)].join('; '));
  node.definitionMethod='cross-reference';node.definitionBase=target.w;
  node.definitionSources=[...new Map([...(node.definitionSources||[]),...target.definitionSources,...edge.evidence.flatMap(proof=>proof.refs||[])].map(ref=>[ref.url,ref])).values()];
 }
}
const types = {
 root:{name:'eyni kök',description:'Eyni kök və törəmə sözlər',color:'#5072e3',fill:'#5072e3',border:'#5072e3',text:'#ffffff',order:0},
 syn:{name:'sinonimlər',description:'Yaxın və ya eyni məna',color:'#58c978',fill:'#58c978',border:'#58c978',text:'#ffffff',order:1},
 ant:{name:'antonimlər',description:'Əks məna',color:'#e65b61',fill:'#e65b61',border:'#e65b61',text:'#ffffff',order:2},
 ending:{name:'oxşar sonluqlar',description:'Ortaq sonluq; ortaq kök deyil',color:'#b69bd4',fill:'#b69bd4',border:'#b69bd4',text:'#2c2632',order:3},
 topic:{name:'məna yaxınlığı',description:'Mövzu və anlayış yaxınlığı',color:'#e5c64e',fill:'#e5c64e',border:'#e5c64e',text:'#302c20',order:4}
};
// Join expressions through an identifiable lexical component. A phrase may belong
// to several families; it never merges the families of its different components.
function phraseFamilyEdges(nodes,byWord,lexical,grammar,nominal,existing,blockedKeys,edgeKey,reviewed){
 if(!lexical.componentHomonyms)return [];
 const ambiguous=new Set(lexical.componentHomonyms);
 const skip=new Set('bir hər həm ən lap çox az nə heç da də və ya ilə üçün kimi üzrə qədər qarşı başqa sonra əvvəl daha belə elə özü öz etmək eləmək olmaq edilmək olunmaq elənmək almaq vermək salmaq qalmaq gətirmək getmək gəlmək'.split(' '));
 // Common verbs retain a direct link when they occur literally in a headword.
 // Using them to cross-link every idiom would join unrelated lexical senses.
 const directVerbs=new Set('düşmək çıxmaq çəkmək atmaq açmaq vurmaq tutmaq durmaq ayırmaq'.split(' '));
 const eligible=new Set(['noun','adjective','adverb','verb']);
 const simple=/^[a-zəğıöüçş]+$/u;
 const usable=word=>simple.test(word)&&word.length>=2&&!skip.has(word)&&!ambiguous.has(word)&&eligible.has(byWord.get(word)?.pos);
 // A noun and a verb stem can have exactly the same spelling (gül / gülmək).
 for(const {w,pos} of nodes)if(pos==='verb'&&/m[əa][kq]$/u.test(w))ambiguous.add(w.slice(0,-3));
 const forms=new Map(),verbalForms=new Set(grammar.records.map(record=>record.w));
 for(const {w,lemma} of nominal.records){
  if(!lemma||verbalForms.has(w)||byWord.has(w))continue;
  forms.set(w,forms.has(w)&&forms.get(w)!==lemma?null:lemma);
 }
 const dictionaryFamilies=new Map(),owner=new Map();
 for(const [base,members,refs] of lexical.families){
  if(!usable(base)||directVerbs.has(base))continue;
  dictionaryFamilies.set(base,{members,refs});
  for(const member of members)owner.set(member,owner.has(member)&&owner.get(member)!==base?null:base);
 }
 const groups=new Map();
 const blocked=(a,b)=>blockedKeys.has(edgeKey([a,b,'root']));
 for(const {w} of nodes){
  if(!/[- ]/u.test(w)||!/^\p{Ll}+(?:[ -]\p{Ll}+)+$/u.test(w))continue;
  // For idioms and technical compounds, a reviewer can provide the direct
  // component links instead of inheriting entire families (e.g. bird names).
  if(reviewed.has(w))continue;
  for(const token of new Set(w.split(/[ -]/u))){
   const part=byWord.has(token)?token:forms.get(token);
   if(!part||!usable(part)||blocked(w,part))continue;
   const base=directVerbs.has(part)?part:owner.get(part)||part;
   if(blocked(w,base))continue;
   if(!groups.has(base))groups.set(base,new Set());
   groups.get(base).add(w);
  }
 }
 const seen=new Set(existing.map(edgeKey)),extra=[];
 for(const [base,phrases] of groups){
  const family=dictionaryFamilies.get(base);
  const members=directVerbs.has(base)?[base]:new Set([base,...(family?.members||[]),...phrases]);
  const note='Ortaq söz hissəsi · '+base;
  const proof={from:base,scope:'lexical-component',senseAz:'Ortaq söz hissəsi: «'+base+'» və ya onun eyni kökdən olan forması.',
   senseEn:'These headwords share the word '+base+' or a documented form in its family.',refs:family?.refs||byWord.get(base).definitionSources||[]};
  for(const a of phrases)for(const b of members){
   if(a===b||!byWord.has(b)||blocked(b,base))continue;
   const e=[a,b,'root',note,null,[proof]],key=edgeKey(e);
   if(blockedKeys.has(key)||seen.has(key))continue;
   seen.add(key);extra.push(e);
  }
 }
 return extra;
}
// Keep the sourced pairs auditable before spelling, derivation and display cleanup.
function sourceRecords(raw,extra,grammar,vocabulary,review,bilingual,expansion,nominal,additions,relations,references,growth,verification){
 function translationPair(language,text){const pair=verification.texts?.[language+'\t'+text]||bilingual?.texts?.[language+'\t'+text];if(!pair?.[0]||!pair?.[1])throw new Error('Missing bilingual text: '+language+' / '+text);return {az:pair[0],en:pair[1]};}
 function localize(n){
  if(!bilingual)return n;
  const language=n.source?.language||'en',senses=n.source?.sensePairs||(n.source?.senses||[]).map(t=>translationPair(language,t)),edited=bilingual.overrides?.[n.w];
  const pair=edited?{az:edited[0],en:edited[1]}:n.az?{az:n.az,en:n.en}:senses[0]||translationPair(language,n.en);
  return {...n,...pair,bilingualSenses:senses,bilingualMethod:edited?'edited':n.source?.translationMethod||(n.az?'existing':'machine'),english:normalize([pair.en,...senses.map(s=>s.en)].join('; ')),azerbaijani:normalize([pair.az,...senses.map(s=>s.az)].join('; '))};
 }
 const allNodes=[...raw.nodes,...(extra.nodes||[]),...(vocabulary.nodes||[]),...(review.nodes||[]),...(expansion.nodes||[]),...(additions.nodes||[]),...(references.nodes||[]),...(growth.nodes||[])].map((n,id)=>({id,w:n[0],en:n[1],az:n[2],pos:n[3],topic:n[4],base:n[5],form:n[6],quality:n[7],source:n[8]||extra.enrichment?.[n[0]]||null,lower:n[0].toLocaleLowerCase('az'),key:normalize(n[0]),english:normalize(n[1])}));
 const nominalAliases=nominal.aliases||{},aliases={...verification.scripture?.forms,...nominalAliases},allByWord=new Map(allNodes.map(n=>[n.w,n])),excluded=new Set([...(grammar.excluded||[]),...(nominal.excluded||[]),...(verification.excluded||[]),...Object.keys(nominalAliases)]);
 const nodes=allNodes.filter(n=>!excluded.has(n.w)).map(n=>{const override={...grammar.overrides?.[n.w],...review.overrides?.[n.w]},localized=localize({...n,...override,english:normalize(override.en??n.en)}),lexical=nominal.overrides?.[n.w];const correction={...relations.overrides?.[n.w],...growth.overrides?.[n.w],...verification.overrides?.[n.w],...(verification.status?.[n.w]?{definitionAuditStatus:verification.status[n.w]}:{})};if(!lexical&&!Object.keys(correction).length)return localized;const result={...localized,...lexical,...correction};return {...result,english:normalize([result.en,...(result.bilingualSenses||[]).map(s=>s.en)].join('; ')),azerbaijani:normalize([result.az,...(result.bilingualSenses||[]).map(s=>s.az)].join('; '))};});
 return {nodes,allNodes,allByWord,aliases,translationPair};
}
function createModel(raw,extra={nodes:[],edges:[],enrichment:{}},grammar={records:[],excluded:[],overrides:{}},vocabulary={nodes:[],edges:[]},review={nodes:[],edges:[],blocked:[],evidence:{},overrides:{}},bilingual=null,expansion={nodes:[],edges:[]},nominal={records:[],excluded:[],overrides:{},aliases:{}},additions={nodes:[],edges:[]},relations={edges:[],evidence:{},overrides:{},blocked:[]},references={nodes:[],edges:[],evidence:{}},growth={nodes:[],edges:[],evidence:{},blocked:[],overrides:{}},verification={edges:[],evidence:{},blocked:[],overrides:{},status:{}},orthography={entries:[]},lexical={verbs:{},edges:[],evidence:{}},printDefinitions=null){
 // Print-dictionary definitions fill headwords that have none; existing reviewed text always wins.
 if(printDefinitions)lexical={...lexical,definitions:{...printDefinitions.definitions,...lexical.definitions},edges:[...(lexical.edges||[]),...(printDefinitions.edges||[])]};
 const collator=new Intl.Collator('az');
 const {nodes,allNodes,allByWord,aliases,translationPair}=sourceRecords(raw,extra,grammar,vocabulary,review,bilingual,expansion,nominal,additions,relations,references,growth,verification);
 for(const node of nodes){
  const definition=lexical.definitions?.[node.w];
  if(!definition?.replaceExisting)continue;
  const {az,en,pos,refs,senses=[]}=definition;
  const bilingualSenses=[{az,en},...senses];
  Object.assign(node,{az,en,pos,bilingualSenses,bilingualMethod:'edited',definitionAuditStatus:'source-compared',definitionSources:refs,
   english:normalize(bilingualSenses.map(sense=>sense.en).join(' ')),azerbaijani:normalize(bilingualSenses.map(sense=>sense.az).join(' '))});
 }
 const byWord=new Map(nodes.map(n=>[n.w,n]));
 const byId=new Map(nodes.map(n=>[n.id,n]));
 // A spelling citation can add a headword even if an older source archived
 // the same spelling as a form. Keep the archived analysis and legacy edges.
 const activeSpellings=new Set(nodes.map(n=>n.lower.normalize('NFC')));
 const orthographyNodes=[];
 for(const [w,page] of orthography.entries){
  const lower=w.toLocaleLowerCase('az'),spelling=lower.normalize('NFC');
  if(activeSpellings.has(spelling))continue;
  const definition=lexical.definitions?.[w];
  const az=definition?.az||'',en=definition?.en||'';
  const node={id:allNodes.length+orthographyNodes.length,w,lower,key:normalize(w),az,en,english:normalize(en),azerbaijani:normalize(az),pos:lexical.verbs?.[w]?'verb':definition?.pos||'word',quality:'orthography',orthographyPage:page,verbEvidence:lexical.verbs?.[w],definitionSources:definition?.refs,...(definition?.method?{definitionMethod:definition.method}:{}),...(definition?.confidence?{definitionConfidence:definition.confidence}:{}),...(definition?.base||definition?.see?{definitionBase:definition.base||definition.see}:{}),...(definition?.formation?{definitionFormation:definition.formation}:{})};
  activeSpellings.add(spelling);
  orthographyNodes.push(node);
  nodes.push(node);
  byWord.set(w,node);
  byId.set(node.id,node);
  if(!allByWord.has(w))allByWord.set(w,node);
 }
 // The later print review can add attested expressions as well as correct existing senses.
 // Allocate fresh IDs after the spelling entries, but keep that layer contiguous for serialization.
 const {dictionaryEdition,scripture,readerPhrases,verbFamilies,spokenUsage,poetry,everydayTerms,trafficLaw,compoundVerbs,spokenLoanwords,idioms,usageSupplement,commonWordReview:commonReview}=verification;
 const editions=[dictionaryEdition,scripture,readerPhrases,verbFamilies,spokenUsage,poetry,everydayTerms,trafficLaw,compoundVerbs,spokenLoanwords,idioms,usageSupplement].filter(Boolean);
 const edition=editions.length?Object.fromEntries(['entries','revisions','edges'].map(field=>[field,editions.flatMap(layer=>layer[field])])):null;
 const sourceMethods=new Map();
 for (const [layer,method] of [[scripture,'scripture-context'],[readerPhrases,'phrase-usage'],[verbFamilies,'verb-family'],[spokenUsage,'phrase-usage'],[poetry,'poetry-context'],[trafficLaw,'traffic-law'],[idioms,'authored']]) {
  for (const item of [...(layer?.entries||[]),...(layer?.revisions||[])])sourceMethods.set(item.word,method);
 }
 if(edition){
  const additions=[];
  for(const entry of edition.entries){
   const w=entry.word,lower=w.toLocaleLowerCase('az');
   if(activeSpellings.has(lower.normalize('NFC')))throw Error('Duplicate reviewed headword: '+w);
   const node={id:allNodes.length+orthographyNodes.length+additions.length,w,lower,key:normalize(w),quality:'reference'};
   activeSpellings.add(lower.normalize('NFC'));
   additions.push(node);byWord.set(w,node);byId.set(node.id,node);allByWord.set(w,node);
  }
  nodes.splice(nodes.length-orthographyNodes.length,0,...additions);
 }
 const revisedEntries=[...(edition?.entries||[]),...(edition?.revisions||[]),...(commonReview?.revisions||[])];
 for(const entry of revisedEntries){
  const node=byWord.get(entry.word);
  // Historical builds can omit the spelling dictionary that supplies a revised entry.
  if(!node)continue;
  const {az,en,pos,senses,sources,register,example,usage,aliases,picture}=entry,bilingualSenses=[{az,en},...senses];
  const method=sourceMethods.get(node.w)||'paraphrase';
  Object.assign(node,{az,en,pos,bilingualSenses,bilingualMethod:'edited',definitionMethod:method,
   definitionAuditStatus:method==='verb-family'?'editorial':method==='authored'?'needs-review':'source-compared',definitionSources:sources.length?sources:node.definitionSources,
   english:normalize(bilingualSenses.map(s=>s.en).join('; ')),azerbaijani:normalize(bilingualSenses.map(s=>s.az).join('; '))});
  if(entry.base)node.definitionBase=entry.base;
  if(register)node.definitionRegister=register;
  if(example)node.definitionExample=example;
  if(entry.conjugationEnglish)node.conjugationEnglish=entry.conjugationEnglish;
  if(usage)node.definitionUsage=usage;
  if(aliases?.length)node.searchAliases=aliases;
  if(picture)node.definitionPicture=picture;
  delete node.definitionConfidence;
 }
 const englishRules=root.ConjugationEnglish||(typeof module!=='undefined'?require('./conjugation-english.js'):null);
 semanticDerivations(nodes,byWord,englishRules);
 resolveSenseReferences(nodes,byWord,verification.semanticReadings||{},englishRules);
 for(const node of nodes){
  if(cleanDefinition(node)){
   node.english=normalize([node.en,...(node.bilingualSenses||[]).map(s=>s.en)].join('; '));
   node.azerbaijani=normalize([node.az,...(node.bilingualSenses||[]).map(s=>s.az)].join('; '));
  }
  const references=lexical.special?.[node.w];
  if(!references||node.az?.trim()&&node.en?.trim())continue;
  node.special=references;
 }
 const gapReview=verification.gapReview;
 const repairedActions=gapReview?applyGapReadings(gapReview,byWord,englishRules):new Set();
 const allEdges=[...raw.edges,...(extra.edges||[]),...(vocabulary.edges||[]),...(review.edges||[]),...(expansion.edges||[]),...(additions.edges||[]),...(relations.edges||[]),...(references.edges||[]),...(growth.edges||[]),...(verification.edges||[])];
 const edgeKey=e=>[e[0],e[1]].sort().join('|')+'|'+e[2],blockedSemantic=new Set([...(review.blocked||[]),...(relations.blocked||[]),...(growth.blocked||[]),...(verification.blocked||[]),...(commonReview?.blocked||[]),...(printDefinitions?.blocked||[])].map(edgeKey));
 const blocked=new Set([...(grammar.blockedEdges||[]),...(nominal.blockedEdges||[]).map(e=>[e[0],e[1],e[3].replace(/ · Wiktionary.*$/,'')])].map(e=>[e[0],e[1]].sort().join('|')+'|'+e[2]));
 // A spelling entry must not restore legacy edges from an excluded form.
 const inherited=allEdges.map(e=>aliases[e[0]]||aliases[e[1]]?[aliases[e[0]]||e[0],aliases[e[1]]||e[1],e[2],e[3],edgeKey(e)]:e).filter(e=>!byWord.get(e[0])?.orthographyPage&&!byWord.get(e[1])?.orthographyPage);
 const candidates=[...inherited,...(lexical.edges||[]),...(edition?.edges||[]),...(commonReview?.edges||[])].filter(e=>byWord.has(e[0])&&byWord.has(e[1])&&!blockedSemantic.has(edgeKey(e))&&!blocked.has([e[0],e[1]].sort().join('|')+'|'+e[3].replace(/ · Wiktionary.*$/,'')));
 const edgePairs=new Set(candidates.filter(e=>e[2]!=='topic').map(e=>[e[0],e[1]].sort().join('|')));
 const unique=new Set();
 const retainedCandidates=candidates.filter(e=>!(e[2]==='topic'&&edgePairs.has([e[0],e[1]].sort().join('|'))));
 const knownRootLinks=new Set(retainedCandidates.filter(e=>e[2]==='root').map(edgeKey));
 for(const [rootWord,recordedMembers,refs] of lexical.families||[]){
  if(!byWord.has(rootWord))continue;
  const members=recordedMembers.filter(word=>byWord.has(word));
  const proof={family:'root:'+rootWord,scope:'root-family',from:rootWord,senseAz:'«'+rootWord+'» kökündən yaranmış sözlər.',senseEn:'Words from the same '+rootWord+' root.',refs};
  for(let i=0;i<members.length;i++)for(let j=i+1;j<members.length;j++){
   const edge=[members[i],members[j],'root','Ortaq kök · '+rootWord,null,[proof]],key=edgeKey(edge);
   if(blockedSemantic.has(key)||knownRootLinks.has(key))continue;
   knownRootLinks.add(key);
   retainedCandidates.push(edge);
  }
 }
 const familyBlocks=new Set([...blockedSemantic,...(nominal.blockedEdges||[]).map(edgeKey)]);
 const reviewedComponents=new Set(revisedEntries.filter(entry=>entry.componentLinks==='reviewed').map(entry=>entry.word));
 const componentEdges=phraseFamilyEdges(nodes,byWord,lexical,grammar,nominal,retainedCandidates,familyBlocks,edgeKey,reviewedComponents);
 // Reclassify an older yellow link only when its recorded evidence exclusively
 // describes word composition and its blue replacement actually exists.
 const replacements=new Map(componentEdges.map(e=>[edgeKey([e[0],e[1],'topic']),e]));
 const lexicalEdges=new Set(lexical.edges);
 const keepCandidate=e=>{
  if(e[2]!=='topic'||!lexicalEdges.has(e))return true;
  const key=edgeKey(e),replacement=replacements.get(key),proofs=lexical.evidence?.[key];
  if(!replacement||!proofs?.length||!proofs.every(p=>p.senseEn?.endsWith(' is a component of this expression.')))return true;
  if([commonReview,verification,growth,references,relations,review].some(layer=>layer?.evidence?.[key]?.length))return true;
  replacement[5]=replacement[5].concat(proofs);
  return false;
 };
 const completeCandidates=retainedCandidates.filter(keepCandidate).concat(componentEdges);
 // A print cross-reference documents one shared reading. Retain independent
 // family/topic relationships and any stronger editorial decisions on the pair.
 const redirects=verification.dictionaryRedirects||[],redirectEvidence=new Map();
 const existingSynonyms=new Set(completeCandidates.filter(e=>e[2]==='syn').map(edgeKey));
 for(const [from,to,volume,page] of redirects){
  const edge=[from,to,'syn','İzahlı lüğətdə qarşılıq'],key=edgeKey(edge);
  if(!byWord.has(from)||!byWord.has(to)||blockedSemantic.has(key))continue;
  if(!existingSynonyms.has(key)){completeCandidates.push(edge);existingSynonyms.add(key);}
  const proof={from,scope:'sense',senseAz:'İzahlı lüğətdə «'+from+'» sözünün izahı üçün «'+to+'» göstərilir.',
   senseEn:'The explanatory dictionary gives '+to+' as the equivalent of '+from+'.',
   refs:[{title:'Azərbaycan dilinin izahlı lüğəti (2006), cild '+volume+', s. '+page,
    url:'https://www.urmu.eu/Azerbaycan_dilinin_izahli_lugeti_'+volume+'.pdf#page='+page}]};
  if(!redirectEvidence.has(key))redirectEvidence.set(key,[]);
  redirectEvidence.get(key).push(proof);
 }
 if(gapReview){
  const existing=new Set(completeCandidates.map(edgeKey));
  const connected=new Set(completeCandidates.flatMap(e=>[e[0],e[1]]));
  function attach(a,b,kind,proofs){
   const note=proofs.every(proof=>proof.editorial)?'Mənaya əsaslanan əlaqə':'Lüğətdə göstərilən əlaqə';
   const edge=[a,b,kind,note],key=edgeKey(edge);
   if(!byWord.has(a)||!byWord.has(b)||blockedSemantic.has(key))return;
   if(!existing.has(key)){completeCandidates.push(edge);existing.add(key);}
   if(!redirectEvidence.has(key))redirectEvidence.set(key,[]);
   redirectEvidence.get(key).push(...proofs);
  }
  for(const [a,b,kind,proofs] of gapReview.links)attach(a,b,kind,proofs);
  for(const [a,b,volume,page] of gapReview.actions){
   if(!repairedActions.has(a)&&connected.has(a)&&connected.has(b))continue;
   attach(a,b,'root',[{from:a,scope:'sense',senseAz:'İzahlı lüğət «'+a+'» ismini «'+b+'» felinə bağlayır.',
    senseEn:'The dictionary identifies '+a+' as the action named by the verb '+b+'.',refs:[printedPage(volume,page)]}]);
  }
 }
 const edges=completeCandidates.map((e,id)=>({id,a:byWord.get(e[0]),b:byWord.get(e[1]),type:e[2],note:e[3],evidence:[...(commonReview?.evidence?.[edgeKey(e)]||[]),...(e[5]||[]),...(lexical.evidence?.[edgeKey(e)]||[]),...(verification.evidence?.[edgeKey(e)]||[]),...(growth.evidence?.[edgeKey(e)]||[]),...(references.evidence?.[edgeKey(e)]||[]),...(relations.evidence?.[edgeKey(e)]||[]),...(review.evidence?.[e[4]||edgeKey(e)]||[]),...(redirectEvidence.get(edgeKey(e))||[])]})).filter(e=>{const key=[e.a?.id,e.b?.id].sort().join('|')+'|'+e.type;if(!e.a||!e.b||!types[e.type]||e.a===e.b||unique.has(key))return false;unique.add(key);return true;});
 function connectionInfo(edge,word){
  const proof=[...edge.evidence].filter(e=>e.sense||e.senseAz).sort((a,b)=>Number(Boolean(b.auditReviewed))-Number(Boolean(a.auditReviewed))||Number(b.scope==='reviewed')-Number(a.scope==='reviewed')||Number(Boolean(b.senseAz))-Number(Boolean(a.senseAz))||Number(b.from===word)-Number(a.from===word)||Number(b.scope==='sense')-Number(a.scope==='sense'))[0]||null;
  if(!proof)return null;
  if(proof.senseAz&&proof.senseEn)return {...proof,language:'az',sense:proof.senseAz,senseEnglish:proof.senseEn,qualifier:proof.qualifierAz||'',qualifierEnglish:proof.qualifierEn||''};
  if(!bilingual)return proof;
  const pair=translationPair(proof.language||'en',proof.sense),qualifier=proof.qualifier?translationPair(proof.language||'en',proof.qualifier):null;
  return {...proof,sourceLanguage:proof.language,language:'az',sense:pair.az,senseEnglish:pair.en,qualifier:qualifier?.az||'',qualifierEnglish:qualifier?.en||''};
 }
 const adjacency=new Map(nodes.map(n=>[n.id,[]]));
 for(const e of edges){adjacency.get(e.a.id).push({node:e.b,edge:e});adjacency.get(e.b.id).push({node:e.a,edge:e});}
 expandLinkedDefinitions(nodes,byWord,adjacency,redirects);
 if(gapReview?.ranked)applyRankedReadings(gapReview.ranked,byWord);
 for(const list of adjacency.values())list.sort((a,b)=>types[a.edge.type].order-types[b.edge.type].order||collator.compare(a.node.w,b.node.w));
 const related=(n,filters=new Set(Object.keys(types)))=>(adjacency.get(n.id)||[]).filter(x=>filters.has(x.edge.type));
 const alphabetical=[...nodes].sort((a,b)=>collator.compare(a.w,b.w));
 const specialNodes=alphabetical.filter(node=>node.special);
 const grammarRecords=(grammar.records||[]).map((n,id)=>{const pairs=bilingual?n.senses.map(t=>translationPair(n.origin==='original'&&t===allByWord.get(n.w)?.az?'az':'en',t)):[];return {...n,id,key:normalize(n.w),baseKey:normalize(n.base),definitions:pairs,az:pairs[0]?.az||'',en:pairs[0]?.en||''};}).sort((a,b)=>collator.compare(a.base,b.base)||collator.compare(a.w,b.w));
 const nominalRecords=(nominal.records||[]).map((n,id)=>({...n,id,key:normalize(n.w),baseKey:normalize(n.base),lemmaKey:normalize(n.lemma),meaningKey:normalize(n.az+' '+n.en),definitions:n.analyses.map(a=>({az:a.az,en:a.en}))})).sort((a,b)=>collator.compare(a.lemma||a.base,b.lemma||b.base)||collator.compare(a.w,b.w));
 const formsByWord=new Map();for(const n of [...nominalRecords,...grammarRecords]){if(!formsByWord.has(n.w))formsByWord.set(n.w,[]);formsByWord.get(n.w).push(n);}
 function grammarSearch(q=''){const s=normalize(q.trim());return grammarRecords.filter(n=>!s||n.key.includes(s)||n.baseKey.includes(s)||normalize(n.senses.join(' ')).includes(s)).sort((a,b)=>Number(b.key===s)-Number(a.key===s)||Number(b.baseKey===s)-Number(a.baseKey===s)||collator.compare(a.base,b.base)||collator.compare(a.w,b.w));}
 function nominalSearch(q=''){const s=normalize(q.trim());if(!s)return nominalRecords;return nominalRecords.filter(n=>n.key.includes(s)||n.baseKey.includes(s)||n.lemmaKey.includes(s)||n.meaningKey.includes(s)).sort((a,b)=>Number(b.key===s)-Number(a.key===s)||Number(b.baseKey===s)-Number(a.baseKey===s)||collator.compare(a.lemma||a.base,b.lemma||b.base)||collator.compare(a.w,b.w));}
 const lookupAlias=buildEntryLookup(nodes),compactLookup=compactEntryLookup(nodes);
 function resolveWord(w,seen=new Set()){if(seen.has(w))return;seen.add(w);return byWord.get(w)||byWord.get(aliases[w])||(formsByWord.get(w)||[]).map(n=>resolveWord(n.lemma||n.base,seen)).find(Boolean)||byWord.get(lookupSpellings.get(normalize(w)))||byWord.get(aliases[w.toLocaleLowerCase('az')])||lookupAlias(w);}
 function archiveMode(w){return (formsByWord.get(w)||[]).some(n=>n.kind==='nominal')?'forms':'grammar';}
 const index=spellingIndex(nodes);
 const search=makeSearch({nodes,byWord,formsByWord,aliases,lookupAlias,compactLookup,index,prepare:()=>index.prepare(),compare:(a,b)=>collator.compare(a.w,b.w)});
 function neighborhood(n,depth,filters){
  const items=[{node:n,depth:0,type:'root',parent:null}],seen=new Set([n.id]);
  const all=related(n,filters);let topicCount=0;
  for(const x of all){if(seen.has(x.node.id))continue;if(x.edge.type==='topic'&&topicCount++>=5)continue;if(items.length>=25)break;items.push({...x,depth:1,type:x.edge.type,parent:n.id});seen.add(x.node.id);}
  if(depth===2){const direct=items.slice(1);for(let round=0;round<4;round++){for(const parent of direct){const options=related(parent.node,filters).filter(x=>!seen.has(x.node.id));const next=options[0];if(next&&items.length<48){items.push({...next,depth:2,type:next.edge.type,parent:parent.node.id});seen.add(next.node.id);}}}}
  const shown=new Map();for(const id of seen)for(const {edge} of adjacency.get(id))if(seen.has(edge.a.id)&&seen.has(edge.b.id)&&filters.has(edge.type))shown.set(edge.id,edge);return {items,edges:[...shown.values()],total:all.length};
 }
 return {nodes,orthographyNodes,specialNodes,verbEvidence:lexical.verbs||{},byWord,byId,edges,adjacency,related,search,lookupAlias,neighborhood,alphabetical,allNodes,allByWord,allEdges,grammarRecords,grammarSearch,nominalRecords,nominalSearch,formsByWord,resolveWord,archiveMode,aliases,connectionInfo,translationPair};
}
// The browser does not run createModel. scripts/build_runtime.cjs runs it once,
// writes the result to soz-core.js plus on-demand files, and restoreModel
// rebuilds the same model API from them. The build checks both agree.
function shardOf(word,count){let h=0x811c9dc5;for(let i=0;i<word.length;i++){h^=word.charCodeAt(i);h=Math.imul(h,0x01000193);}return (h>>>0)%count;}
const searchText=(first,senses,side)=>normalize([first,...(senses||[]).map(s=>s[side])].join('; '));
const NO_EVIDENCE=Object.freeze([]);
function restoreModel(core,{fetchJSON}={}){
 const collator=new Intl.Collator('az');
 const {count,cols,sparse,orthographyStart,rank,excluded}=core.nodes;
 // Definitions and senses arrive separately (core.text, soz-text.json); older
 // snapshots keep them in the core itself.
 let englishExceptions=core.nodes.english||{},azerbaijaniExceptions=core.nodes.azerbaijani||{},textLoaded=!core.text;
 const value=(columns,field,i)=>{const col=columns[field];if(!col)return undefined;const v=col.values[i];return v===null?undefined:col.dict?col.dict[v]:v;};
 const nodes=new Array(count);
 for(let i=0;i<count;i++)nodes[i]={id:value(cols,'id',i),w:value(cols,'w',i),en:value(cols,'en',i),az:value(cols,'az',i),pos:value(cols,'pos',i),quality:value(cols,'quality',i)};
 function assign(columns,sparseFields,refs,skip){
  for(const field in columns){
   if(skip.includes(field))continue;
   const {values,dict,refList}=columns[field];
   for(let i=0;i<count;i++){const v=values[i];if(v===null)continue;nodes[i][field]=refList?v.map(j=>refs[j]):dict?dict[v]:v;}
  }
  for(const field in sparseFields){const map=sparseFields[field];for(const i in map)nodes[i][field]=map[i];}
 }
 assign(cols,sparse,core.refs||[],['id','w','en','az','pos','quality']);
 function cleanDefinitions(){
  nodes.forEach((node,i)=>{if(cleanDefinition(node)){delete englishExceptions[i];delete azerbaijaniExceptions[i];}});
 }
 if(textLoaded)cleanDefinitions();
 const verbEvidence=core.verbEvidence;
 for(let i=orthographyStart;i<count;i++){const n=nodes[i];if(verbEvidence[n.w])n.verbEvidence=verbEvidence[n.w];}
 // Search fields are not needed to draw the map. prepareSearch(limit) fills
 // them a slice at a time; search fills the rest. Word keys (lower, key) need
 // only the headword; meaning text (english, azerbaijani) waits for the text.
 const index=spellingIndex(nodes);
 let preparedKeys=0,preparedText=0;
 function prepareSearch(limit=Infinity){
  let budget=limit;
  for(;preparedKeys<count&&budget>0;budget--){const n=nodes[preparedKeys++];n.lower=n.w.toLocaleLowerCase('az');n.key=normalize(n.w);}
  if(textLoaded)for(;preparedText<count&&budget>0;budget--){const i=preparedText++,n=nodes[i];if(personal.has(n.w))continue;n.english=englishExceptions[i]??searchText(n.en,n.bilingualSenses,'en');n.azerbaijani=azerbaijaniExceptions[i]??searchText(n.az,n.bilingualSenses,'az');}
  index.prepare(preparedKeys,preparedText);
  return preparedKeys===count&&(!textLoaded||preparedText===count);
 }
 const byWord=new Map(),byId=new Map();let maxId=0;
 for(const n of nodes){byWord.set(n.w,n);byId.set(n.id,n);if(n.id>maxId)maxId=n.id;}
 const meaningHashes=core.text?.meaningHashes||[],loadedMeanings=new Set(),pendingMeanings=new Map();
 // The owner's own corrections stay on the device and are laid over the
 // dictionary text, so later text loads never undo them.
 const personal=new Map(),originals=new Map();
 function unlay(n){const o=originals.get(n.w);if(o)Object.assign(n,o);}
 function overlay(n){
  const edit=personal.get(n.w);if(!edit)return;
  originals.set(n.w,{az:n.az,en:n.en,bilingualSenses:n.bilingualSenses,bilingualMethod:n.bilingualMethod,personalEdit:n.personalEdit});
  Object.assign(n,{az:edit.az,en:edit.en,bilingualSenses:[{az:edit.az,en:edit.en},...edit.senses],bilingualMethod:'personal',personalEdit:true});
  n.azerbaijani=normalize([n.az,...edit.senses.map(s=>s.az)].join('; '));n.english=normalize([n.en,...edit.senses.map(s=>s.en)].join('; '));
 }
 function setPersonalDefinition(word,edit){
  const n=byWord.get(word);if(!n)return false;
  const previous=englishTerms(n);
  if(personal.has(word)){unlay(n);originals.delete(word);personal.delete(word);n.azerbaijani=searchText(n.az||'',n.bilingualSenses,'az');n.english=searchText(n.en||'',n.bilingualSenses,'en');}
  if(edit){personal.set(word,{az:edit.az,en:edit.en,senses:(edit.senses||[]).map(s=>({az:s.az,en:s.en}))});overlay(n);}
  index.refreshGloss(n,previous);
  return true;
 }
 function originalDefinition(word){
  const n=byWord.get(word);if(!n)return null;
  const o=personal.has(word)?originals.get(word):n;
  return {az:o.az||'',en:o.en||'',senses:(o.bilingualSenses||[]).slice(1).filter(s=>s&&(s.az||s.en)).map(s=>({az:s.az||'',en:s.en||''}))};
 }
 function applyPrimary(rows){
  for(const [id,az,en,senses,example] of rows){
   const n=byId.get(id);if(!n)continue;
   unlay(n);
   if(az)n.az=az;
   if(en)n.en=en;
   if(senses)n.bilingualSenses=senses;
   cleanDefinition(n);
   n.azerbaijani=normalize(n.az);n.english=normalize(n.en);
   if(example)n.definitionExample=example;
   overlay(n);
  }
 }
 applyPrimary(core.text?.starterMeanings||[]);
 function primaryReady(n){
  return textLoaded||Boolean(n.az&&n.en)||Boolean(meaningHashes.length&&loadedMeanings.has(shardOf(n.w,meaningHashes.length)));
 }
 function ensurePrimary(n){
  if(primaryReady(n)||!meaningHashes.length)return true;
  return loadMeanings(n);
 }
 function ensureCardSenses(n){
  if(n.nameOnly||n.acronymOnly||textLoaded||!core.text?.meaningSenses||!meaningHashes.length)return ensurePrimary(n);
  return loadMeanings(n);
 }
 function loadMeanings(n){
  const i=shardOf(n.w,meaningHashes.length);
  if(loadedMeanings.has(i))return true;
  const options=typeof AbortSignal!=='undefined'&&AbortSignal.timeout?{signal:AbortSignal.timeout(6500)}:undefined;
  return load('meanings/'+meaningHashes[i]+'.json',rows=>{applyPrimary(rows);loadedMeanings.add(i);},()=>textLoaded||loadedMeanings.has(i),pendingMeanings,i,options);
 }
 const rankById=new Int32Array(maxId+1);for(let i=0;i<count;i++)rankById[nodes[i].id]=rank[i];
 // Corpus frequency rank (1 = most common); 0 means the word was not found often enough to rank.
 const frequencyById=new Int32Array(maxId+1);if(core.frequency)for(let i=0;i<count;i++)frequencyById[nodes[i].id]=core.frequency[i];
 const commonness=n=>frequencyById[n.id]||Infinity;
 const allByWord=new Map(byWord);for(const [w,id] of excluded)if(!allByWord.has(w))allByWord.set(w,{id,w});
 const orthographyNodes=nodes.slice(orthographyStart);
 const alphabetical=nodes.map((n,i)=>i).sort((a,b)=>rank[a]-rank[b]||a-b).map(i=>nodes[i]);
 const specialNodes=alphabetical.filter(node=>node.special);
 // Link evidence arrives with a word's detail file; until then an edge has none.
 const evidenceById=new Map();
 // Older snapshots identify evidence by the edge's position. New snapshots
 // record the start of each consecutive run of permanent evidence IDs.
 const evidenceRuns = core.edges.evidenceIdRuns;
 const evidenceIds = evidenceRuns?.length ? new Uint32Array(core.edges.flat.length / 4) : null;
 if (evidenceIds) {
  let run = 0, next = 0;
  for (let i = 0; i < evidenceIds.length; i++) {
   if (run < evidenceRuns.length && evidenceRuns[run][0] === i) next = evidenceRuns[run++][1];
   evidenceIds[i] = next++;
  }
 }
 class Edge{constructor(id,a,b,type,note){this.id=id;this.a=a;this.b=b;this.type=type;this.note=note;}get evidence(){return evidenceById.get(evidenceIds ? evidenceIds[this.id] : this.id)||NO_EVIDENCE;}}
 const {flat,types:typeList,notes}=core.edges,edges=new Array(flat.length/4);
 for(let i=0,k=0;k<flat.length;i++,k+=4)edges[i]=new Edge(i,nodes[flat[k]],nodes[flat[k+1]],typeList[flat[k+2]],notes[flat[k+3]]);
 // Each word's links are sorted and wrapped on first use; edgesOf holds edge indexes per word.
 const position=new Map();nodes.forEach((n,i)=>position.set(n.id,i));
 const degree=new Int32Array(count+1);
 for(let k=0;k<flat.length;k+=4){degree[flat[k]+1]++;degree[flat[k+1]+1]++;}
 for(let i=0;i<count;i++)degree[i+1]+=degree[i];
 const edgesOf=new Int32Array(degree[count]),fill=degree.slice(0,count);
 for(let k=0,e=0;k<flat.length;k+=4,e++){edgesOf[fill[flat[k]]++]=e;edgesOf[fill[flat[k+1]]++]=e;}
 const linkLists=new Map();
 const isSupplement=n=>n?.nameOnly||n?.acronymOnly;
 const adjacency={get(id){
  if(linkLists.has(id))return linkLists.get(id);
  const i=position.get(id);if(i===undefined)return isSupplement(byId.get(id))?NO_EVIDENCE:undefined;
  const list=[];for(let k=degree[i];k<degree[i+1];k++){const e=edges[edgesOf[k]];list.push({node:e.a.id===id?e.b:e.a,edge:e});}
  if(list.length>1)list.sort((a,b)=>types[a.edge.type].order-types[b.edge.type].order||rankById[a.node.id]-rankById[b.node.id]);
  linkLists.set(id,list);return list;
 },has:id=>position.has(id)||Boolean(isSupplement(byId.get(id)))};
 const related=(n,filters=new Set(Object.keys(types)))=>(adjacency.get(n.id)||[]).filter(x=>filters.has(x.edge.type));
 // Name and abbreviation senses arrive after the compact graph.
 // Put their evidence in the same bidirectional graph used by cards and the atlas.
 function addMeaningEdge(name,word,proof){
  if(name===word||adjacency.get(name.id).some(link=>link.node===word))return;
  const edge={id:edges.length,a:name,b:word,type:'topic',note:proof.abbreviation?'Qısaltma ilə bağlı söz':'Şəxs adının lüğətdə verilən mənası',evidence:[proof]};
  edges.push(edge);
  for(const [from,to] of [[name,word],[word,name]]){
   const list=linkLists.get(from.id)||[...adjacency.get(from.id)];
   list.push({node:to,edge});linkLists.set(from.id,list);
  }
 }
 const grammarRecords=core.grammarRecords;
 const nominalRecords=core.nominal.map(([w,base,lemma,kind,id])=>({w,base,lemma,kind,id,key:normalize(w),baseKey:normalize(base),lemmaKey:normalize(lemma)}));
 const formsByWord=new Map();for(const n of [...nominalRecords,...grammarRecords]){if(!formsByWord.has(n.w))formsByWord.set(n.w,[]);formsByWord.get(n.w).push(n);}
 const aliases=core.aliases;
 function grammarSearch(q=''){const s=normalize(q.trim());return grammarRecords.filter(n=>!s||n.key.includes(s)||n.baseKey.includes(s)||normalize(n.senses.join(' ')).includes(s)).sort((a,b)=>Number(b.key===s)-Number(a.key===s)||Number(b.baseKey===s)-Number(a.baseKey===s)||collator.compare(a.base,b.base)||collator.compare(a.w,b.w));}
 // Until the forms archive loads, records carry spellings and bases but not meanings.
 function nominalSearch(q=''){const s=normalize(q.trim());if(!s)return nominalRecords;return nominalRecords.filter(n=>n.key.includes(s)||n.baseKey.includes(s)||n.lemmaKey.includes(s)||(n.meaningKey||'').includes(s)).sort((a,b)=>Number(b.key===s)-Number(a.key===s)||Number(b.baseKey===s)-Number(a.baseKey===s)||collator.compare(a.lemma||a.base,b.lemma||b.base)||collator.compare(a.w,b.w));}
 const lookupAlias=buildEntryLookup(nodes),compactLookup=compactEntryLookup(nodes);
 function resolveWord(w,seen=new Set()){if(seen.has(w))return;seen.add(w);return byWord.get(w)||byWord.get(aliases[w])||(formsByWord.get(w)||[]).map(n=>resolveWord(n.lemma||n.base,seen)).find(Boolean)||byWord.get(lookupSpellings.get(normalize(w)))||byWord.get(aliases[w.toLocaleLowerCase('az')])||lookupAlias(w);}
 function archiveMode(w){return (formsByWord.get(w)||[]).some(n=>n.kind==='nominal')?'forms':'grammar';}
 const search=makeSearch({nodes,byWord,formsByWord,aliases,lookupAlias,compactLookup,index,commonness,prepare(){
  prepareSearch();
  index.prepare(nodes.length,preparedText);
 },compare:(a,b)=>rankById[a.id]-rankById[b.id]});
 function neighborhood(n,depth,filters){
  const items=[{node:n,depth:0,type:'root',parent:null}],seen=new Set([n.id]);
  const all=related(n,filters);let topicCount=0;
  for(const x of all){if(seen.has(x.node.id))continue;if(x.edge.type==='topic'&&topicCount++>=5)continue;if(items.length>=25)break;items.push({...x,depth:1,type:x.edge.type,parent:n.id});seen.add(x.node.id);}
  if(depth===2){const direct=items.slice(1);for(let round=0;round<4;round++){for(const parent of direct){const options=related(parent.node,filters).filter(x=>!seen.has(x.node.id));const next=options[0];if(next&&items.length<48){items.push({...next,depth:2,type:next.edge.type,parent:parent.node.id});seen.add(next.node.id);}}}}
  const shown=new Map();for(const id of seen)for(const {edge} of adjacency.get(id))if(seen.has(edge.a.id)&&seen.has(edge.b.id)&&filters.has(edge.type))shown.set(edge.id,edge);return {items,edges:[...shown.values()],total:all.length};
 }
 function connectionInfo(edge,word){
  const proof=[...edge.evidence].filter(e=>e.sense||e.senseAz).sort((a,b)=>Number(Boolean(b.auditReviewed))-Number(Boolean(a.auditReviewed))||Number(b.scope==='reviewed')-Number(a.scope==='reviewed')||Number(Boolean(b.senseAz))-Number(Boolean(a.senseAz))||Number(b.from===word)-Number(a.from===word)||Number(b.scope==='sense')-Number(a.scope==='sense'))[0]||null;
  if(!proof)return null;
  if(proof.senseAz&&proof.senseEn)return {...proof,language:'az',sense:proof.senseAz,senseEnglish:proof.senseEn,qualifier:proof.qualifierAz||'',qualifierEnglish:proof.qualifierEn||''};
  // The build stores the Azerbaijani/English pair of a source-language sense as $t.
  const {$t:pair,...rest}=proof;if(!pair)return rest;
  return {...rest,sourceLanguage:rest.language,language:'az',sense:pair[0],senseEnglish:pair[1],qualifier:pair[2]||'',qualifierEnglish:pair[3]||''};
 }
 // Detail files: link evidence for every word in one hash shard.
 const wordDetails=new Map(),homonyms=new Set(core.homonyms||[]),loadedShards=new Set(),pendingShards=new Map(),{count:shardCount,hashes:shardHashes}=core.details;
 function applyShard(data){if(data.w)for(const word in data.w)wordDetails.set(word,data.w[word]);const refs=data.refs||[];for(const proof of data.ev)if(proof.refs)proof.refs=proof.refs.map(j=>refs[j]);for(const [id,list] of data.e)evidenceById.set(id,list.map(j=>data.ev[j]));}
 function load(path,apply,done,pending,key,options){
  if(done())return true;if(pending.has(key))return pending.get(key);if(!fetchJSON)return true;
  try{
   const result=fetchJSON(path,options);
   if(result&&typeof result.then==='function'){
    const promise=result.then(data=>{if(!done())apply(data);return true;}).finally(()=>pending.delete(key));
    pending.set(key,promise);return promise;
   }
   apply(result);return true;
  }catch(error){return Promise.reject(error);}
 }
 // Returns true when the word's details are present, otherwise a promise.
 function ensureDetails(word){if(isSupplement(byWord.get(word)))return true;const i=shardOf(word,shardCount);return load('details/'+i+'.json?v='+shardHashes[i],data=>{applyShard(data);loadedShards.add(i);},()=>loadedShards.has(i),pendingShards,i);}
 let formsLoaded=false;const pendingForms=new Map(),pendingText=new Map();
 // Definitions, senses and citations (soz-text.json). Returns true or a promise.
 function ensureText(){return load(core.text?core.text.file+'?v='+core.text.hash:'',data=>{
  if(data.cols?.az?.values.length!==count||data.cols?.en?.values.length!==count)throw new Error('Dictionary text does not match the loaded map.');
  for(const word of personal.keys()){const n=byWord.get(word);if(n)unlay(n);}
  assign(data.cols,data.sparse,data.refs||[],[]);englishExceptions=data.english||{};azerbaijaniExceptions=data.azerbaijani||{};cleanDefinitions();textLoaded=true;
  for(const word of personal.keys()){const n=byWord.get(word);if(n)overlay(n);}
 },()=>textLoaded,pendingText,'text',{priority:'low',...(core.text?.integrity?{integrity:core.text.integrity}:{})});}
 function ensureForms(){return load('forms-archive.json?v='+core.formsArchive,data=>{for(let i=0;i<data.length;i++){const record=nominalRecords[i];Object.assign(record,data[i],{meaningKey:normalize(data[i].az+' '+data[i].en),definitions:data[i].analyses.map(a=>({az:a.az,en:a.en}))});}formsLoaded=true;},()=>formsLoaded,pendingForms,'forms');}
 // Approximate learner level from frequency rank (an estimate, not an official CEFR list).
 const LEVELS=[[500,'A1'],[1500,'A2'],[3500,'B1'],[7000,'B2'],[15000,'C1'],[Infinity,'C2']],BANDS=[[1000,5],[3000,4],[10000,3],[25000,2],[Infinity,1]];
 function frequency(n){const rank=n&&frequencyById[n.id];if(!rank)return null;return {rank,level:LEVELS.find(([max])=>rank<=max)[1],band:BANDS.find(([max])=>rank<=max)[1]};}
 const unranked=Object.freeze({rank:null,level:null,band:null});
 // Teaching estimates for reviewed interview vocabulary. These describe the
 // learning task (everyday discourse, institutional texts, specialist usage).
 const studyLevels=new Map(Object.entries({
  'məncə':'A2','bayaq':'B1','axı':'B1','düzü':'B1','vallah':'B1','vəssalam':'B2',
  'həmçinin':'B1','saziş':'B2','bəyannamə':'C1','müddəa':'C1','paraflamaq':'C2','qonorar':'B2'
 }));
 const supplement=usageEvidence;
 for(const [word,level] of Object.entries(supplement?.levels||{}))studyLevels.set(word,level);
 const usageSamples=new Map(Object.entries(supplement?.words||{}));
 function learnerLevel(node){
  const corpus=frequency(node),review=studyLevels.get(node?.w),sample=usageSamples.get(node?.w);
  if(!corpus&&sample)return {rank:null,band:sample[0],level:review||sample[1],reviewed:Boolean(review),sample};
  return review?{...(corpus||unranked),level:review,reviewed:true}:corpus||unranked;
 }
 let byFrequency=null;const commonWords=()=>byFrequency??=nodes.filter(n=>frequencyById[n.id]).sort((a,b)=>frequencyById[a.id]-frequencyById[b.id]);
 const levelGroups=new Map();
 function levelWords(level){
  if(!levelGroups.has(level))levelGroups.set(level,commonWords().filter(n=>learnerLevel(n).level===level)
   .concat(nodes.filter(n=>!frequencyById[n.id]&&learnerLevel(n).level===level)));
  return levelGroups.get(level);
 }
 return {meta:core.meta,setPersonalDefinition,originalDefinition,personalDefinition:word=>personal.get(word)||null,addMeaningEdge,addNameMeaningEdge:addMeaningEdge,ensureText,textLoaded:()=>textLoaded,ensurePrimary,ensureCardSenses,primaryReady,frequency,learnerLevel,commonWords,levelWords,wordDetails:word=>wordDetails.get(word)||null,isHomonym:word=>homonyms.has(word),prepareSearch,degree:n=>{const cached=linkLists.get(n.id);if(cached)return cached.length;const i=position.get(n.id);return i===undefined?0:degree[i+1]-degree[i];},nodes,orthographyNodes,specialNodes,verbEvidence,byWord,byId,edges,adjacency,related,search,lookupAlias,neighborhood,alphabetical,allByWord,grammarRecords,grammarSearch,nominalRecords,nominalSearch,formsByWord,resolveWord,archiveMode,aliases,connectionInfo,ensureDetails,ensureForms,formsLoaded:()=>formsLoaded,detailsLoaded:word=>Boolean(isSupplement(byWord.get(word)))||loadedShards.has(shardOf(word,shardCount))};
}
const api={normalize,chatReading,types,meaningText,createModel,restoreModel,shardOf,isPreferredSearchResult};if(typeof module!=='undefined'&&module.exports)module.exports={...api,sourceRecords};else root.WordWeb=api;
})(typeof window!=='undefined'?window:globalThis);
