/* Azerbaijani calendar dates and clock expressions, shared with the translator. */
(function(root) {
'use strict';
const units=['sıfır','bir','iki','üç','dörd','beş','altı','yeddi','səkkiz','doqquz'];
const tens=['','on','iyirmi','otuz','qırx','əlli','altmış','yetmiş','səksən','doxsan'];
const months=['yanvar','fevral','mart','aprel','may','iyun','iyul','avqust','sentyabr','oktyabr','noyabr','dekabr'];
const weekdays=['bazar','bazar ertəsi','çərşənbə axşamı','çərşənbə','cümə axşamı','cümə','şənbə'];

function numberWords(n) {
 if(!Number.isInteger(n)||n<0||n>9999)throw new RangeError('Expected 0–9999');
 if(n<10)return units[n];
 const place=n>=1000?1000:n>=100?100:10;
 const count=Math.floor(n/place),rest=n%place;
 const head=place===10?tens[count]:(count===1?'':units[count]+' ')+(place===100?'yüz':'min');
 return rest?head+' '+numberWords(rest):head;
}

// Only the final word takes the ending, including in on iki and multiword years.
function ending(word,form) {
 const vowel=word.match(/[aıoueəiöü](?=[^aıoueəiöü]*$)/u)[0];
 const open=/[aıou]/u.test(vowel)?'a':'ə';
 const high={a:'ı',ı:'ı',o:'u',u:'u',ö:'ü',ü:'ü',e:'i',ə:'i',i:'i'}[vowel];
 const vowelFinal=word.endsWith(vowel);
 switch(form){
  case 'dative':return (vowelFinal?'y':'')+open;
  case 'genitive':return (vowelFinal?'n':'')+high+'n';
  case 'possessive':return (vowelFinal?'s':'')+high;
  case 'ordinal':return (vowelFinal?'':high)+'nc'+high;
 }
}
function monthForm(index) {
 const month=months[index];
 return month+ending(month,'genitive');
}
function hourForm(hour,form,digits=false) {
 const word=numberWords(hour);
 return (digits?hour+'-':word)+ending(word,form);
}
function parseTime(value) {
 const text=value.trim();
 const match=/^(\d{1,2})(?::(\d{2}))?\s*(?:([ap])\.?m\.?)?$/i.exec(text)
  ||/^(\d{1,2})(\d{2})$/.exec(text);
 if(!match)return null;
 let hour=Number(match[1]);
 const minute=Number(match[2]||0),period=match[3]?.toLowerCase();
 if(minute>59||hour>23||(period&&(hour<1||hour>12)))return null;
 if(period)hour=hour%12+(period==='p'?12:0);
 return hour*60+minute;
}
function timeReading(minutes,digits=false) {
 const hour=Math.floor(minutes/60)%12||12,minute=minutes%60;
 const say=digits?String:numberWords;
 if(minute===0)return 'Saat '+say(hour)+' tamamdır.';
 const next=hour%12+1;
 if(minute===30)return 'Saat '+hourForm(next,'genitive',digits)+' yarısıdır.';
 const count=minute<30?minute:60-minute;
 return 'Saat '+hourForm(next,'dative',digits)+' '+say(count)+' dəqiqə '+(minute<30?'işləyib.':'qalıb.');
}
function dateReading(iso) {
 if(!/^\d{4}-\d{2}-\d{2}$/.test(iso)||iso.startsWith('0000'))return null;
 const date=new Date(iso+'T00:00:00Z');
 if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==iso)return null;
 const month=months[date.getUTCMonth()],day=numberWords(date.getUTCDate()),year=numberWords(date.getUTCFullYear());
 const full=year+ending(year,'ordinal')+' il '+monthForm(date.getUTCMonth())+' '+day+ending(day,'possessive');
 return {words:full[0].toLocaleUpperCase('az')+full.slice(1),digits:iso.split('-').reverse().join('.'),
  weekday:weekdays[date.getUTCDay()],month,day:date.getUTCDate()};
}
root.SozTimeLanguage={numberWords,hourForm,monthForm,parseTime,timeReading,dateReading,months,weekdays};
})(typeof window!=='undefined'?window:globalThis);
