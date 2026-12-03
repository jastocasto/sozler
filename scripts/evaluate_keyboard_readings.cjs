// Compare the exact-spelling reader and the contextual reader on unseen source files.
// Only aggregate results leave the evaluator. Input texts stay outside the app.
const fs=require('node:fs'),assert=require('node:assert/strict');
const crypto=require('node:crypto');
const spellings={ə:['e'],ı:['i'],ü:['u'],ö:['o'],ğ:['g'],ş:['s','sh','w'],ç:['c','ch']};
function corrupt(word,seed){
 const bytes=crypto.createHash('sha256').update(seed).digest();
 return [...word].map((letter,i)=>{
  const forms=spellings[letter.toLocaleLowerCase('az')],b=bytes[i%bytes.length];
  if(!forms||b%6===0)return letter;
  const form=forms[b%forms.length];
  return letter===letter.toLocaleUpperCase('az')?form[0].toUpperCase()+form.slice(1):form;
 }).join('');
}
// Align tokens after expansions such as a one-word contraction becoming two words.
function aligned(ref,hyp){
 const distance=Array.from({length:ref.length+1},(_,i)=>[i]);
 for(let j=1;j<=hyp.length;j++)distance[0][j]=j;
 for(let i=1;i<=ref.length;i++)for(let j=1;j<=hyp.length;j++)distance[i][j]=Math.min(
  distance[i-1][j-1]+Number(ref[i-1]!==hyp[j-1]),distance[i][j-1]+1,distance[i-1][j]+1);
 const out=Array(ref.length).fill(null);
 let i=ref.length,j=hyp.length;
 while(i||j){
  if(i&&j&&distance[i][j]===distance[i-1][j-1]+Number(ref[i-1]!==hyp[j-1])){
   out[i-1]=hyp[j-1];i--;j--;
  }else if(i&&distance[i][j]===distance[i-1][j]+1)i--;else j--;
 }
 return out;
}
(async()=>{
 const {standardChatText,readChatText}=await import('../dist/translator/chat-readings.js');
 const stats={tokens:0,changed:0,exactRecovered:0,contextRecovered:0,exactCleanChanges:0,contextCleanChanges:0};
 const wrong=new Map();
 const seen=new Set();
 for(const filename of process.argv.slice(2)){
  for(const line of fs.readFileSync(filename,'utf8').split(/\r?\n/u)){
   const cleanLine=line.replace(/^\s*\d{1,2}:(?:\d{2}:)?\d{2}(?:\s*\d+\s+(?:hours?|minutes?|seconds?)[, ]*)*/iu,'');
   for(const clause of cleanLine.replace(/^.{1,70}?:\s+/u,'').split(/[^\p{L}\p{M} \t]+/u)){
    const ref=clause.trim().split(/\s+/u);
    if(ref.length<3||ref.length>24||!ref.every(w=>/^[a-zəıöüğçş]+$/iu.test(w))||seen.has(ref.join(' ')))continue;
    const source=ref.join(' ');seen.add(source);
    const noisy=ref.map((word,i)=>corrupt(word,source+'|'+i));
    const noisyText=noisy.join(' ');
    const exact=aligned(ref,standardChatText(noisyText).split(' '));
    const restored=aligned(ref,(await readChatText(noisyText)).split(' '));
    const baseClean=aligned(ref,standardChatText(source).split(' '));
    const clean=aligned(ref,(await readChatText(source)).split(' '));
    for(const [i,w] of ref.entries()){
     stats.tokens++;
     stats.exactCleanChanges+=Number(baseClean[i]!==w);
     stats.contextCleanChanges+=Number(clean[i]!==w);
     if(clean[i]!==w)wrong.set(w+' → '+clean[i],(wrong.get(w+' → '+clean[i])||0)+1);
     if(w===noisy[i])continue;
     stats.changed++;stats.exactRecovered+=Number(exact[i]===w);stats.contextRecovered+=Number(restored[i]===w);
    }
   }
  }
 }
 assert(stats.changed>0,'Supply held-out Azerbaijani text files.');
 console.log(stats);
 if(process.env.KEYBOARD_AUDIT==='1')console.log([...wrong].sort((a,b)=>b[1]-a[1]).slice(0,45));
})().catch(e=>{console.error(e);process.exitCode=1;});
