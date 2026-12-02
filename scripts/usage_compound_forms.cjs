// Use the same paradigms as the verb wheel for inflected phrases in source texts.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const dist = path.join(__dirname, '../dist');
const engine = require(path.join(dist, 'conjugation-engine.js'));
const core = require(path.join(dist, 'soz-core.json'));
const sandbox = {window:{}};
vm.runInNewContext(fs.readFileSync(path.join(dist, 'conjugation-data.js'),'utf8'),sandbox);
const {w, pos} = core.nodes.cols;
const nodes = w.values.map((word,i)=>({w:word,pos:pos.dict[pos.values[i]]}));
const {verbs} = engine.withDictionary(sandbox.window.WORD_CONJUGATIONS,{nodes,verbEvidence:core.verbEvidence});
const rows = ['present','past','perfect','future','aorist','past_continuous','past_perfect','when','converb_ip','converb_araq'];
const owners = new Map();
for(const [word,profile] of Object.entries(verbs)){
 if(!word.includes(' ') || profile.blocked)continue;
 for(const row of rows)for(const negative of [false,true])for(let person=0;person<6;person++){
  const surface=engine.make(profile,row,person,negative);
  if(!owners.has(surface))owners.set(surface,word);
  else if(owners.get(surface)!==word)owners.set(surface,null);
 }
}
for(const [surface,word] of owners)if(word)process.stdout.write(surface+'\t'+word+'\n');
