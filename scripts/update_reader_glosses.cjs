/* Apply short, reviewed glosses to the already aligned pages. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {createCipheriv,createDecipheriv,createHash,randomBytes}=require('node:crypto');
const root=path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const sandbox={window:{}};
for(const file of ['reader-book.js','reader-references.js'])vm.runInNewContext(read('dist/'+file),sandbox);
const {SozReaderBookPages:pages,SozReaderReferences:sealed}=sandbox.window;
const edits=new Map();
for(const line of read('scripts/content/reader-phrases/book-glosses.tsv').trim().split('\n')){
 if(line.startsWith('#')||!line.trim())continue;
 const [folio,query,english,headword,note='']=line.split('|');
 if(!folio||!query||!english||!headword)throw Error('Incomplete phrase row: '+line);
 const rows=edits.get(folio)??[];
 rows.push([query,english,headword,note]);
 edits.set(folio,rows);
}
const fold=text=>text.normalize('NFC').toLocaleLowerCase('az');
const wordAt=(text,index)=>/[\p{L}\p{M}]/u.test(text[index]??'');
let changed=0;
for(const {page,text} of pages){
 const rows=edits.get(page);
 if(!rows)continue;
 edits.delete(page);
 const digest=createHash('sha512').update('sozler:reader:reference:v1\0'+text).digest();
 const index=digest.subarray(0,16).toString('hex'),key=digest.subarray(32);
 const packed=Buffer.from(sealed[index],'base64url');
 const decipher=createDecipheriv('aes-256-gcm',key,packed.subarray(0,12));
 decipher.setAuthTag(packed.subarray(-16));
 const before=Buffer.concat([decipher.update(packed.subarray(12,-16)),decipher.final()]).toString();
 const data=JSON.parse(before),source=fold(text);
 for(const [query,english,headword,note] of rows){
  let start=-1,matched=false;
  while((start=source.indexOf(fold(query),start+1))>=0){
   const end=start+query.length;
   if(wordAt(source,start-1)||wordAt(source,end))continue;
   matched=true;
   const existing=data.phrases.findIndex(([a,b])=>a===start&&b===end);
   const record=[start,end,english,note,headword];
   if(existing<0)data.phrases.push(record);else data.phrases[existing]=record;
  }
  if(!matched)throw Error('No complete span on page '+page+': '+query);
 }
 const after=JSON.stringify(data);
 if(after===before)continue;
 const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);
 sealed[index]=Buffer.concat([iv,cipher.update(after),cipher.final(),cipher.getAuthTag()]).toString('base64url');
 changed++;
}
if(edits.size)throw Error('Unknown folios: '+[...edits.keys()].join(', '));
if(changed)fs.writeFileSync(path.join(root,'dist/reader-references.js'),'window.SozReaderReferences='+JSON.stringify(sealed)+';\n');
console.log('Updated glosses on '+changed+' pages.');
