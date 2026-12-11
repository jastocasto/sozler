const assert=require('node:assert/strict');
const {boot}=require('./galaxy-harness.cjs');

const {window,$}=boot({width:320,height:568,reduced:true,hash:'#study/read/qaranliq-gunes-166'});
const doc=window.document,book='Qaranlıq günəş',shelf='#study/read';
const heading=()=>$('studyHeading').textContent;
function visit(hash){
 window.location.hash=hash;window.dispatchEvent(new window.Event('hashchange'));
}
function home(id){
 const link=$(id);
 assert.equal(link.textContent,'SÖZ');assert.equal(link.getAttribute('href'),'#study');
 link.click();assert.equal(window.location.hash,'#study');assert.equal(heading(),'Ana səhifə');
 assert($('readerShelfBack').hidden&&$('readerTools').hidden);
}

assert.equal(heading(),book);
const page=$('studyPage'),back=$('readerShelfBack'),tools=$('readerTools');
assert(!back.hidden&&!tools.hidden&&$('reader-toolbar').hidden);
page.scrollTop=124;
back.click();
assert.equal(window.location.hash,shelf);assert.equal(heading(),'Kitabım');
home('studyHome');
$('studyToday').querySelector('.desk-book button').click();
assert.equal(heading(),book);assert.equal(window.location.hash,shelf+'/qaranliq-gunes-166');
assert.equal(page.scrollTop,124);
tools.click();assert.equal(tools.getAttribute('aria-expanded'),'true');
home('studyHome');assert(!doc.documentElement.classList.contains('book-controls-open'));
assert.equal(window.localStorage.getItem('soz-toxumasi:reader-place'),'qaranliq-gunes-166');

visit(shelf+'/cover');assert.equal(heading(),book);assert(!back.hidden&&tools.hidden);
back.click();assert.equal(heading(),'Kitabım');
visit(shelf+'/poem-sigmazam');assert.equal(heading(),doc.querySelector('.poem-heading h2').textContent);
back.click();assert.equal(heading(),'Şeirlər');back.click();assert.equal(heading(),'Kitabım');
visit(shelf+'/glossary');assert.equal(heading(),'Kitabın sözlüyü');assert(!back.hidden&&tools.hidden);
visit('#study/settings');assert.equal(heading(),'Ayarlar');assert(back.hidden&&tools.hidden);
home('studyHome');

visit('#kainat');assert.equal($('atlasTitle').textContent,'Kainat');
home('brandHome');
visit('#grammar=getmək');assert.equal($('conjugationTitle').textContent,'Fel təsrifləri');
home('conjugationBrand');
visit('#sekil');assert.equal($('picturePageTitle').textContent,'Şəkilli sınaq');
home('pictureBrand');

visit('#kainat');$('raceButton').click();$('raceStart').click();
assert.equal($('atlasTitle').textContent,'Söz yarışı');
home('brandHome');assert(!doc.body.classList.contains('race-active'));
assert(!$('appTabs').hasAttribute('inert'));visit('#kainat');assert.equal($('atlasTitle').textContent,'Kainat');
console.log('PASS home navigation, direct book and poetry exits, reading position and explicit race exit.');
