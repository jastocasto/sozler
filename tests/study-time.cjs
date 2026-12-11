const assert=require('node:assert/strict');
require('../dist/time-language.js');
const {parseTime,timeReading,dateReading}=globalThis.SozTimeLanguage;
const pad=n=>String(n).padStart(2,'0');
for(let t=0;t<1440;t++){
 const hour=Math.floor(t/60),m=pad(t%60);
 assert.equal(parseTime(pad(hour)+':'+m),t);
 assert.equal(parseTime((hour%12||12)+':'+m+(hour<12?' a.m.':' p.m.')),t);
 assert.match(timeReading(t),/^Saat [\p{L} ]+\.$/u);
}
for(const [input,expected] of [['12 am',0],['12PM',720],[' 8 PM ',1200],['0015',15],['915',555],['23',1380]])
 assert.equal(parseTime(input),expected);
for(const bad of ['','8:','8:1','24:00','23:60','0 AM','13 PM','8:15 XM','-1','7:90am','20000'])assert.equal(parseTime(bad),null,bad);
assert.equal(timeReading(495),'Saat doqquza on beş dəqiqə işləyib.');
assert.equal(timeReading(510),'Saat doqquzun yarısıdır.');
assert.equal(timeReading(525,true),'Saat 9-a 15 dəqiqə qalıb.');
assert.equal(timeReading(0),'Saat on iki tamamdır.');
assert.equal(timeReading(720,true),'Saat 12 tamamdır.');
const to=['birə','ikiyə','üçə','dördə','beşə','altıya','yeddiyə','səkkizə','doqquza','ona','on birə','on ikiyə'];
const half=['birin','ikinin','üçün','dördün','beşin','altının','yeddinin','səkkizin','doqquzun','onun','on birin','on ikinin'];
for(let h=0;h<24;h++){
 assert.equal(timeReading(h*60+29),'Saat '+to[h%12]+' iyirmi doqquz dəqiqə işləyib.');
 assert.equal(timeReading(h*60+30),'Saat '+half[h%12]+' yarısıdır.');
 assert.equal(timeReading(h*60+31),'Saat '+to[h%12]+' iyirmi doqquz dəqiqə qalıb.');
 assert.equal(timeReading(h*60+59),'Saat '+to[h%12]+' bir dəqiqə qalıb.');
}
for(const invalid of ['2023-02-29','1900-02-29','2026-04-31','0000-01-01','2026-13-01','2026-03',''])assert.equal(dateReading(invalid),null);
assert.equal(dateReading('2024-02-29').words,'İki min iyirmi dördüncü il fevralın iyirmi doqquzu');
assert.equal(dateReading('2000-06-20').words,'İki mininci il iyunun iyirmisi');
assert.equal(dateReading('2026-12-04').weekday,'cümə');
assert.equal(dateReading('2026-12-04').digits,'04.12.2026');
assert.equal(dateReading('1984-08-26').words,'Min doqquz yüz səksən dördüncü il avqustun iyirmi altısı');

const {boot}=require('./galaxy-harness.cjs');
let now=Date.parse('2026-12-31T19:59:58Z'),timer=0;
const timers=new Map();
const pulses=[];
const h=boot({hash:'#study',reduced:true,configureWindow(win){
 win.Date=class extends Date{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}};
 win.setTimeout=(callback,delay)=>{timers.set(++timer,{callback,delay});return timer;};
 win.clearTimeout=id=>timers.delete(id);
 win.navigator={vibrate:duration=>pulses.push(duration)};
}});
const {$,window,input,pointer}=h;
const go=route=>{window.location.hash=route;window.dispatchEvent(new window.Event('hashchange'));};
const value=()=>$('timeEntry').value;
const date=()=>$('timeDateDigits').getAttribute('datetime');
const key=(id,name)=>{const event=new window.Event('keydown',{cancelable:true});event.key=name;$(id).dispatchEvent(event);};
const wheelValue=id=>Number($(id).getAttribute('aria-valuenow'));
function select(id,target){
 const max=Number($(id).getAttribute('aria-valuemax'));
 if(target===1)key(id,'Home');
 else if(target===max)key(id,'End');
 else{
  if(id==='timeYear'){
   const current=wheelValue(id);
   if(target-1<Math.abs(target-current))key(id,'Home');
   else if(max-target<Math.abs(target-current))key(id,'End');
   const pages=Math.trunc((target-wheelValue(id))/10);
   for(let i=0;i<Math.abs(pages);i++)key(id,pages>0?'PageUp':'PageDown');
  }
  const steps=target-wheelValue(id);
  for(let i=0;i<Math.abs(steps);i++)key(id,steps>0?'ArrowUp':'ArrowDown');
  assert.equal(wheelValue(id),target);
 }
}
function setDate(iso){
 const [year,month,num]=iso.split('-').map(Number);select('timeYear',year);select('timeMonth',month);select('timeDay',num);
}
const compareCard=$('studyToday').querySelector('.desk-compare');
const timeCard=$('studyToday').querySelector('.desk-time');
assert(compareCard && timeCard);
assert.equal(timeCard.nextElementSibling,compareCard);
timeCard.querySelector('button').click();
assert.equal(window.location.hash,'#study/time');assert.equal($('studyPage').dataset.desk,'time');
const clock12=$('time12Hour'),topBar=$('studyPage').querySelector('.study-top-inner');
assert.equal(topBar.querySelector('.study-brand').textContent.trim(),'SÖZ');assert(topBar.querySelector('.study-theme-toggle'));
assert.equal(topBar.querySelector('h1').textContent,'Saat və tarix','The page title sits in the centre of the top bar');
assert.equal(value(),'23:59');assert.equal(clock12.textContent,'11:59 PM');assert.equal(date(),'2026-12-31');
assert.equal($('timeFormats'),null);
assert.deepEqual([...$('timeWeekdays').children].map(item=>item.textContent),
 ['bazar ertəsi','çərşənbə axşamı','çərşənbə','cümə axşamı','cümə','şənbə','bazar günü']);
assert.deepEqual([...$('timeSeasons').children].map(item=>item.textContent),['yaz','yay','payız','qış']);
assert.equal($('timeSeasons').querySelector('[aria-current]').textContent,'qış');
assert.equal($('timeWeekdays').querySelector('[aria-current]').textContent,'cümə axşamı');
const tick=[...timers.entries()].find(([,job])=>job.delay===2000);
assert(tick);timers.delete(tick[0]);now+=2000;tick[1].callback();
assert.equal(value(),'00:00');assert.equal(clock12.textContent,'12:00 AM');assert.equal(date(),'2027-01-01');
assert.equal($('timeWeekdays').querySelector('[aria-current]').textContent,'cümə');
input('timeEntry','8:15 p.m.');assert.equal(clock12.textContent,'8:15 PM');
key('timeEntry','Enter');assert.equal(value(),'20:15');assert.equal(clock12.getAttribute('datetime'),'20:15');
assert.equal($('timeWords').textContent,timeReading(1215));assert.equal($('timeHour').getAttribute('transform'),'rotate(247.5)');
input('timeEntry','25:99');key('timeEntry','Enter');assert.equal($('timeEntry').getAttribute('aria-invalid'),'true');
assert.equal($('timeWords').textContent,timeReading(1215));
input('timeEntry','23:58');setDate('2024-02-28');
const dial=$('timeDial');dial.getBoundingClientRect=()=>({left:0,top:0,width:256,height:256});
function point(type,deg,r,id=1){
 const angle=deg*Math.PI/180;pointer(type,id,128+r*Math.sin(angle),128-r*Math.cos(angle),dial);
}
point('pointerdown',348,92);point('pointermove',0,92);point('pointerup',6,92);
assert.equal(value(),'00:01');assert.equal(date(),'2024-02-29');
key('timeMinute','ArrowLeft');key('timeMinute','ArrowLeft');
assert.equal(value(),'23:59');assert.equal(date(),'2024-02-28');
input('timeEntry','12:00');point('pointerdown',0,56);point('pointermove',30,56);point('pointerup',60,56);
assert.equal(value(),'14:00');assert.equal(clock12.textContent,'2:00 PM');
go('#study');go('#study/time');assert.equal(value(),'14:00');assert.equal($('timeDateDigits').textContent,'28.02.2024');
assert.equal($('timeMarks').querySelectorAll('text').length,12);
assert.equal($('timeMonth').getAttribute('aria-valuetext'),'fevral');assert.equal($('timeDay').getAttribute('aria-valuemax'),'29');
select('timeDay',29);select('timeYear',2025);
assert.equal(date(),'2025-02-28');assert.equal($('timeDay').getAttribute('aria-valuemax'),'28');
select('timeYear',44);assert.equal(date(),'0044-02-29');
select('timeMonth',4);assert.equal($('timeDay').getAttribute('aria-valuemax'),'30');
assert.equal($('timeSeasons').querySelector('[aria-current]').textContent,'yaz');

setDate('2024-01-31');
const monthWheel=$('timeMonth');monthWheel.getBoundingClientRect=()=>({top:0,left:0,width:140,height:72});
pointer('pointerdown',2,95,54,monthWheel);pointer('pointermove',2,95,30,monthWheel);pointer('pointerup',2,95,30,monthWheel);
assert.equal(date(),'2024-02-29','A swipe updates the date without opening a picker');
key('timeMonth','ArrowUp');assert.equal(date(),'2024-03-31','A short month preserves the selected day for the next month');
key('timeDay','ArrowUp');assert.equal(date(),'2024-04-01','The day wheel carries to the following month');
key('timeDay','ArrowDown');assert.equal(date(),'2024-03-31');
setDate('2024-12-31');key('timeMonth','ArrowUp');assert.equal(date(),'2025-01-31');
assert(pulses.length>0,'The wheels tick on a browser with vibration support');
setDate('0001-01-01');input('timeEntry','00:00');key('timeMinute','ArrowLeft');
assert.equal(value(),'00:00');assert.equal(date(),'0001-01-01');
setDate('9999-12-31');input('timeEntry','23:59');key('timeMinute','ArrowRight');
assert.equal(value(),'23:59');assert.equal(date(),'9999-12-31');
go('#study');
assert(![...timers.values()].some(job=>job.delay===60000));assert.deepEqual(h.errors,[]);
console.log('PASS all 1,440 clock inputs, inflected readings, weekday and season references, Baku rollover, date wheels, winding both hands and keyboard navigation');
