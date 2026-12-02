// In Azerbaijani the dative names the upcoming hour. Keep this reading
// separate from how long an activity lasted or how much time is left for it.
const hours=['','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'];
const until=['','birə','ikiyə','üçə','dördə','beşə','altıya','yeddiyə','səkkizə','doqquza','ona','on birə','on ikiyə'];
const units=['','bir','iki','üç','dörd','beş','altı','yeddi','səkkiz','doqquz'];
const azTens=['','on','iyirmi','otuz','qırx','əlli'];
const enTens=['','','twenty','thirty','forty','fifty'];
const teens=['ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'];
const minuteNames=Array.from({length:60},(_,n)=>{
 const unit=n%10,tens=Math.floor(n/10);
 const az=[azTens[tens],units[unit]].filter(Boolean).join(' ');
 const en=tens===0?hours[unit]:tens===1?teens[unit]:[enTens[tens],hours[unit]].filter(Boolean).join('-');
 return {az,en};
});
export function clockReading(text,lang){
 const ending=text.match(/[.!]$/u)?.[0]||'';
 const key=text.toLocaleLowerCase(lang).replace(/[.!]$/u,'').replaceAll('’',"'");
 if(lang==='az'){
  if(!key.startsWith('saat '))return null;
  const rest=key.slice(5);
  for(let i=1;i<hours.length;i++){
   if(!rest.startsWith(until[i]+' '))continue;
   const part=rest.slice(until[i].length+1);
   if(part==='az qalıb'||part==='çox az qalıb')return "It's almost "+hours[i]+" o'clock"+ending;
   const minute=minuteNames.findIndex(({az},n)=>n>0&&(part===az+' dəqiqə qalıb'||part===n+' dəqiqə qalıb'));
   if(minute>0)return "It's "+(minute===15?'a quarter':minuteNames[minute].en+(minute===1?' minute':' minutes'))+' to '+hours[i]+ending;
  }
  return null;
 }
 const m=/^it(?: is|'s) (almost|nearly|a quarter to|(?:[a-z]+(?:[- ][a-z]+)?|\d{1,2})(?: minutes?)? to) ([a-z]+|\d{1,2})( o'clock)?$/u.exec(key);
 if(!m)return null;
 const index=/^\d/u.test(m[2])?Number(m[2]):hours.indexOf(m[2]);
 if(index<=0||index>=hours.length)return null;
 if(m[1]==='almost'||m[1]==='nearly')return m[3]?'Saat '+until[index]+' az qalıb'+ending:null;
 const amount=m[1].replace(/(?: minutes?)? to$/u,'').replace(' ','-');
 const minute=m[1]==='a quarter to'?15:minuteNames.findIndex(({en},n)=>en===amount||String(n)===amount);
 return minute>0?'Saat '+until[index]+' '+minuteNames[minute].az+' dəqiqə qalıb'+ending:null;
}
