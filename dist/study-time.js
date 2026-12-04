(function(root) {
'use strict';
const {parseTime,timeReading,dateReading,months}=root.SozTimeLanguage;
const pad=n=>String(n).padStart(2,'0');
const radians=degrees=>degrees*Math.PI/180;

function markDial(group) {
 const svg='http://www.w3.org/2000/svg';
 for(let i=0;i<60;i++){
  const line=document.createElementNS(svg,'line'),major=i%5===0;
  line.setAttribute('class',major?'time-tick major':'time-tick');
  line.setAttribute('y1',major?-106:-113);line.setAttribute('y2',-118);
  line.setAttribute('transform','rotate('+i*6+')');group.append(line);
  if(!major)continue;
  const label=document.createElementNS(svg,'text'),angle=radians(i*6);
  label.setAttribute('x',94*Math.sin(angle));label.setAttribute('y',-94*Math.cos(angle));
  label.setAttribute('text-anchor','middle');label.setAttribute('dy','.34em');
  label.textContent=i/5||12;group.append(label);
 }
}

function mount(host) {
 const bakuClock=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Baku',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 const get=id=>host.querySelector('#'+id);
 const entry=get('timeEntry'),alternate=get('timeAlternate'),error=get('timeError');
 const dayInput=get('timeDay'),monthInput=get('timeMonth'),yearInput=get('timeYear');
 const dial=get('timeDial'),hands={hour:get('timeHour'),minute:get('timeMinute')};
 const words=get('timeWords'),digits=get('timeDigits'),dayWords=get('timeDateWords'),dayDigits=get('timeDateDigits'),weekday=get('timeWeekday');
 let day='',minutes=0,following=true,timer=null,gesture=null;

 function renderTime(keepInput=false) {
  const hour=Math.floor(minutes/60),minute=minutes%60,clock24=pad(hour)+':'+pad(minute);
  const clock12=(hour%12||12)+':'+pad(minute)+(hour<12?' AM':' PM');
  if(!keepInput&&entry.value!==clock24)entry.value=clock24;
  error.hidden=true;entry.removeAttribute('aria-invalid');
  alternate.textContent=/[ap]/i.test(entry.value)?clock24:clock12;
  hands.hour.setAttribute('transform','rotate('+(hour%12*30+minute/2)+')');
  hands.minute.setAttribute('transform','rotate('+minute*6+')');
  hands.hour.setAttribute('aria-valuenow',hour);hands.minute.setAttribute('aria-valuenow',minute);
  hands.hour.setAttribute('aria-valuetext',clock24);hands.minute.setAttribute('aria-valuetext',minute+' dəqiqə');
  words.textContent=timeReading(minutes);digits.textContent=timeReading(minutes,true);
 }
 function option(value,label){
  const item=document.createElement('option');item.value=value;item.textContent=label;return item;
 }
 function monthLength(yearMonth){
  const last=new Date(yearMonth+'-01T00:00:00Z');last.setUTCMonth(last.getUTCMonth()+1,0);
  return last.getUTCDate();
 }
 function renderDate() {
  const reading=dateReading(day);
  const [year,month,number]=day.split('-'),limit=monthLength(day.slice(0,7));
  if(!monthInput.childElementCount)months.forEach((name,i)=>monthInput.append(option(pad(i+1),name)));
  if(dayInput.childElementCount!==limit)
   dayInput.replaceChildren(...Array.from({length:limit},(_,i)=>option(pad(i+1),i+1)));
  dayInput.value=number;monthInput.value=month;
  if(yearInput.value!==year)yearInput.value=year;
  dayWords.textContent=reading.words;dayDigits.textContent=reading.digits;
  dayDigits.setAttribute('datetime',day);weekday.textContent=reading.weekday;
 }
 function clearTimer(){root.clearTimeout(timer);timer=null;}
 function pause(){following=false;clearTimer();}
 function showNow() {
  clearTimer();following=true;
  const now=new Date();
  day=root.SozStudyModel.dayKey(now);minutes=parseTime(bakuClock.format(now));
  renderDate();renderTime();
  timer=root.setTimeout(showNow,60000-now.getTime()%60000);
 }
 function advance(amount) {
  pause();
  const total=minutes+amount,days=Math.floor(total/1440);
  minutes=(total%1440+1440)%1440;
  if(days){
   const date=new Date(day+'T00:00:00Z');date.setUTCDate(date.getUTCDate()+days);
   const year=date.getUTCFullYear();
   if(year<1){day='0001-01-01';minutes=0;}
   else if(year>9999){day='9999-12-31';minutes=1439;}
   else day=date.toISOString().slice(0,10);
   renderDate();
  }
  renderTime();
 }
 function validateTime() {
  if(parseTime(entry.value)!==null){renderTime();return;}
  error.hidden=false;entry.setAttribute('aria-invalid','true');
 }
 entry.addEventListener('input',()=>{
  pause();
  const parsed=parseTime(entry.value);
  if(parsed===null){error.hidden=true;entry.removeAttribute('aria-invalid');return;}
  minutes=parsed;renderTime(true);
 });
 entry.addEventListener('blur',validateTime);
 entry.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();validateTime();}});
 function changeDate(year) {
  const yearMonth=year+'-'+monthInput.value;
  const number=Math.min(Number(dayInput.value),monthLength(yearMonth));
  pause();day=yearMonth+'-'+pad(number);renderDate();
 }
 for(const field of [dayInput,monthInput])field.addEventListener('change',()=>changeDate(day.slice(0,4)));
 yearInput.addEventListener('input',()=>{
  pause();
  if(/^\d{4}$/.test(yearInput.value)&&Number(yearInput.value)>0)changeDate(yearInput.value);
 });
 function finishYear(){
  if(/^\d{1,4}$/.test(yearInput.value)&&Number(yearInput.value)>0){
   const year=yearInput.value.padStart(4,'0');
   if(year!==day.slice(0,4))changeDate(year);
  }
  yearInput.value=day.slice(0,4);
 }
 yearInput.addEventListener('blur',finishYear);
 yearInput.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();finishYear();}});
 get('timeNow').addEventListener('click',showNow);

 function position(event) {
  const rect=dial.getBoundingClientRect(),scale=256/Math.min(rect.width,rect.height);
  const x=(event.clientX-rect.left-rect.width/2)*scale,y=(event.clientY-rect.top-rect.height/2)*scale;
  return {x,y,radius:Math.hypot(x,y),angle:(Math.atan2(x,-y)*180/Math.PI+360)%360};
 }
 function distanceToHand(point,degrees,length) {
  const x=Math.sin(radians(degrees)),y=-Math.cos(radians(degrees));
  const along=Math.max(0,Math.min(length,point.x*x+point.y*y));
  return Math.hypot(point.x-along*x,point.y-along*y);
 }
 function beginTurn(event) {
  if(gesture||event.button!==0)return;
  const point=position(event);
  if(point.radius<15||point.radius>126)return;
  const hour=Math.floor(minutes/60),minute=minutes%60;
  const onHour=distanceToHand(point,hour%12*30+minute/2,59)<16;
  const onMinute=distanceToHand(point,minute*6,82)<16;
  // At an overlap the short hand is reachable near its tip and the long hand further out.
  const unit=onHour&&onMinute?(point.radius<=65?'hour':'minute'):onHour?'hour':onMinute?'minute':point.radius<102?'hour':'minute';
  event.preventDefault();pause();hands[unit].focus?.({preventScroll:true});
  if(!onHour&&!onMinute){
   // Tapping a numeral sets the hour in this half-day. The outer ticks set minutes within this hour.
   minutes=unit==='hour'?(Math.floor(hour/12)*12+Math.round(point.angle/30)%12)*60+minute:hour*60+Math.round(point.angle/6)%60;
  }
  renderTime();
  gesture={id:event.pointerId,unit,angle:point.angle,rotation:0,steps:0};
  dial.setPointerCapture(event.pointerId);
 }
 function turn(event) {
  if(!gesture||event.pointerId!==gesture.id)return;
  const point=position(event);
  if(point.radius<12)return;
  // Unwrap the angle so repeated revolutions carry through noon, midnight and date changes.
  gesture.rotation+=(point.angle-gesture.angle+540)%360-180;
  gesture.angle=point.angle;
  const hours=gesture.unit==='hour',steps=Math.round(gesture.rotation/(hours?30:6));
  if(steps!==gesture.steps){advance((steps-gesture.steps)*(hours?60:1));gesture.steps=steps;}
 }
 function release() {
  if(!gesture)return;
  const id=gesture.id;gesture=null;
  if(dial.hasPointerCapture(id))dial.releasePointerCapture(id);
 }
 dial.addEventListener('pointerdown',beginTurn);
 dial.addEventListener('pointermove',turn);
 dial.addEventListener('pointerup',event=>{if(gesture?.id===event.pointerId){turn(event);release();}});
 for(const name of ['pointercancel','lostpointercapture'])dial.addEventListener(name,event=>{if(gesture?.id===event.pointerId)release();});
 for(const [unit,hand] of Object.entries(hands)){
  hand.addEventListener('keydown',event=>{
   const hours=unit==='hour',step=hours?60:1,position=hours?Math.floor(minutes/60):minutes%60;
   const changes={ArrowUp:step,ArrowRight:step,ArrowDown:-step,ArrowLeft:-step,
    PageUp:hours?6*60:5,PageDown:hours?-6*60:-5,Home:-position*step,End:((hours?23:59)-position)*step};
   if(!Object.hasOwn(changes,event.key))return;
   event.preventDefault();advance(changes[event.key]);
  });
 }
 return {
  open(){const marks=get('timeMarks');if(!marks.childElementCount)markDial(marks);if(following)showNow();else{renderTime();renderDate();}},
  close(){clearTimer();release();}
 };
}
root.SozStudyTime={mount};
})(typeof window!=='undefined'?window:globalThis);
