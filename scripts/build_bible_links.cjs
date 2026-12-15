#!/usr/bin/env node
// Build dist/bible-links.json: for each Azerbaijani (IBT) word in dist/bible-text.json, the
// Greek word in dist/bible-greek.json (or Hebrew word in dist/bible-hebrew.json, for Genesis)
// that it most likely translates. Run it again after build_bible.py, build_bible_greek.py or
// build_bible_hebrew.py. With .cache/bible-train.json (scripts/build_bible_training.py) it also
// learns from Acts to Revelation and Genesis to Deuteronomy, which makes the links much better;
// those verses only teach it and are not shipped.
//
// The IBT text itself is not changed (CC BY-NC-ND); this file only points from its words to
// Greek words. The links are worked out by Sözlər and are approximate:
//   - each Azerbaijani word is reduced to its dictionary form with the app's own morphology,
//     and its Sözlər English meaning is compared with the Greek word's glosses and the
//     Berean Standard Bible words linked to it;
//   - how often the two forms share a verse (word alignment,
//     IBM model 1 run both ways) fills in names and words the dictionary does not match;
//   - each Azerbaijani word takes at most one Greek word; a light verb (etmək, olmaq...)
//     right after a linked word joins it, so "əvvəlcədən təyin etdi" stays one unit.
//
// Output: {books: {bookId: [chapter: [azRow: [azWord, enRow, greekWord, ...]]]},
//          renderings: {strongKey: [[azerbaijani, count], ...]},
//          lexicon: {azerbaijaniForm: [[strongKey, score], ...]}}  (for linking the owner's own wording in the app)
// Usage: node scripts/build_bible_links.cjs
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const repo = path.resolve(__dirname, '..'), dist = path.join(repo, 'dist');
const wordPattern = /[\p{L}\p{M}]+(?:[-'’][\p{L}\p{M}]+)*/gu; // the reader's split
const englishPattern = /[A-Za-z]+(?:['’][A-Za-z]+)*/g;

const sandbox = { window: {} };
for (const f of ['conjugation-data', 'conjugation-english-data']) vm.runInNewContext(fs.readFileSync(path.join(dist, f + '.js'), 'utf8'), sandbox);
const W = require(dist + '/model.js'), CE = require(dist + '/conjugation-engine.js'), EN = require(dist + '/conjugation-english.js'), M = require(dist + '/morphology.js');
const model = W.restoreModel(JSON.parse(fs.readFileSync(path.join(dist, 'soz-core.json'), 'utf8')), { fetchJSON: require(path.join(repo, 'tests/layers.cjs')).fetchJSON });
model.ensureText();
const D = CE.withDictionary(sandbox.window.WORD_CONJUGATIONS, model), engine = CE.create(D);
const analyser = M.create({ model, normalize: W.normalize, engine, verbs: D.verbs, english: EN, englishData: sandbox.window.CONJUGATION_ENGLISH_DATA });

const text = JSON.parse(fs.readFileSync(path.join(dist, 'bible-text.json'), 'utf8'));
const greekOnly = JSON.parse(fs.readFileSync(path.join(dist, 'bible-greek.json'), 'utf8'));
const hebrew = JSON.parse(fs.readFileSync(path.join(dist, 'bible-hebrew.json'), 'utf8'));
const greek = { books: { ...greekOnly.books, ...hebrew.books }, lemmas: { ...greekOnly.lemmas, ...hebrew.lemmas } };
const trainPath = path.join(repo, '.cache', 'bible-train.json');
const training = fs.existsSync(trainPath) ? JSON.parse(fs.readFileSync(trainPath, 'utf8')) : [];

const STOP = new Set(`a an the of to in into on at by for from with without and or nor but if as than so then not no is are was were be been being am
 have has had do does did will would shall should may might can could must it its this that these those which who whom whose what there here
 i me my we us our you your he him his she her they them their one also even just very all any some such each up out over under about
 through upon let o oh someone something person thing things act way state quality one's oneself etc used kind make made`.split(/\s+/));
const LIGHT = new Set(['etmək', 'olmaq', 'eləmək', 'olunmaq', 'edilmək', 'etdirmək', 'qılmaq']);
const lower = s => s.toLocaleLowerCase('az');

function stem(word) {
  let w = word.toLowerCase().replace('’', "'");
  if (w.endsWith("'s")) w = w.slice(0, -2);
  for (const s of ['ations', 'ation', 'ings', 'ing', 'edly', 'ied', 'ies', 'ness', 'ment', 'ed', 'es', 's', 'ly', 'y', 'e'])
    if (w.length - s.length >= 3 && w.endsWith(s)) return w.slice(0, -s.length);
  return w;
}
const bag = str => new Set((String(str || '').replace(/\([^)]*\)/g, ' ').match(englishPattern) || []).map(w => w.toLowerCase()).filter(w => !STOP.has(w)).map(stem));
const near = (a, b) => a === b || (a.length >= 5 && b.length >= 5 && a.slice(0, 5) === b.slice(0, 5));

// ---- Azerbaijani words: dictionary form and English meaning, cached by spelling.
const tokenSet = new Set();
for (const book of text.books) for (const ch of book.chapters) for (const row of ch.az) for (const m of row[3].matchAll(wordPattern)) tokenSet.add(m[0]);
for (const [az] of training) for (const m of az.matchAll(wordPattern)) tokenSet.add(m[0]);
const azCache = new Map();
function azInfo(token) {
  if (azCache.has(token)) return azCache.get(token);
  const low = lower(token);
  let node = model.byWord.get(low) || model.byWord.get(token), reading = null;
  if (!node) {
    const found = analyser.analyze(low);
    reading = found.find(a => a.node && !a.loose) || found.find(a => a.node);
    node = reading?.node || null;
  }
  let key, form;
  if (node) { key = node.w; form = node.w; }
  else { // names and words the dictionary lacks: the longest earlier part that is a word of its own in the text
    form = token;
    for (let n = token.length - 1; n >= 3; n--) if (tokenSet.has(token.slice(0, n))) { form = token.slice(0, n); break; }
    key = lower(form);
  }
  const gloss = bag([node?.en, node?.english, reading?.english].join(' '));
  const info = { key, form: node ? node.w : form, gloss, verb: node?.pos === 'verb' || /mək$|maq$/.test(node?.w || ''), light: LIGHT.has(node?.w) };
  azCache.set(token, info);
  return info;
}

// ---- Greek words: what they are, and the English that stands for them.
function gkInfo(word, enTokens) {
  const lex = greek.lemmas[word[3]] || greek.lemmas[word[3].slice(0, 5)] || ['', '', '', ''];
  const linked = word[6].map(i => enTokens[i] || '').join(' ');
  return { key: word[3], article: /^T-/.test(word[4]) || word[3] === 'H0853', gloss: bag([word[2], word[5], lex[2], linked, lex[3].slice(0, 160)].join(' ')) };
}

// ---- The verse pairs.
function azUnits(str) {
  const words = [...str.matchAll(wordPattern)].map((m, i) => ({ i, token: m[0], info: azInfo(m[0]) }));
  // A word and the light verb after it ("təyin etdi") count as one form, "təyin etmək".
  const az = [];
  for (const w of words) {
    const prev = az[az.length - 1];
    if (w.info.light && prev && !prev.info.light && prev.all.length === 1 && !prev.info.verb)
      az[az.length - 1] = { ...prev, token: prev.token + ' ' + w.token, all: [prev.i, w.i], info: { ...prev.info, key: prev.info.key + ' +', form: prev.info.form + ' ' + w.info.form, verb: true, compound: true } };
    else az.push({ ...w, all: [w.i] });
  }
  return az;
}
const units = []; // {book, c, row, az: [{i, info}], gk: [{en, j, info}]}
for (const book of text.books) {
  book.chapters.forEach((ch, c) => {
    const enRows = ch.en, gkRows = greek.books[book.id][c];
    ch.az.forEach((row, r) => {
      const az = azUnits(row[3]);
      const gk = [];
      enRows.forEach((en, e) => {
        if (en[2] < row[1] || en[1] > row[2]) return;
        const enTokens = en[3].match(englishPattern) || [];
        (gkRows[e] || []).forEach((w, j) => { const info = gkInfo(w, enTokens); if (!info.article) gk.push({ en: e, j, info }); });
      });
      units.push({ book: book.id, c, r, az, gk });
    });
  });
}

const shown = units.length;
for (const [az, keys] of training) units.push({ train: true, az: azUnits(az), gk: keys.map(key => ({ info: { key } })) });

// ---- Dictionary match between an Azerbaijani form and a Greek word.
function lexical(a, g) {
  if (!a.gloss.size || !g.gloss.size) return 0;
  let hit = 0;
  for (const x of a.gloss) for (const y of g.gloss) if (near(x, y)) { hit++; break; }
  return Math.min(1, hit / Math.min(3, a.gloss.size));
}

// ---- IBM model 1, both directions, over dictionary forms and Strong keys.
function model1(src, tgt, rounds = 8) {
  const t = new Map(), key = (s, g) => s + '\u0001' + g;
  for (const u of units) for (const s of src(u)) for (const g of tgt(u)) t.set(key(s, g), 1);
  for (let k = 0; k < rounds; k++) {
    const count = new Map(), total = new Map();
    for (const u of units) {
      const S = src(u), T = [...tgt(u), '\u0000'];
      for (const s of S) {
        let z = 0;
        for (const g of T) z += t.get(key(s, g)) ?? 1e-6;
        for (const g of T) {
          const p = (t.get(key(s, g)) ?? 1e-6) / z;
          count.set(key(s, g), (count.get(key(s, g)) || 0) + p);
          total.set(g, (total.get(g) || 0) + p);
        }
      }
    }
    t.clear();
    for (const [k2, v] of count) t.set(k2, v / total.get(k2.split('\u0001')[1]));
  }
  return (s, g) => t.get(key(s, g)) || 0;
}
const azKeys = u => u.az.map(x => x.info.key), gkKeys = u => u.gk.map(x => x.info.key);
const azGivenGk = model1(azKeys, gkKeys), gkGivenAz = model1(gkKeys, azKeys);
// Shared verses, for rarer words that model 1 spreads thin: Dice, counted only from two shared verses up and for words seen in 20 verses or fewer, since common words share verses by chance.
const seen = new Map(), both = new Map(), DICE_MAX = training.length ? 60 : 20;
for (const u of units) {
  const A = new Set(azKeys(u)), G = new Set(gkKeys(u));
  for (const k of [...A, ...G]) seen.set(k, (seen.get(k) || 0) + 1);
  for (const a of A) for (const g of G) both.set(a + '\u0001' + g, (both.get(a + '\u0001' + g) || 0) + 1);
}
const dice = (a, g) => { const n = both.get(a + '\u0001' + g) || 0, x = seen.get(a) || 0, y = seen.get(g) || 0; return n < 2 || Math.max(x, y) > DICE_MAX ? 0 : 2 * n / (x + y); };

// ---- Link each verse.
const books = {}, renderings = new Map(), THRESHOLD = +(process.env.LINK_THRESHOLD || .2);
let linkedWords = 0, allWords = 0;
for (const u of units.slice(0, shown)) {
  const scores = [];
  const nA = Math.max(1, u.az.length), nG = Math.max(1, u.gk.length);
  u.az.forEach((a, ai) => {
    if (a.info.light) return;
    u.gk.forEach((g, gi) => {
      const stat = Math.max(Math.sqrt(azGivenGk(a.info.key, g.info.key) * gkGivenAz(g.info.key, a.info.key)), .6 * dice(a.info.key, g.info.key));
      const lex = lexical(a.info, g.info);
      const place = 1 - Math.abs((ai + .5) / nA - (gi + .5) / nG);
      const score = stat + .45 * lex + .08 * place;
      if (stat > .04 || lex > 0) scores.push({ ai, gi, score, stat, lex });
    });
  });
  scores.sort((x, y) => y.score - x.score);
  const azTo = new Map(), gkTaken = new Map();
  for (const s of scores) {
    if (azTo.has(s.ai) || s.score < THRESHOLD) continue;
    const others = gkTaken.get(s.gi) || [];
    if (others.length && !(others.some(o => Math.abs(o - s.ai) === 1) && (s.score > .25 || (s.lex > 0 && s.stat > .05)))) continue; // a second word only right beside the first
    azTo.set(s.ai, s.gi); gkTaken.set(s.gi, [...others, s.ai]);
  }
  // A phrase: an unlinked form right beside a linked word, which turns up in most verses with
  // that Greek word and far more often than chance ("əvvəlcədən təyin etdi" for προορίσας).
  const lift = (a, g) => { const n = both.get(a + '\u0001' + g) || 0, x = seen.get(a) || 1, y = seen.get(g) || 1; return n >= 2 && n / y >= .5 ? n * units.length / (x * y) : 0; };
  for (let pass = 0; pass < 2; pass++) u.az.forEach((a, ai) => {
    if (azTo.has(ai) || a.info.light) return;
    for (const side of [ai - 1, ai + 1]) {
      if (!azTo.has(side)) continue;
      const gi = azTo.get(side);
      if (lift(a.info.key, u.gk[gi].info.key) < 8) continue;
      azTo.set(ai, gi); gkTaken.get(gi).push(ai);
      return;
    }
  });
  // A light verb right after a linked word belongs to it ("təyin etdi", "xidmət edir").
  u.az.forEach((a, ai) => { if (a.info.light && !azTo.has(ai) && azTo.has(ai - 1)) { const gi = azTo.get(ai - 1); azTo.set(ai, gi); gkTaken.get(gi).push(ai); } });
  const flat = [];
  for (const [ai, gi] of [...azTo].sort((x, y) => x[0] - y[0])) for (const i of u.az[ai].all) flat.push(i, u.gk[gi].en, u.gk[gi].j);
  ((books[u.book] ||= [])[u.c] ||= [])[u.r] = flat;
  allWords += u.az.reduce((n, a) => n + a.all.length, 0); linkedWords += [...azTo.keys()].reduce((n, ai) => n + u.az[ai].all.length, 0);
  // How this Greek word reads in Azerbaijani: its linked words, ending in a dictionary form.
  for (const [gi, list] of gkTaken) {
    const ordered = [...list].sort((x, y) => x - y), last = ordered.length - 1;
    const words = ordered.map((ai, k) => {
      const info = u.az[ai].info;
      if (ordered.length === 1 || (k === last && info.verb)) return info.form;
      return lower(u.az[ai].token);
    });
    const key = u.gk[gi].info.key, phrase = words.join(' ');
    const m = renderings.get(key) || new Map();
    m.set(phrase, (m.get(phrase) || 0) + 1);
    renderings.set(key, m);
  }
}
const out = { source: 'Links between Azerbaijani (IBT 2008) and Greek (STEP Bible TAGNT) or Hebrew (STEP Bible TAHOT) words, worked out by Sözlər; approximate.', books, renderings: {}, lexicon: {} };
// Which original-language words an Azerbaijani form usually stands for, for the words shown in the app.
const wanted = new Set(Object.keys(greek.lemmas)), lexicon = new Map();
for (const k of both.keys()) {
  const [a, g] = k.split('\u0001');
  if (!wanted.has(g) || (seen.get(a) || 0) < 2) continue;
  const p = Math.max(Math.sqrt(azGivenGk(a, g) * gkGivenAz(g, a)), .6 * dice(a, g));
  if (p < .12) continue;
  const list = lexicon.get(a) || [];
  list.push([g, +p.toFixed(2)]);
  lexicon.set(a, list);
}
for (const [a, list] of [...lexicon].sort()) out.lexicon[a] = list.sort((x, y) => y[1] - x[1]).slice(0, 3);
for (const [key, m] of [...renderings].sort()) {
  const list = [...m].sort((x, y) => y[1] - x[1] || x[0].length - y[0].length || x[0].localeCompare(y[0]));
  // A one-off next to a common rendering is more likely a wrong link than a second meaning.
  out.renderings[key] = list.filter(([, n], i) => i === 0 || n >= Math.max(2, list[0][1] / 10)).slice(0, 4);
}
fs.writeFileSync(path.join(dist, 'bible-links.json'), JSON.stringify(out));
console.log(JSON.stringify({ rows: shown, training: units.length - shown, lexicon: lexicon.size, words: allWords, linked: linkedWords, share: +(linkedWords / allWords).toFixed(3), greekForms: renderings.size }));
