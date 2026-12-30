/* Pure atlas and camera math, shared by the browser and verification. */
(function(root){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t);
// Keep the shaped atlas in the same asset as the camera. A partial script
// load must never quietly switch the universe to the raw data coordinates.
const worldLayout=(()=>{
const TAU = 2 * Math.PI;
const grain = seed => (Math.imul(seed + 1, 1597334677) >>> 0) / 4294967296;
const taper = t => Math.sin(Math.PI * t);
const profiles = {
  descriptions(t, across) {
    const angle = 2.4 * (t - .5);
    const rim = .95 + .065 * Math.cos(5 * angle);
    const radius = rim * (.21 + .79 * Math.sqrt((across + 1) / 2));
    return [Math.sin(angle) * radius, .56 - Math.cos(angle) * radius, Math.cos(angle * 3) * 55];
  },
  actions(t, across) {
    const x = 2 * t - 1;
    const width = .04 + .39 * t ** 1.8 * (1 - t ** 12);
    return [x, .43 * (x * x - .5) - .24 * x + across * width, (t - .5) * 190];
  },
  nature(t, across) {
    const x = 2 * t - 1;
    const width = .57 * taper(t) ** .82;
    return [x + across * width * .24, -.33 * x + .17 * taper(t) + across * width, 110 * (1 - across * across)];
  },
  people(t, across) {
    const x = 2 * t - 1;
    const width = .64 * taper(t) ** .45 * (.46 + .54 * Math.sin(TAU * t) ** 2);
    return [x, .21 * x + across * width, 105 * Math.sin(TAU * t)];
  },
  daily(t, across) {
    const angle = TAU * t + .25;
    const radius = .79 + across * (.17 + .035 * Math.sin(angle * 3));
    return [radius * Math.cos(angle), .69 * radius * Math.sin(angle), 115 * Math.sin(angle + .4)];
  },
  culture(t, across) {
    const angle = Math.PI * (1.07 - t * 1.14);
    const radius = .84 + across * (.15 + .06 * taper(t));
    return [radius * Math.cos(angle), .39 - .96 * radius * Math.sin(angle), 90 * Math.sin(angle)];
  },
  society(t, across, strand) {
    const x = 2 * t - 1;
    const width = .25 * taper(t) ** .4;
    return [x, strand * .68 * x + across * width, 70 * strand];
  },
  science(t, across, strand) {
    const angle = TAU * 1.18 * t - .4;
    const width = .13 * (.40 + .60 * taper(t) ** .4);
    return [2 * t - 1, strand * .40 * Math.sin(angle) + across * width, strand * 115 * Math.cos(angle)];
  },
  world(t, across) {
    const y = 2 * t - 1;
    const waist = Math.hypot(y, .08) - .08;
    const width = .064 + .84 * waist ** 1.35;
    return [across * width + .14 * y, .87 * y, (waist - .5) * 170];
  },
  concepts(t, across) {
    const angle = TAU * 1.52 * t - .63;
    const radius = .06 + .88 * t ** .9 + across * (.053 + .071 * t);
    return [radius * Math.cos(angle), .89 * radius * Math.sin(angle), 160 * (t - .5)];
  }
};

// The atlas exaggerates altitude at overview scale. These three heights set
// the centre and the rise along each local axis at a layout scale of 10,000.
const terrain = {
  descriptions: [290,-260,85], actions: [-270,315,-170], nature: [420,-175,250],
  people: [-365,100,320], daily: [190,140,-220], culture: [-160,-240,-150],
  society: [320,210,260], science: [-475,175,-210], world: [-185,-120,300],
  concepts: [20,-175,150]
};

const cell = 900;
const steps = [];
for (let dy = -52; dy <= 52; dy++) {
  for (let dx = -52; dx <= 52; dx++) steps.push([dx, dy]);
}
steps.sort(([ax, ay], [bx, by]) => ax * ax + ay * ay - bx * bx - by * by);

function enclose(area, words, padding) {
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity, depth = 0;
  for (const p of words) {
    left = Math.min(left, p.x);
    right = Math.max(right, p.x);
    top = Math.min(top, p.y);
    bottom = Math.max(bottom, p.y);
    depth += p.z;
  }
  area.x = (left + right) / 2;
  area.y = (top + bottom) / 2;
  area.z = depth / words.length;
  area.radius = words.reduce((radius, p) => Math.max(radius, Math.hypot(p.x - area.x, p.y - area.y)), 0) + padding;
}

function shapeRegion(region, clusters, grouped) {
  const groups = region.clusters.map(index => clusters[index]).filter(c => grouped[c.index].length);
  groups.sort((a, b) => a.x - b.x || a.index - b.index);
  const count = groups.reduce((total, group) => total + grouped[group.index].length, 0);
  const scale = Math.min(region.radius * .94, 105 * Math.sqrt(count));
  const profile = profiles[region.id];
  const [altitude, riseX, riseY] = terrain[region.id];
  const points = [];
  let slot = 0;
  for (const group of groups) {
    const words = grouped[group.index];
    words.sort((a, b) => a.x - b.x || a.node.id - b.node.id);
    for (const point of words) {
      const t = (slot++ + .5) / count;
      // Keep each topic's words together along the profile and retain depth grain.
      const spread = 2 * grain(point.node.id) - 1;
      const offset = (point.y - group.y) / Math.max(1, group.radius);
      const across = .72 * spread + .28 * Math.max(-1, Math.min(1, offset));
      const strand = (Math.imul(point.node.id + 3, 2654435761) >>> 0) < 0x80000000 ? -1 : 1;
      const [x, y, z] = profile(t, across, strand);
      point.x = x * scale;
      point.y = y * scale;
      const height = (altitude + riseX * x + riseY * y + 1.45 * z) * scale / 10000;
      point.z = height + .49 * (point.z - (group.z || 0));
      points.push(point);
    }
  }
  return points;
}

function footprintPacker() {
  // Protect actual ink both overhead and at the opening camera's pitch
  // (vertical relief × tan(pitch) ≈ 13). Open space inside an arch stays usable.
  const views = [0, 13].map(slope => ({slope, occupied: new Set()}));
  const stride = 65536;
  const key = (x, y) => x + stride * y;
  let leftEdge = Infinity, rightEdge = -Infinity, topEdge = Infinity, bottomEdge = -Infinity;
  return function place(points, anchor, fixed = false) {
    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
    const footprints = views.map(({slope}) => {
      const cells = new Set();
      for (const point of points) {
        const x = Math.floor(point.x / cell), y = Math.floor((point.y - slope * point.z) / cell);
        cells.add(key(x, y));
        if (!slope) {
          left = Math.min(left, x); right = Math.max(right, x);
          top = Math.min(top, y); bottom = Math.max(bottom, y);
        }
      }
      return [...cells];
    });
    const homeX = Math.round(anchor.x / cell), homeY = Math.round(anchor.y / cell);
    const fits = ([dx, dy]) => {
      const offset = key(homeX + dx, homeY + dy);
      return views.every(({occupied}, i) => footprints[i].every(pos => !occupied.has(pos + offset)));
    };
    let best = Infinity, position = [0, 0];
    if (!fixed && Number.isFinite(rightEdge)) {
      position = [rightEdge - left - homeX + 3, 0];
      for (const candidate of steps) {
        const [dx, dy] = candidate;
        const x = homeX + dx, y = homeY + dy;
        const width = Math.max(rightEdge, x + right) - Math.min(leftEdge, x + left);
        const height = Math.max(bottomEdge, y + bottom) - Math.min(topEdge, y + top);
        // The long map axis runs across a desktop and down a phone. Balance
        // its footprint in that frame with distance from the world's neighbours.
        const cost = width * width + 2.75 * height * height + 2 * (dx * dx + dy * dy);
        if (cost < best && fits(candidate)) {
          best = cost;
          position = candidate;
        }
      }
    }
    const x = homeX + position[0], y = homeY + position[1], offset = key(x, y);
    for (const [i, {occupied}] of views.entries()) {
      for (const pos of footprints[i]) {
        const at = pos + offset;
        occupied.add(at);
        occupied.add(at - 1); occupied.add(at + 1);
        occupied.add(at - stride); occupied.add(at + stride);
      }
    }
    leftEdge = Math.min(leftEdge, x + left); rightEdge = Math.max(rightEdge, x + right);
    topEdge = Math.min(topEdge, y + top); bottomEdge = Math.max(bottomEdge, y + bottom);
    return {x: x * cell, y: y * cell};
  };
}

function layout(regions, clusters, points) {
  const grouped = clusters.map(() => []);
  for (const point of points) grouped[point.cluster].push(point);
  const shaped = regions.filter(region => Object.hasOwn(profiles, region.id))
    .sort((a, b) => b.count - a.count || a.index - b.index);
  if (!shaped.length) return;
  const place = footprintPacker();
  const fixed = points.filter(point => !Object.hasOwn(profiles, regions[point.region].id));
  if (fixed.length) place(fixed, {x:0, y:0}, true);
  for (const region of shaped) {
    const words = shapeRegion(region, clusters, grouped);
    if (!words.length) continue;
    const center = place(words, {x: region.x * .55, y: region.y * .55});
    for (const point of words) {
      point.x += center.x;
      point.y += center.y;
    }
    enclose(region, words, 300);
    for (const index of region.clusters) {
      if (grouped[index].length) enclose(clusters[index], grouped[index], 140);
    }
  }
  return place;
}
return layout;
})();
const baseGlyphRadius=36;
// Alphabetical neighbours occupy successive stretches of a single curved band.
// The centreline, its depth and its width change together as the reader orbits.
function addNamesRegion(regions,clusters,points,members,place){
 if(!members?.size)return null;
 const existing=new Map(points.map(p=>[p.node.id,p])),shared=[],all=[...members];
 const scale=Math.sqrt(all.length),span=scale*205,width=scale*34,groupSize=Math.ceil(all.length/7);
 const turn=Math.PI*2,tilt=-.36,cos=Math.cos(tilt),sin=Math.sin(tilt);
 function grain(seed){
  let bits=Math.imul(seed^(seed>>>16),0x45d9f3b);
  bits=Math.imul(bits^(bits>>>16),0x45d9f3b);
  return ((bits^(bits>>>16))>>>0)/4294967296;
 }
 function spine(t,across=0){
  const phase=(t-.5)*turn, bend=span*.15*Math.sin(phase);
  const slope=.15*turn*Math.cos(phase), normal=across/Math.hypot(1,slope);
  const x=span*(t-.5)-slope*normal, y=bend+normal;
  return {x:x*cos-y*sin,y:x*sin+y*cos,z:360*Math.sin(phase+.5)+.09*across};
 }
 const regionIndex=regions.length,sections=[];
 let regionRadius=0;
 for(let start=0;start<all.length;start+=groupSize){
  const rows=all.slice(start,start+groupSize),middle=spine((start+rows.length/2)/all.length);
  const spots=rows.map(([,node],i)=>{
   const t=(start+i+.5)/all.length;
   // Stable scatter breaks up the hard rims of the former circular groups.
   const phase=turn*grain(node.id);
   const spread=grain(node.id+60899)-.5;
   const taper=(.22+.78*Math.sin(Math.PI*t)**.7)*(.85+.15*Math.cos(4*turn*t));
   const across=width*taper*(1.5*spread+.38*Math.sin(phase));
   const spot=spine(t,across);
   spot.z+=Math.sin(phase+across/width*3)*125;
   regionRadius=Math.max(regionRadius,Math.hypot(spot.x,spot.y));
   return {node,spot};
  });
  const radius=spots.reduce((r,{spot})=>Math.max(r,Math.hypot(spot.x-middle.x,spot.y-middle.y)),0)+110;
  sections.push({middle,radius,rows,spots});
 }
 const radius=regionRadius+300;
 // Fit the actual occupied stretches between existing clusters, close to people
 // and culture. The wider circular camera frame may include adjacent territory.
 const neighbours=regions.filter(r=>['people','culture'].includes(r.id));
 const anchor=neighbours.length?{x:neighbours.reduce((s,r)=>s+r.x,0)/neighbours.length,y:neighbours.reduce((s,r)=>s+r.y,0)/neighbours.length}:{x:0,y:0};
 let center=typeof place==='function'?place(sections.flatMap(s=>s.spots.map(p=>p.spot)),anchor):null,best=Infinity;
 if(!center)for(let x=-65000;x<=65000;x+=2000)for(let y=-65000;y<=65000;y+=2000){
  const score=Math.hypot(x-anchor.x,y-anchor.y)+.35*Math.hypot(x,y);
  if(score>=best||regions.some(r=>Math.hypot(x-r.x,y-r.y)<6200))continue;
  if(sections.some(({middle,radius})=>clusters.some(c=>Math.hypot(x+middle.x-c.x,y+middle.y-c.y)<radius+c.radius+700)))continue;
  center={x,y};best=score;
 }
 center??={x:Math.max(...regions.map(r=>r.x+r.radius))+radius+1200,y:0};
 const region={...center,index:regionIndex,id:'personal-names',label:'Şəxs adları',en:'Personal names',color:'#ac92c5',radius,count:all.length,clusters:[]};
 regions.push(region);
 for(const {middle,radius,rows,spots} of sections){
  const cluster=clusters.length,label=rows[0][0].name+' – '+rows[rows.length-1][0].name;
  clusters.push({id:'names-'+cluster,index:cluster,region:regionIndex,x:center.x+middle.x,y:center.y+middle.y,z:middle.z,label,en:label,radius,count:rows.length,featured:[rows[0][1].w]});
  region.clusters.push(cluster);
  for(const {node,spot} of spots){
   spot.x+=center.x;spot.y+=center.y;
   const p=existing.get(node.id);
   if(p){p.nameCluster=cluster;shared.push({p,home:{x:p.x,y:p.y,z:p.z},spot});}
   else points.push({...spot,node,word:node.w,cluster,region:regionIndex});
  }
 }
 let active=false;
 return {region,shared,get active(){return active;},activate(on){if(on===active)return;active=on;for(const {p,home,spot} of shared)Object.assign(p,on?spot:home);}};
}
// A tall phone packs the worlds into its own portrait frame. Each world keeps
// its shape and its words' order: it only turns about its centre (degrees)
// and moves its centre to a new place. Words keep their height above the plane.
const phoneWorlds={'concepts':[300,21515,-30232],'descriptions':[270,48060,-24881],'daily':[45,46023,-5172],'actions':[105,41796,-24778],'personal-names':[90,5843,-28209],'science':[165,18207,-9365],'people':[15,19451,-22483],'nature':[285,37829,-29183],'culture':[240,32822,-6105],'society':[120,32279,-18105],'world':[15,4634,-11361]};
function arrangeWorlds(regions,clusters,points,names,table){
 const moves=regions.map(r=>{
  const t=table[r.id];if(!t)return null;
  const a=t[0]*Math.PI/180;
  return {cos:Math.cos(a),sin:Math.sin(a),x:r.x,y:r.y,tx:t[1],ty:t[2]};
 });
 const move=(m,p)=>{if(!m)return;const dx=p.x-m.x,dy=p.y-m.y;p.x=m.tx+m.cos*dx-m.sin*dy;p.y=m.ty+m.sin*dx+m.cos*dy;};
 for(const p of points)move(moves[p.region],p);
 if(names){
  const nameMove=moves[names.region.index];
  for(const entry of names.shared){entry.home={...entry.home,x:entry.p.x,y:entry.p.y};move(nameMove,entry.spot);}
 }
 for(const c of clusters)move(moves[c.region],c);
 for(const [i,r] of regions.entries())if(moves[i]){r.x=moves[i].tx;r.y=moves[i].ty;}
}
function createAtlas(data,model,layout,options={}){
 const regions=layout?data.regions.map(region=>({...region})):[...data.regions];
 const clusters=layout?data.clusters.map(cluster=>({...cluster})):[...data.clusters];
 const points=data.points.map(([word,x,y,z,cluster])=>({word,x,y,z,cluster,node:model.byWord.get(word),region:clusters[cluster].region}));
 const spellingEntries=model.orthographyNodes||[],spelling=data.spelling;
 const goldenAngle=Math.PI*(3-Math.sqrt(5)),hash=t=>{let h=2166136261;for(const c of t){h^=c.codePointAt(0);h=Math.imul(h,16777619);}return h>>>0;};
 if(spellingEntries.length&&spelling&&spelling.count===spellingEntries.length){
  // Each spelling-dictionary word joins the cluster its code names and continues that cluster's phyllotaxis
  // after its dictionary words (build_galaxy.cjs), so the map stays one connected set of topic groups.
  const next=clusters.map(c=>c.base||0),turn=clusters.map(c=>(hash(c.id)%628)/100);
  for(const [i,node] of spellingEntries.entries()){
   const cluster=spelling.alphabet.indexOf(spelling.codes[i]),c=clusters[cluster],k=next[cluster]++,angle=k*goldenAngle+turn[cluster],distance=Math.sqrt(k)*74;
   points.push({word:node.w,x:Math.round(c.x+Math.cos(angle)*distance),y:Math.round(c.y+Math.sin(angle)*distance),z:Math.round((c.z||0)+Math.sin(angle*2)*Math.min(distance*.08,100)+(hash(node.w)%90)-45),cluster,region:c.region,node});
  }
 }else if(spellingEntries.length){
  // Older data without spelling codes: one separate disk along the southeast diagonal.
  const region=regions.length,cluster=clusters.length,count=spellingEntries.length;
  const id='orthography',label='Orfoqrafiya',en='Spelling',radius=Math.ceil(Math.sqrt(count)*74+140);
  const southeastEdge=Math.max(...regions.map(r=>r.x+r.y+r.radius*Math.SQRT2));
  const centerSum=southeastEdge+(radius+300+3600)*Math.SQRT2;
  const x=Math.round((centerSum+2500)/2),y=Math.round(centerSum-x);
  regions.push({id,label,en,index:region,x,y,radius:radius+300,count,color:'#9aa9b5',clusters:[cluster]});
  clusters.push({id,label,en,index:cluster,region,x,y,z:0,radius,count,featured:[]});
  for(const [i,node] of spellingEntries.entries()){
   const angle=i*goldenAngle,distance=Math.sqrt(i)*74;
   points.push({word:node.w,x:Math.round(x+Math.cos(angle)*distance),y:Math.round(y+Math.sin(angle)*distance),z:0,cluster,region,node});
  }
 }
 // A new initialism belongs in its subject area, e.g. VÖEN next to vergi.
 // Place it in the cluster before the active world layout spaces the points.
 if(model.acronyms?.length){
  const anchors=new Map(points.map(p=>[p.node,p]));
  for(const node of model.acronyms){
   const p=model.adjacency.get(node.id).map(x=>anchors.get(x.node)).find(Boolean);
   if(!p)throw Error('Missing topic for '+node.w);
   const angle=hash(node.w)*goldenAngle;
   points.push({...p,node,word:node.w,x:p.x+Math.cos(angle)*74,y:p.y+Math.sin(angle)*74});
  }
 }
 const placeNames=layout?.(regions,clusters,points);
 // Counts describe the words actually on this map (a model without the spelling layer has fewer).
 const names=addNamesRegion(regions,clusters,points,model.nameMembers,placeNames);
 const tally=new Map();for(const p of points)tally.set(p.cluster,(tally.get(p.cluster)||0)+1);
 for(const [i,c] of clusters.entries())clusters[i]={...c,count:names?.region.index===c.region?c.count:tally.get(i)||0};
 for(const [i,r] of regions.entries())regions[i]={...r,count:r.id==='personal-names'?r.count:r.clusters.reduce((n,c)=>n+(tally.get(c)||0),0)};
 if(options.arrangement)arrangeWorlds(regions,clusters,points,names,options.arrangement===true?phoneWorlds:options.arrangement);
 const byWord=new Map(points.map(p=>[p.word,p]));
 if(points.some(p=>!p.node)||byWord.size!==model.nodes.length)throw Error('Galaxy and dictionary must have identical headwords.');
 const bounds=points.reduce((b,p)=>({minX:Math.min(b.minX,p.x),maxX:Math.max(b.maxX,p.x),minY:Math.min(b.minY,p.y),maxY:Math.max(b.maxY,p.y)}),{minX:Infinity,maxX:-Infinity,minY:Infinity,maxY:-Infinity});
 const edges=model.edges.map(e=>({...e,from:byWord.get(e.a.w),to:byWord.get(e.b.w)}));
 return {points,byWord,regions,clusters,bounds,edges,names};
}
// Each camera row is a unit vector in world coordinates after vertical relief
// is applied. Their transpose converts a drag on the screen into a 3D pan.
const axialTilt=.18,axisCos=Math.cos(axialTilt),axisSin=Math.sin(axialTilt),overviewTilt=.52;
function cameraBasis(camera){
 const c=Math.cos(camera.angle||0),s=Math.sin(camera.angle||0),ct=Math.cos(camera.tilt||0),st=Math.sin(camera.tilt||0);
 const level=camera.zoom/.035,relief=1+15/(1+level*level);
 const basis={xx:c,xy:-s*axisCos,xz:s*axisSin,
  yx:s*ct,yy:c*axisCos*ct-axisSin*st,yz:-(c*axisSin*ct+axisCos*st),relief};
 if(!camera.roll)return basis;
 const cos=Math.cos(camera.roll),sin=Math.sin(camera.roll);
 return {xx:cos*basis.xx-sin*basis.yx,xy:cos*basis.xy-sin*basis.yy,xz:cos*basis.xz-sin*basis.yz,
  yx:sin*basis.xx+cos*basis.yx,yy:sin*basis.xy+cos*basis.yy,yz:sin*basis.xz+cos*basis.yz,relief};
}
// The settled atlas is orthographic. During a word flight an off-axis
// perspective lens opens around the tapped pixel. Distances use the same
// elevated world coordinates as the orbit camera. Limit the projection near
// the eye and in the far field so a star can never turn inside out.
const nearPlane=.27,farPlane=4;
function flightLens(camera,width,height,m){
 if(!camera.lens)return null;
 return {k:camera.lens*camera.zoom/(Math.max(200,Math.min(width,height))*.85),
  x:camera.vanishX??width/2,y:camera.vanishY??height/2,
  nx:m.xy*m.yz-m.xz*m.yy,ny:m.xz*m.yx-m.xx*m.yz,nz:m.xx*m.yy-m.xy*m.yx};
}
function transform(camera,width,height){
 const m=cameraBasis(camera),zoom=camera.zoom;
 const xx=m.xx*zoom,xy=m.xy*zoom,xz=m.xz*m.relief*zoom,yx=m.yx*zoom,yy=m.yy*zoom,yz=m.yz*m.relief*zoom;
 const ox=width/2-camera.x*xx-camera.y*xy-(camera.z||0)*xz,oy=height/2-camera.x*yx-camera.y*yy-(camera.z||0)*yz;
 const facing=clamp((m.xx*m.yy-m.xy*m.yx)/Math.cos(overviewTilt+axialTilt),-1,1);
 const lens=flightLens(camera,width,height,m);
 const px=lens?lens.k*lens.nx:0,py=lens?lens.k*lens.ny:0,pz=lens?lens.k*lens.nz*m.relief:0;
 const distanceAtOrigin=1+px*camera.x+py*camera.y+pz*(camera.z||0);
 const vanishX=lens?.x,vanishY=lens?.y;
 function all(points,screens){
  for(let i=0;i<points.length;i++){
   const point=points[i],screen=screens[i],x=point.x,y=point.y,z=point.z||0;
   let sx=ox+xx*x+xy*y+xz*z,sy=oy+yx*x+yy*y+yz*z;
   // The elevation cue reverses when the atlas is seen from below.
   let depth=clamp(1+.0004*z*facing,.78,1.22),occluded=false;
   if(lens){
    const distance=distanceAtOrigin-px*x-py*y-pz*z,scale=1/clamp(distance,nearPlane,farPlane);
    sx=vanishX+(sx-vanishX)*scale;sy=vanishY+(sy-vanishY)*scale;
    depth*=scale;occluded=distance<nearPlane;
   }
   screen.x=sx;screen.y=sy;screen.depth=depth;screen.occluded=occluded;
  }
 }
 // Point picking, path drawing and the full atlas share one projection.
 // Reuse these two slots when a caller requests just one point.
 const onePoint=[null],oneScreen=[null];
 function into(point,screen){
  onePoint[0]=point;oneScreen[0]=screen;all(onePoint,oneScreen);
  return screen;
 }
 const project=p=>into(p,{});
 project.into=into;project.all=all;
 return project;
}
function unproject(point,camera,width,height,z=0,reference=camera){
 const m=cameraBasis(camera);
 const x=reference.x-camera.x,y=reference.y-camera.y,heightFromEye=(z-(camera.z||0))*m.relief;
 const lens=flightLens(camera,width,height,m);
 if(lens){
  // On this pixel's ray, camera-plane X and Y are linear functions of
  // optical depth. Intersect each finite piece with the requested altitude.
  const x0=(point.x-width/2)/camera.zoom,y0=(point.y-height/2)/camera.zoom;
  const vx=(point.x-lens.x)/camera.zoom,vy=(point.y-lens.y)/camera.zoom;
  const z0=m.xz*x0+m.yz*y0,slope=m.xz*vx+m.yz*vy;
  const ref=lens.nx*x+lens.ny*y+lens.nz*heightFromEye;
  const near=(1-nearPlane)/lens.k,far=(1-farPlane)/lens.k;
  let depth=ref,best=Infinity;
  function intersect(offset,direction,lo,hi){
   if(Math.abs(direction)<1e-12)return;
   const t=(heightFromEye-offset)/direction,d=Math.abs(t-ref);
   if(t>=lo-1e-8&&t<=hi+1e-8&&d<best){depth=t;best=d;}
  }
  intersect(z0,lens.nz-slope*lens.k,far,near);
  intersect(z0+slope*(nearPlane-1),lens.nz,near,Infinity);
  intersect(z0+slope*(farPlane-1),lens.nz,-Infinity,far);
  const delta=depth-ref,reach=Math.max(2048,3*Math.max(width,height)/camera.zoom);
  depth=ref+delta*smooth(Math.min(1,reach/Math.max(1,Math.abs(delta))));
  const factor=clamp(1-lens.k*depth,nearPlane,farPlane)-1;
  const sx=x0+vx*factor,sy=y0+vy*factor;
  return {x:camera.x+m.xx*sx+m.yx*sy+lens.nx*depth,y:camera.y+m.xy*sx+m.yy*sy+lens.ny*depth,
   z:(camera.z||0)+(m.xz*sx+m.yz*sy+lens.nz*depth)/m.relief};
 }
 const sx=(point.x-width/2)/camera.zoom-(m.xx*x+m.xy*y+m.xz*heightFromEye);
 const sy=(point.y-height/2)/camera.zoom-(m.yx*x+m.yy*y+m.yz*heightFromEye);
 const dx=m.xx*sx+m.yx*sy,dy=m.xy*sx+m.yy*sy,dz=m.xz*sx+m.yz*sy;
 const nx=m.xy*m.yz-m.xz*m.yy,ny=m.xz*m.yx-m.xx*m.yz,nz=m.xx*m.yy-m.xy*m.yx;
 // Intersect the screen ray with the named height. When the plane turns
 // edge-on, that intersection can be arbitrarily distant or absent. Stay on
 // the same ray and ease back toward the touched word's depth in that case.
 const along=Math.abs(nz)>1e-12?-dz/nz:0;
 const reach=Math.max(2048,3*Math.max(width,height)/camera.zoom);
 const distance=along*smooth(Math.min(1,reach/Math.max(1,Math.abs(along))));
 return {x:reference.x+dx+nx*distance,y:reference.y+dy+ny*distance,z:z+(dz+nz*distance)/m.relief};
}
function aimAt(camera,anchor,screen,width,height){
 const m=cameraBasis(camera),x=anchor.x-camera.x,y=anchor.y-camera.y,z=((anchor.z||0)-(camera.z||0))*m.relief;
 const lens=flightLens(camera,width,height,m);
 const plane=lens?clamp(1-lens.k*(lens.nx*x+lens.ny*y+lens.nz*z),nearPlane,farPlane):1;
 const sx=lens?lens.x+(screen.x-lens.x)*plane:screen.x,sy=lens?lens.y+(screen.y-lens.y)*plane:screen.y;
 const dx=m.xx*x+m.xy*y+m.xz*z-(sx-width/2)/camera.zoom;
 const dy=m.yx*x+m.yy*y+m.yz*z-(sy-height/2)/camera.zoom;
 return {...camera,x:camera.x+m.xx*dx+m.yx*dy,y:camera.y+m.xy*dx+m.yy*dy,z:(camera.z||0)+(m.xz*dx+m.yz*dy)/m.relief};
}
function closeFlightLens(camera,anchor,screen,width,height){
 if(!camera.lens)return camera;
 const {lens,vanishX,vanishY,...flat}=camera;
 // Preserve both the projected position and apparent size of the grabbed
 // point when a manual gesture takes over from a perspective flight.
 flat.zoom*=transform(camera,width,height)(anchor).depth/transform(flat,width,height)(anchor).depth;
 return aimAt(flat,anchor,screen,width,height);
}
// The stored angles describe Rz(roll) Rx(tilt) Rz(bearing). Compose a drag
// with the whole orientation so either screen axis can pass through both poles.
function quaternion(camera){
 const half=(camera.tilt||0)/2,s=Math.sin(half),c=Math.cos(half);
 const sum=((camera.roll||0)+(camera.angle||0))/2,diff=((camera.roll||0)-(camera.angle||0))/2;
 return {x:s*Math.cos(diff),y:s*Math.sin(diff),z:c*Math.sin(sum),w:c*Math.cos(sum)};
}
function orientation(q,previous){
 const s=Math.hypot(q.x,q.y),c=Math.hypot(q.z,q.w);
 const sum=c>1e-10?Math.atan2(q.z,q.w):((previous.roll||0)+(previous.angle||0))/2;
 const diff=s>1e-10?Math.atan2(q.y,q.x):((previous.roll||0)-(previous.angle||0))/2;
 return {angle:angleBetween(0,sum-diff,1),tilt:2*Math.atan2(s,c),roll:angleBetween(0,sum+diff,1)};
}
function interpolateOrientation(from,to,t){
 if(t===0||t===1){const pose=t===0?from:to;return {angle:pose.angle||0,tilt:pose.tilt||0,roll:pose.roll||0};}
 const a=quaternion(from),b=quaternion(to);
 const dot=a.x*b.x+a.y*b.y+a.z*b.z+a.w*b.w,alpha=Math.acos(clamp(Math.abs(dot),0,1));
 const divisor=Math.sin(alpha),weight=u=>alpha<1e-5?u:Math.sin(u*alpha)/divisor;
 const u=weight(1-t),v=(dot<0?-1:1)*weight(t);
 return orientation({x:u*a.x+v*b.x,y:u*a.y+v*b.y,z:u*a.z+v*b.z,w:u*a.w+v*b.w},from);
}
function orbit(camera,yaw,pitch){
 const angle=Math.hypot(yaw,pitch);
 if(!angle)return {...camera};
 const scale=Math.sin(angle/2)/angle,x=pitch*scale,y=yaw*scale,w=Math.cos(angle/2),q=quaternion(camera);
 const turned={x:w*q.x+x*q.w+y*q.z,y:w*q.y-x*q.z+y*q.w,z:w*q.z+x*q.y-y*q.x,w:w*q.w-x*q.x-y*q.y};
 return {...camera,...orientation(turned,camera)};
}
function dragOrbit(camera,dx,dy,width,height){
 const radians=Math.PI/Math.max(1,Math.min(width,height));
 return orbit(camera,dx*radians,-dy*radians);
}
function touchTurn(first,second){
 const span=Math.min(first.distance,second.distance);
 if(span<20)return 0;
 const turn=angleBetween(first.angle,second.angle,1)-first.angle;
 // A few pixels of fingertip jitter can turn a short chord appreciably.
 // Ease into rotation, then follow the fingers exactly as the turn grows.
 const slop=Math.max(Math.PI/60,3.5/span);
 return turn*smooth(clamp((Math.abs(turn)-slop)/slop,0,1));
}
const overviewCache=new WeakMap();
function overview(atlas,width,height,frame){
 // Use a measured frame only when it is plausible for a whole-screen map.
 if(frame&&(![frame.top,frame.bottom,frame.side].every(Number.isFinite)||frame.top<0||frame.top>height*.35||frame.bottom<height*.65||frame.bottom>height))frame=null;
 const cached=overviewCache.get(atlas),key=frame?[frame.top,frame.bottom,frame.side].map(Math.round).join(','):'';
 if(cached?.width===width&&cached.height===height&&cached.key===key)return {...cached.camera};
 const b=atlas.bounds,spanX=b.maxX-b.minX,spanY=b.maxY-b.minY;
 const camera={x:(b.minX+b.maxX)/2,y:(b.minY+b.maxY)/2,zoom:Math.min(Math.max(160,width-64)/(spanX+800),Math.max(120,height-220)/(spanY*Math.cos(.70)+7200))*.93,angle:0,tilt:overviewTilt,roll:0,z:0};
 if(height>width*1.25){
  // Align the atlas's long axis with the phone and fill the free frame between
  // the search bar and the legend. A small turn can let the atlas reach both
  // sides of a narrow screen; keep the turn that gives the largest view.
  // This runs only upon resizing.
  const top=frame?frame.top:107,bottom=frame?frame.bottom:height-107;
  const side=frame?clamp(frame.side,0,width*.2):24;
  const fitW=Math.max(100,width-2*side),fitH=Math.max(120,bottom-top);
  const points=atlas.points||[b.minX,b.maxX].flatMap(x=>[b.minY,b.maxY].flatMap(y=>[-400,400].map(z=>({x,y,z}))));
  const sample=points.length>4000?points.filter((_,i)=>i%Math.ceil(points.length/4000)===0):points;
  const pixel={};
  const extent=(cam,list)=>{const project=transform(cam,width,height);let left=Infinity,right=-Infinity,up=Infinity,down=-Infinity;for(const point of list){project.into(point,pixel);left=Math.min(left,pixel.x);right=Math.max(right,pixel.x);up=Math.min(up,pixel.y);down=Math.max(down,pixel.y);}return {left,right,top:up,bottom:down};};
  const fit=(cam,list,steps)=>{for(let step=0;step<steps;step++){const e=extent(cam,list);cam.zoom*=Math.min(fitW/Math.max(1,e.right-e.left),fitH/Math.max(1,e.bottom-e.top));}return cam;};
  const turns=atlas.points?[0,-.06,-.12,-.17,-.22,-.27,.06,.12]:[0];
  let best=null;
  for(const turn of turns){
   const trial=fit({...camera,roll:Math.PI/2+turn,zoom:Math.min(fitW/Math.max(1,spanY*.77),fitH/Math.max(1,spanX))},sample,3);
   // A turned atlas must earn its tilt: prefer upright unless it is clearly larger.
   const score=trial.zoom*(1-Math.abs(turn)*.12);
   if(!best||score>best.score)best={score,turn};
  }
  camera.roll=Math.PI/2+best.turn;
  camera.zoom=Math.min(fitW/Math.max(1,spanY*.77),fitH/Math.max(1,spanX));
  fit(camera,points,2);
  const e=extent(camera,points);
  // Put the middle of the atlas at the middle of the free frame.
  const middle=unproject({x:(e.left+e.right)/2,y:(e.top+e.bottom)/2+height/2-(top+bottom)/2},camera,width,height);
  camera.x=middle.x;camera.y=middle.y;
 }
 overviewCache.set(atlas,{width,height,key,camera});return {...camera};
}
function focus(point,zoom=.88){return {x:point.x,y:point.y,z:point.z||0,zoom,angle:0,tilt:-.09,roll:0};}
function area(area,width,height){
 const zoom=Math.min(Math.max(160,width-72)/(area.radius*2.2),Math.max(120,height-250)/(area.radius*2.2));
 // A tall phone keeps the overview's upright bearing, so a world opens as it was seen.
 return {x:area.x,y:area.y,z:area.z||0,zoom,angle:0,tilt:.24,roll:height>width*1.25?Math.PI/2:0};
}
function angleBetween(from,to,t){const delta=to-from;return from+Math.atan2(Math.sin(delta),Math.cos(delta))*t;}
function makeWordFlight(from,point,source,target,width,height,start,slide=false){
 const home={x:point.x,y:point.y,z:point.z||0};
 let anchor=unproject(source,from,width,height,home.z,home);
 if(from.lens&&transform(from,width,height)(anchor).occluded){
  // A flying satellite is drawn in the foreground even when its original
  // altitude intersects the tapped ray behind the eye. Start that trip at
  // the same pixel on the visible focus plane, keeping the active camera.
  const m=cameraBasis(from),sx=(source.x-width/2)/from.zoom,sy=(source.y-height/2)/from.zoom;
  anchor={x:from.x+m.xx*sx+m.yx*sy,y:from.y+m.xy*sx+m.yy*sy,z:(from.z||0)+(m.xz*sx+m.yz*sy)/m.relief};
 }
 if(slide){
  // A visible bubble may have arrived from a distant place in the atlas.
  // Pan from its displayed position so tapping it only moves by screen distance.
  const to=aimAt({...from,lens:0},anchor,target,width,height);
  return {slide,from:{...from},to,fromAnchor:anchor,anchor,home:anchor,
   sourceScreen:{x:source.x,y:source.y},targetScreen:{x:target.x,y:target.y},
   sourceRadius:source.r,targetRadius:target.r,start,duration:340};
 }
 const pose=focus(home,1),depth=transform(pose,width,height)(home).depth;
 // At arrival the atlas glyph and the foreground word have the same natural scale.
 const to=aimAt({...pose,zoom:target.r/(baseGlyphRadius*depth)},home,target,width,height);
 const logZoom=Math.log(to.zoom/from.zoom);
 const distance=Math.hypot(home.x-anchor.x,home.y-anchor.y,home.z-anchor.z);
 const routeWeight=smooth(clamp(distance*Math.min(from.zoom,to.zoom)/Math.min(width,height),0,1));
 return {from:{...from},to,fromAnchor:anchor,anchor,home,sourceScreen:{x:source.x,y:source.y},
  targetScreen:{x:target.x,y:target.y},sourceRadius:Math.max(.01,source.r),targetRadius:target.r,
  logZoom,closeScale:clamp(1-Math.abs(logZoom)/Math.log(3),0,1),routeWeight,
  clearance:Math.min(640,distance*.085),start,duration:1200};
}
function sampleWordFlight(flight,t,width,height){
 if(t<=0)return {camera:flight.from,anchor:flight.fromAnchor,radius:flight.sourceRadius};
 if(t>=1)return {camera:flight.to,anchor:flight.home,radius:flight.targetRadius};
 const from=flight.from,to=flight.to,a=flight.fromAnchor,b=flight.home;
 if(flight.slide){
  const p=smooth(t),screen={x:mix(flight.sourceScreen.x,flight.targetScreen.x,p),y:mix(flight.sourceScreen.y,flight.targetScreen.y,p)};
  return {camera:aimAt({...from,lens:(from.lens||0)*(1-p)},a,screen,width,height),anchor:a,radius:mix(flight.sourceRadius,flight.targetRadius,p)};
 }
 const takeoff=smooth(clamp(t/.25,0,1)),brake=smooth(clamp((1-t)/.29,0,1)),passage=takeoff*brake;
 const p=1-(1-smooth(t))**1.4;
 const approach=smooth(clamp((t-.055)/.49,0,1))*smooth(clamp((1-t)/.25,0,1));
 const zoom=from.zoom*Math.exp(flight.logZoom*p+Math.log(2.15)*flight.closeScale*approach);
 let pose=interpolateOrientation(from,to,p);
 const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
 // Turn to face a long trip. The camera now travels down the route, with
 // near map points passing on both sides and the far neighbourhood ahead.
 if(flight.routeWeight>1e-6){
  const m=cameraBasis({...pose,zoom}),z=dz*m.relief;
  const sx=m.xx*dx+m.xy*dy+m.xz*z,sy=m.yx*dx+m.yy*dy+m.yz*z;
  const depth=(m.xy*m.yz-m.xz*m.yy)*dx+(m.xz*m.yx-m.xx*m.yz)*dy+(m.xx*m.yy-m.xy*m.yx)*z;
  const lateral=Math.hypot(sx,sy);
  if(lateral>1e-6){
   const turn=Math.min(1.34,Math.atan2(lateral,-depth)) * flight.routeWeight*passage;
   pose=orbit(pose,turn*sx/lateral,-turn*sy/lateral);
  }
 }
 // Arch above intervening words during the fast section. Both ends meet
 // their measured world positions and the selected word stays on screen.
 const rise=flight.clearance*Math.sin(Math.PI*p)**2;
 const anchor={x:a.x+dx*p,y:a.y+dy*p,z:a.z+dz*p+rise};
 const screen={x:mix(flight.sourceScreen.x,flight.targetScreen.x,p),y:mix(flight.sourceScreen.y,flight.targetScreen.y,p)};
 const camera={...pose,x:mix(from.x,to.x,p),y:mix(from.y,to.y,p),z:mix(from.z||0,to.z||0,p)+rise,zoom,
  lens:mix(from.lens||0,1,takeoff)*brake,
  vanishX:mix(from.vanishX??screen.x,screen.x,takeoff),vanishY:mix(from.vanishY??screen.y,screen.y,takeoff)};
 // A tilted overview can place the chosen word between the map center and
 // the eye. Dolly along the optical axis to keep it ahead of the near plane
 // on takeoff, then on the focus plane as the other stars fly past it.
 const m=cameraBasis(camera),lens=flightLens(camera,width,height,m);
 if(lens){
  const depth=lens.nx*(anchor.x-camera.x)+lens.ny*(anchor.y-camera.y)+lens.nz*(anchor.z-camera.z)*m.relief;
  const wanted=Math.min(depth*(1-passage),(1-nearPlane-.2*takeoff)/lens.k),dolly=depth-wanted;
  camera.x+=lens.nx*dolly;camera.y+=lens.ny*dolly;camera.z+=lens.nz*dolly/m.relief;
 }
 return {camera:aimAt(camera,anchor,screen,width,height),anchor,
  radius:flight.sourceRadius*Math.exp(Math.log(flight.targetRadius/flight.sourceRadius)*p+Math.log(1.80)*flight.closeScale*approach)};
}
function makeFlight(from,to,width,height,now=0,reduced=false){
 const distance=Math.hypot(to.x-from.x,to.y-from.y),far=distance*Math.min(from.zoom,to.zoom)>Math.min(width,height)*.7;
 const valley=far?Math.min(from.zoom,to.zoom,Math.min(width,height)*.7/Math.max(distance,1)):Math.min(from.zoom,to.zoom);
 return {from:{...from},to:{...to},start:now,duration:reduced?0:far?1800:850,valley:Math.max(.0001,valley),far,turn:to.x>=from.x?1:-1};
}
function sampleFlight(flight,time){
 const t=flight.duration?clamp((time-flight.start)/flight.duration,0,1):1;
 if(t===1)return {...flight.to,done:true};
 const p=smooth(t),move=flight.far?smooth(clamp((t-.15)/.7,0,1)):p;
 let zoom;if(flight.far){zoom=t<.48?Math.exp(mix(Math.log(flight.from.zoom),Math.log(flight.valley),smooth(t/.48))):Math.exp(mix(Math.log(flight.valley),Math.log(flight.to.zoom),smooth((t-.48)/.52)));}else zoom=Math.exp(mix(Math.log(flight.from.zoom),Math.log(flight.to.zoom),p));
 const pose=interpolateOrientation(flight.from,flight.to,p),lift=flight.far?Math.sin(Math.PI*t):0;
 const turned=lift?orbit(pose,lift*.13*flight.turn,lift*.12):pose;
 return {...turned,x:mix(flight.from.x,flight.to.x,move),y:mix(flight.from.y,flight.to.y,move),z:mix(flight.from.z||0,flight.to.z||0,move),zoom,done:false};
}
function zoomAt(camera,screen,nextZoom,width,height,z=0,reference=camera){
 const anchor=unproject(screen,camera,width,height,z,reference);
 return aimAt({...camera,zoom:nextZoom},anchor,screen,width,height);
}
// One geometric glyph for every visible word, at every atlas zoom level.
// Density changes its radius, never its map position or identity.
const noLines=Object.freeze([]);
function glyphs(atlas,camera,width,height,screens=null,measure=null,buffer=null){
 const project=screens?p=>screens.get(p.word):transform(camera,width,height);
 const items=buffer?.visible||[],pad=110;
 // During forward travel the distant words read as lights. Keep each real
 // projection and its depth cue, and resolve bodies and labels on approach.
 const movingLight=smooth(clamp((camera.lens||0)/.55,0,1));
 let maxR=0,count=0;
 for(let i=0;i<atlas.points.length;i++){
  const point=atlas.points[i],cached=buffer?.glyphs[i],screen=cached?cached.screen:project(point);
  if(screen.occluded||screen.x< -pad||screen.x>width+pad||screen.y< -pad||screen.y>height+pad)continue;
  const glyph=cached||{point,screen};
  glyph.r=clamp(baseGlyphRadius*camera.zoom*screen.depth,.65,48);
  if(movingLight){const light=Math.min(glyph.r,clamp(.55+screen.depth*1.15,.65,2.8));glyph.r=mix(glyph.r,light,movingLight);}
  maxR=Math.max(maxR,glyph.r);items[count++]=glyph;
 }
 items.length=count;
 // Marks smaller than three pixels can share space without a collision pass.
 if(maxR<=3){for(const v of items){v.body=0;v.labelOpacity=0;v.fontSize=8.5;v.lines=noLines;}return items;}
 // Only cells inside the padded viewport can contain words. Include an
 // empty column on either side so adjacent-cell lookups cannot wrap rows.
 const cell=Math.max(4,maxR*2+6),columns=Math.ceil((width+2*pad)/cell)+3,grid=new Map();
 for(const v of items){
  v.cx=Math.floor(v.screen.x/cell);v.cy=Math.floor(v.screen.y/cell);
  const key=v.cy*columns+v.cx,bucket=grid.get(key);
  if(bucket)bucket.push(v);else grid.set(key,[v]);
 }
 for(const v of items){let nearest=Infinity;const key=v.cy*columns+v.cx;
  for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
   const bucket=grid.get(key+dy*columns+dx);if(!bucket)continue;
   for(const q of bucket)if(q!==v)nearest=Math.min(nearest,Math.hypot(v.screen.x-q.screen.x,v.screen.y-q.screen.y));
  }
  v.r=Math.min(v.r,nearest*.44);v.body=smooth(clamp((v.r-3)/12,0,1));v.labelOpacity=smooth(clamp((v.r-12)/10,0,1));
  if(v.labelOpacity>0){
   const label=fitLabel(v.point.word,v.r,clamp(v.r*.43,8.5,14),measure);
   v.fontSize=label.fontSize;v.lines=label.lines;
  }else{v.fontSize=8.5;v.lines=noLines;}
  if(!buffer){delete v.cx;delete v.cy;}
 }
 return items;
}
// Break phrases only at spaces. A lexical word is never chopped or ellipsized.
function fitLabel(word,r,preferred,measure=null){
 const tokens=word.trim().split(/\s+/),limit=Math.max(1,r*1.62),width=(text,size)=>measure?measure(text,size):[...text].reduce((n,c)=>n+(/[ilıjtfr]/.test(c)?.32:/[mwMWƏÖÜ]/.test(c)?.85:.58),0)*size;
 let best=null;
 for(let count=1;count<=Math.min(3,tokens.length);count++){
  const lines=[''];for(const [index,token]of tokens.entries()){const i=lines.length-1,rest=tokens.length-index,combined=lines[i]?lines[i]+' '+token:token;if(lines[i]&&lines.length<count&&(width(combined,preferred)>limit||rest===count-lines.length))lines.push(token);else lines[i]=combined;}
  const max=Math.max(...lines.map(t=>width(t,1))),size=Math.min(preferred,limit/max,(r*1.5)/Math.max(1,lines.length*1.22));
  if(!best||size>best.size+.1)best={lines,size};
 }
 return {lines:best.lines,fontSize:Math.max(.5,best.size)};
}
function labelLines(word,r,fontSize){return fitLabel(word,r,fontSize).lines;}
// Test the segment, not just its endpoints: a connection may cross the screen
// with one or both words outside it. No sampling or distance cutoff is applied.
function crossesViewport(a,b,width,height,pad=0){
 const left=-pad,top=-pad,right=width+pad,bottom=height+pad;
 if((a.x<left&&b.x<left)||(a.x>right&&b.x>right)||(a.y<top&&b.y<top)||(a.y>bottom&&b.y>bottom))return false;
 if((a.x>=left&&a.x<=right&&a.y>=top&&a.y<=bottom)||(b.x>=left&&b.x<=right&&b.y>=top&&b.y<=bottom))return true;
 let lo=0,hi=1;const dx=b.x-a.x,dy=b.y-a.y;
 for(const [p,q]of [[-dx,a.x+pad],[dx,width+pad-a.x],[-dy,a.y+pad],[dy,height+pad-a.y]]){
  if(Math.abs(p)<1e-12){if(q<0)return false;continue;}
  const t=q/p;if(p<0)lo=Math.max(lo,t);else hi=Math.min(hi,t);if(lo>hi)return false;
 }
 return true;
}
// Camera frames update the same screen points in place. Bind each edge to its
// two points once, and repartition it only when filters or moving words change.
function connectionView(atlas,screens){
 const segments=atlas.edges.map(edge=>({edge,a:screens.get(edge.from.word),b:screens.get(edge.to.word)}));
 let previousFilters,previousMoving,previousGroup;
 function matches(current,previous){
  if(!previous||current.size!==previous.size)return false;
  for(const value of current)if(!previous.has(value))return false;
  return true;
 }
 function group(filters,moving){
  if(matches(filters,previousFilters)&&matches(moving,previousMoving))return previousGroup;
  const fixed=[],dynamic=[];
  for(const segment of segments){
   const {edge,a,b}=segment;
   if(!filters.has(edge.type))continue;
   if(moving.has(edge.a.id)||moving.has(edge.b.id))dynamic.push(edge);
   else if(a&&b)fixed.push(segment);
  }
  previousFilters=new Set(filters);previousMoving=new Set(moving);
  const visibleSegments=[];
  previousGroup={dynamic,visible(width,height){
   let count=0;
   for(const segment of fixed)if(!segment.a.occluded&&!segment.b.occluded&&crossesViewport(segment.a,segment.b,width,height,4))visibleSegments[count++]=segment;
   visibleSegments.length=count;
   return visibleSegments;
  }};
  return previousGroup;
 }
 return {group};
}
function connections(atlas,screens,filters,width,height,moving=new Set()){
 const group=connectionView(atlas,screens).group(filters,moving);
 return {stationary:group.visible(width,height),dynamic:group.dynamic};
}
function blendColor(from,to,t){const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),a=rgb(from),b=rgb(to);return '#'+a.map((v,i)=>Math.round(mix(v,b[i],t)).toString(16).padStart(2,'0')).join('');}
// Tall phone screens use the packed world arrangement.
function atlasOptions(width,height){return {arrangement:height>width*1.25};}
const api={worldLayout,createAtlas,atlasOptions,transform,unproject,aimAt,closeFlightLens,orbit,dragOrbit,touchOrbit:dragOrbit,touchTurn,angleBetween,interpolateOrientation,overview,focus,area,makeWordFlight,sampleWordFlight,makeFlight,sampleFlight,zoomAt,clamp,glyphs,labelLines,fitLabel,blendColor,crossesViewport,connectionView,connections};if(typeof module!=='undefined'&&module.exports)module.exports=api;else {root.WordGalaxy=api;root.SozWorldShapes={layout:worldLayout};}
})(typeof window!=='undefined'?window:globalThis);
