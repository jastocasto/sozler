// API clients can use the bundled grammar and dictionary. The site translates on device.
import * as lookupModule from '../dist/sentence-lookup.js';
const {maxLength,checkLength,characterCount}=lookupModule.default||globalThis.SozSentenceLookup;
const json=(body,status=200,headers={})=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store',...headers}});
export async function POST(request){
 if(request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json'){
  return json({error:'Send a JSON object with text and source (en or az).'},415);
 }
 let body;
 try{body=await request.json();}catch{return json({error:'Invalid JSON.'},400);}
 if(!body||typeof body.text!=='string'||!['en','az'].includes(body.source)){
  return json({error:'Provide text and a source language of en or az.'},400);
 }
 try{checkLength(body.text);}catch{return json({error:'Input exceeds 3,000 characters.',maxLength},413);}
 try{
  const {translateDetailed,spelling}=await import('../dist/translator/rule-engine.js');
  const [reading,corrected]=await Promise.all([translateDetailed(body.text,body.source),spelling(body.text,body.source)]);
  return json({source:body.source,target:body.source==='en'?'az':'en',method:'rules',...reading,
   spelling:corrected===body.text?null:corrected,characters:characterCount(body.text),maxLength});
 }catch{return json({error:'The translation resources could not load.'},503);}
}
export function GET(){return json({error:'Use POST with application/json.'},405,{Allow:'POST'});}
