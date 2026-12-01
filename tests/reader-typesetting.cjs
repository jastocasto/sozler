const assert = require('node:assert/strict');
const {boot} = require('./galaxy-harness.cjs');

(async () => {
 const {window, $}=boot({hash:'#study/read',width:390,height:844,configureWindow(w){w.AbortController=AbortController;}});
 const reader=$('studyReadingContent');
 const event=type=>new window.Event(type,{bubbles:true});
 const control=label=>[...reader.querySelectorAll('button')].find(b=>b.textContent===label);
 const scanText='“Kitab” oxuyuram.\n\n\nSöz qalsın.';
 const secondStart=scanText.indexOf('Söz');
 const results=[{slot:0,page:'204',text:scanText,italics:[[0,7],[secondStart,secondStart+3]],continuation:true},
  {slot:1,page:'205',text:'Başqa bir səhifə.'}];
 window.SozReaderOCR.scan=async()=>({pages:results,skipped:0});
 const photos=[...reader.querySelectorAll('.reader-file input')].find(input=>input.multiple);
 photos.files=[{},{}];photos.dispatchEvent(event('change'));await new Promise(resolve=>setImmediate(resolve));
 const text=reader.querySelector('textarea');
 assert.equal(text.value,scanText,reader.querySelector('.reader-editor .reader-status').textContent);
 const revised=scanText.replace('oxuyuram','indi oxuyuram');
 text.value=revised;text.dispatchEvent(event('input'));
 control('Save and review next page').click();
 assert.equal(text.value,results[1].text,'The next upload has its own formatting');
 control('Open page').click();
 const saved=JSON.parse(window.localStorage.getItem('soz-toxumasi:reader:v1'));
 assert.equal(saved.length,2);
 const [first,second]=saved;
 assert.deepEqual(first.italics.map(([start,end])=>first.text.slice(start,end)),['“Kitab”','Söz']);
 assert.equal(second.italics,undefined);
 assert.equal(second.continuation,undefined);
 const passage=reader.querySelector('.reader-passage');
 assert.equal(passage.textContent,revised,'DOM selection offsets reproduce the exact stored text');
 assert(passage.querySelector('.reader-paragraph.reader-continuation'));
 assert(passage.querySelector('.reader-paragraph-separated'));
 assert.equal(passage.querySelector('.reader-word em').textContent,'Kitab');
 passage.querySelector('.reader-word em').click();
 assert(reader.querySelector('.reader-lookup'));
 reader.querySelector('.reader-close').click();
 reader.querySelector('.reader-top-target').click();control('Edit').click();
 const edit=reader.querySelector('textarea');
 edit.selectionStart=edit.value.indexOf('oxuyuram');edit.selectionEnd=edit.selectionStart+'oxuyuram'.length;
 edit.setSelectionRange=(a,b)=>{edit.selectionStart=a;edit.selectionEnd=b;};
 control('Italic').click();
 assert(reader.querySelector('.reader-proof').open);
 assert(reader.querySelector('.reader-proof-text').textContent.includes('oxuyuram'));
 control('Open page').click();
 assert([...reader.querySelectorAll('.reader-passage em')].some(node=>node.textContent==='oxuyuram'));
 const {validatePages}=window.SozStudyReader;
 for(const italics of [[[0,200]],[[3,2]],[[2,6],[4,7]]]) {
  assert.throws(()=>validatePages([{...first,italics}]),/invalid italic/);
 }
 assert.equal(JSON.stringify(validatePages(saved)[0].italics),JSON.stringify(first.italics));
 console.log('PASS batch scan, independently editable italics, preserved text offsets, continued paragraphs and word lookup');
})().catch(error=>{console.error(error);process.exitCode=1;});
