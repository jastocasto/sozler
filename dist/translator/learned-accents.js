// Restore only unrecognized forms in Azerbaijani context. The scale matches fit_spelling.py.
import weights from './accent-weights.js?v=a2c6b4d28bb21173';
const plain='eiougcs', marked='əıöüğçş';
function score(x,i){
 const t='^'+x+'$';
 let sum=0;
 for(let n=2;n<=6;n++){
  for(let j=Math.max(0,i+2-n);j<Math.min(i+2,t.length-n+1);j++){
   sum+=weights[(i+1-j)+t.slice(j,j+n)]||0;
  }
 }
 const a=x.slice(0,i).match(/[aeiou](?!.*[aeiou])/u)?.[0]||'_';
 const b=x.slice(i+1).match(/[aeiou]/u)?.[0]||'_';
 for(const k of ['a'+a+x[i]+b,'b'+a+t.slice(i+1,i+3),'c'+t.slice(i,i+2)+b,
  'd'+a+t.slice(i+1,i+4),'e'+t.slice(Math.max(0,i-1),i+2)+b,'f'+x[i]])sum+=weights[k]||0;
 return sum/30;
}
export function restore(raw){
 if(!/^[a-zəıöüğçş]{6,32}$/u.test(raw))return raw;
 const written=raw.replace(/sh|ch|w/gu,s=>s==='ch'?'ç':'ş');
 const x=written.replace(/[əıöüğçş]/gu,c=>plain[marked.indexOf(c)]);
 if(/[^aeiou]{4}/u.test(x))return raw;
 let guess='',changes=0,min=Infinity;
 for(let i=0;i<x.length;i++){
  const id=plain.indexOf(x[i]);
  if(id<0||x[i]!==written[i]){guess+=written[i];continue}
  const value=score(x,i);
  min=Math.min(min,Math.abs(value));
  if(value>0){guess+=marked[id];changes++;}
  else guess+=x[i];
 }
 // One uncertain position can change the meaning of the entire word.
 if(min<2.8||!changes||changes===1&&raw===written&&min<4.5)return raw;
 return guess;
}
