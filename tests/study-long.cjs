const assert=require('node:assert/strict');
const {boot}=require('./galaxy-harness.cjs');
const h=boot({hash:'#study',reduced:false}),{$,window,model}=h;
const go=hash=>{window.location.hash=hash;window.dispatchEvent(new window.Event('hashchange'));};
const api=window.SozLongSentences,{patterns}=window.SozLongSentenceData;
assert.equal(patterns.length,12);
assert.equal(new Set(patterns.map(p=>p.id)).size,12);
for(const p of patterns){
 assert.equal(p.sentences.length,3,p.id);
 for(const s of p.sentences){
  assert(api.uses(p,s.az),'model uses its linking form: '+s.az);
  assert.equal(s.parts.map(x=>x[0]).join(' '),s.az,'chunks rebuild the sentence: '+s.az);
  assert(s.parts.length>=2&&s.parts.every(x=>x[1].trim()),'every chunk has English: '+s.az);
 }
 assert(api.uses(p,p.combine.az),'joined model uses the form: '+p.id);
 assert(p.combine.from.length>=2);
 for(let seed=0;seed<12;seed++){const o=api.scrambled(p.sentences[2].parts.length,seed);assert.notDeepEqual(o,o.map((_,i)=>i));}
}
assert(!api.uses(patterns.find(p=>p.id==='chain'),'Mən kitab aldım.'));
// The long-sentence card precedes the driving lesson in the home grid.
const tile=$('studyToday').querySelector('.desk-long');
assert(tile,'home tile');assert.match(tile.textContent,/Uzun cümlələr/);assert.match(tile.textContent,/və · amma · çünki · 0\/5/);
assert(tile.nextElementSibling?.classList.contains("desk-driving"));
tile.querySelector('button').click();
const host=$('studyLong');assert(!host.hidden);assert.equal($('studyHeading').textContent,'Uzun cümlələr');
assert.equal(host.querySelectorAll('.long-item').length,12);
host.querySelector('.long-intro .study-cta').click();
assert.equal(window.location.hash,'#study/long/and-but-because');
const work=()=>host.querySelector('.weekly-work'),title=()=>work().querySelector('h3').textContent;
// 1. Read: linking words are marked.
assert.equal(title(),'Oxu və başa düş');
assert.deepEqual([...work().querySelectorAll('.long-line mark')].map(m=>m.textContent),['amma','çünki']);
assert.equal(work().querySelectorAll('.long-parts dt').length,3);
work().querySelector('.study-cta').click();
// 2. Listen: no voice in the test browser, so the text is shown and the answer counts as read.
assert.equal(title(),'Dinlə və anla');
work().querySelector('.long-listen').click();
assert(!work().querySelector('.long-transcript').hidden);assert.match(work().querySelector('.long-notice').textContent,/səs yoxdur/);
const p0=patterns[0],choices=[...work().querySelectorAll('.long-choice')];
assert.equal(choices.length,3);
choices.find(b=>b.textContent!==p0.sentences[1].en).click();
choices.find(b=>b.textContent===p0.sentences[1].en).click();
work().querySelector('.weekly-feedback .study-cta').click();
// Progress survives leaving and coming back.
go('#study');assert.match($('studyToday').querySelector('.desk-long').textContent,/2\/5/);
go('#study/long/and-but-because');
// 3. Build: a wrong chunk is refused, the right order completes the sentence.
assert.equal(title(),'Hissələri düz');
const chunks=()=>[...work().querySelectorAll('.long-chunk')].filter(b=>!b.hidden);
const parts=p0.sentences[2].parts.map(x=>x[0].replace(/[,.]+$/,''));
chunks().find(b=>b.textContent===parts[1]).click();
assert.match(work().querySelector('.weekly-feedback').textContent,/tez gəlir/);
for(const part of parts)chunks().find(b=>b.textContent===part).click();
assert.equal(work().querySelector('.long-built').textContent,p0.sentences[2].az);
work().querySelector('.weekly-feedback .study-cta').click();
// 4. Join: a short answer without the linking word gets a hint; the model answer passes.
assert.equal(title(),'Cümlələri birləşdir');
const input=()=>work().querySelector('textarea'),check=()=>[...work().querySelectorAll('.study-button')].find(b=>b.textContent==='Yoxla').click();
input().value='Yağış yağırdı.';check();assert(work().querySelector('.weekly-feedback details'));
input().value=p0.combine.az.toLocaleUpperCase('az');check();assert.match(work().querySelector('.weekly-feedback').textContent,/Düzdür/);
work().querySelector('.weekly-feedback .study-cta').click();
// 5. Own sentence, then say it aloud.
assert.equal(title(),'Öz cümləni yaz və de');
const own='Dünən parka getdim, amma çox qalmadım, çünki hava soyuq idi.';
input().value=own;check();
[...work().querySelectorAll('.study-cta')].find(b=>b.textContent==='Ucadan dedim').click();
assert.match(title(),/bitirdin/);assert.equal(work().querySelector('.weekly-own').textContent,own);
const store=window.SozStudyUI.createStore(model);
const id='long:and-but-because:';
assert.equal(store.attempt(id+0).channel,'recognize');
assert.equal(store.attempt(id+1).condition,'transcript');
assert.equal(store.attempt(id+2).condition,'supported');
assert.equal(store.attempt(id+3).selfReported,false);
assert.equal(store.attempt(id+4).response,own);
assert.equal(store.attempt(id+4).channel,'use');
// The home card moves on to the next pattern.
go('#study');assert.match($('studyToday').querySelector('.desk-long').textContent,/-dığını gördüm · 0\/5/);
// Reopening a finished pattern starts a dated review pass.
go('#study/long/and-but-because');assert.equal(title(),'Oxu və başa düş');assert.equal(host.querySelector('.weekly-kicker').textContent,'Təkrar');
work().querySelector('.study-cta').click();
assert(store.refresh()||true);assert(window.SozStudyUI.createStore(model).hasAttempt(id+store.day()+':0'));
go('#study/long/missing');assert.equal(host.querySelectorAll('.long-item').length,12);
console.log('study-long ok');
