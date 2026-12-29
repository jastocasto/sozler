// A two-layer bidirectional LSTM. Inputs are literal text positions, never
// sentence IDs. Each output estimates whether one base letter needs a mark.
import packed from './context-weights.js?v=99ee5e78dcf0c1d3';
const width=48,gates=width*4,channels=2*width;
const plain='eiougcs',marked='əıöüğçş';
function unpack([scale,body],size){
 const bytes=atob(body);
 if(!(scale>0)||bytes.length!==size)throw Error('Invalid keyboard model');
 const weights=new Float32Array(size);
 for(let i=0;i<size;i++)weights[i]=((bytes.charCodeAt(i)<<24)>>24)*scale;
 return weights;
}
const layers=packed[0].map(([x,h,b],i)=>[
 unpack(x,gates*(i<2?27:channels)),unpack(h,gates*width),unpack(b,gates)
]);
const head=unpack(packed[1],channels);
const sigmoid=x=>1/(1+Math.exp(-x));
function project(weights,src,offset,size,out){
 for(let i=0,k=0;i<gates;i++){
  let v=0;
  for(let j=0;j<size;j++)v+=weights[k++]*src[offset+j];
  out[i]+=v;
 }
}
export function logits(text){
 const length=text.length;
 let input,output;
 const hidden=new Float32Array(width),cell=new Float32Array(width),values=new Float32Array(gates);
 for(let layer=0;layer<4;layer++){
  const [x,h,bias]=layers[layer],reverse=layer%2;
  if(!reverse){
   input=output;
   output=new Float32Array(length*channels);
  }
  hidden.fill(0);cell.fill(0);
  for(let i=0;i<length;i++){
   const pos=reverse?length-i-1:i,offset=pos*channels;
   values.set(bias);
   if(layer<2){
    const letter=text.charCodeAt(pos)-96,base=letter>=1&&letter<=26?letter*gates:0;
    for(let j=0;j<gates;j++)values[j]+=x[base+j];
   }else project(x,input,offset,channels,values);
   project(h,hidden,0,width,values);
   for(let j=0;j<width;j++){
    cell[j]=sigmoid(values[j+width])*cell[j]+sigmoid(values[j])*Math.tanh(values[j+2*width]);
    hidden[j]=sigmoid(values[j+3*width])*Math.tanh(cell[j]);
   }
   output.set(hidden,offset+reverse*width);
  }
 }
 const result=new Float32Array(length);
 for(let i=0;i<length;i++){
  let z=packed[2];
  for(let j=0;j<channels;j++)z+=output[i*channels+j]*head[j];
  result[i]=z;
 }
 return result;
}

// The browser sends only normalized character sequences to this local worker.
if(typeof DedicatedWorkerGlobalScope!=='undefined'&&self instanceof DedicatedWorkerGlobalScope){
 self.onmessage=({data:{id,lines}})=>{
  const scores=lines.map(logits);
  self.postMessage({id,scores},scores.map(array=>array.buffer));
 };
}
