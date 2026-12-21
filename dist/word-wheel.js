/* Eight physical positions. Answers come from the bilingual dictionary and grammar tables. */
(function (root) {
'use strict';

// A familiar eight-letter target starts the session. Mix in the wider
// vocabulary as soon as the second round, with no repeats within a deck.
const data=root.SozWheelData;
const minWordLength=2;
const isWord=word=>/^[abcçdeəfgğhxıijkqlmnoöprsştuüvyz]{2,8}$/u.test(word);
const letterKey=word=>[...word].sort().join('');
function letterSubsets(letters){
 const sorted=letterKey(letters),keys=new Set();
 for(let mask=1;mask<(1<<sorted.length);mask++){
  let part='';
  for(let i=0;i<sorted.length;i++)if(mask&(1<<i))part+=sorted[i];
  if(part.length>=minWordLength)keys.add(part);
 }
 return keys;
}
function makeDeck(model) {
 const familiar=shuffle(data.familiar),extended=shuffle(data.extended),ids=[];
 while(familiar.length||extended.length){
  if(familiar.length)ids.push(familiar.pop());
  if(extended.length)ids.push(extended.pop());
  if(extended.length)ids.push(extended.pop());
 }
 const words=ids.map(id=>model.byId.get(id).w);
 const featured=shuffle(['ö','ü']).map(letter=>({
  letter,
  pool:words.filter(word=>word.includes(letter)).reverse()
 }));
 const total=words.length;
 const upcoming=words.reverse(),used=new Set(),deck=[];
 function take(pool){
  while(pool.length){
   const word=pool.pop();
   if(used.has(word))continue;
   used.add(word);
   return word;
  }
 }
 // Keep the first board familiar. In each group of six, draw forward
 // an Ö and a Ü board if those letters haven't come up naturally.
 while(deck.length<total){
  const group=[];
  for(let i=0;i<6&&deck.length<total;i++){
   const feature=i===1?featured[0]:i===3?featured[1]:null;
   const wanted=feature&&!group.some(word=>word.includes(feature.letter))?take(feature.pool):null;
   const word=wanted||take(upcoming);
   group.push(word);
   deck.push(word);
  }
 }
 return deck.reverse();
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
 if(word.length<minWordLength||word.length>letters.length)return false;
 for(const letter of word){
  const index=letters.indexOf(letter);
  if(index<0)return false;
  letters=letters.slice(0,index)+letters.slice(index+1);
 }
 return true;
}

function answerIndex(model) {
 const byLetters=new Map(),forms=new Map(),incomplete=new Set(data.incomplete),excluded=new Set(data.excluded);
 function register(word){
  const key=letterKey(word);
  if(!byLetters.has(key))byLetters.set(key,new Set());
  byLetters.get(key).add(word);
 }
 for(const node of model.nodes)if(!node.nameOnly&&!excluded.has(node.id)&&isWord(node.w))register(node.w);
 for(const [word,baseId,en,az] of data.forms){
  const base=model.byId.get(baseId);
  if(!base)continue;
  forms.set(word,{base,en,az});
  register(word);
 }
 return {byLetters,forms,headword(word){
  const node=model.byWord.get(word);
  return node&&!node.nameOnly&&!incomplete.has(node.id)&&!excluded.has(node.id)?node:null;
 }};
}

function deal(seed,index) {
 const words=new Set(),unscored=new Set();
 for(const key of letterSubsets(seed)){
  for(const word of index.byLetters.get(key)||[]){
   if(index.forms.has(word)||index.headword(word))words.add(word);
   else unscored.add(word);
  }
 }
 return {seed,words,unscored,letters:rearrange(seed),found:new Set(),score:0,bonus:0,clue:seed,longest:''};
}

function scoreWord(round,word) {
 if(word.length<minWordLength)return {error:'Ən azı '+minWordLength+' hərf seç'};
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

// Compact renderings of longer definitions in the bilingual dictionary.
const gameGlosses = {
 'ad':'name, noun',
 'axı':'after all, but',
 'böyük':'big, adult, elder',
 'çevrilmək':'to turn, to become, to be translated',
 'demək':'to say, to mean',
 'domen':'domain',
 'düşmək':'to fall, to get off, to descend',
 'əmin':'sure, certain',
 'ən':'most',
 'ərazi':'area, territory',
 'ətraflı':'in detail, detailed',
 'həyat':'life',
 'idi':'was, were',
 'ikinci':'second',
 'qarşı':'opposite, against, toward',
 'sağ':'right, healthy, alive',
 'sovet':'council, Soviet',
 'şey':'thing, object',
 'uşaq':'child, kid',
 'xarici':'foreign, external',
 'xətti':'linear',
 'zaman':'time, era, tense',
 'ağıl':'reason, sound judgment, animal pen',
 'amilofil':'starch-storing plant',
 'barsil':'member of the Barsil people',
 'çilədağı':'mint-family herb',
 'çöp':'straw, token drawn by lot',
 'inkir':'Nakir, an angel in Islamic tradition',
 'it':'dog, cop (slang)',
 'kardifon':'device for listening to heart signals',
 'kazan':'historical Bulgar tribe',
 'kirpiotu':'goosefoot-family herb',
 'kustod':'catchword at the foot of a page',
 'maran':'derogatory term for Jewish converts in Iberia',
 'məsih':'Messiah, Christ',
 'neofrost':'separate fridge and freezer cooling',
 'nitroz':'using nitrogen oxides in acid production',
 'nömrəlik':'-room, -line (capacity)',
 'ovdan':'underground water reservoir',
 'ovdansız':'without an underground water reservoir',
 'pitç':'characters per inch, investor pitch',
 'povest':'novella',
 'qaqulik':'member of an Azerbaijani street subculture',
 'qaqulya':'member of an Azerbaijani street subculture',
 'qapı':'door, goal',
 'qold':'historical name for a Nanai person',
 'qurudaşı':'dried yogurt and minced meat dish',
 'rats':'infant mortality estimation formula',
 'rayts':'share subscription rights',
 'reali':'culture-specific term or concept',
 'rekambio':'return bill for recovering a payment',
 'remiz':'heddle assembly of a loom',
 'rikabə':'manuscript catchword system',
 'saci':'member of the Sajid dynasty',
 'sağdış':'wedding attendant, best man',
 'sağol':'thanks, goodbye',
 'saz':'string instrument, in good shape, lively',
 'sitokin':'protein that signals between cells',
 'taxt':'throne, platform bed',
 'taxta':'plank, board, strip',
 'təlxə':'colubrid snake',
 'tiv':'member of the Tiv people',
 'tut':'mulberry, mulberry tree',
 'yamçı':'coachman, carriage driver',
 'yay':'summer, bow, spring',
 'yayın':'of summer, spread it'
};

function shortMeaning(node) {
 if (!node.personalEdit && Object.hasOwn(gameGlosses, node.w)) return gameGlosses[node.w];
 const definitions = [node.en, ...(node.bilingualSenses || []).map(sense => sense?.en)];
 const groups = [];
 const seen = new Map();
 let fallback = '';
 for (const definition of definitions) {
  const text = root.WordWeb.meaningText(definition);
  if (!text) continue;
  // Parentheses and explanatory clauses can supply dictionary detail without
  // being part of the short English gloss shown during play.
  for (const sense of text.replace(/\s*\([^()]*\)/g, '').split(/;|\.(?=\s+[A-Z])/u)) {
   const phrase = sense.trim()
    .replace(/^(?:also|figuratively|colloquially)[ ,]+/i, '')
    .replace(/^(?:an?|the) /i, '')
    .replace(/\s*[.!]+$/, '').trim();
   if (!phrase) continue;
   fallback ||= phrase;
   const head = phrase.split(/:\s|,\s+(?=(?:an?|the|especially|such as|used|usually|typically|often)\b)|\s+in certain\s/i, 1)[0];
   const short = head.split(/,\s*/u).map(gloss => gloss.trim());
   if (short.some(gloss => gloss.length > 38 || gloss.split(/\s+/u).length > 6)) continue;
   const choices = short.filter(Boolean);
   if (!choices.length) continue;
   // Prioritize one gloss from each different sense before adding synonyms.
   const previous = choices.map(gloss => seen.get(gloss.toLowerCase())).find(Boolean);
   const group = previous || [];
   if (!previous) groups.push(group);
   for (const gloss of choices) {
    const key = gloss.toLowerCase();
    if (seen.has(key)) continue;
    seen.set(key, group);
    group.push(gloss);
   }
  }
 }
 const primary = groups.map(group => group[0]);
 const alternates = groups.flatMap(group => group.slice(1));
 return [...primary, ...alternates].slice(0, 3).join(', ') || fallback;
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

const api={minWordLength,isWord,letterKey,letterSubsets,makeDeck,shuffle,rearrange,fits,answerIndex,deal,scoreWord,shortMeaning,centers,hit,step,trace,spelling};
if(typeof module==='object'&&module.exports)module.exports=api;
else root.SozWordWheel=api;
})(typeof window!=='undefined'?window:globalThis);
