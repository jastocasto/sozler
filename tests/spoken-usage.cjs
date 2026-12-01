// Verify spoken expressions through the same lazy meaning and evidence files as Kainat.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const {restoreModel} = require('../dist/model.js');
const model = restoreModel(require('../dist/soz-core.json'), {
 fetchJSON: async url => JSON.parse(await fs.readFile('dist/' + url.split('?')[0], 'utf8'))
});
(async () => {
 for (const row of require('../scripts/content/verification/spoken-usage.json')) {
  const node = model.search(row.word, 1)[0];
  assert.equal(node.w, row.word);
  await model.ensureCardSenses(node);
  assert.equal(node.az, row.az);
  assert.equal(node.en, row.en);
  for (const sense of row.senses || []) assert(node.bilingualSenses.some(s => s.en === sense.en));
  if (!row.connection) continue;
  const [other, kind] = row.connection;
  const target = model.byWord.get(other);
  const edgeTo = (from, to) => model.related(from).find(r => r.node === to && r.edge.type === kind)?.edge;
  const edge = edgeTo(node, target);
  assert(edge, row.word + ' → ' + other);
  assert.equal(edgeTo(target, node), edge);
  await model.ensureDetails(row.word);
  assert.equal(model.connectionInfo(edge, row.word).senseEnglish, row.en);
 }
 console.log('PASS spoken expression search, bilingual cards and reciprocal sense-specific links.');
})().catch(error => { console.error(error); process.exitCode = 1; });
