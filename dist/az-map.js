/* Azərbaycan xəritəsi: tap a town, river, lake, mountain or region to read what its name means, its history and population.
   Data: az-map-data.js (built by scripts/build_az_map.py). Pan with one finger, pinch or use the buttons to zoom. */
(function(root){
'use strict';
const NS='http://www.w3.org/2000/svg';
const KINDS={capital:'Paytaxt',city:'Şəhər',town:'Rayon mərkəzi',village:'Kənd, qəsəbə',river:'Çay',reservoir:'Su anbarı',lake:'Göl',mountain:'Dağ',region:'Bölgə',sea:'Dəniz',island:'Ada'};
const FILTERS=[['all','Hamısı'],['city','Şəhərlər'],['water','Çaylar və göllər'],['mountain','Dağlar'],['region','Bölgələr']];
const GROUP={capital:'city',city:'city',town:'city',village:'city',river:'water',reservoir:'water',lake:'water',sea:'water',mountain:'mountain',region:'region',island:'region'};
const MIN_ZOOM={capital:0,city:0,sea:0,region:0,town:0,river:0,mountain:1.25,reservoir:1.25,lake:1.6,island:1.8,village:2.4};
const RANK={capital:0,city:1,sea:2,river:3,town:4,region:5,mountain:6,reservoir:7,lake:8,island:9,village:10};
const CONFIDENCE={1:['Mənası aydındır','The meaning is generally agreed'],2:['Ehtimal olunan izah','A likely explanation'],3:['Mənşəyi dəqiq deyil','The origin is uncertain']};
const SCOPE={city:'şəhər, DSK 2024',district:'rayon, 2019 siyahıyaalma',est:'rayon, 2019 təxmini',reg:'rayon, qeydiyyatda olan köçkün əhali, 2019'};
const NEIGHBOURS=[['Rusiya',47.35,41.9],['Gürcüstan',45.55,41.72],['Ermənistan',45.35,39.85],['İran',47.6,38.45]];
const MAX_ZOOM=9;
const fold=s=>s.toLocaleLowerCase('az').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ə/g,'e').replace(/ı/g,'i');
const number=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'\u202f');

function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
function svg(tag,attrs){const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);return e;}
function button(text,cls,action,label){const b=el('button',cls,text);b.type='button';if(label)b.setAttribute('aria-label',label);b.addEventListener('click',action);return b;}

// Keep the existing name-only links working. A town and a lake can have
// the same name, so disambiguate links from Kainat when needed.
function find(text){
 const key=text.toLocaleLowerCase('az');
 const choices=(root.SozAzMapData?.places||[]).filter(p=>p.n.toLocaleLowerCase('az')===key||fold(p.n)===key);
 return choices.map(({n,k})=>({name:n,kind:KINDS[k],key:choices.length>1?n+'~'+k:n}));
}

function mount({host,openWord}){
 const data=root.SozAzMapData;
 if(!data){host.replaceChildren(el('p','az-map-status','Xəritə yüklənmədi. Səhifəni yeniləyin.'));return {open(){},close(){}};}
 const W=data.width,H=data.height,places=data.places;
 const proj=(lon,lat)=>[(lon-data.projection.lon0)*data.projection.kx,(data.projection.lat0-lat)*data.projection.ky];
 let filter='all',selected=-1,view={x:W/2,y:H/2,z:1},size={w:1,h:1},drawnZoom=-1;

 // Toolbar: search and filters.
 const bar=el('div','az-map-bar');
 const searchWrap=el('div','az-map-search');
 const input=el('input','g2-surface');input.type='search';input.placeholder='Ad axtar: Şəki, Kür, Şahdağ…';input.setAttribute('aria-label','Yer adı axtar');
 input.autocomplete='off';input.spellcheck=false;
 const results=el('ul','az-map-results g2-surface');results.hidden=true;
 searchWrap.append(input,results);
 const chips=el('div','az-map-filters');chips.setAttribute('role','group');chips.setAttribute('aria-label','Göstər');
 const chipButtons=FILTERS.map(([key,label])=>{const b=button(label,'az-map-chip g2-surface',()=>{filter=key;syncChips();draw(true);});b.dataset.key=key;chips.append(b);return b;});
 function syncChips(){for(const b of chipButtons)b.setAttribute('aria-pressed',String(b.dataset.key===filter));}
 bar.append(searchWrap,chips);

 // Map.
 const viewport=el('div','az-map-view');
 const map=svg('svg',{class:'az-map-svg',role:'img','aria-label':'Azərbaycan xəritəsi'});
 const back=svg('rect',{x:-2000,y:-2000,width:W+4000,height:H+4000,class:'az-water-bg'});
 const land=svg('g',{class:'az-land'});
 for(const n of data.land)land.append(svg('path',{d:n.d,class:'az-near'}));
 land.append(svg('path',{d:data.home,class:'az-home'}));
 const districts=svg('g',{class:'az-districts'});for(const d of data.districts)districts.append(svg('path',{d}));
 const lakes=svg('g',{class:'az-lakes'});for(const d of data.lakes)lakes.append(svg('path',{d}));
 const rivers=svg('g',{class:'az-rivers'}),riverHits=svg('g',{class:'az-river-hits'});
 const riverPlace=new Map();places.forEach((p,i)=>{if(p.r!==undefined)riverPlace.set(p.r,i);});
 data.rivers.forEach((d,r)=>{
  rivers.append(svg('path',{d,'data-r':r}));
  const hit=svg('path',{d});const i=riverPlace.get(r);if(i!==undefined)hit.dataset.i=i;riverHits.append(hit);
 });
 const outline=svg('path',{d:data.home,class:'az-outline'});
 const marks=svg('g',{class:'az-marks'}),labels=svg('g',{class:'az-labels'});
 map.append(back,land,districts,lakes,rivers,outline,riverHits,marks,labels);
 const zoomBox=el('div','az-map-zoom');
 zoomBox.append(button('+','az-map-zoom-btn g2-surface',()=>zoomBy(1.6),'Yaxınlaşdır'),
  button('−','az-map-zoom-btn g2-surface',()=>zoomBy(1/1.6),'Uzaqlaşdır'),
  button('i','az-map-zoom-btn az-map-info g2-surface',()=>showCredits(),'Mənbələr'));
 viewport.append(map,zoomBox);

 // Docked card.
 const card=el('section','az-map-card g2-surface');card.hidden=true;card.setAttribute('aria-live','polite');
 host.replaceChildren(bar,viewport,card);syncChips();

 function scale0(){return Math.min(size.w/W,size.h/H);}
 function pxPerUnit(){return scale0()*view.z;}
 function clamp(){
  view.z=Math.max(1,Math.min(MAX_ZOOM,view.z));
  const hw=size.w/pxPerUnit()/2,hh=size.h/pxPerUnit()/2;
  view.x=hw*2>=W?W/2:Math.max(hw,Math.min(W-hw,view.x));
  view.y=hh*2>=H?H/2:Math.max(hh,Math.min(H-hh,view.y));
 }
 function setViewBox(){
  clamp();const k=pxPerUnit(),w=size.w/k,h=size.h/k;
  map.setAttribute('viewBox',`${(view.x-w/2).toFixed(2)} ${(view.y-h/2).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}`);
 }
 function visible(p){return (filter==='all'||GROUP[p.k]===filter)&&view.z>=MIN_ZOOM[p.k]&&!(p.k==='region'&&view.z>4.5);}
 function draw(force){
  setViewBox();
  if(!force&&view.z===drawnZoom)return;
  drawnZoom=view.z;
  const k=pxPerUnit(),u=1/k;           // one screen pixel in map units
  map.style.setProperty('--u',u);
  marks.replaceChildren();labels.replaceChildren();
  rivers.classList.toggle('az-dim',filter!=='all'&&filter!=='water');
  const order=places.map((p,i)=>i).filter(i=>visible(places[i])).sort((a,b)=>RANK[places[a].k]-RANK[places[b].k]);
  const boxes=[];
  const fits=b=>!boxes.some(o=>b[0]<o[2]&&b[2]>o[0]&&b[1]<o[3]&&b[3]>o[1]);
  for(const [name,lon,lat] of NEIGHBOURS){
   const [x,y]=proj(lon,lat),fs=12*u;
   labels.append(Object.assign(svg('text',{x,y,class:'az-neighbour','font-size':fs,'text-anchor':'middle'}),{textContent:name}));
  }
  if(selected>=0&&!order.includes(selected))order.unshift(selected);
  else if(selected>=0){order.splice(order.indexOf(selected),1);order.unshift(selected);}
  for(const i of order){
   const p=places[i],g=svg('g',{class:'az-place az-'+p.k+(i===selected?' az-selected':''),'data-i':i});
   const point=p.k!=='region'&&p.k!=='sea'&&!(p.k==='river'&&p.r!==undefined);
   if(point){
    g.append(svg('circle',{cx:p.x,cy:p.y,r:22*u,class:'az-hit'}));
    if(p.k==='mountain')g.append(svg('path',{d:`M${p.x} ${p.y-5*u}L${p.x+5*u} ${p.y+4*u}L${p.x-5*u} ${p.y+4*u}Z`,class:'az-peak'}));
    else{
     const r=(p.k==='capital'?5:p.k==='city'?4:p.k==='village'?2.4:3)*u;
     g.append(svg('circle',{cx:p.x,cy:p.y,r,class:'az-dot'}));
     if(p.k==='capital')g.append(svg('circle',{cx:p.x,cy:p.y,r:1.8*u,class:'az-dot-core'}));
    }
   }
   const fs=(p.k==='capital'?14:p.k==='city'?13:p.k==='region'?11:p.k==='sea'?13:p.k==='village'?11:12)*u;
   const len=[...p.n].length*fs*(p.k==='region'||p.k==='sea'?0.68:0.58),hgt=fs*1.15;
   let label=null;
   const tryAt=(x,y,anchor)=>{
    const x0=anchor==='start'?x:anchor==='end'?x-len:x-len/2,b=[x0,y-hgt*0.8,x0+len,y+hgt*0.3];
    if(i!==selected&&!fits(b))return false;
    boxes.push(b);label=svg('text',{x,y,'text-anchor':anchor,'font-size':fs,class:'az-label'});label.textContent=p.n;return true;
   };
   if(point)tryAt(p.x+7*u,p.y+4*u,'start')||tryAt(p.x-7*u,p.y+4*u,'end')||tryAt(p.x,p.y-8*u,'middle');
   else tryAt(p.x,p.y+fs*0.35,'middle');
   if(point)boxes.push([p.x-4*u,p.y-4*u,p.x+4*u,p.y+4*u]);
   if(label){
    if(!point)g.append(svg('rect',{x:p.x-len/2-6*u,y:p.y-hgt,width:len+12*u,height:hgt*1.7,class:'az-hit'}));
    g.append(label);
   }
   if(point||label)(label?labels:marks).append(g);
  }
  rivers.querySelectorAll('.az-river-on').forEach(e=>e.classList.remove('az-river-on'));
  if(selected>=0&&places[selected].r!==undefined)rivers.querySelector(`[data-r="${places[selected].r}"]`)?.classList.add('az-river-on');
 }

 // Pan, pinch and tap.
 const pointers=new Map();let gesture=null,frame=0;
 const schedule=()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw();});};
 function local(e){const r=viewport.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];}
 function toMap([sx,sy]){const k=pxPerUnit();return [view.x+(sx-size.w/2)/k,view.y+(sy-size.h/2)/k];}
 function zoomAround(factor,screen){
  const before=toMap(screen);view.z=Math.max(1,Math.min(MAX_ZOOM,view.z*factor));
  const k=pxPerUnit();view.x=before[0]-(screen[0]-size.w/2)/k;view.y=before[1]-(screen[1]-size.h/2)/k;
 }
 function zoomBy(f){zoomAround(f,[size.w/2,size.h/2]);draw();}
 viewport.addEventListener('pointerdown',e=>{
  if(e.target.closest('button'))return;
  viewport.setPointerCapture?.(e.pointerId);
  pointers.set(e.pointerId,local(e));
  const pts=[...pointers.values()];
  if(pts.length===1)gesture={start:pts[0],last:pts[0],moved:false,target:e.target};
  else if(pts.length===2){const [a,b]=pts;gesture={pinch:Math.hypot(a[0]-b[0],a[1]-b[1]),mid:[(a[0]+b[0])/2,(a[1]+b[1])/2],moved:true};}
 });
 viewport.addEventListener('pointermove',e=>{
  if(!pointers.has(e.pointerId)||!gesture)return;
  pointers.set(e.pointerId,local(e));const pts=[...pointers.values()];
  if(pts.length===1&&gesture.last){
   const p=pts[0],k=pxPerUnit();
   if(Math.hypot(p[0]-gesture.start[0],p[1]-gesture.start[1])>8)gesture.moved=true;
   if(gesture.moved){view.x-=(p[0]-gesture.last[0])/k;view.y-=(p[1]-gesture.last[1])/k;}
   gesture.last=p;schedule();
  }else if(pts.length===2&&gesture.pinch){
   const [a,b]=pts,dist=Math.hypot(a[0]-b[0],a[1]-b[1]),mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
   const k=pxPerUnit();view.x-=(mid[0]-gesture.mid[0])/k;view.y-=(mid[1]-gesture.mid[1])/k;
   zoomAround(dist/gesture.pinch,mid);gesture.pinch=dist;gesture.mid=mid;schedule();
  }
 });
 function release(e){
  if(!pointers.has(e.pointerId))return;
  pointers.delete(e.pointerId);
  if(gesture&&!gesture.moved&&!pointers.size&&e.type==='pointerup')tap(gesture.target,local(e));
  if(!pointers.size)gesture=null;
  else{const p=[...pointers.values()][0];gesture={start:p,last:p,moved:true};}
 }
 viewport.addEventListener('pointerup',release);viewport.addEventListener('pointercancel',release);
 viewport.addEventListener('wheel',e=>{e.preventDefault();zoomAround(Math.exp(-e.deltaY*0.0022),local(e));schedule();},{passive:false});
 function tap(target,screen){
  const hit=target.closest?.('[data-i]');
  if(hit){select(Number(hit.dataset.i));return;}
  // Nearest visible place within 26 screen pixels.
  const [mx,my]=toMap(screen),k=pxPerUnit();let best=-1,dist=26;
  places.forEach((p,i)=>{if(!visible(p))return;const d=Math.hypot(p.x-mx,p.y-my)*k;if(d<dist){dist=d;best=i;}});
  if(best>=0)select(best);else closeCard();
 }

 // Card.
 function section(title,az,en){
  const s=el('div','az-card-part');s.append(el('h3','',title));if(az)s.append(el('p','az-card-az',az));
  if(en){const p=el('p','az-card-en',en);p.lang='en';s.append(p);}return s;
 }
 function select(i,focus){
  selected=i;const p=places[i];
  const head=el('div','az-card-head');
  const titles=el('div');titles.append(el('h2','',p.n),el('p','az-card-kind',KINDS[p.k]||''));
  head.append(titles,button('×','az-card-close',closeCard,'Bağla'));
  const facts=el('div','az-card-facts');
  if(p.p)facts.append(el('p','',`Əhali: ${number(p.p[0])} (${SCOPE[p.p[2]]||p.p[1]})`));
  else if(p.k==='capital'||p.k==='city'||p.k==='town')facts.append(el('p','','Əhali: rəsmi rəqəm yoxdur'));
  if(p.s)facts.append(el('p','',p.s[0]+' (təxmini)'));
  const meaning=section('Adın mənası',p.m,p.me);
  const conf=CONFIDENCE[p.c]||CONFIDENCE[3];meaning.querySelector('h3').append(el('span','az-card-sure az-sure-'+p.c,conf[0]));
  const parts=[head,facts,meaning];
  if(p.h||p.he)parts.push(section('Tarixi',p.h,p.he));
  if(p.w?.length){
   const words=el('div','az-card-words');words.append(el('h3','','Sözlər kainatında'));
   const row=el('div','az-card-chips');
   for(const w of p.w)row.append(button(w+' ↗','az-card-word g2-surface',()=>openWord(w)));
   words.append(row);parts.push(words);
  }
  if(p.a)parts.push(el('p','az-card-note','Xəritədə yeri təxminidir.'));
  card.replaceChildren(...parts);card.hidden=false;card.scrollTop=0;
  requestAnimationFrame(()=>{
   resize();
   if(focus){view.z=p.k==='region'?3:Math.max(view.z,p.k==='village'?4:3);view.x=p.x;view.y=p.y;}
   else{ // keep the chosen place in view above the card
    const [sx,sy]=[(p.x-view.x)*pxPerUnit()+size.w/2,(p.y-view.y)*pxPerUnit()+size.h/2];
    if(sx<20||sy<20||sx>size.w-20||sy>size.h-20){view.x=p.x;view.y=p.y;}
   }
   draw(true);
  });
 }
 function closeCard(){
  if(card.hidden&&selected<0)return;
  selected=-1;card.hidden=true;requestAnimationFrame(()=>{resize();draw(true);});
 }
 function showCredits(){
  selected=-1;
  const head=el('div','az-card-head');const t=el('div');t.append(el('h2','','Mənbələr'),el('p','az-card-kind','Sources and notes'));
  head.append(t,button('×','az-card-close',closeCard,'Bağla'));
  const list=el('div','az-card-part');
  for(const [az,en] of [
   ['Sərhədlər, çaylar və göllər: Natural Earth (ictimai mülkiyyət).','Borders, rivers and lakes: Natural Earth, public domain.'],
   ['Şəhər koordinatları: GeoNames, CC BY 4.0.','Town positions: GeoNames, CC BY 4.0.'],
   ['Əhali: Azərbaycan Respublikasının Dövlət Statistika Komitəsi. Ən böyük şəhərlər üçün 2024-cü il, digərləri üçün rayonun 2019-cu il siyahıyaalması.','Population: State Statistical Committee of Azerbaijan. City figures for 2024 for the largest cities, otherwise the 2019 census for the whole district.'],
   ['Kiçik çayların, göllərin, dağların və bölgələrin yeri əl ilə təxmini qoyulub. Uzunluq və sahə təxminidir.','Smaller rivers, lakes, mountains and regions are placed by hand and are approximate, as are lengths and areas.'],
   ['Adların mənası və tarixi süni intellektlə yazılıb və yoxlanmalıdır. Mənşəyi dəqiq olmayan adlar qeyd olunub.','Name meanings and history were written by AI and need checking. Uncertain origins are marked.']]){
   list.append(el('p','az-card-az',az));const e=el('p','az-card-en',en);e.lang='en';list.append(e);
  }
  card.replaceChildren(head,list);card.hidden=false;card.scrollTop=0;requestAnimationFrame(()=>{resize();draw(true);});
 }

 // Search.
 const index=places.map((p,i)=>({i,key:fold(p.n)}));
 function search(){
  const q=fold(input.value.trim());results.replaceChildren();
  if(!q){results.hidden=true;return;}
  const score=x=>x.key===q?0:x.key.startsWith(q)?1:x.key.split(/[\s-]/).some(part=>part.startsWith(q))?2:x.key.includes(q)?3:9;
  const found=index.filter(x=>score(x)<9).sort((a,b)=>score(a)-score(b)||a.key.length-b.key.length||RANK[places[a.i].k]-RANK[places[b.i].k]).slice(0,8);
  if(!found.length)results.append(el('li','az-map-none','Tapılmadı'));
  for(const {i} of found){
   const li=el('li'),p=places[i];
   const b=button('','az-map-result',()=>{input.value='';results.hidden=true;input.blur();if(filter!=='all'&&GROUP[p.k]!==filter){filter='all';syncChips();}select(i,true);});
   b.append(el('span','',p.n),el('small','',KINDS[p.k]));li.append(b);results.append(li);
  }
  results.hidden=false;
 }
 input.addEventListener('input',search);
 input.addEventListener('keydown',e=>{if(e.key==='Escape'){input.value='';search();}if(e.key==='Enter')results.querySelector('.az-map-result')?.click();});

 function resize(){
  const r=viewport.getBoundingClientRect();if(!r.width||!r.height)return;
  size={w:r.width,h:r.height};drawnZoom=-1;
 }
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(()=>{resize();draw(true);}):null;
 return {
  open(key){
   observer?.observe?.(viewport);resize();draw(true);
   if(key){
    let decoded='';try{decoded=decodeURIComponent(key);}catch{}
    const [name,kind]=decoded.split('~');
    const i=places.findIndex(p=>p.n===name&&(!kind||p.k===kind));
    if(i>=0){
     if(filter!=='all'&&GROUP[places[i].k]!==filter){filter='all';syncChips();}
     input.value='';results.hidden=true;
     select(i,true);
    }
   }
  },
  close(){observer?.disconnect?.();results.hidden=true;}
 };
}
root.SozAzMap={mount,find};
})(typeof window!=='undefined'?window:globalThis);
