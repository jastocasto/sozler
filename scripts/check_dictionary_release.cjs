'use strict';
// A release gate for additive dictionary changes. A deliberate removal or rename
// needs separate review, including migration of saved words and explicit links.
const fs = require('node:fs');
const {execFileSync} = require('node:child_process');
const {resolve} = require('node:path');
const root = resolve(__dirname,'..');
const revision = process.argv[2] || 'origin/soz-toxumasi';
// Source-only previews may use a shallow checkout without a parent commit.
const snapshot = revision === '--review-baseline';
const ref = snapshot ? 'prebuild' : execFileSync('git',['rev-parse','--verify','--end-of-options',revision+'^{commit}'],{cwd:root,encoding:'utf8'}).trim();
function previousAsset(name){
 if(snapshot)return fs.readFileSync(resolve(root,'.cache/review-baseline',name),'utf8');
 return execFileSync('git',['show',ref+':dist/'+name],{cwd:root,encoding:'utf8',maxBuffer:100*1024*1024});
}
const previous = JSON.parse(previousAsset('soz-core.json'));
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

// The map loads lazily. A dictionary-only check can pass while opening Kainat
// from translation fails. Additive releases must retain old map coordinates
// and assign each new dictionary entry a place before assets are versioned.
function atlas(text){
 const data=JSON.parse(text.trim().replace(/^window\.WORD_GALAXY_DATA=/,'').replace(/;$/,''));
 return {points:new Map(data.points.map(([w,...point])=>[w,point])),spelling:data.spelling};
}
const oldMap=atlas(previousAsset('galaxy-data.js'));
const newMap=atlas(fs.readFileSync(resolve(root,'dist/galaxy-data.js'),'utf8'));
const moved=[...oldMap.points].filter(([w,p])=>JSON.stringify(newMap.points.get(w))!==JSON.stringify(p));
const missing=[...after.names].filter(([id,w])=>!before.names.has(id)&&!newMap.points.has(w));
const slots=newMap.points.size+newMap.spelling.count;
const reallocated=JSON.stringify(oldMap.spelling)!==JSON.stringify(newMap.spelling);
console.log('Kainat places',slots,'changed positions',moved.length,'missing new words',missing.length);
if(moved.length||missing.length||slots!==after.names.size||reallocated){
 console.error('Check Kainat positions and spelling groups. For additions, run node scripts/build_galaxy.cjs --extend-only.');
 console.error('Moved',moved.slice(0,5),'missing',missing.slice(0,5),'spelling changes',reallocated);
 process.exitCode=1;
}
