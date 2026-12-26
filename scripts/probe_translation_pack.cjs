// Run a local, disposable copy of the phone decoder. Inputs and optional
// weights stay outside dist/. Only the interview mode produces fit inputs.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const [url,executablePath,work,src,split='interview',variant='base',evaluation]=process.argv.slice(2);
const lines=f=>fs.readFileSync(f,'utf8').trimEnd().split(/\r?\n/u);
const digests={
 en:'fcf1f5f36dd586db7078e938252f17ecb90ae6f2d1b28952fc3878738f81336a',
 az:'21d16602a6b21738d2f750e918bc369b01d83e3d11d4ad1f9ce0a9c99599f50c'
};
async function main(){
 const origin=new URL(url);
 if(!['localhost','127.0.0.1','[::1]'].includes(origin.hostname))throw Error('Serve dist on localhost.');
 if(!Object.hasOwn(digests,src)||!['interview','pilot','confirm'].includes(split)||
    !['base','weights','narrow'].includes(variant)||(split==='interview'&&variant!=='base'))
  throw Error('Expected URL CHROMIUM WORK az|en interview|pilot|confirm base|weights|narrow [EVALUATION_DIR]');
 const dest=src==='az'?'en':'az';
 const bias=variant==='base'?null:JSON.parse(fs.readFileSync(path.join(work,'bias.json'),'utf8'))[src];
 if(bias&&bias.model!==digests[src])throw Error('Bias was estimated for a different model.');
 const dev=lang=>lines(path.join(evaluation,src+'-'+dest,'flores-dev.'+lang));
 const input=split==='interview'?lines(path.join(work,'training.'+src)):dev(src);
 const refs=split==='interview'?null:dev(dest);
 if(refs&&refs.length!==input.length)throw Error('Unaligned dev files.');
 const ids=input.map((_,i)=>i);
 const selected=split==='interview'?ids:split==='pilot'?ids.filter(i=>i<120||i%7===2).slice(0,240):
  ids.filter(i=>i>=120&&i%7!==2&&i%3===1).slice(0,180);
 if(!selected.length||refs&&selected.length!==(split==='pilot'?240:180))throw Error('Missing inputs.');
 const browser=await chromium.launch({executablePath});
 try{
  const page=await browser.newPage({serviceWorkers:'block'});
  await page.route('**/*',route=>new URL(route.request().url()).origin===origin.origin?route.continue():route.abort());
  await page.goto(new URL('/translator/NOTICE.txt',origin).href);
  await page.evaluate(async({src,digest,deltas})=>{
   const pack=(await (await fetch('/translator/models.json')).json()).find(p=>p.from===src);
   const get=async key=>{
    const entry=pack.files[key],buf=await (await fetch('/'+entry.name)).arrayBuffer();
    const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',buf));
    const hash=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
    if(hash!==entry.expectedSha256Hash||(key==='model'&&hash!==digest))throw Error('Unexpected '+key+' bytes.');
    return buf;
   };
   const model=await get('model');
   // decoder_ff_logit_out_b in just the two pinned Firefox 2.1 packs.
   const bias=new Float32Array(model,12304896,32000);
   for(const [index,value] of deltas){
    if(!Number.isInteger(index)||index<0||index>=bias.length||!Number.isFinite(value)||Math.abs(value)>1.125)
     throw Error('Invalid adapter entry.');
    bias[index]+=value;
   }
   const worker=new Worker('/translator/bergamot/worker/translator-worker.js');
   let id=0;
   const call=(name,...args)=>new Promise((resolve,reject)=>{
    worker.onmessage=({data})=>data.error?reject(Error(data.error.message)):resolve(data.result);
    worker.onerror=e=>reject(Error(e.message));
    worker.postMessage({name,id:++id,args});
   });
   const pair={from:src,to:pack.to};
   await call('initialize',{cacheSize:0});
   await call('loadTranslationModel',pair,{model,shortlist:await get('lex'),vocabs:[await get('vocab')],
    config:{'beam-size':3,'skip-cost':false}});
   window.decode=texts=>call('translate',{models:[pair],texts:texts.map(text=>({text,html:false,qualityScores:false}))});
  },{src,digest:digests[src],deltas:bias?.[variant]||[]});
  for(let i=0;i<selected.length;i+=12){
   const batch=selected.slice(i,i+12);
   const result=await page.evaluate(texts=>window.decode(texts),batch.map(j=>input[j]));
   if(result.length!==batch.length)throw Error('Incomplete translation batch.');
   for(const [j,idx] of batch.entries()){
    const output=result[j].target.text;
    if(!output.trim())throw Error('Empty translation.');
    console.log(JSON.stringify({src,model:digests[src],input:input[idx],reference:refs?.[idx],output}));
   }
  }
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
