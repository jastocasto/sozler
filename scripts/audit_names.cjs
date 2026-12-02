// Names are attached after the compact dictionary loads. Shared identities count once.
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const dist = path.resolve(process.argv[2] || 'dist');
const WordWeb = require(path.join(dist, 'model.js'));
const model = WordWeb.restoreModel(JSON.parse(fs.readFileSync(path.join(dist, 'soz-core.json'))));
const window = {WordWeb};
const context = vm.createContext({window});
for (const file of ['name-spellings.js', 'name-meanings.js', 'personal-names.js']) {
  vm.runInContext(fs.readFileSync(path.join(dist, file), 'utf8'), context, {filename: file});
}
window.SozPersonalNames.attach(model);
let bilingual = 0, shared = 0;
for (const [entry, node] of model.nameMembers) {
  if (model.byWord.get(node.w) !== node || model.byId.get(node.id) !== node ||
      window.SozPersonalNames.exact(entry.name) !== entry) throw Error('Unreachable name: ' + entry.name);
  if (entry.az?.trim() && entry.en?.trim()) bilingual++;
  if (!node.nameOnly) shared++;
}
console.log(JSON.stringify({names:model.nameMembers.size, 'bilingual-names':bilingual, 'shared-names':shared}));
