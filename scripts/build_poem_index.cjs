// Match the spellings printed in each poem to existing Kainat headwords.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '../dist');
const data = {window:{}};
for (const file of ['reader-poetry','poetry-glosses','conjugation-data','conjugation-english-data']) {
  vm.runInNewContext(fs.readFileSync(path.join(root,file+'.js'),'utf8'),data);
}
const W = require('../dist/model.js');
const CE = require('../dist/conjugation-engine.js');
const model = W.restoreModel(JSON.parse(fs.readFileSync(path.join(root,'soz-core.json'))),{
  fetchJSON:file=>JSON.parse(fs.readFileSync(path.join(root,file.split('?')[0])))
});
model.ensureText();
const dictionary = CE.withDictionary(data.window.WORD_CONJUGATIONS,model);
const morphology = require('../dist/morphology.js').create({
  model, normalize:W.normalize, engine:CE.create(dictionary), verbs:dictionary.verbs,
  english:require('../dist/conjugation-english.js'), englishData:data.window.CONJUGATION_ENGLISH_DATA
});
const known = new Map(Object.entries({
  'cahanə':'cahan','məkanə':'məkan','sığmazam':'sığmaq','canə':'can','dükanə':'dükan',
  'sığar':'sığmaq','nişanə':'nişanə','gümanə':'güman','bəyanə':'bəyan','mənəm':'mən'
}));
for (const [word,entry] of Object.entries(data.window.SozPoetryGlosses)) {
  for (const form of [word,...entry.forms]) known.set(form,word);
}
const index = {};
for (const poem of data.window.SozPoems) {
  const forms = {};
  for (const form of Object.keys(poem.glosses)) {
    const node = model.byWord.get(known.get(form)) || model.byWord.get(form)
      || morphology.analyze(form).find(a=>a.node&&!a.loose)?.node;
    if (node) forms[form]=node.w;
  }
  index[poem.id]=forms;
}
const rows=Object.entries(index).map(([poem,forms])=>JSON.stringify(poem)+':'+JSON.stringify(forms));
fs.writeFileSync(path.join(root,'poem-index.js'),'window.SozPoemIndex={\n '+rows.join(',\n ')+'\n};\n');
