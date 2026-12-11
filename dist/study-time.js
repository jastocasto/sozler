(function(root) {
'use strict';
const {parseTime,timeReading,dateReading,months,weekdays}=root.SozTimeLanguage;
const pad=n=>String(n).padStart(2,'0');
const padYear=n=>String(n).padStart(4,'0');
const radians=degrees=>degrees*Math.PI/180;
const minDate='0001-01-01',maxDate='9999-12-31';
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));

function monthLength(yearMonth){
 const last=new Date(yearMonth+'-01T00:00:00Z');
 last.setUTCMonth(last.getUTCMonth()+1,0);
 return last.getUTCDate();
}
function shiftDate(iso,unit,amount,preferredDay){
 const [year,month]=iso.split('-').map(Number);
 if(unit==='day'){
  const date=new Date(iso+'T00:00:00Z');date.setUTCDate(date.getUTCDate()+amount);
  const nextYear=date.getUTCFullYear();
  return nextYear<1?minDate:nextYear>9999?maxDate:date.toISOString().slice(0,10);
 }
 const serial=unit==='month'?clamp((year-1)*12+month-1+amount,0,9999*12-1):null;
 const nextYear=serial===null?clamp(year+amount,1,9999):Math.floor(serial/12)+1;
 const nextMonth=serial===null?month:serial%12+1;
 const yearMonth=padYear(nextYear)+'-'+pad(nextMonth);
 return yearMonth+'-'+pad(Math.min(preferredDay,monthLength(yearMonth)));
}

function dateWheel(wheel,jump,change,pause,tick) {
 const track=document.createElement('div');track.className='time-wheel-track';track.setAttribute('aria-hidden','true');
 const slots=Array.from({length:5},()=>{
  const value=document.createElement('span');value.className='time-wheel-value';track.append(value);return value;
 });
 wheel.append(track);
 let gesture=null,frame=0,wheelEnd=0,offset=0,current=0,max=0;
 const rowHeight=()=>wheel.getBoundingClientRect().height/3;
 function paint(row){
  const phase=offset&&row?offset/row:0;
  // Project the five printed values around a drum. A value gains size and ink
  // continuously as the finger moves it through the centre of the window.
  slots.forEach((slot,i)=>{
   const angle=clamp((i-2-phase)*Math.PI/4,-Math.PI/2,Math.PI/2);
   const face=Math.cos(angle),position=Math.sin(angle)*Math.SQRT2;
   slot.style.transform='translateY(calc(-50% + var(--time-wheel-row) * '+position+')) scale('+
    (.74+.26*face)+','+face+')';
   slot.style.opacity=String(face**4);
  });
 }
 const reset=()=>{
  root.cancelAnimationFrame(frame);root.clearTimeout(wheelEnd);
  frame=0;wheelEnd=0;offset=0;paint();
 };
 function nudge(amount){
  if(!amount)return false;
  if(!change(amount))return false;
  tick();return true;
 }
 function move(pixels){
  const row=rowHeight();
  if(!row)return false;
  offset+=pixels;
  const steps=Math.round(offset/row);
  if(steps){
   if(!nudge(steps)){offset=0;paint();return false;}
   offset-=steps*row;
  }
  paint(row);return true;
 }
 function snap(){
  if(!offset||root.matchMedia('(prefers-reduced-motion: reduce)').matches){reset();return;}
  const from=offset,row=rowHeight(),start=root.performance.now();
  function settle(now){
   const t=clamp((now-start)/120,0,1),ease=t*t*t*(10+t*(6*t-15));
   offset=from*(1-ease);paint(row);
   if(t<1)frame=root.requestAnimationFrame(settle);else reset();
  }
  frame=root.requestAnimationFrame(settle);
 }
 function drop(){
  if(!gesture)return;
  const id=gesture.id;gesture=null;
  if(wheel.hasPointerCapture(id))wheel.releasePointerCapture(id);
 }
 wheel.addEventListener('pointerdown',event=>{
  if(gesture||event.button!==0)return;
  event.preventDefault();reset();pause();wheel.focus({preventScroll:true});
  gesture={id:event.pointerId,start:event.clientY,y:event.clientY,time:event.timeStamp,speed:0,dragged:false};
  wheel.setPointerCapture(event.pointerId);
 });
 wheel.addEventListener('pointermove',event=>{
  if(gesture?.id!==event.pointerId)return;
  if(!gesture.dragged&&Math.abs(event.clientY-gesture.start)<4)return;
  const distance=gesture.y-event.clientY;
  gesture.speed=clamp(distance/Math.max(10,event.timeStamp-gesture.time),-2.2,2.2);
  gesture.y=event.clientY;gesture.time=event.timeStamp;gesture.dragged=true;
  move(distance);
 });
 wheel.addEventListener('pointerup',event=>{
  if(gesture?.id!==event.pointerId)return;
  const {dragged,time,speed}=gesture;drop();
  if(!dragged){
   const rect=wheel.getBoundingClientRect(),slot=Math.floor((event.clientY-rect.top)/rowHeight());
   nudge(clamp(slot-1,-1,1));
  }
  if(!dragged||event.pointerType==='mouse'||event.timeStamp-time>75||
   Math.abs(speed)<.35||root.matchMedia('(prefers-reduced-motion: reduce)').matches){snap();return;}
  let velocity=speed,last=event.timeStamp;
  function glide(now){
   const elapsed=clamp(now-last,1,32);last=now;velocity*=Math.exp(-elapsed/108);
   if(Math.abs(velocity)>.07&&move(velocity*elapsed))frame=root.requestAnimationFrame(glide);
   else snap();
  }
  frame=root.requestAnimationFrame(glide);
 });
 for(const type of ['pointercancel','lostpointercapture'])wheel.addEventListener(type,event=>{
  if(gesture?.id===event.pointerId){drop();reset();}
 });
 wheel.addEventListener('wheel',event=>{
  if(!event.deltaY||event.ctrlKey)return;
  event.preventDefault();if(gesture)return;
  if(frame)reset();
  pause();
  const pixels=event.deltaMode||Math.abs(event.deltaY)>=60?Math.sign(event.deltaY)*rowHeight():event.deltaY;
  move(pixels);root.clearTimeout(wheelEnd);wheelEnd=root.setTimeout(snap,130);
 },{passive:false});
 wheel.addEventListener('keydown',event=>{
  const steps={ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1,PageUp:jump,PageDown:-jump,Home:1-current,End:max-current};
  if(!Object.hasOwn(steps,event.key))return;
  event.preventDefault();reset();pause();nudge(steps[event.key]);
 });
 paint();
 return {
  render(value,limit,labels){
   current=value;max=limit;
   wheel.setAttribute('aria-valuemin','1');wheel.setAttribute('aria-valuemax',max);
   wheel.setAttribute('aria-valuenow',current);wheel.setAttribute('aria-valuetext',labels[2]);
   slots.forEach((slot,i)=>{if(slot.textContent!==labels[i])slot.textContent=labels[i];});
  },
  stop(){drop();reset();}
 };
}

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
 const entry=get('timeEntry'),time12Hour=get('time12Hour'),error=get('timeError');
 const dial=get('timeDial'),hands={hour:get('timeHour'),minute:get('timeMinute')};
 const words=get('timeWords'),digits=get('timeDigits'),dayWords=get('timeDateWords'),dayDigits=get('timeDateDigits'),weekday=get('timeWeekday');
 let day='',preferredDay=1,minutes=0,following=true,timer=null,gesture=null,lastTick=-Infinity;
 const dateWheels=Object.fromEntries([['day','timeDay',7],['month','timeMonth',3],['year','timeYear',10]].map(([unit,id,jump])=>
  [unit,dateWheel(get(id),jump,amount=>changeDate(unit,amount),()=>pauseFor(unit),tick)]));
 const weekLabels=reference(get('timeWeekdays'),[...weekdays.slice(1),weekdays[0]+' günü']);
 const seasonLabels=reference(get('timeSeasons'),['yaz','yay','payız','qış']);
 for(const [i,first] of [2,5,8,11].entries())seasonLabels[i].title=months[first]+' – '+months[(first+2)%12];
 const lines=[words,digits,dayWords];
 const observer=new root.ResizeObserver(()=>lines.forEach(fit));

 function fit(line){
  const text=line.firstElementChild,width=line.clientWidth;
  if(!width)return;
  text.style.fontSize='';
  const natural=text.getBoundingClientRect().width;
  if(natural>width){
   const base=parseFloat(root.getComputedStyle(text).fontSize);
   text.style.fontSize=base*(width-1)/natural+'px';
  }
 }
 function showReading(line,value){line.firstElementChild.textContent=value;fit(line);}
 function tick(){
  const now=root.performance.now();
  if(now-lastTick<32)return;
  lastTick=now;root.navigator?.vibrate?.(8);
 }
 function reference(list,labels){
  return labels.map(label=>{
   const item=document.createElement('li');item.textContent=label;list.append(item);return item;
  });
 }
 function highlight(items,active){
  items.forEach((item,i)=>{if(i===active)item.setAttribute('aria-current','true');else item.removeAttribute('aria-current');});
 }
 function renderTime(keepInput=false) {
  const hour=Math.floor(minutes/60),minute=minutes%60,clock24=pad(hour)+':'+pad(minute);
  const clock12=(hour%12||12)+':'+pad(minute)+(hour<12?' AM':' PM');
  if(!keepInput&&entry.value!==clock24)entry.value=clock24;
  error.hidden=true;entry.removeAttribute('aria-invalid');
  time12Hour.textContent=clock12;
  time12Hour.setAttribute('datetime',clock24);
  hands.hour.setAttribute('transform','rotate('+(hour%12*30+minute/2)+')');
  hands.minute.setAttribute('transform','rotate('+minute*6+')');
  hands.hour.setAttribute('aria-valuenow',hour);hands.minute.setAttribute('aria-valuenow',minute);
  hands.hour.setAttribute('aria-valuetext',clock24);hands.minute.setAttribute('aria-valuetext',minute+' dəqiqə');
  showReading(words,timeReading(minutes));showReading(digits,timeReading(minutes,true));
 }
 function renderDate() {
  const reading=dateReading(day);
  const [year,month,number]=day.split('-').map(Number);
  for(const [unit,index,limit,value] of [
   ['day',2,monthLength(day.slice(0,7)),number],['month',1,12,month],['year',0,9999,year]
  ]){
   const labels=[];
   for(const offset of [-2,-1,0,1,2]){
    const date=offset?shiftDate(day,unit,offset,preferredDay):day;
    const field=date.split('-')[index];
    labels.push(offset&&date===day?'':unit==='month'?months[Number(field)-1]:unit==='day'?String(Number(field)):field);
   }
   dateWheels[unit].render(value,limit,labels);
  }
  showReading(dayWords,reading.words);dayDigits.textContent=reading.digits;
  dayDigits.setAttribute('datetime',day);weekday.textContent=reading.weekday;
  highlight(weekLabels,(weekdays.indexOf(reading.weekday)+6)%7);
  highlight(seasonLabels,Math.floor(((month+9)%12)/3));
 }
 function clearTimer(){root.clearTimeout(timer);timer=null;}
 function pause(){following=false;clearTimer();}
 function pauseFor(unit){
  pause();
  for(const [name,wheel] of Object.entries(dateWheels))if(name!==unit)wheel.stop();
 }
 function showNow() {
  clearTimer();
  const now=new Date();
  day=root.SozStudyModel.dayKey(now);preferredDay=Number(day.slice(8));minutes=parseTime(bakuClock.format(now));
  renderDate();renderTime();
  timer=root.setTimeout(showNow,60000-now.getTime()%60000);
 }
 function advance(amount) {
  pause();
  const total=minutes+amount,days=Math.floor(total/1440);
  minutes=(total%1440+1440)%1440;
  if(days){
   const next=shiftDate(day,'day',days,preferredDay);
   if(next===day)minutes=days<0?0:1439;
   day=next;preferredDay=Number(day.slice(8));
   renderDate();
  }
  renderTime();
 }
 function validateTime() {
  if(parseTime(entry.value)!==null){renderTime();return;}
  error.hidden=false;entry.setAttribute('aria-invalid','true');
 }
 entry.addEventListener('input',()=>{
  pauseFor();
  const parsed=parseTime(entry.value);
  if(parsed===null){error.hidden=true;entry.removeAttribute('aria-invalid');return;}
  minutes=parsed;renderTime(true);
 });
 entry.addEventListener('blur',validateTime);
 entry.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();validateTime();}});
 function changeDate(unit,amount) {
  pause();
  const next=shiftDate(day,unit,amount,preferredDay);
  if(next===day)return false;
  day=next;
  if(unit==='day')preferredDay=Number(day.slice(8));
  renderDate();return true;
 }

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
  event.preventDefault();pauseFor();hands[unit].focus?.({preventScroll:true});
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
   event.preventDefault();pauseFor();advance(changes[event.key]);
  });
 }
 return {
  open(){
   const marks=get('timeMarks');if(!marks.childElementCount)markDial(marks);
   observer.observe(host);
   if(following)showNow();else{renderTime();renderDate();}
  },
  close(){clearTimer();release();observer.disconnect?.();Object.values(dateWheels).forEach(wheel=>wheel.stop());}
 };
}
root.SozStudyTime={mount};
})(typeof window!=='undefined'?window:globalThis);
