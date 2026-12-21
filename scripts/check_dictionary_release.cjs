'use strict';
// A release gate for additive dictionary changes. A deliberate removal or rename
// needs separate review, including migration of saved words and explicit links.
const fs = require('node:fs');
const {execFileSync} = require('node:child_process');
const {resolve} = require('node:path');
const root = resolve(__dirname,'..');
const revision = process.argv[2] || 'origin/soz-toxumasi';
const ref = execFileSync('git',['rev-parse','--verify','--end-of-options',revision+'^{commit}'],{cwd:root,encoding:'utf8'}).trim();
const previous = JSON.parse(execFileSync('git',['show',ref+':dist/soz-core.json'],{cwd:root,maxBuffer:100*1024*1024}));
const current = JSON.parse(fs.readFileSync(resolve(root,'dist/soz-core.json'),'utf8'));

function index(core) {
 const ids=core.nodes.cols.id.values,words=core.nodes.cols.w.values;
 const names=new Map(),links=new Set();
 ids.forEach((id,i)=>{
  if(names.has(id)||!words[i])throw Error('Missing word or duplicate ID '+id);
  names.set(id,words[i]);
 });
 const {flat,types}=core.edges;
 for(let i=0;i<flat.length;i+=4){
  const a=ids[flat[i]],b=ids[flat[i+1]],kind=types[flat[i+2]];
  if(a==null||b==null||!kind)throw Error('Invalid connection at '+i);
  links.add(a+'/'+b+'/'+kind);
 }
 return {names,links};
}
const before=index(previous),after=index(current);
const changed=[...before.names].filter(([id,w])=>after.names.get(id)!==w);
const lost=[...before.links].filter(edge=>!after.links.has(edge));
console.log('Compared with',ref.slice(0,10),'headwords',before.names.size,'→',after.names.size,'connections',before.links.size,'→',after.links.size);
if(changed.length||lost.length){
 console.error('Missing or reassigned words',changed.length,changed.slice(0,10));
 console.error('Missing connections',lost.length,lost.slice(0,10));
 process.exitCode=1;
}
