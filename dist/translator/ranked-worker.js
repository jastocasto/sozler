// The caller checks all three downloaded files against the versioned
// manifest and transfers ownership. Never persist source text or results.
import {create} from './candidate-decoder.js?v=95afbe9490cfebcf';
import {englishConsensus,makeRanker,preferDetails} from './candidate-ranking.js?v=7e5f171ec497770a';
import {weights} from './rank-weights.js?v=a9c45699688906ab';

let decoder,rank;
async function load({from},files){
 const binary=await fetch(new URL('./ranked.wasm?v=d60f1bfdb7720d99',import.meta.url));
 if(!binary.ok)throw Error('Decoder unavailable');
 const wasm=await binary.arrayBuffer();
 decoder=await create(wasm,new Uint8Array(files.model),new Uint8Array(files.vocabs[0]));
 rank=from==='az'?null:makeRanker(decoder.sp,new Uint8Array(files.shortlist),weights);
}

function translate({text,html}){
 if(html||text.length>480||!text.trim())throw Error('Use standard segmentation');
 const {results}=decoder.translate(text,8);
 const options=Array.from(new Set(results.map(r=>r.text).filter(s=>s.trim()&&!s.includes('\uFFFD'))));
 if(!options.length)throw Error('No complete candidate');
 const best=rank?preferDetails(text,options,rank(text,options)):englishConsensus(text,options);
 return {target:{text:options[best]}};
}

self.onmessage=async({data:{name,args,id}})=>{
 try{
  let result=true;
  switch(name){
   case 'initialize':break;
   case 'loadTranslationModel':await load(args[0],args[1]);break;
   case 'translate':result=args[0].texts.map(translate);break;
   default:throw Error('Unknown worker operation');
  }
  self.postMessage({id,result});
 }catch(error){
  self.postMessage({id,error:{message:error.message}});
 }
};
