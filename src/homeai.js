/* HOMEAI core — MIT. Exact intent baseline, conditional safe grammar, no actuation. */
(function(root){"use strict";
const A=" abcdefghijklmnopqrstuvwxyz",VERSION="0.1.0", norm=s=>s.normalize("NFC").toLowerCase().trim().replace(/[?!.,]+$/g,"").replace(/\s+/g," ");
function domainCheck(d){if(d?.schema!=="homeai-domain-v1"||!Array.isArray(d.devices))throw Error("domain");return d}
function candidates(d,intent,s){
const deny=["Không đủ điều kiện an toàn.","Thiết bị chưa sẵn sàng."];
if(intent==="unknown")return ["Tôi chưa hiểu yêu cầu.","Xin nói rõ yêu cầu."];
if(intent==="stop")return ["Yêu cầu dừng đã được ghi nhận.","Đã nhận yêu cầu dừng."];
if(s.state==="fault")return ["Thiết bị đang báo lỗi.","Có lỗi thiết bị."];
if(s.state==="blocked"||!s.interlock)return deny;
if(intent==="start")return s.state==="running"?["Thiết bị đang hoạt động.","Máy đang chạy."]:["Yêu cầu khởi động cần xác nhận.","Cần xác nhận khởi động."];
if(intent==="time")return s.state==="running"&&Number.isInteger(s.minutes)?["Thời gian còn lại.","Còn thời gian hoạt động."]:["Chưa có thời gian còn lại.","Không có thời gian dự kiến."];
if(intent==="temperature")return d.id==="heater"&&Number.isInteger(s.temperature)?["Nhiệt độ hiện tại.","Nhiệt độ nước hiện tại."]:["Chưa có số đo nhiệt độ.","Không có số đo nhiệt độ."];
if(s.state==="done")return [d.done[0].toUpperCase()+d.done.slice(1)+".","Đã hoàn tất."];
if(s.state==="running")return ["Đang "+d.verb+".","Thiết bị đang hoạt động."];
return ["Thiết bị đang chờ.","Máy đang sẵn sàng."];
}
function create(domain,table){domainCheck(domain);if(table?.schema!=="homeai-lex-v1")throw Error("lexicon");const qmap=new Map(table.questions.map(x=>[x.key,x])),rmap=new Map(table.responses.map(x=>[x.cqn,x]));const devices=new Map(domain.devices.map(x=>[x.id,x]));
function recognize(input,device){if(typeof input!=="string"||input.length>256)throw Error("input");const key=norm(input),row=qmap.get(device+"|"+key);return row||{intent:"unknown",base27:"",cqn:input}}
function validateState(x){if(!x||!domain.states.includes(x.state)||typeof x.interlock!=="boolean"||!Number.isInteger(x.age_ms)||x.age_ms<0||x.age_ms>5000)throw Error("Trạng thái không hợp lệ hoặc đã cũ.");if(x.minutes!=null&&(!Number.isInteger(x.minutes)||x.minutes<0||x.minutes>1440))throw Error("minutes");if(x.temperature!=null&&(!Number.isInteger(x.temperature)||x.temperature<0||x.temperature>100))throw Error("temperature");return {...x}}
function plan(input,device,state){const d=devices.get(device);if(!d)throw Error("device");const s=validateState(state),q=recognize(input,device),intent=q.intent;let disposition="read_only";if(intent==="start")disposition=s.state==="fault"||s.state==="blocked"||!s.interlock?"denied":"confirmation_required";if(intent==="stop")disposition="stop_requested";if(intent==="unknown")disposition="denied";const permitted=candidates(d,intent,s).map(x=>{const v=rmap.get(x);if(!v)throw Error("missing response "+x);return v});if(new Set(permitted.map(x=>x.base27)).size!==permitted.length)throw Error("ambiguous response grammar");const frame=(q.base27+" "+device+" "+intent+" "+s.state+" "+(s.interlock?"yes":"no")+" zz ").trimStart();return {schema:"homeai-task-v1",device,intent,state:s,disposition,action:"none",frame,permitted,input:{original:input,base27:q.base27}}}
function finish(p,row,engine){let suffix="";if(p.intent==="time"&&p.state.state==="running"&&p.state.interlock&&Number.isInteger(p.state.minutes))suffix=" Còn "+p.state.minutes+" phút.";if(p.intent==="temperature"&&p.device==="heater"&&p.state.interlock&&!["fault","blocked"].includes(p.state.state)&&Number.isInteger(p.state.temperature))suffix=" "+p.state.temperature+" độ C.";return {...p,engine,generated_base27:row.base27,response:row.cqn+suffix,ir:{schema:"homeai-cir-v1",base27:row.base27,cqn:row.cqn,cvss:row.cvss,slots:suffix,source:"reviewed-response-grammar"},training_ready:false}}
function respond(input,device,state){const p=plan(input,device,state);return finish(p,p.permitted[0],"rule-baseline")}
async function generate(input,device,state,model,opts={}){const p=plan(input,device,state);if(!model||typeof model.logits!=="function")throw Error("model required");let prefix="",remaining=p.permitted.map(r=>({...r,wire:r.base27+" "}));const limit=Math.max(...remaining.map(r=>r.wire.length));for(let i=0;i<limit;i++){opts.signal?.throwIfAborted();const allowed=[...new Set(remaining.map(r=>r.wire[prefix.length]))].filter(Boolean);const scores=model.logits(p.frame+prefix);if(scores.length!==27||scores.some(x=>!Number.isFinite(x)))throw Error("logits");allowed.sort((a,b)=>scores[A.indexOf(b)]-scores[A.indexOf(a)]||A.indexOf(a)-A.indexOf(b));prefix+=allowed[0];remaining=remaining.filter(r=>r.wire.startsWith(prefix));const done=remaining.find(r=>r.wire===prefix);if(done)return finish(p,done,"transformer-22k-constrained");await new Promise(r=>setTimeout(r,0))}throw Error("incomplete grammar")}
function decodeIR(ir){if(ir?.schema!=="homeai-cir-v1")throw Error("IR");const row=rmap.get(ir.cqn);if(!row||row.base27!==ir.base27||row.cvss!==ir.cvss)throw Error("IR mismatch");return row.cqn}
return Object.freeze({version:VERSION,plan,respond,generate,decodeIR,devices:()=>domain.devices.map(x=>({...x}))})}
const api={create,candidates,norm,version:VERSION};if(typeof module==="object"&&module.exports)module.exports=api;else root.HomeAI=api;})(globalThis);
