/* The crossword reuses the wheel's physical letters and its screened vocabulary. */
(function(root){
'use strict';
const wheel=root.SozWordWheel;
const widthLimit=9,heightLimit=7,stride=32;
const x=p=>p%stride,y=p=>Math.floor(p/stride);
const across=1,down=stride;
const range=(start,step,length)=>Array.from({length},(_,i)=>start+i*step);
const blank=()=>({left:16,right:16,top:16,bottom:16});
function bounds(box,start,end){
 return {
  left:Math.min(box.left,x(start)),right:Math.max(box.right,x(end)),
  top:Math.min(box.top,y(start)),bottom:Math.max(box.bottom,y(end))
 };
}

// Grow from a shared letter. Only perpendicular runs may intersect. Every
// slot retains an uncrossed square so a complete-looking board always wins.
function layout(pool){
 const starters=pool.filter(w=>w.length>=5);
 if(!starters.length)return;
 const first=starters[Math.floor(Math.random()*Math.min(starters.length,4))];
 const slots=[],cells=new Map();
 let box=blank();
 function add(word,start,step,next){
  const positions=range(start,step,word.length),slot={word,step,positions,free:word.length};
  for(const [i,pos] of positions.entries()){
   const old=cells.get(pos);
   if(old){
    old.owner.free--;old.crossed=true;slot.free--;
   }else cells.set(pos,{letter:word[i],owner:slot,crossed:false});
  }
  slots.push(slot);
  box=next;
 }
 add(first,16*stride+16,across,bounds(box,16*stride+16,16*stride+15+first.length));
 while(slots.length<7){
  let best=null;
  const horizontal=slots.filter(slot=>slot.step===across).length;
  for(const [pos,anchor] of cells){
   if(anchor.crossed||anchor.owner.free<=1)continue;
   const side=anchor.owner.step,step=side===across?down:across;
   for(const [order,word] of pool.entries()){
    if(slots.some(slot=>slot.word===word))continue;
    for(let at=word.indexOf(anchor.letter);at>=0;at=word.indexOf(anchor.letter,at+1)){
     const start=pos-at*step,end=start+(word.length-1)*step;
     if(cells.has(start-step)||cells.has(end+step))continue;
     const next=bounds(box,start,end);
     const width=next.right-next.left+1,height=next.bottom-next.top+1;
     if(width>widthLimit||height>heightLimit)continue;
     let crosses=0,valid=true;
     for(let i=0,p=start;i<word.length;i++,p+=step){
      const cell=cells.get(p);
      if(cell){
       if(cell.crossed||cell.owner.step===step||cell.owner.free<=1||cell.letter!==word[i]){valid=false;break;}
       crosses++;
      }else if(cells.has(p-side)||cells.has(p+side)){valid=false;break;}
     }
     if(!valid||crosses===word.length)continue;
     const parallel=step===across?horizontal:slots.length-horizontal;
     const score=word.length*.8+crosses*2.5-parallel*.85-order*.11
      -Math.abs(width-height-1)*.28+Math.random()*3.1;
     if(!best||best.score<score)best={word,start,step,next,score};
    }
   }
  }
  if(!best)break;
  add(best.word,best.start,best.step,best.next);
 }
 const width=box.right-box.left+1,height=box.bottom-box.top+1;
 return {slots:slots.map(({word,positions})=>({
  word,positions:positions.map(p=>(y(p)-box.top)*width+x(p)-box.left)
 })),width,height,size:cells.size};
}

function puzzle(seed,index,model){
 const {words,letters}=wheel.deal(seed,index);
 const ranked=[];
 for(const word of words){
  const node=index.headword(word);
  const rank=node&&model.frequency(node)?.rank;
  if(rank&&rank<=10000&&word.length>=3)ranked.push({word,rank});
 }
 // Prefer common words, with a little variation across repeat plays.
 const pool=wheel.shuffle(ranked).sort((a,b)=>Math.floor(a.rank/2000)-Math.floor(b.rank/2000))
  .slice(0,24).map(item=>item.word);
 if(pool.length<6)return;
 let board;
 for(let i=0;i<4;i++){
  const next=layout(pool);
  if(!next)break;
  if(next.slots.length<6)continue;
  if(!board||next.slots.length>board.slots.length||
    (next.slots.length===board.slots.length&&next.size>board.size))board=next;
  if(board.slots.length===7&&board.size>=23)break;
 }
 if(!board)return;
 return {...board,seed,letters,words,pool,found:new Set(),hints:new Map()};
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

// A different valid spelling can occupy a slot if we can still fill every
// other slot with distinct familiar words. Keep the last complete solution
// untouched until the replacement has passed every crossing.
function fit(board,word){
 const {slots,pool,found}=board;
 const exact=slots.find(slot=>slot.word===word);
 if(exact)return exact;
 const placed=new Map(),used=new Set(),answers=new Map();
 // Revealed letters are fixed even when an alternate answer changes a crossing.
 for(const [pos,letter] of board.hints)placed.set(pos,{letter,count:1});
 function place(slot,w){
  for(let i=0;i<w.length;i++){
   const before=placed.get(slot.positions[i]);
   if(before&&before.letter!==w[i])return false;
  }
  slot.positions.forEach((pos,i)=>{
   const before=placed.get(pos);
   if(before)before.count++;
   else placed.set(pos,{letter:w[i],count:1});
  });
  answers.set(slot,w);used.add(w);
  return true;
 }
 function undo(slot,w){
  for(const pos of slot.positions)if(--placed.get(pos).count===0)placed.delete(pos);
  answers.delete(slot);used.delete(w);
 }
 function solve(){
  if(answers.size===slots.length)return true;
  let next,options;
  for(const slot of slots){
   if(answers.has(slot))continue;
   const possible=pool.filter(w=>w.length===slot.positions.length&&!used.has(w)&&slot.positions.every((p,i)=>{
    const cell=placed.get(p);
    return !cell||cell.letter===w[i];
   }));
   if(!possible.length)return false;
   if(!options||possible.length<options.length){next=slot;options=possible;}
  }
  // Prefer the current solution to keep other answers stable.
  if(options.includes(next.word))options.unshift(...options.splice(options.indexOf(next.word),1));
  for(const w of options){
   place(next,w);
   if(solve())return true;
   undo(next,w);
  }
  return false;
 }
 for(const slot of slots)if(found.has(slot.word))place(slot,slot.word);
 for(const slot of slots){
  if(answers.has(slot)||slot.positions.length!==word.length||!place(slot,word))continue;
  if(solve()){
   for(const [s,w] of answers)s.word=w;
   return slot;
  }
  undo(slot,word);
 }
}
function submit(board,word){
 if(board.found.has(word))return {error:'Bu sözü tapmısan'};
 if(!board.words.has(word))return {error:'Söz tapılmadı'};
 const slot=fit(board,word);
 if(!slot)return {error:'Söz xanalara uyğun gəlmir'};
 board.found.add(word);
 return {slot,complete:board.found.size===board.slots.length};
}

root.SozCrossword={puzzle,submit,reveal,hasHint:board=>hintChoices(board).length>0};
})(window);
