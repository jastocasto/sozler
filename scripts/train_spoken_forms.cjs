// Fit spoken Azerbaijani verb expansions from paired register evidence.
// Usage: node scripts/train_spoken_forms.cjs --written books.txt --written web.txt --captions talk1.txt@60 --captions talk2.txt@42
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {parseArgs}=require('node:util');
const {createHash}=require('node:crypto');
const {make}=require('../dist/conjugation-engine.js');
const root=path.resolve(__dirname,'..');
const captionClock=/^\s*\d+:\d{2}(?::\d{2})?(?=\d+ (?:hour|minute|second))(?:\d+ (?:hours?|minutes?|seconds?)(?:, )?)+/u;
function readLines(files,captions,visit,parallel=false){
 for(const spec of files){
  // Only the development prefix of each recording is eligible for training.
  const limit=captions && /^(.*)@(\d+)$/u.exec(spec);
  if(captions && !limit)throw Error('Caption arguments need a cutoff in minutes, e.g. talk.txt@42');
  const file=captions?limit[1]:spec;
  for(let line of fs.readFileSync(file,'utf8').split(/\r?\n/u)){
   if(parallel){
    const [source,target,az,en]=line.split('\t');
    if(source!=='aze_Latn' || target!=='eng' || !az || !en)continue;
    line=az;
   }
   if(captions){
    const stamp=/^\s*(\d+:\d{2}(?::\d{2})?)(?=\d+ (?:hour|minute|second))/u.exec(line);
    if(stamp && stamp[1].split(':').reduce((sec,n)=>sec*60+Number(n),0)>=Number(limit[2])*60)break;
    line=line.replace(captionClock,'');
   }
   visit(line.normalize('NFC'));
  }
 }
}
const forms=[
 {row:'future',person:0,ending:/acağam$|əcəyəm$/u,short:ending=>ending==='acağam'?'acam':'əcəm'},
 {row:'present',person:4,ending:/s([ıiuü])n\1z$/u,short:s=>s.slice(0,2)+'z'},
 {row:'perfect',person:4,ending:/s([ıiuü])n\1z$/u,short:s=>s.slice(0,2)+'z'},
 {row:'future',person:4,ending:/s([ıi])n\1z$/u,short:s=>s.slice(0,2)+'z'}
];
function fit(written,speech){
 const context={window:{}};
 vm.runInNewContext(fs.readFileSync(path.join(root,'dist/conjugation-data.js'),'utf8'),context);
 const {verbs}=context.window.WORD_CONJUGATIONS;
 const graph=JSON.parse(fs.readFileSync(path.join(root,'dist/soz-core.json'),'utf8'));
 const headwords=new Set(graph.nodes.cols.w.values);
 const candidates=new Map();
 for(const {row,person,ending,short} of forms){
  const pairs=new Map(),heardVerbs=new Set(),printedShortVerbs=new Set();
  for(const [lemma,verb] of Object.entries(verbs)){
   if(verb.blocked || !/^[a-zəğıöüşç]+$/u.test(lemma))continue;
   for(const neg of [false,true]){
    const full=make(verb,row,person,neg);
    if((written.get(full)||0)<2 || !ending.test(full))continue;
    const alias=full.replace(ending,short);
    if(headwords.has(alias))continue;
    pairs.set(alias,full);
    if(speech.has(alias))heardVerbs.add(lemma);
    if(written.has(alias))printedShortVerbs.add(lemma);
   }
  }
  // A single recorded verb needs independent short forms in the book/web corpus.
  if(!heardVerbs.size || heardVerbs.size<2 && printedShortVerbs.size<2)continue;
  for(const [alias,full] of pairs){
   if(!candidates.has(alias))candidates.set(alias,new Set());
   candidates.get(alias).add(full);
  }
 }
 return [...candidates].filter(([,targets])=>targets.size===1)
  .map(([alias,targets])=>[alias,[...targets][0]]).sort(([a],[b])=>a<b?-1:1);
}
const {values}=parseArgs({options:{written:{type:'string',multiple:true},captions:{type:'string',multiple:true},parallel:{type:'string',multiple:true},
 output:{type:'string',default:path.join(root,'dist/translator/spoken-forms.js')}}});
if(!values.written?.length || !values.captions?.length)throw Error('Pass --written PATH and --captions PATH for each source.');
async function train(){
 const {questionCues,canRestoreQuestion}=await import('../dist/translator/question-cues.js');
 const examples=new Map();
 function collect(files,captions,parallel=false,authored=false){
  const counts=new Map();
  readLines(files,captions,line=>{
   for(const word of line.toLocaleLowerCase('az').match(/[a-zəğıöüşç]+/gu)||[])counts.set(word,(counts.get(word)||0)+1);
   // Fit utterance type only on text for which the source supplies a label.
   for(const match of line.matchAll(/([^.!?…]+)([.!?])(?=\s|$)/gu)){
    const body=match[1].trim().toLocaleLowerCase('az'),cues=questionCues(body);
    if(cues.length && !examples.has(body))examples.set(body,{cues,y:match[2]==='?'?1:0,authored});
   }
  },parallel);
  return counts;
 }
 const written=collect(values.written,false),speech=collect(values.captions,true),pairs=fit(written,speech);
 if(values.parallel)collect(values.parallel,false,true);
 collect([path.join(__dirname,'content/translation/question-contrasts.txt')],false,false,true);
 if(!pairs.length)throw Error('No supported verb families found.');
 // L2-regularized logistic regression. Fit only cues that occur in several utterances.
 const counts=new Map();
 for(const {cues} of examples.values())for(const cue of cues)counts.set(cue,(counts.get(cue)||0)+1);
 const keys=['intercept',...[...counts.keys()].filter(k=>counts.get(k)>=5).sort()];
 const index=new Map(keys.map((key,i)=>[key,i]));
 const rows=Array.from(examples,([body,{cues,y,authored}])=>{
  // Keep repeated sentence endings (notably country-swapped question templates)
  // together so validation cannot reward memorizing a nearly identical ending.
  const ending=body.split(/\s+/u).slice(-3).join(' ');
  const fold=createHash('sha256').update(ending).digest().readUInt16BE(0)%5;
  return {y,fold,validate:!authored && canRestoreQuestion(body,cues),
   ids:[0,...cues.filter(c=>index.has(c)).map(c=>index.get(c))]};
 });
 const questionCount=rows.filter(row=>row.y===1).length;
 if(questionCount<5 || rows.length-questionCount<5)throw Error('Question training needs at least five questions and five statements with recognized cues.');
 function logit(weights,row){return row.ids.reduce((v,id)=>v+weights[id],0);}
 function fitWeights(sample){
  const weights=keys.map(()=>0);
  for(let epoch=0;epoch<320;epoch++){
   const grad=weights.map(()=>0);
   for(const row of sample){
    const residual=row.y-1/(1+Math.exp(-logit(weights,row)));
    for(const id of row.ids)grad[id]+=residual;
   }
   weights.forEach((w,i)=>{weights[i]+=2*(grad[i]-(i?0.5*w:0))/sample.length;});
  }
  return weights;
 }
 const held=[];
 for(let fold=0;fold<5;fold++){
  const fit=fitWeights(rows.filter(row=>row.fold!==fold));
  for(const row of rows.filter(row=>row.validate && row.fold===fold))
   held.push({score:logit(fit,row),question:row.y});
 }
 held.sort((a,b)=>b.score-a.score);
 let correct=0,boundary=Math.log(9);
 for(const [i,row] of held.entries()){
  correct+=row.question;
  if(held[i+1]?.score===row.score)continue;
  if(correct>=15 && correct/(i+1)>=0.95)boundary=row.score;
 }
 const weights=fitWeights(rows);
 const scores=Object.fromEntries(keys.map((k,i)=>[k,Number(weights[i].toFixed(5))]));
 scores.decisionBoundary=Number(boundary.toFixed(5));
 fs.writeFileSync(values.output,'// Generated by scripts/train_spoken_forms.cjs.\nexport const spokenForms = new Map([\n'+
  pairs.map(pair=>' '+JSON.stringify(pair)).join(',\n')+'\n]);\nexport const questionWeights = '+JSON.stringify(scores,null,1)+';\n');
 const sum=counts=>[...counts.values()].reduce((total,n)=>total+n,0);
 console.log({writtenTokens:sum(written),captionTokens:sum(speech),mappings:pairs.length,questionExamples:rows.length,
  questions:questionCount,coefficients:weights.length});
}
train().catch(e=>{console.error(e);process.exitCode=1;});
