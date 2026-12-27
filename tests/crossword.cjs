const assert=require('node:assert/strict');
const {boot}=require('./galaxy-harness.cjs');

let now=0,random=409;
const app=boot({hash:'#study',reduced:true,configureWindow(w){
 w.performance.now=()=>now;
 w.Math=Object.create(Math);
 w.Math.random=()=>((random=Math.imul(1664525,random)+1013904223>>>0)/4294967296);
}});
const {window,$,model,intervals,captures}=app;
const game=window.SozCrossword,wheel=window.SozWordWheel,answers=window.SozWheelUI.indexFor(model);
const upper=s=>s.toLocaleUpperCase('az');
const lower=s=>s.toLocaleLowerCase('az');

function check(board){
 const {width,height,slots,letters}=board;
 assert(width<=11&&height<=10&&slots.length>=6&&slots.length<=16);
 // The board holds every familiar word its letters spell, and nothing else.
 assert.deepEqual(slots.map(s=>s.word).sort(),game.answers(board.words,answers,model).sort());
 assert.equal(letters.length,8);
 assert.equal(new Set(slots.map(s=>s.word)).size,slots.length);
 const cells=new Map(),uses=new Map(),runs=new Set();
 for(const {word,positions} of slots){
  assert(wheel.fits(word,letters)&&board.words.has(word));
  assert.equal(positions.length,word.length);
  for(const [i,p] of positions.entries()){
   assert(p>=0&&p<width*height);
   if(cells.has(p))assert.equal(cells.get(p),word[i]);
   cells.set(p,word[i]);uses.set(p,(uses.get(p)||0)+1);
  }
 }
 assert.equal(cells.size,board.size);
 // Independently read the rows and columns the player actually sees.
 for(const p of cells.keys())for(const step of [1,width]){
  const sameRow=q=>step!==1||Math.floor(p/width)===Math.floor(q/width);
  if(sameRow(p-step)&&cells.has(p-step))continue;
  const run=[];
  for(let q=p;sameRow(q)&&cells.has(q);q+=step)run.push(q);
  if(run.length>1)runs.add(run.join());
 }
 assert.equal(runs.size,slots.length);
 const connected=new Set(slots[0].positions);
 for(const {positions} of slots){
  assert(runs.has(positions.join()));
  assert(positions.some(p=>uses.get(p)===1),'no hidden answer in an already filled line');
  assert(positions.some(p=>connected.has(p)),'every word belongs to one connected grid');
  positions.forEach(p=>connected.add(p));
 }
}
let count=0,bonuses=0;
for(const seed of wheel.makeDeck(model).slice(-200)){
 const b=game.puzzle(seed,answers,model);
 if(!b)continue;
 count++;check(b);
 assert(b.slots.every(s=>model.frequency(answers.headword(s.word)).rank<=10000));
 const first=b.slots[0],original=first.word;
 assert.equal(game.submit(b,original).slot,first);
 assert(game.submit(b,original).error);
 assert(game.submit(b,'!').error);
 if(count%2===0){
  const hint=game.reveal(b);
  assert(!first.positions.includes(hint.pos));
  assert.equal(b.found.size,1);
 }
 // Any other dictionary word from the letters counts as a bonus.
 const extra=[...b.words].find(word=>!b.slots.some(s=>s.word===word));
 if(extra){
  assert(game.submit(b,extra).bonus);bonuses++;
  assert(game.submit(b,extra).error);
  assert(b.bonus.has(extra)&&!b.found.has(extra));
 }
 for(const {word} of wheel.shuffle(b.slots)){
  if(b.found.has(word))continue;
  const response=game.submit(b,word);
  assert(response.slot);
  assert.equal(response.complete,b.found.size===b.slots.length);
 }
 assert.equal(b.slots.length,b.found.size);
}
assert(count>=10&&bonuses>0);

// A revealed crossing letter still leaves both words to find.
const fixed={
 slots:[{word:'ata',positions:[0,1,2]},{word:'iti',positions:[3,1,4]}],
 found:new Set(),bonus:new Set(),hints:new Map([[1,'t']]),words:new Set(['ata','iti','ana','ini','ota'])
};
assert(game.submit(fixed,'ana').bonus);
assert(game.submit(fixed,'ata').slot);
assert(game.submit(fixed,'iti').complete);
assert(!game.hasHint(fixed));
assert.equal(game.reveal(fixed),null);

let board;
const generate=game.puzzle;
game.puzzle=(...args)=>board=generate(...args);
const homeTile=()=>$('studyToday').querySelector('.desk-crossword button');
homeTile().click();
assert.equal(window.location.hash,'#study/crossword');
assert.equal($('studyHeading').textContent,'Krossvord');
const host=$('studyCrossword'),dial=host.querySelector('.wheel-dial'),middle=dial.querySelector('.wheel-middle');
const dialog=host.querySelector('dialog'),cells=()=>[...host.querySelectorAll('.cross-cell')];
const letters=()=>[...dial.querySelectorAll('.wheel-letter')].map(el=>lower(el.textContent)).join('');
const advance=ms=>{now+=ms;intervals.slice().forEach(tick=>tick());};
dial.getBoundingClientRect=()=>({left:8,top:180,width:320,height:320});
function finger(type,i,id=5){
 const {x,y}=wheel.centers[i];
 app.pointer('pointer'+type,id,8+x*.8,180+y*.8,dial);
}
function indices(word){
 const available=[...letters()];
 return [...word].map(c=>{
  const idx=available.indexOf(c);assert(idx>=0);available[idx]='';return idx;
 });
}
function stroke(word){
 const path=indices(word);
 finger('down',path.shift());
 const end=path.pop();
 for(const i of path)finger('move',i);
 finger('up',end); // the final move arrives with pointerup
}
assert.equal(cells().length,board.size);
assert(cells().every(c=>!c.textContent));
assert(!host.querySelector('.wheel-bonus'));
const before=letters();
middle.click();
assert.notEqual(before,letters());
advance(24000);assert.equal($('crossTime').textContent,'0:00');
finger('down',0);finger('move',3);finger('move',0);
finger('down',4,8);finger('up',7,8);
assert.equal($('crossLive').textContent,upper(letters()[0]));
finger('cancel',0);assert.equal(captures.size,0);
const [one,two,...others]=board.slots;
stroke(one.word);
assert.equal($('crossCount').textContent,'1 / '+board.slots.length);
assert.equal($('crossLive').textContent,upper(one.word));
assert($('crossGloss').querySelector('[lang=en]'));
assert.equal(cells().filter(c=>c.textContent).length,one.word.length);
stroke(one.word);assert.match($('crossLive').textContent,/tapmısan/);
const extra=[...board.words].find(w=>!board.slots.some(s=>s.word===w));
assert($('crossBonus').hidden);
stroke(extra);
assert.equal($('crossLive').textContent,'Bonus · '+upper(extra));
assert.equal($('crossBonus').textContent,'+1');assert(!$('crossBonus').hidden);
assert.equal($('crossCount').textContent,'1 / '+board.slots.length);
for(const i of indices(two.word)){finger('down',i);finger('up',i);}
middle.click();assert.equal(board.found.size,2);
advance(4000);assert.equal($('crossTime').textContent,'0:04');
$('crossPause').click();assert(dialog.hasAttribute('open'));
function resume(){
 $('crossResume').click();dialog.dispatchEvent(new window.Event('close'));
}
advance(180000);resume();advance(3000);
assert.equal($('crossTime').textContent,'0:07');
$('studyHome').click();advance(180000);homeTile().click();
assert(dialog.hasAttribute('open'));resume();
assert.equal($('crossTime').textContent,'0:07');
for(const {word} of others.reverse())stroke(word);
assert.equal($('crossTitle').textContent,'Hamısını tapdın!');
assert(cells().every(c=>c.classList.contains('solved')));
assert.equal($('crossWords').children.length,board.slots.length+board.bonus.size);
assert.match($('crossSummary').textContent,/^0:07 · \d+ \/ \d+ söz · \+1 bonus$/);
assert(host.querySelector('#crossWords .bonus'));
advance(120000);assert.equal($('crossTime').textContent,'0:07');
const previous=board.seed;
// Immediately after a long swipe, a phone can deliver touchend without click.
const replay=$('crossAgain'),touch={identifier:7,clientX:170,clientY:634};
window.document.elementFromPoint=()=>replay;
for(const type of ['touchstart','touchend']){
 const event=new window.Event(type,{bubbles:true,cancelable:true});
 Object.assign(event,{touches:type==='touchstart'?[touch]:[],changedTouches:[touch]});
 replay.dispatchEvent(event);
 if(type==='touchend')assert(event.defaultPrevented);
}
assert.notEqual(previous,board.seed);
assert(cells().every(c=>!c.textContent));
stroke(board.slots[0].word);
$('crossHint').click();
assert.equal(cells().filter(c=>c.textContent).length,board.slots[0].word.length+1);
// There is no time limit: the clock keeps counting until the player stops.
advance(3600000+125000);assert.equal($('crossTime').textContent,'1:02:05');
assert.equal(host.querySelector('.cross-end').hidden,true);
$('crossPause').click();$('crossReveal').click();
assert.equal(captures.size,0);
assert.equal($('crossTitle').textContent,'Cavablar');
assert.equal($('crossTime').textContent,'1:02:05');
assert.equal(board.found.size,1);
assert(cells().every(c=>c.textContent));
assert(host.querySelector('.cross-cell.missed'));
assert.equal(host.querySelector('.cross-cell.hinted'),null);
assert($('crossHint').disabled);
$('crossWords').firstElementChild.click();
assert.equal($('mapReaderReturn').getAttribute('href'),'#study/crossword');
window.location.hash='#study/crossword';window.dispatchEvent(new window.Event('hashchange'));
assert.equal($('crossTime').textContent,'1:02:05');
$('crossAgain').click();
const hint=$('crossHint');
assert(!hint.disabled);
hint.click();advance(1000);
assert.equal($('crossTime').textContent,'0:01');
assert.equal(board.hints.size,1);
assert.equal(board.found.size,0);
assert.equal(cells().filter(c=>c.textContent).length,1);
const [[position,letter]]=board.hints;
const revealed=host.querySelector('.cross-cell.hinted');
assert.equal(revealed.textContent,upper(letter));
assert($('crossHintStatus').textContent.startsWith(upper(letter)));
middle.click();
$('crossPause').click();hint.click();
assert.equal(board.hints.size,1);
resume();
stroke(board.slots.find(s=>s.positions.includes(position)).word);
assert(revealed.classList.contains('solved'));
assert(!revealed.classList.contains('hinted'));
for(let i=0;i<board.size&&!hint.disabled;i++){
 const before=cells().filter(c=>c.textContent).length;
 hint.click();
 assert.equal(cells().filter(c=>c.textContent).length,before+1);
}
assert(hint.disabled);
assert.equal(cells().filter(c=>!c.textContent).length,board.slots.length-1);
for(const slot of board.slots)if(!board.found.has(slot.word))stroke(slot.word);
assert(cells().every(c=>c.classList.contains('solved')));
assert.equal($('crossTitle').textContent,'Hamısını tapdın!');
$('crossAgain').click();hint.click();$('crossPause').click();$('crossNew').click();
assert(!hint.disabled);
assert.equal(board.hints.size,0);
assert.equal($('crossHintStatus').textContent,'');
assert(cells().every(c=>!c.textContent));
$('studyHome').click();$('studyToday').querySelector('.desk-wheel button').click();
assert.equal($('studyHeading').textContent,'Söz halqası');
assert.equal($('wheelTime').textContent,'2:00');
assert.deepEqual(app.errors,[]);
console.log('Crossword grids:',count,'bonus words:',bonuses,'swipes, pause, replay, completion, count-up clock, answers and dictionary return passed');
