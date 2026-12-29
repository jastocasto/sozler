// Candidate standard spellings for the private aggregate counter. A possible
// inflection alone is insufficient for it to enter the keyboard model.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const dir=path.join(__dirname,'../dist');
const core=require(path.join(dir,'soz-core.json'));
const verbs=require(path.join(dir,'conjugation-engine.js'));
const nouns=require(path.join(dir,'morphology.js'));
const stems=require('./content/nouns/stems.json');
const sandbox={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(dir,'conjugation-data.js'),'utf8'),sandbox);
const {w,pos}=core.nodes.cols;
const nodes=w.values.map((word,i)=>({w:word,pos:pos.dict[pos.values[i]]}));
const profiles=verbs.withDictionary(sandbox.window.WORD_CONJUGATIONS,{nodes,verbEvidence:core.verbEvidence}).verbs;
const clauses=process.argv.includes('--embedded');
const speech=process.argv.includes('--speech');
const emitPatterns=clauses||speech||process.argv.includes('--patterns');
// Generate aliases from the conjugator. Narrow the stem vowel only
// before the linking y. Apply this after the personal ending so that
// işləyəcəksiniz can also be written işliyəssiz. Never strip a negative.
function heard(full,row,person,base,add){
 const variants=new Set([full]);
 if(person===4&&/s([ıiuü])n\1z$/u.test(full))variants.add(full.slice(0,-3)+'z');
 if(row==='future'){
  variants.add(full.replace(/acağam$/u,'acam').replace(/əcəyəm$/u,'əcəm')
   .replace(/acaqsan$/u,'assan').replace(/əcəksən$/u,'əssən')
   .replace(/acaqsınız$/u,'assız').replace(/əcəksiniz$/u,'əssiz')
   .replace(/acağıq$/u,'acıyıq').replace(/əcəyik$/u,'əciyik'));
 }
 for(const form of variants){
  if(form!==full)add(form,full);
  const m=/^(.+)([əa])y([əaıiuü][^ ]*)$/u.exec(form);
  if(!m||m[1]+m[2]!==base)continue;
  const [_,root,low,tail]=m;
  if(!/[aeəıioöuü]/u.test(root))continue;
  const high=verbs.harmony(root).I;
  const narrow=high==='ü'||high==='u'?high:low==='a'?'ı':'i';
  add(root+narrow+'y'+tail,full);
  if(narrow==='ü'||narrow==='u')add(root+(low==='a'?'ı':'i')+'y'+tail,full);
  if(root==='işl')add('işdiy'+tail,full);
  if(root==='gözl'){
   for(const lead of ['gözdüy','gözlüy']){
    add(lead+tail,full);
    add(lead+tail.replace(/^i/u,'ü').replace(/ri/u,'rü').replace(/rsiz/u,'rsüz'),full);
   }
  }
 }
}
const patterns=new Map(), forms=new Set();
for(const [i,node] of nodes.entries()){
 const rank=core.frequency[i];
 if(!rank||rank>10000||!/^[a-zəıöüğçş]+$/u.test(node.w))continue;
 const readings=new Map();
 function add(surface,standard=surface){
  if(!/^[a-zəıöüğçş]+$/u.test(surface))return;
  if(emitPatterns)readings.set(surface,standard);else forms.add(standard);
 }
 if(speech){
  if(node.pos!=='verb'||!profiles[node.w]||profiles[node.w].blocked)continue;
  for(const row of ['present','past_continuous','future','imperative','aorist','converb_ip'])
   for(const negative of [true,false])for(let person=0;person<6;person++){
    const v=profiles[node.w],stem=negative?v.stem+'m'+verbs.harmony(v.stem).A:v.stem;
    heard(verbs.make(v,row,person,negative),row,person,stem,add);
   }
 }else if(clauses){
  if(node.pos!=='verb'||!profiles[node.w]||profiles[node.w].blocked)continue;
  // A subordinate clause can itself be a subject, object or complement.
  // The third person's possessive vowel needs an n before the case ending.
  for(const row of ['possessive_past','possessive_future']){
   for(const negative of [true,false])for(let person=0;person<6;person++){
    const form=verbs.make(profiles[node.w],row,person,negative);
    const {A,I}=verbs.harmony(form),link=person===2||person===5?'n':'';
    add(form);
    for(const ending of [I,I+'n',A,'d'+A,'d'+A+'n'])add(form+link+ending);
   }
  }
 }else if(node.pos==='noun'){
  for(const table of nouns.declension(node.w,stems[node.w]?.[0]))for(const row of table.rows){
   add(row.singular);add(row.plural);
  }
 }else if(node.pos==='verb'&&profiles[node.w]&&!profiles[node.w].blocked){
  for(const row of ['present','aorist','past','perfect','future','imperative','optative','conditional','ability_present'])
   for(const negative of [true,false])for(let person=0;person<6;person++){
    const full=verbs.make(profiles[node.w],row,person,negative);
    add(full);
    if(emitPatterns&&person===4&&/s([ıiuü])n\1z$/u.test(full))add(full.slice(0,-3)+'z',full);
    if(emitPatterns&&person===0&&row==='future')add(full.replace(/acağam$/u,'acam').replace(/əcəyəm$/u,'əcəm'),full);
   }
 }
 if(!readings.size)continue;
 // Factor identical paradigms across stems. At runtime a prefix lookup retrieves
 // the permitted endings without creating every possible inflection in memory.
 let prefix=readings.keys().next().value;
 for(const word of readings.keys())while(!word.startsWith(prefix))prefix=prefix.slice(0,-1);
 if(!prefix)continue;
 const entries=[...readings].map(([short,full])=>{
  const tail=short.slice(prefix.length);
  return short===full?tail:tail+'~'+full.slice(prefix.length);
 }).sort().join(' ');
 if(!patterns.has(entries))patterns.set(entries,new Set());
 patterns.get(entries).add(prefix);
}
if(emitPatterns){
 const rows=[...patterns].map(([suffixes,prefixes])=>[suffixes,[...prefixes].sort().join(' ')]);
 process.stdout.write('// Generated by scripts/keyboard_inflections.cjs.\nexport default '+JSON.stringify(rows)+';\n');
}else process.stdout.write([...forms].join('\n'));
