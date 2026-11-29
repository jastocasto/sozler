/* Shared daily challenges, offline rules and independent local score rankings. */
(function(root){
'use strict';
function dayKey(now=new Date()){const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Baku',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now),v=t=>parts.find(p=>p.type===t).value;return `${v('year')}-${v('month')}-${v('day')}`;}
const mod=(n,m)=>((n%m)+m)%m;
function findPath(start,target,neighbors){
 if(typeof start!=='string'||typeof target!=='string'||!start||!target)return null;
 if(start===target)return [start];
 const previous=new Map([[start,null]]),queue=[start];
 for(let i=0;i<queue.length;i++){
  const from=queue[i];
  for(const word of neighbors(from)){
   if(previous.has(word))continue;
   previous.set(word,from);
   if(word===target){
    const path=[word];
    while(previous.get(path.at(-1))!==null)path.push(previous.get(path.at(-1)));
    return path.reverse();
   }
   queue.push(word);
  }
 }
 return null;
}
function mapRoutes(bank,atlas){
 const adjacent=new Map();
 for(const {from,to} of atlas.edges){
  if(!adjacent.has(from.word))adjacent.set(from.word,new Set());
  if(!adjacent.has(to.word))adjacent.set(to.word,new Set());
  adjacent.get(from.word).add(to.word);adjacent.get(to.word).add(from.word);
 }
 const empty=[];
 const neighbors=word=>adjacent.get(word)||empty;
 function walk(start){
  const direct=neighbors(start);if(!direct.size)return null;
  // Bounded expansion gives each connected region a chance to appear in Practice.
  // A simpler two-edge route still works in small families.
  let short=null,visits=0;
  for(const a of direct){
   for(const b of neighbors(a)){
    if(++visits>64)return short;
    if(b===start||direct.has(b))continue;
    short??=[start,a,b];
    for(const c of neighbors(b)){
     if(++visits>64)return short;
     if(c!==start&&c!==a&&!direct.has(c))return [start,a,b,c];
    }
   }
   if(++visits>64)return short;
  }
  return short;
 }
 const dailyMap=[];
 for(const point of atlas.points){
  const proof=walk(point.word);
  if(proof)dailyMap.push({start:proof[0],target:proof.at(-1),route:'map',proof});
 }
 const gcd=(a,b)=>b?gcd(b,a%b):a;
 let rotationStep=7907;
 while(dailyMap.length&&gcd(dailyMap.length,rotationStep)!==1)rotationStep+=2;
 return {...bank,version:bank.version+':connections',dailyMap,rotationStep,neighbors};
}
function daily(bank,now=new Date()){
 const day=dayKey(now),index=Math.floor(Date.parse(day+'T00:00:00Z')/86400000);
 // The original and atlas challenges keep independent score identities.
 const atlasDay=bank.dailyMap?.length&&mod(index,2)===1;
 // Keep historical daily pairs reproducible. From this authored day onward,
 // advance one authored challenge for every two calendar days.
 const rotationStart=Date.UTC(2026,10,27)/86400000;
 const authoredIndex=bank.dailyMap?.length&&index>=rotationStart?rotationStart+Math.floor((index-rotationStart)/2):index;
 const c=atlasDay?bank.dailyMap[mod(Math.floor(index/2)*bank.rotationStep,bank.dailyMap.length)]:bank.challenges[mod(authoredIndex,bank.challenges.length)];
 const prefix=atlasDay?bank.version+':atlas':bank.version;
 return {...c,mode:'daily',day,id:prefix+':'+day};
}
function practice(bank,previous=null,random=Math.random,now=new Date(),seen=[]){
 const id=c=>bank.version+(c.route==='map'?':atlas':'')+':practice:'+encodeURIComponent(c.start)+'>'+encodeURIComponent(c.target),recent=new Set(seen);
 const pools=[bank.challenges,bank.dailyMap||[]];
 const available=c=>!previous||c.start!==previous.start&&c.start!==previous.target&&c.target!==previous.start&&c.target!==previous.target;
 const unseen=pools.map(pool=>pool.filter(c=>available(c)&&!recent.has(id(c))));
 const choices=unseen.some(pool=>pool.length)?unseen:pools.map(pool=>pool.filter(available));
 const nonempty=choices.filter(pool=>pool.length);
 const options=(nonempty.length?nonempty[Math.min(nonempty.length-1,Math.floor(Math.max(0,random())*nonempty.length))]:bank.challenges);
 const c=options[Math.min(options.length-1,Math.floor(Math.max(0,random())*options.length))];
 return {...c,mode:'practice',day:dayKey(now),id:id(c)};
}
function begin(challenge,now){return {challenge,taps:0,path:[challenge.start],started:now,elapsed:0,active:true,complete:false};}
function tap(state,word,visible,now){if(!state?.active||!visible)return false;state.taps++;state.path.push(word);state.elapsed=Math.max(0,now-state.started);return true;}
function finish(state,selected,centered,now){if(!state?.active||selected!==state.challenge.target||!centered)return null;state.active=false;state.complete=true;state.elapsed=Math.max(0,now-state.started);return {id:state.challenge.id,mode:state.challenge.mode||'daily',day:state.challenge.day,start:state.challenge.start,target:state.challenge.target,taps:state.taps,ms:state.elapsed,path:[...state.path]};}
function rank(previous,score){const best=previous||{};return {time:!best.time||score.ms<best.time.ms||score.ms===best.time.ms&&score.taps<best.time.taps?score:best.time,taps:!best.taps||score.taps<best.taps.taps||score.taps===best.taps.taps&&score.ms<best.taps.ms?score:best.taps};}
const api={dayKey,daily,practice,mapRoutes,begin,tap,finish,rank,findPath};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.WordRace=api;
})(typeof window!=='undefined'?window:globalThis);
