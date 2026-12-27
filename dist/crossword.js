/* The crossword reuses the wheel's physical letters. Each board holds every
   familiar word that its eight letters can spell. */
(function(root){
'use strict';
const wheel=root.SozWordWheel;
const widthLimit=11,heightLimit=10,stride=32,origin=16*stride+16;
const minLength=3,familiar=10000,minWords=6,maxWords=16,attempts=30;
const x=p=>p%stride,y=p=>Math.floor(p/stride);
const across=1,down=stride;
function grow(box,start,end){
 return {
  left:Math.min(box.left,x(start)),right:Math.max(box.right,x(end)),
  top:Math.min(box.top,y(start)),bottom:Math.max(box.bottom,y(end))
 };
}

// Every possible placement of one word that crosses the grid at least once.
// Only perpendicular runs may intersect, no two runs may touch side by side,
// and every slot keeps one uncrossed square so it never fills by itself.
function placements(state,word){
 const {cells,box}=state,found=[];
 for(const [pos,anchor] of cells){
  if(anchor.crossed||anchor.owner.free<=1)continue;
  const side=anchor.owner.step,step=side===across?down:across;
  for(let at=word.indexOf(anchor.letter);at>=0;at=word.indexOf(anchor.letter,at+1)){
   const start=pos-at*step,end=start+(word.length-1)*step;
   if(cells.has(start-step)||cells.has(end+step))continue;
   const next=grow(box,start,end);
   const width=next.right-next.left+1,height=next.bottom-next.top+1;
   if(width>widthLimit||height>heightLimit)continue;
   let crosses=0,valid=true;
   const owners=new Map();
   for(let i=0,p=start;i<word.length;i++,p+=step){
    const cell=cells.get(p);
    if(cell){
     if(cell.crossed||cell.owner.step===step||cell.letter!==word[i]){valid=false;break;}
     owners.set(cell.owner,(owners.get(cell.owner)||0)+1);
     crosses++;
    }else if(cells.has(p-side)||cells.has(p+side)){valid=false;break;}
   }
   if(!valid||crosses>=word.length)continue;
   for(const [owner,n] of owners)if(owner.free-n<1){valid=false;break;}
   if(!valid)continue;
   found.push({word,start,step,next,crosses,width,height});
  }
 }
 return found;
}
function place(state,{word,start,step,next}){
 const positions=[],slot={word,step,positions,free:word.length};
 for(let i=0,p=start;i<word.length;i++,p+=step){
  positions.push(p);
  const old=state.cells.get(p);
  if(old){old.owner.free--;old.crossed=true;slot.free--;}
  else state.cells.set(p,{letter:word[i],owner:slot,crossed:false});
 }
 state.slots.push(slot);state.box=next;
}
// Place the most constrained word next so the rare letters find a home
// before the board closes up. Return nothing unless every word fits.
function attempt(words){
 const longest=words.filter(w=>w.length===words[0].length);
 const first=longest[Math.floor(Math.random()*longest.length)];
 const state={slots:[],cells:new Map(),box:{left:16,right:16,top:16,bottom:16}};
 const step=Math.random()<.5?across:down;
 place(state,{word:first,start:origin,step,next:grow(state.box,origin,origin+(first.length-1)*step)});
 const left=new Set(words);left.delete(first);
 while(left.size){
  let choice=null;
  for(const word of left){
   const options=placements(state,word);
   if(!options.length)continue;
   let best=null;
   for(const o of options){
    const across=state.slots.filter(s=>s.step===o.step).length;
    o.score=o.crosses*2.4-o.width*o.height*.09-Math.abs(o.width-o.height)*.25-across*.2+Math.random()*1.6;
    if(!best||o.score>best.score)best=o;
   }
   const rank=options.length-word.length*.6;
   if(!choice||rank<choice.rank||(rank===choice.rank&&best.score>choice.best.score))choice={rank,best};
  }
  if(!choice)return;
  place(state,choice.best);left.delete(choice.best.word);
 }
 const {box}=state,width=box.right-box.left+1,height=box.bottom-box.top+1;
 return {slots:state.slots.map(({word,positions})=>({
  word,positions:positions.map(p=>(y(p)-box.top)*width+x(p)-box.left)
 })),width,height,size:state.cells.size};
}

// Answers are the familiar words (top ten thousand by frequency, three or
// more letters). Any other dictionary word from the same letters is a bonus.
function answers(words,index,model){
 const list=[];
 for(const word of words){
  if(word.length<minLength)continue;
  const node=index.headword(word);
  const rank=node&&model.frequency(node)?.rank;
  if(rank&&rank<=familiar)list.push(word);
 }
 return list.sort((a,b)=>b.length-a.length||a.localeCompare(b,'az'));
}
function puzzle(seed,index,model){
 const {words,letters}=wheel.deal(seed,index);
 const list=answers(words,index,model);
 if(list.length<minWords||list.length>maxWords)return;
 let board;
 for(let i=0;i<attempts;i++){
  const next=attempt(list);
  if(!next)continue;
  const area=b=>b.width*b.height+Math.abs(b.width-b.height)*2;
  if(!board||area(next)<area(board))board=next;
 }
 if(!board)return;
 return {...board,seed,letters,words,found:new Set(),bonus:new Set(),hints:new Map()};
}

// Keep one uncrossed blank for each unsolved answer, even if every crossing
// gets filled later. A hint never finishes a word on the player's behalf.
function hintChoices(board){
 const uses=new Map(),shown=new Set(board.hints.keys()),choices=new Map();
 for(const {word,positions} of board.slots){
  for(const pos of positions){
   uses.set(pos,(uses.get(pos)||0)+1);
   if(board.found.has(word))shown.add(pos);
  }
 }
 for(const {word,positions} of board.slots){
  const free=positions.filter(p=>uses.get(p)===1&&!shown.has(p)).length;
  positions.forEach((pos,i)=>{
   if(!shown.has(pos)&&(uses.get(pos)>1||free>1))choices.set(pos,word[i]);
  });
 }
 return [...choices];
}
function reveal(board){
 const choices=hintChoices(board);
 if(!choices.length)return null;
 const [pos,letter]=choices[Math.floor(Math.random()*choices.length)];
 board.hints.set(pos,letter);
 return {pos,letter};
}

function submit(board,word){
 if(board.found.has(word)||board.bonus.has(word))return {error:'Bu sözü tapmısan'};
 if(!board.words.has(word))return {error:'Söz tapılmadı'};
 const slot=board.slots.find(s=>s.word===word);
 if(!slot){board.bonus.add(word);return {bonus:true};}
 board.found.add(word);
 return {slot,complete:board.found.size===board.slots.length};
}

root.SozCrossword={puzzle,submit,reveal,hasHint:board=>hintChoices(board).length>0,answers};
})(window);
