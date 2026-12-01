/* MIT: scalar independent AGPT inference, bare-metal x86-64 or host reference.
   No libc in the kernel. Weights are the exact trained AGPT checkpoint. */
#include "model.h"
#include <math.h>
#include <string.h>
#include "homeai.h"
typedef unsigned char u8;
typedef unsigned int u32;
typedef unsigned long long u64;
extern const unsigned char home_checkpoint[90048];
#define ckpt_start home_checkpoint
#define ckpt_end (home_checkpoint+90048)
static float x[T][D],h[T][D],q[T][D],k[T][D],v[T][D],a[T][D],tmp[T][D],gate[F],up[F],scores[T],logits[V];
static u32 tok[T];
static u32 rd32(const u8*p){return (u32)p[0]|((u32)p[1]<<8)|((u32)p[2]<<16)|((u32)p[3]<<24);}
static u64 rd64(const u8*p){return (u64)rd32(p)|((u64)rd32(p+4)<<32);}
static float sqrtf0(float x){return sqrtf(x);}
static float ex(float z){if(z < -80) return 0;if(z>80)z=80;int n=0;while(z>0.34657359f){z-=0.69314718f;n++;}while(z< -0.34657359f){z+=0.69314718f;n--;}float s=1,term=1;for(int i=1;i<=10;i++){term*=z/i;s+=term;}while(n>0){s*=2;n--;}while(n<0){s*=0.5f;n++;}return s;}
static void norm(float *out,const float *in,const float *w){float s=0;for(int i=0;i<D;i++)s+=in[i]*in[i];s=1/sqrtf0(s/D+EPS);for(int i=0;i<D;i++)out[i]=in[i]*s*w[i];}
static void linear(float*out,const float*in,const float*w,int ni,int no){for(int j=0;j<no;j++){float s=0;for(int i=0;i<ni;i++)s+=in[i]*w[j*ni+i];out[j]=s;}}
static void rope(float *z,int pos){for(int head=0;head<H;head++)for(int i=0;i<HD/2;i++){int j=head*HD+i;float u=z[j],v0=z[j+HD/2],c=RC[pos][i],s=RS[pos][i];z[j]=u*c-v0*s;z[j+HD/2]=v0*c+u*s;}}
static int valid(void){const u8*p=ckpt_start;if((u64)(ckpt_end-p)!=576+4ull*P||rd32(p)!=0x54504741||rd32(p+4)!=1||rd32(p+8)!=V||rd32(p+12)!=D||rd32(p+16)!=L||rd32(p+20)!=H||rd32(p+24)!=F||rd32(p+28)!=T||rd64(p+40)!=P||rd64(p+32)!=STEPS)return 0;
for(int i=0;i<V;i++){int b=i?96+i:32;if(p[64+i]!=b||p[320+b]!=i)return 0;}
for(int i=0;i<P;i++)if((rd32(p+576+i*4)&0x7f800000u)==0x7f800000u)return 0;
return 1;}
static int next(int n){const float*w=(const float*)(ckpt_start+576);for(int t=0;t<n;t++)for(int j=0;j<D;j++)x[t][j]=w[tok[t]*D+j];w+=V*D;
for(int l=0;l<L;l++){const float*ln1=w;w+=D;const float*wq=w;w+=D*D;const float*wk=w;w+=D*D;const float*wv=w;w+=D*D;const float*wo=w;w+=D*D;const float*ln2=w;w+=D;const float*wg=w;w+=F*D;const float*wu=w;w+=F*D;const float*wd=w;w+=D*F;
for(int t=0;t<n;t++){norm(h[t],x[t],ln1);linear(q[t],h[t],wq,D,D);linear(k[t],h[t],wk,D,D);linear(v[t],h[t],wv,D,D);rope(q[t],t);rope(k[t],t);}
for(int t=0;t<n;t++)for(int head=0;head<H;head++){int off=head*HD;float max=-1e30f;for(int u=0;u<=t;u++){float s=0;for(int j=0;j<HD;j++)s+=q[t][off+j]*k[u][off+j];s/=sqrtf0(HD);scores[u]=s;if(s>max)max=s;}float sum=0;for(int u=0;u<=t;u++){scores[u]=ex(scores[u]-max);sum+=scores[u];}for(int j=0;j<HD;j++){float s=0;for(int u=0;u<=t;u++)s+=scores[u]/sum*v[u][off+j];a[t][off+j]=s;}}
for(int t=0;t<n;t++){linear(tmp[t],a[t],wo,D,D);for(int j=0;j<D;j++)x[t][j]+=tmp[t][j];norm(h[t],x[t],ln2);linear(gate,h[t],wg,D,F);linear(up,h[t],wu,D,F);for(int j=0;j<F;j++)gate[j]=gate[j]/(1+ex(-gate[j]))*up[j];linear(tmp[t],gate,wd,F,D);for(int j=0;j<D;j++)x[t][j]+=tmp[t][j];}}
norm(h[0],x[n-1],w);w+=D;linear(logits,h[0],w,D,V);int best=0;for(int j=1;j<V;j++)if(logits[j]>logits[best])best=j;return best;}

/* Read-only model; single caller (static workspace). No GPIO. */
int home_model_valid(void){return valid();}
int home_logits(const char *prompt,float out[27]){if(!prompt||!out)return 0;size_t n=strlen(prompt);if(!n||n>4096)return 0;for(size_t i=0;i<n;i++)if(prompt[i]!=' '&&(prompt[i]<'a'||prompt[i]>'z'))return 0;size_t start=n>T?n-T:0;for(size_t i=start;i<n;i++)tok[i-start]=prompt[i]==' '?0:(unsigned)(prompt[i]-'a'+1);next((int)(n-start));for(int j=0;j<V;j++){if(!isfinite(logits[j]))return 0;out[j]=logits[j];}return 1;}
