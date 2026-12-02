const assert=require('node:assert/strict'),{boot}=require('./galaxy-harness.cjs');
const h=boot({hash:'#w='+encodeURIComponent('eləmək'),width:1000,height:700,layers:false});
const {window,$,input}=h;
const click=id=>$(id).click();
function choose(word){input('search',word);$('searchResults').firstElementChild.click();assert.equal($('meaningWord').textContent,word);}
function assertPair(){assert.equal($('meaningDefinition').lang,'az');assert.equal($('meaningEnglish').lang,'en');assert($('meaningDefinition').textContent.trim());assert($('meaningEnglish').textContent.trim());assert(!$('meaningEnglish').hidden);assert(!$('definitionLanguage').hidden);assert.equal($('definitionLanguage').textContent,'Azərbaycan dilində');assert(!/[\u0400-\u04ff]/u.test($('meaningCard').textContent),'No Russian text in the meaning card');}
assertPair();assert($('meaningEnglish').textContent.includes('do'));
for(const word of ['nikel','monetarizm','format','alo','marisxana','astrofizika','kitabça','rüşeym','həmişə','zəng eləmək','təhsil etmək']){choose(word);assertPair();}
choose('mil');assertPair();
assert.match($('meaningDefinition').textContent,/məsafə/i);assert.match($('meaningEnglish').textContent,/unit of distance/i);
choose('monetarizm');assert($('meaningDefinition').textContent.includes('pul'));assert($('meaningEnglish').textContent.includes('money supply'));assert($('meaningSource').querySelector('a').href.includes('ru.wiktionary.org'),'Original attribution survives');
input('search','money supply');assert($('searchResults').textContent.includes('monetarizm'));assert($('searchResults').querySelector('.preview-az'));assert($('searchResults').querySelector('.preview-en'));
const m=h.model;
const multi=m.nodes.find(n=>n.source?.language==='ru'&&n.bilingualMethod==='machine'&&n.bilingualSenses.length>1&&!/[\u0400-\u04ff]/u.test(n.bilingualSenses.map(s=>s.az+s.en).join('')));assert(multi);choose(multi.w);assertPair();assert(!$('otherSenses').hidden);assert($('meaningSource').textContent.includes('Machine translated'));for(const li of $('senseList').children){assert.equal(li.children.length,2);assert.equal(li.children[0].lang,'az');assert.equal(li.children[1].lang,'en');assert(li.children[0].textContent&&li.children[1].textContent);}
const candidate=m.byWord.get('eləmək');m.ensureDetails(candidate.w);
const edge=m.related(candidate).find(r=>r.node.w==='etmək'&&r.edge.type==='syn')?.edge;assert.equal(m.connectionInfo(edge,candidate.w).sourceLanguage,'ru');assert(edge);choose(edge.a.w);const chip=[...window.document.querySelectorAll('.connection-group[data-type="'+edge.type+'"] button')].find(b=>b.textContent===edge.b.w);assert(chip);assert(!/[\u0400-\u04ff]/u.test(chip.title));chip.click();assertPair();assert($('meaningContext').querySelector('.relation-sense'));assert.equal($('meaningContext').querySelector('.relation-sense').lang,'az');assert.equal($('meaningContext').querySelector('.relation-sense-en').lang,'en');
click('dictionaryTab');for(const row of $('libraryList').children){assert(row.querySelector('.preview-az'));assert(row.querySelector('.preview-en'));}$('libraryDialog').close();
click('grammarTab');input('librarySearch','elədi');const row=$('libraryList').querySelector('.grammar-row');assert(row);assert.equal(row.querySelector('.grammar-az').lang,'az');assert.equal(row.querySelector('.grammar-en').lang,'en');assert(row.querySelector('.grammar-az').textContent);assert(row.querySelector('.grammar-en').textContent);
console.log('PASS: AZ + EN shown together across source languages, translated search/library previews, additional senses, relationship context and grammar; source links and translation notices retained.');
