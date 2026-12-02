// Rebuild the Settings panel from the same dictionary, senses and usage scores as the word cards.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {execFileSync} = require('node:child_process');
const dist = path.resolve(__dirname, '../dist');
const WordWeb = require(path.join(dist, 'model.js'));
const format = number => number.toLocaleString('en-US');

function gaps(node, usage, connected, meaningLink) {
  const senses = [node, ...(node.bilingualSenses || [])];
  const az = senses.some(sense => sense.az?.trim());
  const en = senses.some(sense => sense.en?.trim());
  return {
    noDefinition: !az && !en,
    incompletePrimary: !node.az?.trim() || !node.en?.trim(),
    noBilingual: !senses.some(sense => sense.az?.trim() && sense.en?.trim()),
    noConnection: !connected,
    noLevel: !usage.level,
    noPopularity: !usage.band,
    noAz: !az,
    noEn: !en,
    onlyEndings: connected && !meaningLink,
    noRank: !usage.rank
  };
}

function snapshot() {
  const core = JSON.parse(fs.readFileSync(path.join(dist, 'soz-core.json')));
  const model = WordWeb.restoreModel(core, {fetchJSON(url) {
    const raw = fs.readFileSync(path.join(dist, url.split('?')[0]));
    if (crypto.createHash('sha256').update(raw).digest('hex').slice(0, 16) !== core.text.hash)
      throw Error('Dictionary text and index belong to different editions.');
    return JSON.parse(raw);
  }});
  model.ensureText();
  if (!model.textLoaded()) throw Error('Dictionary definitions were not loaded.');
  const semantic = new Uint8Array(model.nodes.length);
  const {flat, types} = core.edges;
  for (let i = 0; i < flat.length; i += 4) {
    if (types[flat[i+2]] !== 'ending') semantic[flat[i]] = semantic[flat[i+1]] = 1;
  }
  const counts = {};
  let top = 0;
  for (const [position, node] of model.nodes.entries()) {
    const usage = model.learnerLevel(node);
    const inTop = usage.rank > 0 && usage.rank <= 10000;
    if (inTop) top++;
    for (const [key, missing] of Object.entries(gaps(node, usage, model.degree(node) > 0, semantic[position]))) {
      const count = counts[key] ??= [0, 0];
      if (missing) {
        count[0]++;
        if (inTop) count[1]++;
      }
    }
  }
  const names = JSON.parse(execFileSync(process.execPath, [path.join(__dirname, 'audit_names.cjs'), dist], {encoding:'utf8'}));
  const audit = JSON.parse(execFileSync('python3', [path.join(__dirname, 'audit_definition_coverage.py'), '--dist', dist], {encoding:'utf8'}));
  if (audit.headwords !== model.nodes.length || audit['ranked-limit'] !== top || audit.unlinked !== counts.noConnection[0])
    throw Error('Settings totals and the dictionary verification report disagree.');
  counts.needsReview = [audit['needs-review'], audit['ranked-needs-review']];
  return {total:model.nodes.length, top, counts, names};
}

function panel({total, top, counts, names}) {
  function table(caption, rows) {
    const body = rows.map(([key, label]) => {
      const [all, ranked] = counts[key];
      return `      <tr><th scope="row">${label}</th><td>${format(all)}</td><td>${format(ranked)}</td></tr>`;
    }).join('\n');
    return `    <table aria-label="${caption}"><thead><tr><th scope="col">Gap</th><th scope="col">All words</th><th scope="col">Top ${format(top)}</th></tr></thead><tbody>\n${body}\n    </tbody></table>`;
  }
  return [
    `    <p class="study-note">${format(total)} dictionary headwords. Compare the whole dictionary with the ${format(top)} most common words.</p>`,
    table('Dictionary gaps', [
      ['noDefinition','No definition in either language'], ['noBilingual','No bilingual definition'],
      ['noConnection','No dictionary connections'], ['noLevel','No estimated A1–C2 level'],
      ['noPopularity','No popularity score']
    ]),
    '    <details><summary>More coverage details</summary>',
    table('Additional dictionary gaps', [
      ['noAz','No Azerbaijani definition'], ['noEn','No English definition'],
      ['incompletePrimary','Main definition missing a language'], ['needsReview','Definition awaiting review'],
      ['onlyEndings','Connected only by word endings'], ['noRank','No exact frequency rank']
    ]),
    '    <p class="study-note">A word can appear in several rows. A bilingual definition pairs Azerbaijani and English for the same sense. Popularity uses a five-point scale and can include words outside the ranked corpus.</p>',
    `    <p><strong>Personal names</strong> · ${format(names.names - names['bilingual-names'])} of ${format(names.names)} still need a bilingual name meaning. The name count includes names that are also ordinary words.</p>`,
    '    <a href="verification-report.html#frequent-words">Open the dictionary verification report</a></details>'
  ].join('\n');
}

if (require.main === module) {
  const file = path.join(dist, 'index.html');
  const html = fs.readFileSync(file, 'utf8');
  const marker = /(<!-- dictionary-coverage:start -->\n)[\s\S]*?(    <!-- dictionary-coverage:end -->)/g;
  if ([...html.matchAll(marker)].length !== 1) throw Error('Expected one Settings coverage panel.');
  const content = panel(snapshot());
  const next = html.replace(marker, (_, start, end) => start + content + '\n' + end);
  if (process.argv.includes('--check')) {
    if (next !== html) throw Error('Settings coverage figures are out of date.');
  } else if (next !== html) fs.writeFileSync(file, next);
}
module.exports = {gaps};
