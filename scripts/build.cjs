// Build a finite audited phrase table and grouped synthetic dataset. No external dataset redistribution.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const out=process.argv[2]||"dist",codecPath=process.argv[3];if(!codecPath)throw Error("provide authorized converter path");
const bytes=fs.readFileSync(codecPath);if(crypto.createHash("sha256").update(bytes).digest("hex")!=="8137cdf0949444f5e7cec215befc9391d768701c9dafc5f93adcf3d0e58ba708")throw Error("converter hash");
const cv=require(path.resolve(codecPath));if(!cv.selfTest().ok)throw Error("converter test");
const domain=require("../data/domain.json"),core=require("../src/homeai.js");fs.mkdirSync(out,{recursive:true});
const project=s=>cv.fromCqn(s.normalize("NFC")).cvss.toLowerCase().replace(/[^a-z]+/g," ").trim();
const questions=[],responses=new Map(),rows={train:[],test:[]};
const add=(d,intent,text,split)=>{const cqn=text,base27=project(cqn);if(!base27)throw Error("empty");questions.push({key:d.id+"|"+core.norm(text),cqn,base27,intent,split})};
for(const d of domain.devices){for(const [intent,g] of Object.entries(domain.intents)){for(const split of ["train","test"])for(const q of g[split])add(d,intent,q,split)}for(const q of domain.unknown)add(d,"unknown",q,"test")}
for(const q of questions){const d=domain.devices.find(x=>q.key.startsWith(x.id+"|"));for(const state of domain.states)for(const interlock of [true,false]){const s={state,interlock,age_ms:0,minutes:15,temperature:40};for(const reply of core.candidates(d,q.intent,s)){const cvss=cv.fromCqn(reply).cvss,base27=project(reply);if(!base27)throw Error("response");responses.set(reply,{cqn:reply,cvss,base27});rows[q.split].push({device:d.id,input:q.cqn,input_base27:q.base27,intent:q.intent,state:s,response:reply,response_base27:base27,frame:q.base27+" "+d.id+" "+q.intent+" "+state+" "+(interlock?"yes":"no")+" zz ",synthetic:true})}}}
const table={schema:"homeai-lex-v1",codec:cv.VERSION,questions,responses:[...responses.values()]};
const write=(f,x)=>fs.writeFileSync(path.join(out,f),x);write("domain.json",JSON.stringify(domain));write("lexicon.json",JSON.stringify(table));for(const k of ["train","test"])write(k+".jsonl",rows[k].map(x=>JSON.stringify(x)).join("\n")+"\n");
// Trainer expects 90/10 split by byte. Calibration string establishes all 27 symbols; not a language sample.
const tr=rows.train.map(x=>x.frame+x.response_base27+" ").join("")+" abcdefghijklmnopqrstuvwxyz ",va=rows.test.map(x=>x.frame+x.response_base27+" ").join("");
const n=Math.ceil(tr.length/9),train=tr+" ".repeat(9*n-tr.length),val=va.repeat(Math.ceil(n/va.length)).slice(0,n);
write("corpus.txt",train+val);write("dataset.json",JSON.stringify({train:rows.train.length,test:rows.test.length,questions:questions.length,responses:responses.size,train_bytes:train.length,val_bytes:val.length,scope:"synthetic grouped fixture; exact matcher includes test phrases for demo, no held-out NLU claim",codec_sha256:crypto.createHash("sha256").update(bytes).digest("hex")},null,2));
console.log("dataset",rows.train.length,rows.test.length,responses.size);
