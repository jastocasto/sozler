/* Eight physical positions. Every spelling comes from the same headwords as Kainat. */
(function (root) {
'use strict';

// A familiar eight-letter target starts the session. Mix in the wider
// vocabulary as soon as the second round, with no repeats within a deck.
const data=root.SozWheelData;
const incomplete=new Set(data.incomplete);
function makeDeck(model) {
 const familiar=shuffle(data.familiar),extended=shuffle(data.extended),deck=[];
 while(familiar.length||extended.length){
  if(familiar.length)deck.push(familiar.pop());
  if(extended.length)deck.push(extended.pop());
  if(extended.length)deck.push(extended.pop());
 }
 return deck.reverse().map(id=>model.byId.get(id).w);
}

function shuffle(items) {
 const copy=Array.from(items);
 for(let i=copy.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [copy[i],copy[j]]=[copy[j],copy[i]];
 }
 return copy;
}

function rearrange(letters) {
 const next=shuffle(letters);
 if(next.every((letter,i)=>letter===letters[i]))next.push(next.shift());
 return next;
}

function fits(word,letters) {
 if(word.length<3||word.length>letters.length)return false;
 for(const letter of word){
  const index=letters.indexOf(letter);
  if(index<0)return false;
  letters=letters.slice(0,index)+letters.slice(index+1);
 }
 return true;
}

function deal(seed,nodes) {
 const words=new Set(),unscored=new Set();
 for(const node of nodes){
  if(node.nameOnly||!fits(node.w,seed))continue;
  if(incomplete.has(node.id))unscored.add(node.w);
  else words.add(node.w);
 }
 return {seed,words,unscored,letters:rearrange(seed),found:new Set(),score:0,bonus:0,clue:seed,longest:''};
}

function scoreWord(round,word) {
 if(word.length<3)return {error:'Ən azı 3 hərf seç'};
 if(round.unscored.has(word))return {error:'İzahı tam deyil'};
 if(!round.words.has(word))return {error:'Söz tapılmadı'};
 if(round.found.has(word))return {error:'Bu sözü tapmısan'};
 round.found.add(word);
 if(word.length>round.longest.length)round.longest=word;
 const points=word.length===8?16:word.length;
 if(word.length===8){
  round.bonus+=points;
  if(word===round.clue)round.clue=[...round.words].find(w=>w.length===8&&!round.found.has(w));
 }
 round.score+=points;
 return {points};
}

// These units match the wheel viewBox. The distance from any straight
// centre-to-centre chord to a skipped tile is at least 43.9 units.
const centers=Array.from({length:8},(_,i)=>({
 x:200+150*Math.sin(i*Math.PI/4),y:200-150*Math.cos(i*Math.PI/4)
}));

function hit(point,radius=50) {
 return centers.findIndex(c=>Math.hypot(c.x-point.x,c.y-point.y)<=radius);
}

function step(path,index) {
 if(index===path.at(-1))return;
 if(index===path.at(-2))path.pop();
 else if(!path.includes(index))path.push(index);
}

// A fast stroke may jump over a letter between two events. Test the swept
// segment against each inner disc, in travel order. Undo requires a more
// deliberate return so brushing a selected letter doesn't erase the path.
function trace(path,from,to) {
 const dx=to.x-from.x,dy=to.y-from.y,length2=dx*dx+dy*dy;
 if(!length2)return;
 const hits=[];
 centers.forEach(({x,y},index)=>{
  const t=Math.min(1,((x-from.x)*dx+(y-from.y)*dy)/length2);
  if(t<=0)return;
  const distance=Math.hypot(from.x+t*dx-x,from.y+t*dy-y);
  if(distance<=34)hits.push({index,t,distance});
 });
 hits.sort((a,b)=>a.t-b.t);
 for(const {index,distance} of hits){
  if(index!==path.at(-2)||distance<=27)step(path,index);
 }
}

function spelling(letters,path) {
 return path.map(index=>letters[index]).join('');
}

root.SozWordWheel={makeDeck,rearrange,fits,deal,scoreWord,centers,hit,step,trace,spelling};
})(typeof window!=='undefined'?window:globalThis);
