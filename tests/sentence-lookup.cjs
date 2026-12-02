const assert = require('node:assert/strict');
const {boot} = require('./galaxy-harness.cjs');
const {examples,interpret,shouldOffer,captionText} = require('../dist/sentence-lookup.js');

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
assert.deepEqual(reversed.alternatives,["I don't know if he or she is at home.","I do not know whether he or she is at home."]);
assert(!reversed.alternatives.includes('Onun evdə olub-olmadığını bilmirəm.'));
assert.match(interpret('I need to check this. Instead, we need a more cautious approach.').translation,/Bunun əvəzinə, daha ehtiyatlı/u);
assert.equal(interpret('Why haven’t you come to see me?').translation,'Niyə məni görməyə gəlməmisən?');
assert.equal(interpret('Why have you not come to see us?').translation,'Niyə bizi görməyə gəlməmisən?');
const instant=interpret("As soon as we get off the train, we'll send you a message.");
assert.equal(instant.translation,'Qatardan düşən kimi sənə mesaj göndərəcəyik.');
assert.equal(interpret(instant.alternatives[0]).translation,"We'll send you a message as soon as we get off the train.");
assert.equal(interpret("I'll call you when I get home.").translation,'Evə çatanda sənə zəng edəcəyəm.');
assert.equal(interpret('İşə çatdıqda sizə xəbər verəcəyik.').translation,"We'll let you know when we arrive at work.");
assert.equal(interpret("I'll call you before I get home.").complete,false);
assert.equal(interpret('Ən yaxın aptekin harada olduğunu deyə bilərsinizmi?').translation,'Where is the nearest pharmacy?');
assert.equal(interpret('How do I get to the nearest bus stop?').translation,'Ən yaxın avtobus dayanacağına necə gedə bilərəm?');
assert.equal(interpret('Sözümüzü kəsməsəydiniz, fikrimizi bitirərdik.').translation,"If you hadn't interrupted us, we would have finished our thought.");
assert.equal(interpret('Biz sözünüzü kəsmədik.').translation,'We did not interrupt you.');
assert.equal(interpret('Biz sözünüzü kəsmədik?').complete,false);
assert.equal(interpret('Biz çörəyi kəsmədik.').complete,false);
assert.equal(interpret('Sən gələndən sonra gözlədik.').translation,'We waited after you arrived.');
assert.equal(interpret('Mən evə çatana qədər burada gözlə.').translation,'Wait here until I get home.');
assert.equal(interpret('Mən evə çatan kimi').translation,'As soon as I get home');
assert.equal(interpret('Hadisələr necə cərəyan edəcək?').translation,'How will events unfold?');
assert.equal(interpret('Sən gələnə qədər gözlədik.').translation,'We waited until you arrived.');
assert.equal(interpret('Bir-birimizi həzm eləyə bilmirik.').translation,"We can't stomach each other.");
assert.equal(captionText('0:1919 secondsBu gün\n1:021 minute, 2 secondssaat 15:30-da görüşək.'),'Bu gün saat 15:30-da görüşək.');
assert.equal(captionText('1:00:051 hour, 5 seconds40 nəfər gəldi.'),'40 nəfər gəldi.');
assert.equal(captionText('1:021 minute, 9 secondsGet there.'),'1:021 minute, 9 secondsGet there.');
assert.equal(interpret('Bilirdim ki, pul qazana biləcəm.').translation,'I knew I would be able to earn money.');
assert.equal(interpret('Bilirdik ki mən vaxtında çata bilməyəcəm.').translation,'We knew I would not be able to arrive on time.');
assert.equal(interpret('İş tapa biləcəyimizi bilirdim.').translation,'I knew we would be able to find a job.');
assert.equal(interpret('I knew that we would be able to find a job.').translation,'Bilirdim ki, iş tapa biləcəyik.');
assert.equal(interpret('I knew I could work.').complete,false);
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
assert.equal(window.location.hash,'#interpret');
const host=$('studySentences');
assert.equal($('interpret-en').value,examples[0]);
assert.equal($('interpret-az').value,'Daha ənənəvi yanaşma');
assert.equal(host.querySelectorAll('textarea').length,2);
assert.equal(host.querySelector('select,form'),null);
assert(!host.querySelector('.interpret-more').open);
host.querySelector('.interpret-switch').click();
assert.equal(host.querySelector('.interpret-panel textarea').id,'interpret-az');
assert.equal($('interpret-en').value,examples[0]);
assert.equal($('interpret-az').value,'Daha ənənəvi yanaşma');
assert.equal(window.SozStudyUI.readRoute('#study/sentences'),'sentences');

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

async function type(lang,value){
 h.input('interpret-'+lang,value);
 await new Promise(resolve=>setTimeout(resolve,450));
}
async function checkEdits(){
 const variants=lang=>[...$('interpret-'+lang).parentElement.querySelectorAll('.interpret-variant-list li span[lang]')].map(row=>row.textContent);
 assert.deepEqual(variants('az'),interpret(examples[0]).alternatives);
 await type('az','Evə çatar-çatmaz sənə zəng edəcəyəm.');
 assert.deepEqual(variants('en'),["As soon as I get home, I'll call you.",'I will call you as soon as I get home.']);
 assert.deepEqual(variants('az'),[]);
 await type('az','Yola salmaq');
 assert.match($('interpret-en').value,/see someone off/i);
 await type('az','Xoşumuza gəldi.');
 assert.match($('interpret-en').value,/we liked it/i);
 await type('en','My name is Joe. Who are you?');
 assert.equal($('interpret-az').value,'Adım Joe. Sən kimsən?');
 await type('az','Adım Aysel. Siz kimsiniz?');
 assert.equal($('interpret-en').value,'My name is Aysel. Who are you?');
 await type('en','');
 assert.equal($('interpret-az').value,'');
 assert.equal(host.querySelector('.interpret-more'),null);
 assert.equal(h.errors.length,0);
 console.log('PASS bidirectional editing, sentence search, and dictionary expressions.');
}
checkEdits().catch(error=>{console.error(error);process.exitCode=1;});
assert.equal(interpret("My name is Anna-Marie O’Neill. What's your name?").translation,"Adım Anna-Marie O’Neill. Adın nədir?");
assert.equal(interpret('Adım Aysel. Siz kimsiniz?').translation,'My name is Aysel. Who are you?');
assert.equal(interpret('My name is on the list.').complete,false);
