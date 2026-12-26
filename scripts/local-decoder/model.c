// Decode up to eight paths. Quantize activations per vector and reuse the pack bytes.
#include <wasm_simd128.h>
#include <stdint.h>
#define D 384
#define F 1536
#define N 128
#define B 8
#define S 48
#define VOC 32000
#define WEMB 16384
#define WB 12304896
#define AL __attribute__((aligned(16)))
#define FN(f) __attribute__((export_name(#f))) int f
typedef struct {
 int wq,bq,wk,bk,wv,bv,wo,bo,na,nb,w1,b1,w2,b2,fa,fb,w,wf,bf,ra,rb;
} Layer;
#include "weights.h"
__attribute__((import_module("env"),import_name("exp"))) extern float expo(float);
static AL int8_t model[31561787];
static AL float x[N*D],key[5][N*D],val[5][N*D],q[N*D],mix[N*D],a[N*F],b[N*D],position[192*D];
static AL float old[4][B*D],state[4][B*D],logits[B*VOC];
static AL int16_t quant[N*F];
static int ids[2*N],len;
#define PTR(off) ((float*)(model+(off)))
FN(weights)(void){return (int)model;}
FN(tokens)(void){return (int)ids;}
FN(pos)(void){return (int)position;}
FN(hidden)(void){return (int)x;}
FN(scores)(void){return (int)logits;}
static void dense(const float *restrict in,float *restrict out,int w,int bias,int m,int k,int n){
 float scale[N],pack=PTR(w+k*n)[0];
 for(int i=0;i<m;i++){
  const float *z=in+i*k;
  float top=1e-10f;
  for(int j=0;j<k;j++)top=__builtin_fmaxf(top,__builtin_fabsf(z[j]));
  float r=16383.f/top;
  scale[i]=1.f/(pack*r);
  for(int j=0;j<k;j+=8){
   v128_t t=wasm_f32x4_splat(r);
   v128_t u=wasm_i32x4_trunc_sat_f32x4(wasm_f32x4_nearest(wasm_f32x4_mul(t,wasm_v128_load(z+j))));
   v128_t v=wasm_i32x4_trunc_sat_f32x4(wasm_f32x4_nearest(wasm_f32x4_mul(t,wasm_v128_load(z+j+4))));
   wasm_v128_store(quant+i*k+j,wasm_i16x8_narrow_i32x4(u,v));
  }
 }
 // Dot products accumulate in four i32 lanes. Bound each lane by
 // 1536/4 * 16383 * 128, well below signed overflow.
 for(int i=0;i<m;i+=B){
  const int16_t *u=quant+i*k;
  for(int j=0;j<n;j++){
   v128_t d[B]={0};
   const int8_t *v=model+w+j*k;
   if(i+B<=m){
   for(int t=0;t<k;t+=16){
    v128_t pair=wasm_v128_load(v+t);
    v128_t lo=wasm_i16x8_extend_low_i8x16(pair);
    v128_t hi=wasm_i16x8_extend_high_i8x16(pair);
    #pragma clang loop unroll(full)
    for(int r=0;r<B;r++){
     const int16_t *h=u+r*k+t;
     v128_t y=wasm_i32x4_dot_i16x8(lo,wasm_v128_load(h));
     v128_t z=wasm_i32x4_dot_i16x8(hi,wasm_v128_load(h+8));
     d[r]=wasm_i32x4_add(d[r],wasm_i32x4_add(y,z));
    }
   }
   }else{
   for(int t=0;t<k;t+=16){
    v128_t pair=wasm_v128_load(v+t);
    v128_t lo=wasm_i16x8_extend_low_i8x16(pair);
    v128_t hi=wasm_i16x8_extend_high_i8x16(pair);
    #pragma clang loop unroll(full)
    for(int r=0;r<B;r++){
     if(i+r>=m)break;
     const int16_t *h=u+r*k+t;
     v128_t y=wasm_i32x4_dot_i16x8(lo,wasm_v128_load(h));
     v128_t z=wasm_i32x4_dot_i16x8(hi,wasm_v128_load(h+8));
     d[r]=wasm_i32x4_add(d[r],wasm_i32x4_add(y,z));
    }
   }
   }
   float shift=bias?PTR(bias)[j]:0;
   for(int r=0;r<B&&i+r<m;r++){
    v128_t y=d[r];
    float total=(float)wasm_i32x4_extract_lane(y,0)+wasm_i32x4_extract_lane(y,1)+wasm_i32x4_extract_lane(y,2)+wasm_i32x4_extract_lane(y,3);
    out[(i+r)*n+j]=total*scale[i+r]+shift;
   }
  }
 }
}
static void norm(int m,int scale,int bias){
 for(int i=0;i<m;i++){
  float *z=x+i*D;
  float avg=0,variance=0;
  for(int j=0;j<D;j++)avg+=(z[j]+=b[i*D+j]);
  avg/=D;
  for(int j=0;j<D;j++){float v=z[j]-avg;variance+=v*v;}
  float inv=1.f/__builtin_sqrtf(variance/D+1.e-6f);
  for(int j=0;j<D;j++)z[j]=(z[j]-avg)*inv*PTR(scale)[j]+PTR(bias)[j];
 }
}
static void encodeKV(const Layer *c,int layer){
 dense(x,key[layer],c->wk,c->bk,len,D,D);
 dense(x,val[layer],c->wv,c->bv,len,D,D);
}
static void attend(const Layer *c,int m,int layer){
 dense(x,q,c->wq,c->bq,m,D,D);
 for(int i=0;i<m;i++)for(int h=0;h<D;h+=S){
  float scores[N],best=-1.e30f,total=0;
  for(int j=0;j<len;j++){
   float z=0;
   for(int t=0;t<S;t++)z+=q[i*D+h+t]*key[layer][j*D+h+t];
   scores[j]=z*0.1443375673f;
   best=__builtin_fmaxf(best,scores[j]);
  }
  for(int j=0;j<len;j++)total+=(scores[j]=expo(scores[j]-best));
  float *o=mix+i*D+h;
  for(int t=0;t<S;t++)o[t]=0;
  for(int j=0;j<len;j++){
   float weight=scores[j]/total;
   for(int t=0;t<S;t++)o[t]+=weight*val[layer][j*D+h+t];
  }
 }
 dense(mix,b,c->wo,c->bo,m,D,D);
 norm(m,c->na,c->nb);
 dense(x,a,c->w1,c->b1,m,D,F);
 for(int i=0;i<m*F;i++)a[i]=__builtin_fmaxf(0,a[i]);
 dense(a,b,c->w2,c->b2,m,F,D);
 norm(m,c->fa,c->fb);
}
static void embed(int i,int token,int step){
 float scale=token<0?0:19.59591794f/PTR(WEMB+VOC*D)[0];
 const int8_t *e=model+WEMB+(token<0?0:token)*D;
 for(int j=0;j<D;j++)x[i*D+j]=e[j]*scale+position[step*D+j];
}
FN(encode)(int n){
 if(n<1||n>N)return -1;len=n;
 for(int i=0;i<n;i++){
  if((unsigned)ids[i]>=VOC)return -1;
  embed(i,ids[i],i);
 }
 for(int i=0;i<6;i++){
  encodeKV(enc+i,4);
  attend(enc+i,n,4);
 }
 for(int i=0;i<4;i++)encodeKV(dec+i,i);
 return 0;
}
FN(step)(int step,int m){
 if(m<1||m>B||step<0||step>=192||!len)return -1;
 for(int i=0;i<m;i++){
  if((unsigned)ids[i]>=VOC||(unsigned)ids[i+B]>=B)return -1;
  embed(i,step?ids[i]:-1,step);
 }
 for(int t=0;t<4;t++){
  const Layer *c=dec+t;
  dense(x,a,c->wf,c->bf,m,D,D);
  dense(x,b,c->w,0,m,D,D);
  for(int i=0;i<m;i++)for(int j=0;j<D;j++){
   int k=i*D+j;
   float f=1.f/(1.f+expo(-a[k]));
   float prev=step?old[t][ids[i+B]*D+j]:0;
   float value=prev*f+(1-f)*b[k];
   state[t][k]=value;
   b[k]=__builtin_fmaxf(value,0);
  }
  norm(m,c->ra,c->rb);
  attend(c,m,t);
 }
 for(int t=0;t<4;t++)for(int j=0;j<m*D;j++)old[t][j]=state[t][j];
 dense(x,logits,WEMB,WB,m,D,VOC);
 return 0;
}
