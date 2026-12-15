// His own Bible wording syncs through the private library: the newer wording of each verse wins, and older copies without any still read.
const assert=require('node:assert/strict');
require('../dist/study-bible.js');
const {library}=require('../dist/personal-save.js');
const mk=()=>{const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};};
const study=()=>({refresh(){},status:()=>({persistent:true}),exportJSON:()=>'{"format":"x","events":[]}',importJSON:()=>({added:0})});
const reader={storedPages:()=>[],validatePages:x=>x||[],validatePlace:x=>x};
const a=mk(),b=mk();
a.setItem('soz-toxumasi:bible-notes:v1',JSON.stringify({'gal-1-1':{text:'mən',at:5}}));
const first=library({storage:a,study,reader,now:()=>1000})(null);
assert.equal(first.fields.notes.length,1);
b.setItem('soz-toxumasi:bible-notes:v1',JSON.stringify({'gal-1-1':{text:'yeni',at:9},'col-1-2':{text:'x',at:3}}));
let restored=0;
const second=library({storage:b,study,reader,restored:()=>restored++,now:()=>2000})(JSON.parse(JSON.stringify(first)));
const merged=JSON.parse(b.getItem('soz-toxumasi:bible-notes:v1'));
assert.deepEqual(merged,{'gal-1-1':{text:'yeni',at:9},'col-1-2':{text:'x',at:3}});
const third=library({storage:a,study,reader,restored:()=>restored++,now:()=>3000})(JSON.parse(JSON.stringify(second)));
assert.deepEqual(JSON.parse(a.getItem('soz-toxumasi:bible-notes:v1')),{'col-1-2':{text:'x',at:3},'gal-1-1':{text:'yeni',at:9}});assert(restored>=1,'a device that gains wording refreshes');
// his own translation and his English travel the same way
const c=mk(),d=mk();
c.setItem('soz-toxumasi:bible-notes:v1',JSON.stringify({'my.gen-1-1':{text:'Başlanğıcda Allah',at:7},'en.eph-1-1':{text:'Paul, a messenger',at:8}}));
const fourth=library({storage:c,study,reader,now:()=>4000})(null);
assert.equal(fourth.fields.notes.length,2);
library({storage:d,study,reader,now:()=>5000})(JSON.parse(JSON.stringify(fourth)));
assert.deepEqual(JSON.parse(d.getItem('soz-toxumasi:bible-notes:v1')),{'my.gen-1-1':{text:'Başlanğıcda Allah',at:7},'en.eph-1-1':{text:'Paul, a messenger',at:8}});
// an older copy without notes still reads
library({storage:mk(),study,reader,now:()=>1})({version:1,study:{},fields:{marks:[],prefs:[]},pages:[]});
console.log('bible-notes-save: ok');
