'use strict';
// Use the same search menu, card loader and keyboard activation as the phone.
const assert=require('node:assert/strict');
const {boot}=require('./galaxy-harness.cjs');
// Synthetic localStorage snapshot written by the production study model
// at 83fb82b612. No network, personal code or live browser storage.
const snapshot=require('./fixtures/dictionary-upgrade.json');
const {model,window,$,input,errors,storage}=boot({hash:'#kainat',reduced:true,configureWindow(win){
 for(const [k,v] of Object.entries(snapshot))win.localStorage.setItem(k,v);
}});
model.ensureText();
const study=window.SozStudyUI.createStore(model);
const checkProgress=()=>{
 for(const [i,w] of ['gedəcək','qaçırmaq','ox','yaymaq'].entries())assert.equal(study.word(w)?.rating,i,w);
 assert.equal(study.word('ox').reading.pageId,'owner-page-1');
 assert.equal(study.word('kitab').evidence.recognize.correct,1);
 assert.equal(model.byWord.get('kitab').en,'my gloss');
 for(const [k,v] of Object.entries(snapshot))assert.equal(storage.get(k),v,k);
};
checkProgress();
const before=study.exportJSON();
const test=(q,word,sense,index=0)=>{
 input('search',q);
 const options=Array.from($('searchResults').children);
 const top=options[index];
 if(index)assert.equal(options[0].dataset.word,'axış');
 console.log(q,options.slice(0,3).map(b=>b.dataset.word||b.textContent.slice(0,18)),top.querySelector('.preview-en')?.textContent);
 assert.equal(top.dataset.word,word,q);
 assert.equal($('search').value,q);
 assert.match(top.textContent,sense);
 const press=new window.Event('keydown',{cancelable:true});
 if(index)top.click();else{press.key='Enter';$('search').dispatchEvent(press);}
 assert.equal($('meaningWord').textContent,word);
 assert.match($('meaningEnglish').textContent,sense);
};
test('axle','ox',/axle/);
assert.match($('meaningExample').textContent,/rear axle/);
assert.match($('senseList').textContent,/arrow/);
assert.equal(model.byWord.get('ox').en,'arrow');
test('axis','ox',/axis/,1);
test('ox','ox',/arrow/);
test('Xemiri yaydiq','yaymaq',/roll out/);
test('I missed the last train','qaçırmaq',/miss/);
test('Avtobusu qachirdim','qaçırmaq',/miss/);
test('kidnap','qaçırmaq',/abduct/);
test('Dünən fürsəti qaçırdım','qaçırmaq',/opportunity/);
test('Otağın konfiqurasiyası dəyişib.','konfiqurasiya',/arrangement/);
test('We conceded two goals','buraxmaq',/concede/);
test('Dunen mewqi buraxdim','buraxmaq',/miss/);
test('Komanda üç qol vurdu','qol',/goal/);
test('The team won by five points','xal',/point/);
test('Namizəd iki səs fərqi ilə qalib gəldi','səs',/vote/);
test('Mənə görə narahat olma','narahat olmaq',/worry|concern/i);
test("I don't want to bother them",'narahat etmək',/disturb|bother/i);
test('Anam məndən ötrü nigarandır','nigaran',/worried/i);
test('The dog scared the children','qorxutmaq',/frighten|scare/i);
test('Uşaqlar itdən qorxurlar','qorxmaq',/fear|afraid/i);
test('Bu həftə səhər növbəsindəyəm','növbə',/shift/);
test('Dünən iki saat növbədə gözlədik','növbə',/queue/);
test('Bu faylı silməyə icazən var?', 'icazə',/permission/i);
test('Mene iceri girmeye icaze vermediler','icazə vermək',/allow|permission/i);
test('We were not allowed to take pictures','icazə verilmək',/permitted|allowed/i);
test('Dəyişikliklər yadda saxlanıldı','yadda saxlamaq',/save/i);
test('The file was not saved','yadda saxlamaq',/save/i);
test('Kimin növbəsidir?','növbə',/turn/);
test('Bankda yarım saat növbədə dayandıq','növbə',/queue/);
test('My shift starts at noon','növbə',/shift/);
assert.equal(study.exportJSON(),before);
study.refresh();checkProgress();
assert(!model.resolveWord('I missed the bus.'));
model.setPersonalDefinition('ox',{en:'my own gloss',az:'öz izahım',senses:[]});
test('ox','ox',/my own gloss/);
assert.deepEqual(errors,[]);
console.log('Context preview, keyboard, focused examples, original sense order, personal definitions and card isolation passed.');
