/* Prepare photographs for the on-device page scanner. */
(function(root){
'use strict';

function canvas(width,height) {
 const image=root.document.createElement('canvas');
 image.width=Math.max(1,Math.round(width));image.height=Math.max(1,Math.round(height));
 return image;
}

function context(image) {
 return image.getContext('2d',{alpha:false,willReadFrequently:true});
}

async function fromFile(file) {
 const uri=root.URL.createObjectURL(file);
 try {
  const photo=new root.Image();
  await new Promise((resolve,reject)=>{
   photo.onload=resolve;
   photo.onerror=()=>reject(new Error('This photo could not open. Choose a JPEG or PNG image.'));
   photo.src=uri;
  });
  const scale=Math.min(1,3000/Math.max(photo.naturalWidth,photo.naturalHeight));
  const image=canvas(photo.naturalWidth*scale,photo.naturalHeight*scale);
  context(image).drawImage(photo,0,0,image.width,image.height);
  return image;
 } finally {root.URL.revokeObjectURL(uri);}
}

function rotate(original,degrees) {
 if (!degrees) return original;
 const w=original.width,h=original.height,angle=degrees*Math.PI/180;
 const image=canvas(Math.abs(w*Math.cos(angle))+Math.abs(h*Math.sin(angle)),Math.abs(h*Math.cos(angle))+Math.abs(w*Math.sin(angle)));
 const paint=context(image);
 paint.fillStyle='#fff';paint.fillRect(0,0,image.width,image.height);
 paint.translate(image.width/2,image.height/2);paint.rotate(angle);
 paint.drawImage(original,-w/2,-h/2);
 return image;
}

function crop(original,left,top,width,height) {
 const image=canvas(width,height);
 context(image).drawImage(original,left,top,width,height,0,0,image.width,image.height);
 return image;
}

function split(original,x,binding) {
 if(!binding)return [crop(original,0,0,x,original.height),crop(original,x,0,original.width-x,original.height)];
 const h=original.height,padding=Math.round(original.width*.008);
 const left=canvas(x+padding,h),right=canvas(original.width-x+padding,h),a=context(left),b=context(right);
 for(const paint of [a,b]){paint.fillStyle='#fff';paint.fillRect(0,0,paint.canvas.width,h);}
 for(let y=0;y<h;y+=3){
  const seam=Math.round(binding.top+(binding.bottom-binding.top)*y/h),height=Math.min(3,h-y);
  a.drawImage(original,0,y,seam+padding,height,x-seam,y,seam+padding,height);
  const start=seam-padding,remaining=original.width-start;
  b.drawImage(original,start,y,remaining,height,0,y,remaining,height);
 }
 return [left,right];
}

function gutter(original) {
 const image=resize(original,1250),{width:w,height:h}=image;
 if(w<300||h<300)return null;
 const pixels=context(image).getImageData(0,0,w,h).data;
 const flank=Math.max(6,Math.round(w*.008)), first=Math.floor(h*.085),last=Math.floor(h*.94);
 const sums=new Float32Array(w*h);
 for(let y=first;y<last;y+=3){
  let sum=0;
  for(let x=0;x<w;x++){sum+=luminance(pixels,(y*w+x)*4);sums[y*w+x]=sum;}
 }
 const bands=[];
 for(let band=0;band<7;band++){
  const mid=h*(.17+band*.11),from=first+Math.ceil((mid-h*.075-first)/3)*3,to=Math.min(last,mid+h*.075);
  let best=7,cut=0;
  for(let x=Math.floor(w*.16);x<w*.86;x++){
   let score=0,n=0;
   for(let y=from;y<to;y+=3){
    const index=y*w+x;
    const center=(sums[index+2]-sums[index-3])/5;
    const left=(sums[index-flank]-sums[index-2*flank])/flank;
    const right=(sums[index+2*flank]-sums[index+flank])/flank;
    if(Math.min(left,right)<64)continue;
    score+=Math.max(-10,Math.min(28,Math.min(left,right)-center));n++;
   }
   score/=Math.ceil((to-from)/3);
   if(n>=(to-from)*.20&&score>best){best=score;cut=x;}
  }
  if(cut)bands.push({x:cut,y:mid,score:best});
 }
 // A true binding runs through several bands, even on a slanted spread.
 let support=[],weight=0;
 for(const a of bands)for(const b of bands){
  if(b.y-a.y<h*.29)continue;
  const slope=(b.x-a.x)/(b.y-a.y);
  if(Math.abs(slope)>.22)continue;
  const matching=bands.filter(p=>Math.abs(p.x-a.x-(p.y-a.y)*slope)<Math.max(6,w*.014));
  const mass=matching.reduce((sum,p)=>sum+p.score,0);
  if(matching.length>=4&&mass>weight){support=matching;weight=mass;}
 }
 if(!support.length)return null;
 const x=support.reduce((sum,p)=>sum+p.x,0)/support.length,y=support.reduce((sum,p)=>sum+p.y,0)/support.length;
 const slope=support.reduce((sum,p)=>sum+(p.x-x)*(p.y-y),0)/support.reduce((sum,p)=>sum+(p.y-y)**2,0);
 const scale=original.width/w;
 const top=Math.max(w*.10,x-y*slope),bottom=Math.min(w*.90,x+(h-y)*slope);
 if(Math.min(top,bottom)<w*.1||Math.max(top,bottom)>w*.9)return null;
 return {top:top*scale,bottom:bottom*scale,cut:Math.round((top+bottom)/2*scale)};
}

function resize(original,maxEdge) {
 const scale=Math.min(1,maxEdge/Math.max(original.width,original.height));
 if (scale===1) return original;
 const image=canvas(original.width*scale,original.height*scale);
 context(image).drawImage(original,0,0,image.width,image.height);
 return image;
}

function luminance(pixels,offset) {
 return (77*pixels[offset]+150*pixels[offset+1]+29*pixels[offset+2])>>8;
}

function enhance(original) {
 const image=canvas(original.width,original.height),paint=context(image);
 paint.drawImage(original,0,0);
 const {width:w,height:h}=image,block=paint.getImageData(0,0,w,h),pixels=block.data;
 const step=Math.max(36,Math.round(Math.min(w,h)/16)),cols=Math.ceil(w/step),rows=Math.ceil(h/step);
 const background=new Uint8Array(cols*rows);
 for(let row=0;row<rows;row++){
  for(let column=0;column<cols;column++){
   const sample=[];
   for(let y=row*step+3;y<Math.min(h,(row+1)*step);y+=6){
    for(let x=column*step+3;x<Math.min(w,(column+1)*step);x+=6)sample.push(luminance(pixels,4*(y*w+x)));
   }
   sample.sort((a,b)=>a-b);
   background[row*cols+column]=Math.max(55,sample[Math.floor(sample.length*.86)]??240);
  }
 }
 for(let y=0;y<h;y++){
  const gy=Math.max(0,Math.min(rows-1,y/step-.5)),a=Math.floor(gy),b=Math.min(rows-1,a+1),v=gy-a;
  for(let x=0;x<w;x++){
   const gx=Math.max(0,Math.min(cols-1,x/step-.5)),c=Math.floor(gx),d=Math.min(cols-1,c+1),u=gx-c;
   const upper=background[a*cols+c]*(1-u)+background[a*cols+d]*u;
   const lower=background[b*cols+c]*(1-u)+background[b*cols+d]*u;
   const i=4*(y*w+x),white=upper*(1-v)+lower*v;
   const value=Math.min(255,Math.max(0,(luminance(pixels,i)/white-.18)*310));
   pixels[i]=value;pixels[i+1]=value;pixels[i+2]=value;
  }
 }
 paint.putImageData(block,0,0);
 return image;
}

function tilt(original) {
 const image=resize(original,520),{width:w,height:h}=image;
 const pixels=context(image).getImageData(0,0,w,h).data,points=[];
 for(let y=Math.floor(h*.14);y<h*.88;y+=2){
  for(let x=Math.floor(w*.13);x<w*.87;x+=2){
   const i=4*(y*w+x);
   if (luminance(pixels,i)<150&&luminance(pixels,i+12)>195) points.push([x-w/2,y]);
  }
 }
 if (points.length<90) return 0;
 function score(degrees){
  const line=new Uint16Array(h+2),slope=Math.tan(degrees*Math.PI/180);
  for(const [x,y] of points){
   const row=Math.round((y+slope*x)*.56);
   if(row>=0&&row<line.length)line[row]++;
  }
  return line.reduce((total,n)=>total+n*n,0);
 }
 const base=score(0);let preferred=0,best=base;
 for(let angle=-8;angle<=8;angle++){
  if(!angle)continue;
  const value=score(angle);
  if(value>best){preferred=angle;best=value;}
 }
 return best>base*1.22?preferred:0;
}

// A book gutter bends horizontal text by different amounts at the top and
// bottom of the picture. Match ink profiles between adjacent narrow strips.
function flatten(original) {
 const sample=resize(original,880), {width:w,height:h}=sample;
 if (w<160||h<240) return null;
 const pixels=context(sample).getImageData(0,0,w,h).data;
 const count=25, step=w/(count+1), radius=Math.round(step*.58);
 const profiles=Array.from({length:count},(_,i)=>{
  const x=Math.round((i+1)*step),ink=new Float32Array(h);
  for(let y=0;y<h;y++){
   let sum=0, switches=0, prior=false;
   for(let column=x-radius;column<=x+radius;column++){
    const value=pixels[(y*w+column)*4], on=value<165;
    if(on)sum+=1-value/255;
    if(on!==prior)switches++;
    prior=on;
   }
   ink[y]=switches>=2&&sum<radius*1.2?sum:0;
  }
  return ink.map((value,y)=>(value*2+(ink[y-1]||0)+(ink[y+1]||0))*.25);
 });
 const bands=11, start=Math.round(h*.10), interval=h*.80/(bands-1), windowSize=Math.round(h*.088);
 const center=(count-1)/2,maxLag=Math.max(3,Math.min(14,Math.round(h*.012)));
 const shifts=profiles.map(()=>new Float32Array(bands));
 let samples=0,change=0;
 function follow(i,previous) {
  const estimates=shifts[i], base=shifts[previous], a=profiles[previous], b=profiles[i];
  const accepted=[];
  for(let j=0;j<bands;j++){
   const mid=Math.round(start+j*interval+base[j]),lo=Math.max(maxLag,mid-windowSize),hi=Math.min(h-maxLag,mid+windowSize);
   let best=-Infinity, chosen=0, total=0, energy=0;
   for(let y=lo;y<hi;y++){total+=a[y];energy+=a[y]*a[y];}
   if(total<windowSize*.24)continue;
   const n=hi-lo, variance=energy-total*total/n;
   if(variance<12)continue;
   for(let lag=-maxLag;lag<=maxLag;lag++){
    let dot=0, sum=0, square=0;
    for(let y=lo;y<hi;y++) {const v=b[y+lag];dot+=a[y]*v;sum+=v;square+=v*v;}
    const denom=variance*(square-sum*sum/n);
    const score=denom>0?(dot-total*sum/n)/Math.sqrt(denom)-Math.abs(lag)*.017:-1;
    if(score>best){best=score;chosen=lag;}
   }
   if(best>=.40)accepted.push([j,chosen]);
  }
  if(accepted.length>=3){
   samples+=accepted.length;
   // Very small independent shifts come from the characters in each strip.
   // A page bend varies vertically, so smooth the measurements down the page.
   for(let j=0;j<bands;j++){
    let total=0,weight=0;
    for(const [row,lag] of accepted){
     const influence=1/(1+(row-j)**2);
     total+=lag*influence;weight+=influence;
    }
    estimates[j]=base[j]+total/weight;
    change=Math.max(change,Math.abs(estimates[j]));
   }
  } else estimates.set(base);
 }
 for(let i=center+1;i<count;i++)follow(i,i-1);
 for(let i=center-1;i>=0;i--)follow(i,i+1);
 if(samples<25||change<2.6)return null;

 const output=canvas(original.width,original.height),paint=context(output),source=context(original);
 const W=original.width,H=original.height,input=source.getImageData(0,0,W,H).data,buffer=paint.createImageData(W,H);
 const scale=H/h;
 for(let x=0;x<W;x++){
  const at=Math.max(0,Math.min(count-1,(x/W*w)/step-1)),left=Math.floor(at),right=Math.min(count-1,left+1),fraction=at-left;
  for(let y=0;y<H;y++){
   const region=Math.max(0,Math.min(bands-1,(y/scale-start)/interval));
   const top=Math.floor(region),bottom=Math.min(bands-1,top+1),f=region-top;
   const first=shifts[left][top]*(1-f)+shifts[left][bottom]*f;
   const second=shifts[right][top]*(1-f)+shifts[right][bottom]*f;
   const row=y+(first*(1-fraction)+second*fraction)*scale;
   const index=(y*W+x)*4, near=Math.floor(row), blend=row-near;
   const v=near>=0&&near+1<H?input[(near*W+x)*4]*(1-blend)+input[((near+1)*W+x)*4]*blend:255;
   buffer.data[index]=buffer.data[index+1]=buffer.data[index+2]=v;buffer.data[index+3]=255;
  }
 }
 paint.putImageData(buffer,0,0);
 return output;
}

// Isolated chapter labels contain only a few digits. OCR may swallow a thin
// leading digit, even when its bounding box encloses both glyphs.
function digitGlyphs(image,{x0,y0,x1,y1}) {
 const w=x1-x0,h=y1-y0;
 if(w<4||h<6||w>h*3)return [];
 const pixels=context(image).getImageData(x0,y0,w,h).data;
 const values=[];
 for(let i=0;i<w*h;i++)values.push(luminance(pixels,i*4));
 values.sort((a,b)=>a-b);
 const threshold=values[Math.floor(values.length*.08)]*.5+values[Math.floor(values.length*.86)]*.5;
 const groups=[];let start=null;
 for(let x=0;x<=w;x++){
  let ink=0;
  if(x<w)for(let y=0;y<h;y++)if(luminance(pixels,4*(y*w+x))<threshold)ink++;
  if(ink>=Math.max(1,h*.032)){if(start===null)start=x;}
  else if(start!==null){if(x-start>=2)groups.push([start,x]);start=null;}
 }
 if(groups.length<2||groups.length>3)return [];
 return groups.map(([lo,hi])=>{
  const scale=54/h,width=Math.ceil((hi-lo)*scale),letter=canvas(width+28,82),p=context(letter);
  p.fillStyle='white';p.fillRect(0,0,letter.width,letter.height);
  p.drawImage(image,x0+lo,y0,hi-lo,h,14,14,width,54);
  const stems=[];
  for(const ratio of [.28,.39,.5,.61,.72]){
   const y=Math.floor(h*ratio),ink=[];
   for(let x=lo;x<hi;x++)if(luminance(pixels,4*(y*w+x))<threshold)ink.push(x);
   if(ink.length&&ink.at(-1)-ink[0]<h*.23)stems.push((ink[0]+ink.at(-1))/2);
  }
  const one=hi-lo<=h*.63&&stems.length===5&&Math.max(...stems)-Math.min(...stems)<h*.09;
  return {image:letter,one};
 });
}

// A slender printed "11" often comes back as "ili". Count the separated ink
// strokes halfway up this isolated label, away from the serifs.
function repeatedOnes(image,bbox) {
 const {x0,y0,x1,y1}=bbox,width=x1-x0,height=y1-y0;
 if(width<4||height<6||width>height*1.65)return '';
 const pixels=context(image).getImageData(x0,y0,width,height).data,counts=[];
 for(const fraction of [.34,.47,.60,.72]){
  const y=Math.floor(height*fraction),values=Array.from({length:width},(_,x)=>luminance(pixels,4*(y*width+x)));
  const low=Math.min(...values),high=Math.max(...values),threshold=low+(high-low)*.54;
  if(high-low<28)continue;
  let count=0,ink=false;
  for(const value of values){
   if(value<threshold&&!ink)count++;
   ink=value<threshold;
  }
  counts.push(count);
 }
 const strokes=counts.find(n=>n>=1&&n<=3&&counts.filter(value=>value===n).length>=3);
 return strokes?'1'.repeat(strokes):'';
}

// Positive signed correlation of vertical stroke edges distinguishes slanted
// print even when the LSTM recognizer supplies no font attributes.
function measureSlant(image) {
 const {width:w,height:h}=image,pixels=context(image).getImageData(0,0,w,h).data;
 const edges=new Int8Array(w*h);
 for(let y=0;y<h;y++){
  for(let x=0;x<w-1;x++){
   const n=y*w+x,gradient=luminance(pixels,n*4+4)-luminance(pixels,n*4);
   edges[n]=Math.sign(gradient)*Math.min(80,Math.max(0,Math.abs(gradient)-8));
  }
 }
 return ({x0,y0,x1,y1})=>{
  x0=Math.max(0,x0);x1=Math.min(w-1,x1);y0=Math.max(0,y0);y1=Math.min(h,y1);
  const height=y1-y0;
  if(height<7||x1-x0<7||height>h*.09)return null;
  const dy=Math.max(3,Math.round(height*.3)),range=Math.round(dy*.8);
  let best=0,shift=0;
  for(let dx=-range;dx<=range;dx++){
   let score=0;
   for(let y=y0;y<y1-dy;y++){
    const first=y*w,second=(y+dy)*w;
    for(let x=x0+Math.max(dx,0);x<x1+Math.min(dx,0);x++){
     score+=edges[first+x]*edges[second+x-dx];
    }
   }
   if(score>best){best=score;shift=dx;}
  }
  return best>0?shift/dy:null;
 };
}

// Lay the recognized words on straight, well-spaced baselines for a second
// reading. The grayscale pixels come from the photo; the first pass only
// supplies their locations and the angle of slanted type.
function typesetScan(image,rows) {
 const entries=[];
 let y=12,maxWidth=0;
 for(const row of rows){
  let x=12;
  const words=(row.words||[]).filter(w=>w.bbox&&w.text?.trim());
  if(!words.length)continue;
  const heights=words.map(w=>w.bbox.y1-w.bbox.y0).sort((a,b)=>a-b);
  const size=heights[Math.floor(heights.length/2)];
  if(size<=0)continue;
  const scale=Math.min(2.25,Math.max(.65,34/size)),height=Math.ceil(Math.max(...heights)*scale)+22;
  for(const word of words){
   const b=word.bbox,h=b.y1-b.y0,w=b.x1-b.x0;
   const bottoms=(word.symbols||[]).filter(c=>/^[abelmnrsuvwxzəhıkilt]$/iu.test(c.text)).map(c=>c.bbox.y1).sort((a,b)=>a-b);
   const base=bottoms[Math.floor(bottoms.length/2)]??b.y1;
   const shift=word.italic ? .3 : 0,pad=2;
   const drawX=x+Math.ceil((h*shift+pad)*scale),drawY=y+height*.73-(base-b.y0)*scale;
   const right=drawX+Math.ceil((w+pad)*scale);
   entries.push({word,drawX,drawY,shift,scale,x,right,y,bottom:y+height});
   x=right+Math.max(9,Math.ceil(size*scale*.25));
  }
  y+=height;maxWidth=Math.max(maxWidth,x);
 }
 if(!entries.length||maxWidth*y>12500000)return null;
 const strip=canvas(maxWidth,y+8),paint=context(strip);
 paint.fillStyle='white';paint.fillRect(0,0,strip.width,strip.height);
 for(const e of entries){
  const {x0,y0,x1,y1}=e.word.bbox,w=x1-x0,h=y1-y0;
  paint.setTransform(e.scale,0,e.shift*e.scale,e.scale,e.drawX-h*e.shift*e.scale,e.drawY);
  paint.drawImage(image,x0-1,y0-1,w+2,h+2,-1,-1,w+2,h+2);
 }
 return {image:strip,entries};
}

function preview(original) {
 return new Promise(resolve=>resize(original,860).toBlob(resolve,'image/jpeg',.78));
}

root.SozReaderScanImage={fromFile,rotate,crop,split,resize,gutter,enhance,tilt,flatten,measureSlant,digitGlyphs,repeatedOnes,typesetScan,preview};
})(typeof window!=='undefined'?window:globalThis);
