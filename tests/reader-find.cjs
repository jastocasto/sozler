const assert=require('node:assert/strict');
global.window={};
require('../dist/study-reader.js');
require('../dist/reader-book.js');
const {bookMatches,pageBreakWord}=window.SozStudyReader, pages=window.SozReaderBookPages;

for (const [first,word] of [[165,'çıxardığı'],[166,'riskini'],[168,'gözlərinə']]) {
 const index=pages.findIndex(page=>Number(page.page)===first);
 assert.equal(pageBreakWord(pages[index],pages[index+1]).word,word);
 const hit=bookMatches(pages,word).find(hit=>Number(hit.page)===first);
 assert.ok(hit,word+' spans folios');
 assert.equal(pages[index].text.slice(hit.start,hit.end),pages[index].text.slice(hit.start));
 const delayed={...pages[index+1],page:String(first+2)};
 assert.equal(pageBreakWord(pages[index],delayed),null);
}
assert.equal(bookMatches(pages,'İKİ AY ƏVVƏL')[0].page,'169');
assert.equal(bookMatches(pages,'   ').length,0);
assert.ok(bookMatches(pages,'AZ').length>1);
const {proofreadMatch}=window.SozStudyReader, printed=pages[0];
assert.equal(proofreadMatch({...printed,text:printed.text.replace('xəbərdarlıq','xəbərdarlıg')},printed.title,pages),printed);
assert.equal(proofreadMatch({...printed,page:'265'},printed.title,pages),null);
assert.equal(proofreadMatch({...printed,text:printed.text.split(' ').slice(0,60).join(' ')},printed.title,pages),null);
assert.equal(proofreadMatch(printed,'Another book',pages),null);
assert.equal(proofreadMatch({...printed,page:''},printed.title,[printed,{...printed,page:'3'}]),null);
assert.deepEqual(window.SozStudyReader.wordsOnPage('185-ci gün: 14…',{resolveWord:()=>null})
 .filter(item=>typeof item!=='string').map(item=>item.text),['185-ci','gün','14']);
assert.equal(pageBreakWord({page:'1',title:'Test',text:'O, yavaş-'},{page:'2',title:'Test',text:'yavaş getdi.'}).word,'yavaş-yavaş');
