// Compile scripts/content/idioms into two outputs:
//  - verification.js `idioms`: new headwords (AI-written, marked for review) and links to plainer words;
//  - dist/translator/idioms-data.js: the forms the interpreter reads as plainer wording before translating.
// Every idiom here comes from general knowledge, not a cited dictionary, so the card says it needs review.
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..'),DIST=path.join(ROOT,'dist'),CONTENT=path.join(ROOT,'scripts/content/idioms');
const morphology=require(path.join(DIST,'morphology.js'));
const conjugation=require(path.join(DIST,'conjugation-engine.js'));
require(path.join(DIST,'conjugation-data.js'));
const VERBS=globalThis.WORD_CONJUGATIONS.verbs;
const VERIFICATION=path.join(DIST,'verification.js');

function readRows(file,width){
 return fs.readFileSync(path.join(CONTENT,file),'utf8').split('\n')
  .filter(line=>line.trim()&&!line.startsWith('#'))
  .map(line=>{const cells=line.split(/\s*\|\s*/u).map(s=>s.trim());while(cells.length<width)cells.push('');
   if(cells.length>width)throw Error('Too many fields: '+line);return cells;});
}
const lower=s=>s.toLocaleLowerCase('az');

// Headwords the dictionary already has (without this layer), so an idiom that exists keeps its definition.
function existingHeadwords(previous){
 const fetchJSON=n=>JSON.parse(fs.readFileSync(path.join(DIST,n.split('?')[0]),'utf8'));
 const model=require(path.join(DIST,'model.js')).restoreModel(fetchJSON('soz-core.json'),{fetchJSON});
 const words=new Set([...model.byWord.keys()].map(lower));
 for(const w of previous)words.delete(lower(w));
 return {words,byWord:model.byWord,model};
}

function verbProfile(infinitive){
 const word=lower(infinitive);
 if(!/m[aə][kq]$/u.test(word))return null;
 const known=VERBS[word];
 let stem=known?.stem||word.slice(0,-3),vowelStem=known?.vowelStem||stem,inverted=false;
 // A negative idiom such as gözü doymamaq is matched through its positive verb.
 const positive=word.replace(/m[aə](m[aə][kq])$/u,'$1');
 if(positive!==word&&!known){stem=VERBS[positive]?.stem||positive.slice(0,-3);vowelStem=VERBS[positive]?.vowelStem||stem;inverted=true;}
 else if(positive!==word&&VERBS[positive]){stem=VERBS[positive].stem;vowelStem=VERBS[positive].vowelStem||stem;inverted=true;}
 return {stem,vowelStem,inverted};
}

const SHAPES=['plain','soft','drop'];
const decline=(lemma,shape)=>[...morphology.declension(lemma,shape==='plain'?undefined:shape).values()];
function slotForms(lemma,shape,caseId){
 return decline(lemma,shape).map(({rows})=>rows.find(r=>r.id===caseId).singular);
}
// Which noun, case and owner a token of the headword is (başını = baş, accusative, his/her).
function findSlot(token,byWord){
 if(!/^[\p{Ll}]+$/u.test(token))return null;
 let best=null;
 for(let len=token.length;len>=2;len--){
  const prefix=token.slice(0,len);
  const lemmas=new Set([prefix]);
  if(/y$/u.test(prefix))lemmas.add(prefix.slice(0,-1)+'k');
  if(/ğ$/u.test(prefix))lemmas.add(prefix.slice(0,-1)+'q');
  if(/[^aəıioöuüe][^aəıioöuüe]$/u.test(prefix))for(const v of 'ıiuü')lemmas.add(prefix.slice(0,-1)+v+prefix.slice(-1));
  if(prefix==='suy')lemmas.add('su');
  for(const lemma of lemmas){
   const node=byWord.get(lemma);
   if(!node||node.pos!=='noun')continue;
   for(const shape of SHAPES){
    let owners;try{owners=decline(lemma,shape);}catch{continue;}
    for(const owner of [3,0])for(const row of owners[owner].rows){
     if(row.singular!==token)continue;
     if(!best||lemma.length>best.lemma.length)best={lemma,shape,caseId:row.id,owner,forms:owners.map(o=>o.rows.find(r=>r.id===row.id).singular)};
    }
   }
  }
  if(best)return best;
 }
 return null;
}

// Owner-less slots that still take the speaker's possessive (üzümə vurur, ağlıma batmır, gözündən düşdü).
const VARY_UNOWNED=new Set(['üzə vurmaq','ağla batmaq','gözdən düşmək']);

function compilePlain(plain){
 if(!plain)return null;
 const tokens=plain.split(/\s+/u),last=tokens[tokens.length-1];
 const verb=verbProfile(last);
 const parts=tokens.slice(0,verb?-1:undefined).map(token=>{
  const slot=/^\{([^:/}]+)(?:\/(soft|drop))?:(nom|gen|dat|acc|loc|abl|ins)\}$/u.exec(token);
  if(!slot)return token;
  const [,lemma,shape='plain',caseId]=slot;
  if(lemma==='pron')return {pron:caseId};
  return {forms:slotForms(lemma,shape,caseId)};
 });
 return {parts,verb};
}

const proofFor=(from,senseAz,senseEn)=>({scope:'sense',language:'az',from,editorial:true,senseAz,senseEn,refs:[]});
function buildAzerbaijani(rows,byWord,known){
 const entries=[],edges=[],rules=[];
 for(const [phrase,pos,az,en,plain,exAz,exEn,register,sure,syn,where,lookups] of rows){
  if(!phrase||!pos||!az||!en||!exAz||!exEn||!['high','medium'].includes(sure))throw Error('Incomplete idiom row: '+phrase);
  const word=lower(phrase);
  const tokens=word.split(/\s+/u);
  const verb=pos==='verb'?verbProfile(tokens[tokens.length-1]):null;
  if(pos==='verb'&&!verb)throw Error('Verb idiom without an infinitive: '+phrase);
  if(pos==='verb'&&!en.startsWith('to ')&&!en.startsWith('for '))throw Error('English verb meaning should start with "to": '+phrase);
  const fresh=!known.has(word);
  if(fresh){
   const entry={word,pos,az,en,senses:[],sources:[],register,example:[exAz,exEn]};
   if(lookups)entry.aliases=lookups.split(',').map(s=>lower(s.trim())).filter(Boolean);
   entry.usage=sure==='medium'?'Süni intellektin yazdığı ifadə; mənası və işlənməsi hələ dəqiqləşdirilməlidir.':'Süni intellektin yazdığı ifadə; mənbə ilə yoxlanılmalıdır.';
   entries.push(entry);
   known.add(word);
  }
  for(const other of (syn||'').split(',').map(s=>lower(s.trim())).filter(Boolean)){
   if(other===word)continue;
   const proof={scope:'sense',language:'az',from:word,editorial:true,
    senseAz:'«'+word+'» ifadəsi «'+other+'» mənasına yaxındır.',senseEn:'The idiom '+word+' is close in meaning to '+other+'.',refs:[]};
   edges.push([word,other,'syn','Mənaca yaxın ifadə',null,[proof]]);
  }
  if(fresh){
   const named=new Set((syn||'').split(',').map(x=>lower(x.trim())));
   // Each idiom joins the noun it is built on (başından eləmək: baş), so idioms gather around baş, göz, ürək.
   const slot=findSlot(tokens[0],byWord);
   if(slot&&slot.lemma!==tokens[0]&&byWord.has(slot.lemma)&&!named.has(slot.lemma))
    edges.push([word,slot.lemma,'topic','Bu sözlə qurulan ifadə',null,[proofFor(word,'«'+word+'» ifadəsi «'+slot.lemma+'» sözü ilə qurulub.','The idiom '+word+' is built on '+slot.lemma+'.')]]);
   // A one-word plain reading is a near synonym (başını tovlamaq: oyalamaq).
   const single=(plain||'').trim();
   if(single&&!/\s|\{/u.test(single)&&single!==word&&byWord.has(single)&&!named.has(single))
    edges.push([word,single,'syn','Mənaca yaxın ifadə',null,[proofFor(word,'«'+word+'» ifadəsi «'+single+'» mənasına yaxındır.','The idiom '+word+' is close in meaning to '+single+'.')]]);
  }
  const compiled=compilePlain(plain);
  if(!compiled)continue;
  if(verb&&!compiled.verb)throw Error('Plain wording of a verb idiom must end in a verb: '+phrase);
  const body=(verb?tokens.slice(0,-1):tokens);
  let slotted=false,previousGenitive=false;
  const parts=body.map(token=>{
   const slot=findSlot(token,byWord);
   const vary=slot&&!previousGenitive&&(slot.owner===3||VARY_UNOWNED.has(word));
   previousGenitive=Boolean(slot&&slot.caseId==='gen');
   if(!vary)return token;
   slotted=true;
   // Gözü tutmaq is also said with the owner as object (bir xalça gözümü tutdu).
   // Başlarını (their heads) is the plural possessor.
   const plural=decline(slot.lemma,slot.shape)[3].rows.find(r=>r.id===slot.caseId).plural;
   const part={caseId:slot.caseId,forms:slot.forms,plural};
   if(slot.caseId==='nom'){part.also=slotForms(slot.lemma,slot.shape,'acc');part.alsoPlural=decline(slot.lemma,slot.shape)[3].rows.find(r=>r.id==='acc').plural;}
   return part;
  });
  const rule={phrase:word,parts};
  if(verb)rule.verb={stem:verb.stem,vowelStem:verb.vowelStem,inverted:verb.inverted};
  // Eləmək and etmək are said interchangeably (barmaq eləmək, barmaq etmək).
  if(verb&&/elə$/u.test(verb.stem))rule.verbAlt={stem:verb.stem.replace(/elə$/u,'et'),vowelStem:verb.stem.replace(/elə$/u,'ed'),inverted:verb.inverted};
  // A possessed subject can stand apart from its verb (ürəyim o qocaya yandı, başım çox qarışıb).
  if(verb&&typeof parts[0]==='object'&&parts[0].caseId==='nom')rule.gap=3;
  rule.plain=compiled.parts;
  if(compiled.verb)rule.plainVerb={stem:compiled.verb.stem,vowelStem:compiled.verb.vowelStem,inverted:compiled.verb.inverted};
  if(where)rule.where=where;
  // A subject noun such as ürəyim (ürəyim sıxılır) names the person the plain verb agrees with.
  if(slotted&&!compiled.parts.some(p=>typeof p==='object')&&parts.some(p=>typeof p==='object'&&p.caseId==='nom'))rule.ownerIsSubject=true;
  rule.example=exAz;
  rules.push(rule);
 }
 return {entries,edges,rules};
}

const IRREGULAR={be:['be','is','was','been','being'],break:['break','breaks','broke','broken','breaking'],
 let:['let','lets','let','let','letting'],hit:['hit','hits','hit','hit','hitting'],go:['go','goes','went','gone','going'],
 cost:['cost','costs','cost','cost','costing'],bite:['bite','bites','bit','bitten','biting'],beat:['beat','beats','beat','beaten','beating'],
 get:['get','gets','got','gotten','getting'],hang:['hang','hangs','hung','hung','hanging'],keep:['keep','keeps','kept','kept','keeping'],
 sit:['sit','sits','sat','sat','sitting'],cut:['cut','cuts','cut','cut','cutting'],see:['see','sees','saw','seen','seeing'],
 feel:['feel','feels','felt','felt','feeling'],throw:['throw','throws','threw','thrown','throwing'],burn:['burn','burns','burned','burned','burning'],
 sleep:['sleep','sleeps','slept','slept','sleeping'],take:['take','takes','took','taken','taking'],spend:['spend','spends','spent','spent','spending'],
 run:['run','runs','ran','run','running'],have:['have','has','had','had','having'],do:['do','does','did','done','doing'],
 make:['make','makes','made','made','making'],give:['give','gives','gave','given','giving'],leave:['leave','leaves','left','left','leaving'],
 think:['think','thinks','thought','thought','thinking'],understand:['understand','understands','understood','understood','understanding'],
 become:['become','becomes','became','become','becoming'],kill:['kill','kills','killed','killed','killing'],spill:['spill','spills','spilled|spilt','spilled|spilt','spilling'],
 stop:['stop','stops','stopped','stopped','stopping'],wish:['wish','wishes','wished','wished','wishing'],rain:['rain','rains','rained','rained','raining'],
 spoil:['spoil','spoils','spoiled|spoilt','spoiled|spoilt','spoiling'],mess:['mess','messes','messed','messed','messing'],
 miss:['miss','misses','missed','missed','missing'],relax:['relax','relaxes','relaxed','relaxed','relaxing'],panic:['panic','panics','panicked','panicked','panicking'],
 figure:['figure','figures','figured','figured','figuring'],use:['use','uses','used','used','using'],agree:['agree','agrees','agreed','agreed','agreeing'],
 reveal:['reveal','reveals','revealed','revealed','revealing'],learn:['learn','learns','learned|learnt','learned|learnt','learning'],
 avoid:['avoid','avoids','avoided','avoided','avoiding'],joke:['joke','jokes','joked','joked','joking'],wait:['wait','waits','waited','waited','waiting'],
 start:['start','starts','started','started','starting'],ignore:['ignore','ignores','ignored','ignored','ignoring'],listen:['listen','listens','listened','listened','listening'],
 watch:['watch','watches','watched','watched','watching'],call:['call','calls','called','called','calling'],chill:['chill','chills','chilled','chilled','chilling'],
 freak:['freak','freaks','freaked','freaked','freaking'],pull:['pull','pulls','pulled','pulled','pulling'],work:['work','works','worked','worked','working']};
const BE_FORMS=[['be','am','are'],['is'],['was','were'],['been'],['being']];
function englishForms(verb){
 const forms=IRREGULAR[verb];
 if(!forms)throw Error('Add English forms for '+verb);
 return verb==='be'?BE_FORMS:forms.map(f=>f.split('|'));
}
function buildEnglish(rows){
 return rows.map(([pattern,plain,where])=>{
  if(!pattern||!plain)throw Error('Incomplete English row: '+pattern);
  const verb=/\{(\w+)\}/u.exec(pattern.replace(/\{(?:obj|poss)\}/gu,''))?.[1];
  const plainVerb=/\{(\w+)\}/u.exec(plain.replace(/\{(?:obj|poss)\}/gu,''))?.[1];
  const rule={pattern,plain};
  if(verb){rule.forms=englishForms(verb);if(plainVerb)rule.plainForms=englishForms(plainVerb).map(f=>f[0]);}
  // "Hang in there" reads as advice; only the bare form takes "do not give up".
  if(/\{\w+\} not\b/u.test(plain))rule.baseOnly=true;
  if(where)rule.where=where;
  return rule;
 });
}

// Links for thin common words (months, days, small grammar words). A pair already linked elsewhere is left alone.
function buildLinks(rows,model,ownLinks,fresh){
 const out=[],seen=new Set();
 for(const [a,b,type,why] of rows){
  if(!a||!b||!['topic','syn','ant'].includes(type)||!why)throw Error('Incomplete link row: '+a+' '+b);
  for(const w of [a,b])if(!model.byWord.has(w)&&!fresh.has(w))throw Error('Link to a missing headword: '+w);
  const key=[a,b].sort().join('|');
  if(seen.has(key))continue;seen.add(key);
  const linked=model.byWord.has(a)&&(model.adjacency.get(model.byWord.get(a).id)||[]).some(x=>x.node.w===b);
  if(linked&&!ownLinks.has(key))continue;
  out.push([a,b,type,why,null,[proofFor(a,'«'+a+'» və «'+b+'»: '+why+'.','Linked by meaning: '+a+' and '+b+'.')]]);
 }
 return out;
}
// Main meanings the dictionary had wrong or too narrow (pulsuz is 'free', not 'poor').
function buildCorrections(rows,byWord){
 return rows.map(([word,pos,az,en,others,exAz,exEn])=>{
  if(!word||!pos||!az||!en||!exAz||!exEn)throw Error('Incomplete correction row: '+word);
  if(!byWord.has(word))throw Error('Correction for a missing headword: '+word);
  const senses=(others||'').split(';;').map(s=>s.trim()).filter(Boolean).map(s=>{const [a,e]=s.split('~').map(x=>x.trim());if(!a||!e)throw Error('Sense needs Azerbaijani ~ English: '+word);return {az:a,en:e};});
  return {word,pos,az,en,senses,sources:[],example:[exAz,exEn],usage:'Süni intellektin düzəltdiyi əsas məna; mənbə ilə yoxlanılmalıdır.'};
 });
}
// Learning examples for common words, kept in their own block of word-info.js.
const EX_START='/* Common-word examples from scripts/content/idioms/examples.txt (AI-written). */',EX_END='/* End of common-word examples. */';
function writeExamples(rows,byWord){
 const file=path.join(DIST,'word-info.js');
 let text=fs.readFileSync(file,'utf8');
 const start=text.indexOf(EX_START);
 if(start>=0)text=text.slice(0,start)+text.slice(text.indexOf(EX_END)+EX_END.length+1);
 const head='const examples={\n',at=text.indexOf(head);
 if(at<0)throw Error('word-info.js has no examples map');
 const rest=text.slice(at+head.length),authored=new Set([...rest.slice(0,rest.indexOf('\n};')).matchAll(/^ '([^']+)':\[/gmu)].map(m=>m[1]));
 const lines=[];
 for(const [word,az,en] of rows){
  if(!word||!az||!en)throw Error('Incomplete example row: '+word);
  if(!byWord.has(word))throw Error('Example for a missing headword: '+word);
  if(!authored.has(word))lines.push(' '+JSON.stringify(word)+':['+JSON.stringify(az)+','+JSON.stringify(en)+'],');
 }
 text=text.slice(0,at+head.length)+EX_START+'\n'+lines.join('\n')+'\n'+EX_END+'\n'+rest;
 fs.writeFileSync(file,text);
 console.log('examples: '+lines.length+' common words');
}

function main(){
 const source=fs.readFileSync(VERIFICATION,'utf8');
 const data=JSON.parse(source.slice(source.indexOf('=')+1).trim().replace(/;$/u,''));
 const previous=(data.idioms?.entries||[]).map(e=>e.word);
 const {words:known,byWord,model}=existingHeadwords(previous);
 for(const [key,layer] of Object.entries(data))if(key!=='idioms'&&layer&&Array.isArray(layer.entries))for(const e of layer.entries)known.add(lower(e.word));
 const az=buildAzerbaijani(readRows('idioms.txt',12),byWord,known);
 const english=buildEnglish(readRows('english.txt',3));
 const ownLinks=new Set((data.idioms?.edges||[]).map(([a,b])=>[a,b].sort().join('|')));
 const links=buildLinks(readRows('links.txt',4),model,ownLinks,new Set(az.entries.map(e=>e.word)));
 const revisions=buildCorrections(readRows('corrections.txt',7),byWord);
 data.idioms={entries:az.entries,revisions,edges:[...az.edges,...links]};
 writeExamples(readRows('examples.txt',3),byWord);
 fs.writeFileSync(VERIFICATION,'window.WORD_WEB_VERIFICATION='+JSON.stringify(data)+';\n');
 const out='// Generated by scripts/build_idioms.cjs from scripts/content/idioms. AI-written; needs the owner\'s review.\n'+
  'export const azerbaijaniIdioms='+JSON.stringify(az.rules)+';\n'+
  'export const englishIdioms='+JSON.stringify(english)+';\n';
 fs.writeFileSync(path.join(DIST,'translator/idioms-data.js'),out);
 console.log(`idioms: ${az.entries.length} new headwords, ${az.edges.length} idiom links, ${links.length} common-word links, ${revisions.length} corrected meanings, ${az.rules.length} interpreter readings, ${english.length} English readings`);
}
if(require.main===module)main();
module.exports={findSlot,verbProfile,compilePlain};
