import {createHash,timingSafeEqual} from 'node:crypto';
import {neon} from '@neondatabase/serverless';

const limit=4*1024*1024;
const headers={'Cache-Control':'private, no-store','Vary':'Authorization','X-Content-Type-Options':'nosniff'};
const reply=(status,extra={})=>new Response(null,{status,headers:{...headers,...extra}});
const setupPending=method=>reply(method==='HEAD'?204:503,{'X-Soz-Library-State':'setup'});

export function personalTable(query){
 const createTable='CREATE TABLE IF NOT EXISTS sozler_personal_save (slot smallint PRIMARY KEY CHECK(slot=1), revision text NOT NULL, contents bytea NOT NULL)';
 async function run(sql,params=[]){
  try{return await query(sql,params);}catch(error){
   if(error.code!=='42P01')throw error;
   // The first authenticated save/restore initializes the dedicated table.
   try{await query(createTable,[]);}catch(race){if(!['23505','42P07'].includes(race.code))throw race;}
   return query(sql,params);
  }
 }
 return {
  async read(){
   const [row]=await run("SELECT revision, encode(contents,'base64') AS data FROM sozler_personal_save WHERE slot=1");
   return row?{revision:row.revision,bytes:Buffer.from(row.data,'base64')}:null;
  },
  async write(bytes,previous){
   const revision=createHash('sha256').update(bytes).digest('hex'),params=[revision,bytes.toString('base64')];
   const rows=previous===null
    ? await run("INSERT INTO sozler_personal_save(slot,revision,contents) VALUES(1,$1,decode($2,'base64')) ON CONFLICT (slot) DO NOTHING RETURNING revision",params)
    : await run("UPDATE sozler_personal_save SET revision=$1,contents=decode($2,'base64') WHERE slot=1 AND revision=$3 RETURNING revision",[...params,previous]);
   return rows.length?revision:null;
  }
 };
}

// A single pre-authorized owner and one private row. The server only
// receives the login token and an encrypted snapshot, never the recovery code.
export function ownerEndpoint({ownerHash,store}){
 return async function handle(request){
  if(!/^[a-f0-9]{64}$/.test(ownerHash||''))return setupPending(request.method);
  // Opening Settings only checks configuration. It never opens the database or reads a library.
  if(request.method==='HEAD')return reply(204,{'X-Soz-Library-State':'configured'});
  const token=/^Bearer ([A-Za-z0-9_-]{43})$/.exec(request.headers.get('authorization')||'')?.[1];
  if(!token||!timingSafeEqual(createHash('sha256').update(token).digest(),Buffer.from(ownerHash,'hex')))return reply(401);
  if(request.method==='GET'){
   try{
    const item=await store.read();
    if(!item)return reply(204);
    return new Response(item.bytes,{headers:{...headers,'Content-Type':'application/octet-stream','ETag':'"'+item.revision+'"'}});
   }catch{return reply(503);}
  }
  if(request.method!=='PUT')return reply(405,{Allow:'GET, HEAD, PUT'});
  if(request.headers.get('content-type')!=='application/octet-stream')return reply(415);
  const revision=request.headers.get('if-match'),first=request.headers.get('if-none-match')==='*';
  if((!first&&!revision)||(first&&revision))return reply(428);
  if(revision&&!/^"[a-f0-9]{64}"$/.test(revision))return reply(400);
  if(Number(request.headers.get('content-length'))>limit)return reply(413);
  try{
   const chunks=[];let length=0;
   for await(const chunk of request.body||[]){
    length+=chunk.length;if(length>limit)return reply(413);
    chunks.push(chunk);
   }
   const bytes=Buffer.concat(chunks);
   if(bytes.length<30||bytes[0]!==1||bytes[1]>1)return reply(400);
   const updated=await store.write(bytes,first?null:revision.slice(1,-1));
   return updated?reply(204,{ETag:'"'+updated+'"'}):reply(412);
  }catch{return reply(503);}
 };
}
function handle(request){
 const url=process.env.SOZ_LIBRARY_DATABASE_URL||process.env.DATABASE_URL||process.env.POSTGRES_URL;
 if(!url)return setupPending(request.method);
 try{
  const sql=neon(url);
  return ownerEndpoint({ownerHash:process.env.SOZ_OWNER_AUTH_SHA256,store:personalTable((text,params)=>sql.query(text,params))})(request);
 }catch{return reply(503);}
}
export const GET=handle,HEAD=handle,PUT=handle;
