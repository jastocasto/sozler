const assert=require('node:assert/strict');
const {boot}=require('./galaxy-harness.cjs');
const bookmarksKey='soz-toxumasi:saved',shelfKey='soz-toxumasi:reader:v1',placeKey='soz-toxumasi:reader-place';
const sample={id:'personal-book-12',title:'Şəxsi kitab',page:'12',text:'Gözəl bir kitab.',updated:1,italics:[[0,5]]};
const retained={id:'other-book-1',title:'Başqa kitab',page:'1',text:'Başqa mətn.',updated:1};
const read=(app,key)=>JSON.parse(app.storage.get(key));
const study=app=>app.window.SozStudyUI.createStore(app.model);
const go=(app,hash)=>{
 app.window.location.hash=hash;
 app.window.dispatchEvent(new app.window.Event('hashchange'));
};
async function restore(app,contents) {
 const input=app.$('studyImport');
 Object.defineProperty(input,'files',{configurable:true,value:[{text:async()=>contents}]});
 input.dispatchEvent(new app.window.Event('change'));
 await new Promise(setImmediate);
 return app.$('studyBackupStatus').textContent;
}

(async()=>{
 let download;
 const source=boot({hash:'#study/settings',saved:['gözəl','otaqda'],configureWindow(win){
  win.Blob=Blob;
  win.URL=class extends URL{
   static createObjectURL(blob){download=blob;return 'blob:library-backup-test';}
   static revokeObjectURL(){}
  };
  win.setTimeout=(callback,delay)=>delay===60000?0:setTimeout(callback,delay);
 }});
 source.storage.set(shelfKey,JSON.stringify([sample]));
 source.storage.set(placeKey,sample.id);
 const sourceStudy=study(source);
 sourceStudy.rateWord('kitab',2);
 sourceStudy.setReading('kitab',{title:sample.title,page:sample.page,pageId:sample.id,excerpt:sample.text});
 source.$('studyExport').click();
 assert(download instanceof Blob);
 const contents=await download.text(),data=JSON.parse(contents);
 assert.deepEqual(data.bookmarks,['gözəl','otaqda']);
 assert.deepEqual(data.readingPages,[sample]);
 assert.equal(data.readingPlace,sample.id);

 const target=boot({hash:'#study/settings',saved:['su']});
 target.storage.set(shelfKey,JSON.stringify([retained]));
 const targetStudy=study(target);
 targetStudy.rateWord('ev',3);
 assert.equal(targetStudy.word('kitab'),null);
 assert.match(await restore(target,contents),/2 bookmarks, 1 reading page\b/);
 assert.deepEqual(read(target,bookmarksKey),['su','gözəl','otaqda']);
 assert.deepEqual(read(target,shelfKey),[retained,sample]);
 assert.equal(target.storage.get(placeKey),sample.id);
 targetStudy.refresh();
 assert.equal(targetStudy.word('ev').rating,3);
 assert.equal(targetStudy.word('kitab').rating,2);
 assert.equal(targetStudy.word('kitab').reading.excerpt,sample.text);
 assert.equal(sourceStudy.word('ev'),null);
 assert.deepEqual(read(source,bookmarksKey),['gözəl','otaqda']);

 go(target,'#study');
 target.$('studyToday').querySelector('.desk-book button').click();
 assert.match(target.window.location.hash,/\/personal-book-12$/);
 go(target,'#study/read/'+retained.id);
 go(target,'#study/settings');
 assert.match(await restore(target,contents),/Added 0 study records, 0 bookmarks, 0 reading pages/);
 assert.equal(target.storage.get(placeKey),retained.id);

 const invalid={...data,bookmarks:['məlumat'],readingPlace:'../invalid'};
 assert.match(await restore(target,JSON.stringify(invalid)),/invalid reading place/);
 assert.deepEqual(read(target,bookmarksKey),['su','gözəl','otaqda']);
 const legacy={format:data.format,version:data.version,events:data.events,readingPages:data.readingPages};
 assert.match(await restore(target,JSON.stringify(legacy)),/Backup merged/);

 const newer={...data,bookmarks:['future-bookmark']};
 assert.match(await restore(target,JSON.stringify(newer)),/1 bookmark\b/);
 assert(read(target,bookmarksKey).includes('future-bookmark'));
 go(target,'#w=g%C3%B6z%C9%99l');
 assert.equal(target.$('bookmarkButton').getAttribute('aria-pressed'),'true');
 target.$('savedTab').click();
 assert.equal(target.$('libraryList').children.length,3);

 go(target,'#study/settings');
 const storage=target.window.localStorage,write=storage.setItem;
 storage.setItem=(key,value)=>{
  if(key===bookmarksKey)throw Error('Storage unavailable');
  write(key,value);
 };
 const recovery=JSON.stringify({...legacy,readingPages:[],events:[],bookmarks:['məktəb']});
 assert.match(await restore(target,recovery),/Keep this file/);
 assert(!read(target,bookmarksKey).includes('məktəb'));
 write(bookmarksKey,JSON.stringify([...read(target,bookmarksKey),'sabah']));
 storage.setItem=write;
 assert.match(await restore(target,recovery),/^Backup merged/);
 assert(read(target,bookmarksKey).includes('məktəb'));
 assert(read(target,bookmarksKey).includes('sabah'));
 assert.deepEqual(source.errors,[]);
 assert.deepEqual(target.errors,[]);
 console.log('PASS backup download, separate browsers, vocabulary and reading merge, Kainat bookmarks, older backups, and restored reading place');
})().catch(error=>{console.error(error);process.exitCode=1;});
