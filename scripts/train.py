#!/usr/bin/env python3
"""Train using pinned VI.LLM.ASM NASM trainer. Export exact AGPT and portable C arrays."""
import pathlib,subprocess,sys,struct,math,hashlib,json,re
out=pathlib.Path(sys.argv[1]).resolve(); repo=pathlib.Path(sys.argv[2]).resolve()
subprocess.run(["make","train"],cwd=repo,check=True)
p=subprocess.run([str(repo/"build/asm-gpt-train"),"--data",str(out/"corpus.txt"),"--layers","2","--dim","32","--heads","2","--hidden","64","--batch","4","--seq","32","--steps","160","--lr","0.003","--seed","42","--eval-every","20","--eval-batches","8","--log-every","20","--sample-every","0","--plain","-t","1","--save",str(out/"homeai.ckpt")],cwd=repo,check=True,capture_output=True,text=True)
log=p.stdout+p.stderr;(out/"training.log").write_text(log);print(log)
loss=[float(x) for x in re.findall(r"val_loss=([0-9.]+)",log)]
assert len(loss)>=2 and all(map(math.isfinite,loss)) and loss[-1]<loss[0],loss
b=(out/"homeai.ckpt").read_bytes();assert len(b)==90048
magic,ver,V,D,L,H,F,T,step,P,eps,theta=struct.unpack_from("<4s7I2Q2f",b)
assert (magic,ver,V,D,L,H,F,T,step,P)==(b"AGPT",1,27,32,2,2,64,32,160,22368)
assert b[64:91]==b" abcdefghijklmnopqrstuvwxyz" and all(math.isfinite(x[0]) for x in struct.iter_unpack("<f",b[576:]))
def arr(name,fn):
 return "static const float "+name+"[T][HD/2]={"+",".join("{"+",".join(float(fn(t/theta**(2*i/(D//H)))).hex()+"f" for i in range(D//H//2))+"}" for t in range(T))+"};\n"
(out/"model.h").write_text(f"#define V {V}\n#define D {D}\n#define L {L}\n#define H {H}\n#define HD (D/H)\n#define F {F}\n#define T {T}\n#define P {P}\n#define STEPS {step}\n#define EPS {eps.hex()}f\n"+arr("RC",math.cos)+arr("RS",math.sin))
weights=[x[0] for x in struct.iter_unpack("<f",b[576:])]
(out/"weights.c").write_text("#include <stdint.h>\n_Alignas(16) const unsigned char home_header[576]={"+",".join(map(str,b[:576]))+"};\n_Alignas(16) const float home_weights[22368]={\n"+",\n".join(",".join(x.hex()+"f" for x in weights[i:i+16]) for i in range(0,len(weights),16))+"};\n")
(out/"model.json").write_text(json.dumps({"params":P,"steps":step,"bytes":len(b),"sha256":hashlib.sha256(b).hexdigest(),"validation_loss":loss,"scope":"synthetic smoke; no independent semantic accuracy"},indent=2))
