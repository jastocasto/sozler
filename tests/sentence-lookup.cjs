const assert = require('node:assert/strict');
const {boot} = require('./galaxy-harness.cjs');
const {examples,interpret,shouldOffer} = require('../dist/sentence-lookup.js');

assert.equal(shouldOffer('gözəl'),false);
assert.equal(shouldOffer(examples[0]),true);
assert.equal(interpret('“A more traditional approach”').translation,'Daha ənənəvi yanaşma');
assert.equal(interpret(examples[1]).alternatives.length,2);
assert.match(interpret(examples[1]).translation,/Qorxuram ki.+daha ənənəvi/u);
assert.equal(interpret('I need to read this').translation,'Bunu oxumalıyam.');
assert.deepEqual(interpret('I need to read this').alternatives,['Gərək bunu oxuyum.','Bunu oxumağım lazımdır.']);
assert.equal(interpret('We must make a decision').translation,'Qərar verməliyik.');
assert.equal(interpret('I need to go home').alternatives[0],'Gərək evə gedim.');
assert.equal(interpret("I don't know if he came to class").translation,'Onun dərsə gəlib-gəlmədiyini bilmirəm.');
assert.equal(interpret("I don't know if he came to class").route,'patterns/whether');
assert.equal(interpret('Onun evdə olub-olmadığını bilmirəm.').source,'az');
const reversed = interpret('Onun evdə olub-olmadığını bilmirəm.');
assert.equal(reversed.translation,"I don't know whether he or she is at home.");
assert.equal(reversed.alternatives.length,2);
assert(!reversed.alternatives.includes('Onun evdə olub-olmadığını bilmirəm.'));
assert.match(interpret('I need to check this. Instead, we need a more cautious approach.').translation,/Bunun əvəzinə, daha ehtiyatlı/u);
const partial = interpret('When the vote ended, they picked a more practical approach at the meeting.');
assert.equal(partial.complete,false);
assert.equal(partial.translation,null);
assert.equal(partial.parts.find(part=>part.entry).text,'a more practical approach');
assert.equal(interpret('Fragments outside the current coverage.').translation,null);

const h = boot({width:390,height:844,hash:'#kainat',reduced:true});
const {window,$} = h;
h.input('search','şadlığından şitlik etmək');
assert.equal($('searchResults').firstElementChild.dataset.word,'şadlığından şitlik etmək');
assert($('searchResults').querySelector('.sentence-search-option'));
h.input('search',examples[0]);
assert($('searchResults').firstElementChild.classList.contains('sentence-search-option'));
const event = new window.Event('keydown',{bubbles:true,cancelable:true});
event.key = 'Enter';$('search').dispatchEvent(event);
assert.equal(window.location.hash,'#study/sentences');
const host = $('studySentences');
assert.equal($('sentenceText').value,examples[0]);
assert.equal(host.querySelector('.sentence-answer-text').textContent,'Daha ənənəvi yanaşma');
assert.equal(host.querySelectorAll('.sentence-variant').length,2);
host.querySelector('.sentence-examples').lastElementChild.click();
assert.match(host.querySelector('.sentence-answer-text').textContent,/Qorxuram ki/u);
$('sentenceText').value = 'An unusual animal appeared nearby.';
host.querySelector('form').dispatchEvent(new window.Event('submit',{bubbles:true,cancelable:true}));
assert.equal(host.querySelector('.sentence-answer'),null);
assert.match(host.querySelector('.sentence-model button').textContent,/Download & translate/);
assert(host.querySelector('.sentence-word-list button'));
assert.equal(h.errors.length,0);
console.log('PASS sentence matching, local paraphrases, partial results, and dictionary/search integration.');

const { restoreModel }=require('../dist/model.js');
const { fetchJSON }=require('./layers.cjs');
const dictionary=restoreModel(fetchJSON('soz-core.json'),{fetchJSON});
dictionary.ensureText();
for (const [left,right,type] of [
 ['həmrəylik','əlbirlik','syn'],['vəhdət','həmrəylik','topic'],['vəhdət','əlbirlik','topic'],
 ['birlik','vəhdət','syn'],['birlik','əlbirlik','syn'],['birlik','həmrəylik','syn']
]) {
 for (const [a,b] of [[left,right],[right,left]]) assert(dictionary.related(dictionary.resolveWord(a)).some(link=>link.node.w===b && link.edge.type===type));
}
const doctrine=dictionary.resolveWord('vəhdəti-vücüd');
assert.equal(doctrine.w,'vəhdəti-vücud');
assert.match(doctrine.en,/Sufi teaching.*all existence.*manifestation of God/);

function submitSentence(value) {
 $('sentenceText').value=value;
 host.querySelector('form').dispatchEvent(new window.Event('submit',{bubbles:true,cancelable:true}));
}
submitSentence('Yola salmaq');
assert.match(host.querySelector('.sentence-answer-text').textContent,/see someone off/i);
assert.equal(host.querySelector('.sentence-model'),null);
submitSentence('Xoşumuza gəldi.');
assert.match(host.querySelector('.sentence-answer-text').textContent,/we liked it/i);
submitSentence('Dostumu yola salmağa gəldim.');
assert.match(host.querySelector('.sentence-word-list').textContent,/yola salmaq/);

submitSentence('My name is Joe. Who are you?');
assert.equal(host.querySelector('.sentence-answer-text').textContent,'Adım Joe. Sən kimsən?');
assert.equal(host.querySelector('.sentence-model'),null);
assert.equal(interpret("My name is Anna-Marie O’Neill. What's your name?").translation,"Adım Anna-Marie O’Neill. Adın nədir?");
assert.equal(interpret('Adım Aysel. Siz kimsiniz?').translation,'My name is Aysel. Who are you?');
assert.equal(interpret('My name is on the list.').complete,false);
