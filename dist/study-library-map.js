(function(root){
'use strict';

const other={id:'other',label:'Digər sözlər',color:'#9aa9b5'};
const phrases={id:'phrases',label:'İfadələr',color:'#b696d0'};
const names={id:'personal-names',label:'Şəxs adları',color:'#ac92c5'};
const turn=Math.PI*(3-Math.sqrt(5));

function layout(records,model,getWord,data){
 const members=new Set(records.map(({key})=>key));
 const regions=new Map();
 const regionFor=cluster=>data.regions[data.clusters[cluster]?.region];
 for(const [word,,,,cluster] of data.points)if(members.has(word))regions.set(word,regionFor(cluster));
 const spelling=data.spelling,orthography=model.orthographyNodes;
 if(spelling?.count===orthography.length){
  for(let i=0;i<orthography.length;i++){
   const word=orthography[i].w;
   if(members.has(word))regions.set(word,regionFor(spelling.alphabet.indexOf(spelling.codes[i])));
  }
 }
 const groups=new Map(),points=new Map();
 for(const {key} of records){
  const node=getWord(key)||{w:key};
  const region=node.nameOnly?names:node.phraseEntry?phrases:regions.get(key)||other;
  if(!groups.has(region.id))groups.set(region.id,{...region,points:[]});
  const group=groups.get(region.id),i=group.points.length;
  const distance=16*Math.sqrt(i),angle=i*turn;
  const point={node,group,x:Math.cos(angle)*distance,y:Math.sin(angle)*distance};
  points.set(key,point);group.points.push(point);
 }
 // Pack the occupied atlas regions around the largest one, preserving space
 // between clusters when a single subject dominates the library.
 const ordered=[...groups.values()].sort((a,b)=>b.points.length-a.points.length),placed=[];
 for(const group of ordered){
  group.radius=Math.max(30,16*Math.sqrt(group.points.length)+12);
  let x=0,y=0,cost=Infinity;
  for(const around of placed){
   const radius=around.radius+group.radius+52;
   for(let i=0;i<16;i++){
    const angle=i*Math.PI/8,cx=around.x+Math.cos(angle)*radius,cy=around.y+Math.sin(angle)*radius;
    const score=cx*cx+cy*cy*.86;
    if(score>=cost||placed.some(p=>Math.hypot(p.x-cx,p.y-cy)<p.radius+group.radius+51))continue;
    x=cx;y=cy;cost=score;
   }
  }
  group.x=x;group.y=y;placed.push(group);
  for(const point of group.points){point.x+=x;point.y+=y;}
 }
 const edges=[],seen=new Set();
 for(const point of points.values()){
  for(const {node,edge} of model.related(point.node)){
   if(!points.has(node.w)||seen.has(edge.id))continue;
   seen.add(edge.id);edges.push({a:point,b:points.get(node.w),type:edge.type});
  }
 }
 return {points,groups:ordered,edges};
}

function mount({document,model,records,getWord,onDetails}){
 const atlas=layout(records,model,getWord,root.WORD_GALAXY_DATA);
 const element=document.createElement('section');
 element.className='study-library-map';element.setAttribute('aria-label','Personal Kainat');
 const sky=document.createElement('div');sky.className='study-library-sky';
 const canvas=document.createElement('canvas');canvas.tabIndex=0;
 canvas.setAttribute('aria-label','Word map. Arrow keys pan, plus and minus zoom, Home fits, brackets select a word, and Enter opens details.');
 const ctx=canvas.getContext('2d');
 const fitButton=document.createElement('button');
 fitButton.type='button';fitButton.className='study-library-fit';fitButton.textContent='Fit';
 fitButton.setAttribute('aria-label','Fit all matching words');
 const tray=document.createElement('div');tray.className='study-library-map-tray';tray.hidden=true;
 const selection=document.createElement('div');selection.className='study-library-map-selection';
 selection.setAttribute('aria-live','polite');
 const name=document.createElement('strong');name.lang='az';
 const meaning=document.createElement('span');selection.append(name,meaning);
 const details=document.createElement('button');
 details.type='button';details.className='study-text-link';details.textContent='Details';
 const clear=document.createElement('button');
 clear.type='button';clear.className='study-library-close';clear.textContent='×';
 clear.setAttribute('aria-label','Clear word selection');
 tray.append(selection,details,clear);
 sky.append(canvas,fitButton);element.append(sky,tray);
 const styles=getComputedStyle(document.documentElement);
 const colors=['hec','az','babat','rahat','tam'].map(level=>styles.getPropertyValue('--mastery-'+level).trim());
 const bounds={width:0,height:0},camera={x:0,y:0,k:1};
 let hits=[],groups=[],edges=[],ratings=new Map(),selected=null,frame=0,fitScale=1,disposed=false;
 const pointers=new Map();let dragged=false;

 function draw(){
  if(!ctx||!bounds.width||!bounds.height)return;
  const {width,height}=bounds,k=camera.k;
  const px=x=>camera.x+x*k,py=y=>camera.y+y*k;
  const ratio=canvas.width/width;
  ctx.setTransform(ratio,0,0,ratio,0,0);
  ctx.clearRect(0,0,width,height);
  for(const group of groups){
   const r=group.radius*k;
   if(r<6)continue;
   ctx.beginPath();ctx.arc(px(group.x),py(group.y),r,0,Math.PI*2);
   ctx.fillStyle=group.color+'0f';ctx.fill();
   ctx.strokeStyle=group.color+'3d';ctx.lineWidth=1;ctx.stroke();
   if(r>=28){
    ctx.beginPath();ctx.arc(px(group.x),py(group.y),r+5,0,Math.PI*2);
    ctx.strokeStyle=group.color+'1c';ctx.stroke();
   }
  }
  ctx.beginPath();
  for(const {a,b} of edges){ctx.moveTo(px(a.x),py(a.y));ctx.lineTo(px(b.x),py(b.y));}
  ctx.lineWidth=1;ctx.strokeStyle='#b2c3dd30';ctx.stroke();
  if(selected)for(const {a,b,type} of edges){
   if(a!==selected&&b!==selected)continue;
   ctx.beginPath();ctx.moveTo(px(a.x),py(a.y));ctx.lineTo(px(b.x),py(b.y));
   ctx.lineWidth=1.8;ctx.strokeStyle=root.WordWeb.types[type]?.color||'#d1dae9';ctx.stroke();
  }
  const radius=Math.max(2.6,Math.min(8,k*4.5));
  const onscreen=[];
  for(const point of hits){
   const x=px(point.x),y=py(point.y);
   if(x<-10||x>width+10||y<-10||y>height+10)continue;
   onscreen.push({point,x,y});
   ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);
   ctx.fillStyle=colors[ratings.get(point.node.w)]||'#b3bfca';ctx.fill();
   if(point===selected){
    ctx.beginPath();ctx.arc(x,y,radius+4,0,Math.PI*2);
    ctx.lineWidth=1.5;ctx.strokeStyle='#f6efda';ctx.stroke();
   }
  }
  const occupied=[{x:width-60,y:4,w:56,h:44}];
  if(selected)occupied.push({x:0,y:height-62,w:width,h:62});
  function label(value,x,y,color,font){
   ctx.font=font;
   const w=ctx.measureText(value).width+8,h=18;
   const box={x:x-w/2,y:y-h,w,h};
   if(box.x<3||box.y<3||box.x+w>width-3||box.y+h>height-3||
    occupied.some(b=>box.x<b.x+b.w&&box.x+w>b.x&&box.y<b.y+b.h&&box.y+h>b.y))return;
   occupied.push(box);
   ctx.shadowBlur=5;ctx.shadowColor='#111721';
   ctx.fillStyle=color;ctx.textAlign='center';ctx.fillText(value,x,y-4);
   ctx.shadowBlur=0;
  }
  if(selected)label(selected.node.w,px(selected.x),py(selected.y)-radius-6,'#fff3d4','600 14px Georgia, serif');
  for(const group of groups){
   if(group.radius*k>=20)label(group.label,px(group.x),py(group.y-group.radius)-3,'#c8d4e4','500 12px system-ui');
  }
  if(k<.9&&hits.length>12){
   const labelled=new Set();
   for(const {point,x,y} of onscreen){
    if(labelled.has(point.group))continue;
    labelled.add(point.group);
    if(point!==selected)label(point.node.w,x,y-radius-2,'#efede2','13px Georgia, serif');
   }
  }else if(onscreen.length<220){
   for(const {point,x,y} of onscreen){
    if(point===selected)continue;
    label(point.node.w,x,y-radius-2,'#efede2','13px Georgia, serif');
   }
  }
 }
 function schedule(){
  if(!frame&&!disposed)frame=root.requestAnimationFrame(()=>{frame=0;draw();});
 }
 function fit(){
  if(!hits.length||!bounds.width||!bounds.height)return;
  const {width,height}=bounds;
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
  for(const point of hits){
   const pad=groups.length&&hits.length>1?18:0;
   left=Math.min(left,point.x-pad);right=Math.max(right,point.x+pad);
   top=Math.min(top,point.y-pad);bottom=Math.max(bottom,point.y+pad);
  }
  fitScale=Math.max(.025,Math.min(2.6,(width-62)/Math.max(1,right-left),(height-115)/Math.max(1,bottom-top)));
  camera.k=fitScale;camera.x=width/2-(left+right)*fitScale/2;camera.y=(height-44)/2-(top+bottom)*fitScale/2;
  schedule();
 }
 function resize(){
  const width=canvas.clientWidth,height=canvas.clientHeight;
  if(!width||!height||width===bounds.width&&height===bounds.height)return;
  bounds.width=width;bounds.height=height;
  const ratio=Math.min(2,root.devicePixelRatio||1);
  canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
  fit();
 }
 function select(point){
  selected=point;tray.hidden=!point;
  if(point){
   const n=point.node;
   const refresh=()=>{
    if(point!==selected)return;
    const rating=root.SozStudyLibrary.levels[ratings.get(n.w)];
    name.textContent=n.w;
    meaning.textContent=[n.en||n.az,rating].filter(Boolean).join(' · ');
   };
   refresh();
   if(n.id!=null&&!n.en&&!model.primaryReady(n))Promise.resolve(model.ensurePrimary(n)).then(refresh,()=>{});
  }
  schedule();
 }
 function update(entries,query){
  const next=entries.map(record=>atlas.points.get(record.key));
  const changed=hits.length!==next.length||hits.some((point,i)=>point!==next[i]);
  hits=next;ratings=new Map(entries.map(({key,rating})=>[key,rating]));
  if(changed){
   groups=[...new Set(hits.map(point=>point.group))];
   const included=new Set(hits);
   edges=atlas.edges.filter(({a,b})=>included.has(a)&&included.has(b));
   if(!included.has(selected))select(null);
  }
  // Keep a single search result easy to read, without changing the full layout.
  select(query&&hits.length===1?hits[0]:selected);
  resize();
  if(changed)fit();else schedule();
 }
 function scale(factor,from,to=from){
  const k=Math.max(fitScale*.62,Math.min(Math.max(7,fitScale),camera.k*factor));
  const s=k/camera.k;
  camera.x=to.x-(from.x-camera.x)*s;camera.y=to.y-(from.y-camera.y)*s;camera.k=k;
  schedule();
 }
 function position(event){
  const rect=canvas.getBoundingClientRect();
  return {x:event.clientX-rect.left,y:event.clientY-rect.top};
 }
 function pick({x,y}){
  let nearest=null,best=19;
  for(const point of hits){
   const distance=Math.hypot(x-camera.x-point.x*camera.k,y-camera.y-point.y*camera.k);
   if(distance<best){nearest=point;best=distance;}
  }
  select(nearest);
 }
 const midpoint=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 canvas.addEventListener('pointerdown',event=>{
  if(event.button!==0||pointers.size>=2)return;
  if(!pointers.size)dragged=false;
  pointers.set(event.pointerId,position(event));canvas.setPointerCapture(event.pointerId);
 });
 canvas.addEventListener('pointermove',event=>{
  const prev=pointers.get(event.pointerId);
  if(!prev)return;
  const next=position(event);
  if(pointers.size===2){
   const other=[...pointers.entries()].find(([id])=>id!==event.pointerId)[1];
   scale(distance(next,other)/Math.max(1,distance(prev,other)),midpoint(prev,other),midpoint(next,other));
  }else{
   if(!dragged&&distance(prev,next)<5)return;
   camera.x+=next.x-prev.x;camera.y+=next.y-prev.y;schedule();
  }
  dragged=true;pointers.set(event.pointerId,next);
 });
 function end(event){
  if(!pointers.has(event.pointerId))return;
  if(event.type==='pointerup'&&!dragged&&pointers.size===1)pick(position(event));
  if(pointers.size===2)dragged=true;
  pointers.delete(event.pointerId);
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,end);
 canvas.addEventListener('wheel',event=>{
  event.preventDefault();scale(Math.exp(-event.deltaY*.002),position(event));
 },{passive:false});
 canvas.addEventListener('keydown',event=>{
  const center={x:bounds.width/2,y:bounds.height/2};
  switch(event.key){
   case 'ArrowLeft':camera.x+=40;break;
   case 'ArrowRight':camera.x-=40;break;
   case 'ArrowUp':camera.y+=40;break;
   case 'ArrowDown':camera.y-=40;break;
   case '+':case '=':scale(1.25,center);break;
   case '-':scale(.8,center);break;
   case 'Home':fit();break;
   case 'Escape':select(null);break;
   case 'Enter':if(selected)onDetails(selected.node,canvas);break;
   case '[':case ']':{
    if(!hits.length)break;
    const i=hits.indexOf(selected),step=event.key==='['?-1:1;
    select(hits[i<0?0:(i+step+hits.length)%hits.length]);
    camera.x=center.x-selected.x*camera.k;camera.y=center.y-selected.y*camera.k;
    break;
   }
   default:return;
  }
  event.preventDefault();schedule();
 });
 fitButton.addEventListener('click',fit);
 details.addEventListener('click',()=>{if(selected)onDetails(selected.node,details);});
 clear.addEventListener('click',()=>{select(null);canvas.focus();});
 const observer=new root.ResizeObserver(resize);
 observer.observe(canvas);
 return {element,update,dispose(){
  disposed=true;observer.disconnect?.();root.cancelAnimationFrame(frame);
 }};
}

root.SozLibraryMap={mount};
})(typeof window!=='undefined'?window:globalThis);
