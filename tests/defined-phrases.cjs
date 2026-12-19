'use strict';
// A set phrase that a definition names ("şamil etmək, olmaq ifadələrində", «qıyya vurmaq» ifadəsində,
// "in the expression peyda olmaq") must be a headword of its own, linked to the word it was found under.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { boot } = require('./galaxy-harness.cjs');

const { model } = boot({ reduced: true });
model.ensureText();
const root = path.join(__dirname, '..');
const reviewed = new Set(fs.readFileSync(path.join(root, 'scripts/content/verb-families/defined-phrases-reviewed.txt'), 'utf8')
  .split('\n').filter(line => line && !line.startsWith('#')));

const texts = new Map();
const byId = new Map();
for (const [word, node] of model.byWord) {
  byId.set(node.id, word);
  texts.set(word, [node.az || '', node.en || '']);
}
const meanings = path.join(root, 'dist/meanings');
for (const file of fs.readdirSync(meanings)) {
  for (const entry of JSON.parse(fs.readFileSync(path.join(meanings, file), 'utf8'))) {
    const word = byId.get(entry[0]);
    if (!word || !Array.isArray(entry[3])) continue;
    for (const sense of entry[3]) if (sense && typeof sense === 'object') texts.get(word).push(sense.az || '', sense.en || '');
  }
}

const L = 'a-zəıöüşçğA-ZƏIİÖÜŞÇĞ-';
const W = `[${L}]+`;
const phrase = new RegExp(`^${W}(?: ${W}){0,3} ${W}(?:maq|mək)$`);
const lower = s => s.replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase().replace(/^[ .,;:]+|[ .,;:]+$/g, '');
const missing = new Map();
const add = (text, word) => {
  const s = lower(text).replace(/^(?:in the expressions?|in the phrase|the expressions?|the phrase|as in|only used in|in|adətən|xüsusən|əsasən|köhnə) /, '');
  if (phrase.test(s) && !model.byWord.has(s) && !reviewed.has(s) && !missing.has(s)) missing.set(s, word);
};
for (const [word, list] of texts) {
  const stem = lower(word).slice(0, Math.max(4, word.length - 2));
  for (const t of list) {
    for (const m of t.matchAll(/[«“"‘']([^«»“”"’‘']{3,60})[»”"’']/g)) add(m[1], word);
    for (const m of t.matchAll(new RegExp(`(${W}(?: ${W}){0,3} ${W}(?:maq|mək)) (?:ifadəsində|ifadələrində|birləşməsində|birləşmələrində|tərkibində|şəklində)`, 'g'))) add(m[1], word);
    for (const m of t.matchAll(new RegExp(`(?<![${L}])(?:expressions?|phrases?|as in|only used in|in) (${W}(?: ${W}){0,2} ${W}(?:maq|mək))`, 'g'))) add(m[1], word);
    for (const m of t.matchAll(/\(([^()]{3,140})\)/g)) {
      let previous = null;
      for (const part of m[1].split(/[,;—–]| və ya | və /)) {
        let p = lower(part.trim());
        if (new RegExp(`^${W}(?:maq|mək)$`).test(p) && previous) p = previous.split(' ').slice(0, -1).concat(p).join(' ');
        const words = p.split(' ');
        if (p && (words[0].includes(stem) || words.slice(0, -1).some(x => x.startsWith(stem)))) add(p, word);
        if (phrase.test(p)) previous = p;
      }
    }
  }
}
assert.deepEqual([...missing].map(([p, w]) => `${p} (under ${w})`), []);

const linked = (a, b) => model.related(model.byWord.get(a)).some(({ node, edge }) => node.w === b && edge.type === 'root');
for (const [word, base] of [['şamil etmək', 'şamil'], ['şamil edilmək', 'şamil etmək'], ['şamil olunmaq', 'şamil etmək'],
  ['zəhlə tökmək', 'zəhlə'], ['qıyya vurmaq', 'qıyya'], ['lazım olmaq', 'lazım'], ['isnad edilmək', 'isnad etmək']]) {
  assert(model.byWord.has(word), word);
  assert(linked(word, base), `${word} -> ${base}`);
}
console.log('defined phrases ok');
