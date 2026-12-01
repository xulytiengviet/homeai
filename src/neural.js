/* Adapted from VI.LLM.ASM SDK (Long Ngo / MIT; see LICENSE and THIRD_PARTY.md). */
(function(root){"use strict";const A=" abcdefghijklmnopqrstuvwxyz",L=2,D=32,H=2,F=64,T=32,V=27,P=22368,HD=D/H;
function fromCheckpoint(buf){
if(!(buf instanceof ArrayBuffer)||buf.byteLength!==576+4*P)throw Error("Invalid checkpoint length");
const b=new Uint8Array(buf),v=new DataView(buf),u=i=>v.getUint32(i,true);
if(u(0)!==0x54504741||u(4)!==1||[V,D,L,H,F,T].some((n,i)=>u(8+4*i)!==n)||v.getBigUint64(32,true)!==160n||v.getBigUint64(40,true)!==BigInt(P))throw Error("AGPT smoke shape/version");
for(let i=0;i<V;i++){const c=A.charCodeAt(i);if(b[64+i]!==c||b[320+c]!==i)throw Error("Vocabulary mismatch")}
const eps=v.getFloat32(48,true),theta=v.getFloat32(52,true);if(!(eps>0&&eps<1&&theta>1&&theta<1e9))throw Error("Numerical config");
const w=new Float32Array(P);for(let i=0;i<P;i++){w[i]=v.getFloat32(576+4*i,true);if(!Number.isFinite(w[i]))throw Error("Non-finite weight")}
let off=0;const take=n=>{const x=w.subarray(off,off+n);off+=n;return x};
const emb=take(V*D),layers=Array.from({length:L},()=>({n1:take(D),q:take(D*D),k:take(D*D),v:take(D*D),o:take(D*D),n2:take(D),g:take(F*D),u:take(F*D),d:take(D*F)})),last=take(D),head=take(V*D);
if(off!==P)throw Error("weight layout");
function norm(x,w){let s=0;for(const i of x)s+=i*i;const inv=1/Math.sqrt(s/D+eps);return x.map((z,i)=>z*inv*w[i])}
function linear(x,w,n){return Array.from({length:n},(_,j)=>{let s=0;for(let i=0;i<x.length;i++)s+=x[i]*w[j*x.length+i];return s})}
function rope(x,pos){for(let h=0;h<H;h++)for(let i=0;i<HD/2;i++){let j=h*HD+i,k=j+HD/2,a=pos/Math.pow(theta,2*i/HD),c=Math.cos(a),s=Math.sin(a),u=x[j],v=x[k];x[j]=u*c-v*s;x[k]=v*c+u*s}return x}
function logitsFor(tokens){let x=tokens.map(i=>Array.from(emb.subarray(i*D,(i+1)*D)));
for(const l of layers){const n=x.map(z=>norm(z,l.n1)),q=n.map((z,i)=>rope(linear(z,l.q,D),i)),k=n.map((z,i)=>rope(linear(z,l.k,D),i)),v=n.map(z=>linear(z,l.v,D));
x=x.map((z,t)=>{const att=[];for(let h=0;h<H;h++){let o=h*HD,s=[];for(let u=0;u<=t;u++){let a=0;for(let j=0;j<HD;j++)a+=q[t][o+j]*k[u][o+j];s.push(a/Math.sqrt(HD))}const m=Math.max(...s),p=s.map(a=>Math.exp(a-m)),sum=p.reduce((a,b)=>a+b,0);for(let j=0;j<HD;j++){let a=0;for(let u=0;u<=t;u++)a+=p[u]/sum*v[u][o+j];att.push(a)}}const r=linear(att,l.o,D).map((a,i)=>a+z[i]),h2=norm(r,l.n2),g=linear(h2,l.g,F),u=linear(h2,l.u,F),a=g.map((v,i)=>v/(1+Math.exp(-v))*u[i]);return linear(a,l.d,D).map((a,i)=>a+r[i])})}
const logits=linear(norm(x.at(-1),last),head,V);if(logits.some(x=>!Number.isFinite(x)))throw Error("Non-finite logits");return logits}

return Object.freeze({params:P,context:T,logits(prompt){if(typeof prompt!=="string"||!prompt.length||prompt.length>4096||/[^a-z ]/.test(prompt))throw Error("Base27 context");return logitsFor(Array.from(prompt.slice(-T),c=>A.indexOf(c)))}})}
const api=Object.freeze({fromCheckpoint});if(typeof module==="object"&&module.exports)module.exports=api;else root.HomeNeural=api;})(globalThis);
