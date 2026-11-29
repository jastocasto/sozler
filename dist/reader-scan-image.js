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

function split(original,x) {
 return [crop(original,0,0,x,original.height),crop(original,x,0,original.width-x,original.height)];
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
   background[row*cols+column]=Math.max(115,sample[Math.floor(sample.length*.86)]??240);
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

function preview(original) {
 return new Promise(resolve=>resize(original,860).toBlob(resolve,'image/jpeg',.78));
}

root.SozReaderScanImage={fromFile,rotate,crop,split,resize,enhance,tilt,preview};
})(typeof window!=='undefined'?window:globalThis);
