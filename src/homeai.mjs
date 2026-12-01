import "./homeai.js";
import "./neural.js";
export const create=globalThis.HomeAI.create;
export const version=globalThis.HomeAI.version;
export const fromCheckpoint=globalThis.HomeNeural.fromCheckpoint;
export async function load(base=new URL(".",import.meta.url),{neural=false,signal}={}){
const url=new URL(base,import.meta.url);
const fetchFile=async name=>{const r=await fetch(new URL(name,url),{signal,credentials:"omit"});if(!r.ok)throw Error(name+" HTTP "+r.status);return r};
const [domain,lexicon]=await Promise.all(["domain.json","lexicon.json"].map(async name=>(await fetchFile(name)).json()));
const api=create(domain,lexicon);
if(!neural)return {api,model:null};
const report=await(await fetchFile("model.json")).json(),b=await(await fetchFile("homeai.ckpt")).arrayBuffer();
const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",b)),x=>x.toString(16).padStart(2,"0")).join("");
if(report.params!==22368||report.bytes!==b.byteLength||report.sha256!==hash)throw Error("AGPT manifest/checksum mismatch");
return {api,model:fromCheckpoint(b),report};
}
