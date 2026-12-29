// A second opinion for unresolved slips, using English training frequencies.
// Only try mechanical edits. A tie between plausible words keeps the input.
import data from './english-priors.js?v=ae26ce2ececfd250';
const guard=new Set(data.guard.split(' ')),prior=new Map();
for(const [bucket,words] of Object.entries(data)){
 if(/^\d+$/u.test(bucket))for(const word of words.split(' '))prior.set(word,Number(bucket));
}
export function touchRepair(s){
 if(!/^[a-z]{5,18}$/u.test(s)||guard.has(s)||prior.has(s))return s;
 const scores=new Map();
 function consider(w,penalty){
  const freq=prior.get(w);
  if(!freq)return;
  const score=freq-penalty;
  if(!scores.has(w)||score>scores.get(w))scores.set(w,score);
 }
 for(let i=0;i<s.length;i++){
  const end=s.slice(i+1),start=s.slice(0,i);
  if(i){
   if(s[i]===s[i-1])consider(start+end,-2);
   else consider(start.slice(0,-1)+s[i]+s[i-1]+end,-1);
   if(end&&s.length>=6){
    for(const c of data.keys[s[i]])consider(start+c+end,1);
   }
   for(const c of 'abcdefghijklmnopqrstuvwxyz')consider(start+c+s[i]+end,0);
  }
 }
 let best=s,top=-Infinity,runner=-Infinity;
 for(const [word,score] of scores){
  if(score>top){runner=top;top=score;best=word;}
  else if(score>runner)runner=score;
 }
 return top>=2&&top-runner>=3?best:s;
}
