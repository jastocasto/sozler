const assert = require('node:assert/strict');
const {create} = require('../dist/study-model.js');
const keeper = require('../dist/progress-keeper.js');

class TestStorage {
  constructor() { this.data = new Map(); this.blocked = false; }
  get length() { return this.data.size; }
  key(i) { return [...this.data.keys()][i] ?? null; }
  getItem(k) { return this.data.get(k) ?? null; }
  setItem(k, v) {
    if (this.blocked) { const error = Error('full'); error.name = 'QuotaExceededError'; throw error; }
    this.data.set(k, String(v));
  }
  removeItem(k) { this.data.delete(k); }
}
class CopyStore { constructor() { this.data = new Map(); } async get(k) { return structuredClone(this.data.get(k)); } async put(k, v) { this.data.set(k, structuredClone(v)); } }
let time = Date.parse('2026-12-10T09:00:00Z');
const repo = storage => create({storage, now:() => time});
function bookmarksFor(storage) {
  return words => {
    const old = JSON.parse(storage.getItem('soz-toxumasi:saved') || '[]'), set = new Set(old);
    for (const w of words) set.add(w);
    storage.setItem('soz-toxumasi:saved', JSON.stringify([...set]));
    return {added:set.size - old.length, persistent:true};
  };
}
function open(storage, store, extra = {}) {
  const study = repo(storage), messages = [], restored = [];
  const k = keeper.mount({study:() => study, restoreBookmarks:bookmarksFor(storage), storage, store,
    toast:m => messages.push(m), onRestored:r => restored.push(r), doc:null, host:'localhost', ...extra});
  return {study, k, messages, restored};
}

(async () => {
  // Progress the browser loses comes back from the device's own copy.
  {
    const store = new CopyStore(), first = new TestStorage();
    const a = open(first, store);await a.k.ready;
    for (const w of ['gözəl', 'külək', 'səhər']) a.study.rateWord(w, 2);
    first.setItem('soz-toxumasi:saved', JSON.stringify(['ağac']));
    await a.k.save();
    const wiped = new TestStorage(), b = open(wiped, store);await b.k.ready;
    assert.equal(b.study.word('külək').rating, 2);
    assert.deepEqual(b.study.counts(), {events:3, rated:3});
    assert.deepEqual(JSON.parse(wiped.getItem('soz-toxumasi:saved')), ['ağac']);
    assert.match(b.messages[0], /3 study records, 1 saved word/);
    // A second open finds nothing missing and says nothing.
    const c = open(wiped, store);await c.k.ready;
    assert.deepEqual(c.messages, []);assert.equal(c.study.counts().rated, 3);
    // Words the owner removed are not put back while the saved list exists.
    wiped.setItem('soz-toxumasi:saved', '[]');
    const d = open(wiped, store);await d.k.ready;
    assert.deepEqual(JSON.parse(wiped.getItem('soz-toxumasi:saved')), []);
  }
  // Ratings made while the browser storage is full survive in the copy.
  {
    const store = new CopyStore(), full = new TestStorage(), a = open(full, store);await a.k.ready;
    full.blocked = true;
    a.study.rateWord('dəniz', 1);a.study.rateWord('bulud', 3);
    assert.equal(a.study.status().persistent, false);
    await a.k.save();
    full.blocked = false;
    const b = open(full, store);await b.k.ready;
    assert.equal(b.study.word('bulud').rating, 3);
    assert.equal(b.study.status().persistent, true);
    assert.equal(repo(full).word('dəniz').rating, 1);
  }
  // Capture a rapid sequence even when storage disappears while the
  // first write is still pending. Use a separate writer like a second tab.
  {
    const store = new CopyStore(), storage = new TestStorage();
    const phone = open(storage,store);await phone.k.ready;
    const writer = repo(storage);
    writer.rateCard('kitab',2,'new');const first = phone.k.save();
    writer.rateCard('uşaq',1,'new');const second = phone.k.save();
    writer.rateCard('su',0,'new');const third = phone.k.save();
    storage.data.clear();
    await Promise.all([first,second,third]);
    const restored = open(new TestStorage(),store);await restored.k.ready;
    assert.equal(restored.study.counts().rated,3);
    assert.deepEqual(restored.study.bankWords(2),['kitab']);
  }
  // The copy only grows: a smaller journal never replaces a larger one.
  {
    const big = repo(new TestStorage());big.rateWord('a', 1);big.rateWord('b', 2);big.rateWord('c', 3);
    const small = repo(new TestStorage());small.rateWord('d', 0);
    const grown = keeper.grow({journal:big.exportJSON()}, {journal:small.exportJSON(), bookmarks:null, pages:null, place:null, edits:null});
    assert.equal(JSON.parse(grown.journal).events.length, 4);
    const edits = keeper.grow({journal:small.exportJSON(), edits:{su:{az:'köhnə', en:'', senses:[], at:5}}},
      {journal:small.exportJSON(), edits:{su:{az:'yeni', en:'', senses:[], at:9}, od:{deleted:true, at:2}}});
    assert.equal(edits.edits.su.az, 'yeni');assert.equal(edits.edits.od.deleted, true);    // His own Bible wording: the newest wording of each verse wins, and a lost copy comes back.
    const notes = keeper.grow({journal:small.exportJSON(), notes:{'gal-1-1':{text:'köhnə', at:5}, 'eph-2-8':{text:'qalır', at:3}}},
      {journal:small.exportJSON(), notes:{'gal-1-1':{text:'yeni', at:9}}});
    assert.deepEqual(notes.notes, {'gal-1-1':{text:'yeni', at:9}, 'eph-2-8':{text:'qalır', at:3}});
    const lost = new TestStorage();
    lost.setItem('soz-toxumasi:bible-notes:v1', JSON.stringify({'gal-1-1':{text:'', at:12}}));
    const back = keeper.apply({notes:{...notes.notes, bad:{text:'x', at:1}}}, {storage:lost, study:small, restoreBookmarks:() => ({added:0})}, 'merge');
    assert.equal(back.notes, 1, 'only the missing verse is added, and a newer removal stays');
    assert.deepEqual(JSON.parse(lost.getItem('soz-toxumasi:bible-notes:v1')), {'gal-1-1':{text:'', at:12}, 'eph-2-8':{text:'qalır', at:3}});
    const own = keeper.apply({notes:{'my.gen-1-1':{text:'Başlanğıcda', at:20}, 'en.gal-1-1':{text:'Paul', at:21}, 'xyz.gal-1-1':{text:'x', at:1}}}, {storage:lost, study:small, restoreBookmarks:() => ({added:0})}, 'merge');
    assert.equal(own.notes, 2, 'his own translation and English come back too');
    assert.equal(JSON.parse(lost.getItem('soz-toxumasi:bible-notes:v1'))['my.gen-1-1'].text, 'Başlanğıcda');
    const gathered = keeper.gather({storage:lost, study:small});
    assert.equal(gathered.notes['eph-2-8'].text, 'qalır');
  }
  // Progress carried from an older address merges into the main one.
  {
    const old = new TestStorage(), oldStudy = repo(old);
    for (const w of ['ev', 'iş', 'yol', 'gün']) oldStudy.rateWord(w, 3);
    old.setItem('soz-toxumasi:saved', JSON.stringify(['ürək', 'göz']));
    const link = await keeper.carryLink(keeper.gather({storage:old, study:oldStudy}));
    assert(link.startsWith('https://sozler-aze.vercel.app/#carry='));
    const main = new TestStorage();main.setItem('soz-toxumasi:saved', JSON.stringify(['göz', 'əl']));
    repo(main).rateWord('ev', 1);
    const session = new TestStorage();session.setItem('soz-carry', link.split('#carry=')[1]);
    const m = open(main, new CopyStore(), {host:'sozler-aze.vercel.app', session, referrer:'https://soz-toxumasi.vercel.app/'});
    await m.k.ready;
    assert.equal(m.study.word('yol').rating, 3);
    assert.equal(m.study.counts().events, 5);
    assert.deepEqual(new Set(JSON.parse(main.getItem('soz-toxumasi:saved'))), new Set(['göz', 'əl', 'ürək']));
    assert.match(m.messages.at(-1), /Brought over 4 study records, 1 saved word/);
    assert.equal(session.getItem('soz-carry'), null);
    // A carry from somewhere else waits for the owner's say-so.
    const elsewhere = new TestStorage();elsewhere.setItem('soz-carry', link.split('#carry=')[1]);
    globalThis.confirm = () => false;
    const n = open(new TestStorage(), new CopyStore(), {host:'sozler-aze.vercel.app', session:elsewhere, referrer:'https://example.com/'});
    await n.k.ready;assert.equal(n.study.counts().events, 0);
    delete globalThis.confirm;
    await assert.rejects(keeper.decodeCarry('g.bm90LWd6aXA'));
  }
  // On an older address, a banner offers the move once there is progress to carry.
  {
    const {parseHTML} = require('linkedom'), {document} = parseHTML('<!doctype html><html><body></body></html>');
    const storage = new TestStorage(), session = new TestStorage(), study = repo(storage);
    const quiet = keeper.mount({study:() => study, restoreBookmarks:bookmarksFor(storage), storage, store:new CopyStore(), doc:document, host:'soz-toxumasi.vercel.app', session});
    await quiet.ready;assert.equal(document.querySelector('.carry-banner'), null);
    study.rateWord('ev', 3);study.rateWord('iş', 2);
    const shown = keeper.mount({study:() => study, restoreBookmarks:bookmarksFor(storage), storage, store:new CopyStore(), doc:document, host:'soz-toxumasi.vercel.app', session});
    await shown.ready;
    const banner = document.querySelector('.carry-banner');
    assert.match(banner.textContent, /2 rated words.*sozler-aze\.vercel\.app/);
    assert.doesNotMatch(banner.textContent,/not on the main address/);
    banner.querySelector('.carry-later').click();
    storage.setItem('soz-toxumasi:carried','2');
    const retry = open(storage,new CopyStore(),{doc:document,host:keeper.olderHosts[0],session,search:'?recover=1'});
    await retry.k.ready;
    assert.equal(document.querySelector('.carry-go').textContent,'Copy to main site');
    document.querySelector('.carry-later').click();
    assert.equal(document.querySelector('.carry-banner'), null);
    const main = keeper.mount({study:() => study, restoreBookmarks:bookmarksFor(storage), storage, store:new CopyStore(), doc:document, host:'sozler-aze.vercel.app', session:new TestStorage()});
    await main.ready;assert.equal(document.querySelector('.carry-banner'), null);
  }
  {
    const {parseHTML} = require('linkedom');
    const {document} = parseHTML('<html><body><button id="studyRecover"></button><p id="studyRecoverStatus"></p><div id="studyRecoverLinks"></div></body></html>');
    const store = new CopyStore(), storage = new TestStorage(), old = repo(new TestStorage());
    old.rateCard('söz',3,'new');
    const copy = {journal:old.exportJSON()};
    const phone = open(storage,store,{host:keeper.mainHost,doc:document});
    await phone.k.ready;
    const links = [...document.querySelectorAll('#studyRecoverLinks a')];
    assert.deepEqual(links.map(a=>a.href),keeper.olderHosts.map(h=>'https://'+h+'/?recover=1#study/vocab'));
    await store.put('latest',copy);
    await document.getElementById('studyRecover').onclick();
    assert.equal(phone.study.word('söz').rating,3);
    assert.equal(phone.restored.length,1);
    await document.getElementById('studyRecover').onclick();
    assert.equal(phone.study.counts().events,1);
    const bad = new TestStorage();
    bad.setItem('soz-toxumasi:study:v1:unreadable','broken data');
    const backup = new CopyStore();await backup.put('latest',copy);
    const restored = open(bad,backup);
    await restored.k.ready;
    assert.equal(restored.study.word('söz').rating,3);
    assert.equal(bad.getItem('soz-toxumasi:study:v1:unreadable'),'broken data');
    assert.equal(repo(bad).counts().events,1);
  }
  console.log('PASS progress keeper: restores lost records, keeps ratings through a full browser storage, only grows, and carries progress between addresses.');
})().catch(error => { console.error(error); process.exit(1); });
