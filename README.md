# HOMEAI — CVNSS4.0 Nano Appliance AI

Vietnamese conditional intelligence for appliances. Experimental 0.1.0. Six devices: washer, rice cooker, heater, dishwasher, toilet, cleaner. No direct hardware control. All outputs explicitly action:none.

## Run
Linux x86-64 AVX2/FMA, Node 22, Python 3, NASM, gcc, make, binutils.
```sh
git clone https://github.com/xulytiengviet/homeai
cd homeai
git clone https://github.com/xulytiengviet/vi.llm.asm vendor/vi
git -C vendor/vi checkout d43cb843d1730725c574ddeb2e9b4ebdffbdd8fc
node scripts/build.cjs dist vendor/vi/07-vi-base27-lab/converter/CONVERTER.JS
python3 scripts/train.py dist vendor/vi
node tests/test.cjs dist
gcc -std=c11 -O2 -I firmware/main -I dist firmware/main/neural.c firmware/main/generate.c dist/weights.c tests/native.c -lm -o dist/native-test
dist/native-test
```
Build uses a pinned separately licensed converter; only derived table published. No external dataset imported. Synthetic records grouped by phrase; held-out data is not independent human-language testing; exact matcher intentionally recognizes both groups for demonstration, not a learned NLU benchmark. 50K is future target. Numeric slots sourced from state; no hardware action, no success confirmation.
## Architecture
CQN exact phrase → CVSS/Base27 → deterministic intent/state policy → approved response candidates → neural next-character logits masked to allowed response grammar → explicit CQN mapping and trusted numeric slots. 22,368 FP32 weights, 90,048 B AGPT, 32 symbols context. NASM training actual; constrained neural selection over approved finite language, not open-ended LLM. Native C reference uses static ~29 KiB activation arrays plus flash weights; no measured ESP32 memory yet. Context frames contain ASCII device/intent/state tags; they are control labels not Vietnamese text. Rule baseline is separate. API rejects stale state (>5s), invalid values and unknown commands. Never actuates.
## CDN
Pages target https://xulytiengviet.github.io/homeai/ (enable Pages Source: GitHub Actions if needed). Download package from site/cdn/v0.1.0. Use HTTPS/localhost. Version path experimental and rebuilt from pinned source.
```js
const base="https://xulytiengviet.github.io/homeai/cdn/v0.1.0/";
const d=await (await fetch(base+"domain.json")).json();
const l=await (await fetch(base+"lexicon.json")).json();
const api=HomeAI.create(d,l);
console.log(api.respond("Còn bao lâu","washer",{state:"running",interlock:true,age_ms:0,minutes:15}));
```
Load homeai.js and neural.js first. For neural use HomeNeural.fromCheckpoint(arrayBuffer) after checking model.json SHA-256; api.generate(question,device,state,model). All records are training_ready:false.
## ESP-IDF
`cp dist/{model.h,weights.c,fixtures.h} firmware/main/`; `cd firmware; idf.py set-target esp32s3; idf.py build`. App serial demo uses fixed safe candidates, no GPIO, no networking, no PSRAM allocation; sdkconfig defaults disable PSRAM. Host C runtime test compares exact output with JS on six device fixtures; it does not certify MCU build/flash, latency, heap or electrical safety. Hardware tests mandatory before production.
## Roadmap
Independent VN-SLU/SmartNLU licensing and held-out real speech; learned NLU with abstention; expanded audited phrase tables; 85K/150K/310K only if needed; INT8 and ternary QAT, measured SRAM/flash/latency; native G2P/KWS; signed firmware and independent safety validation. No claim Stable.

## ESM
```js
import {load} from 'https://xulytiengviet.github.io/homeai/cdn/v0.1.0/homeai.mjs';
const {api,model}=await load(undefined,{neural:true});
console.log(await api.generate('Còn bao lâu','washer',{state:'running',interlock:true,age_ms:0,minutes:15},model));
```
The CDN artifact is also uploaded to Actions (`homeai-cdn`); if Pages is not enabled, download it and serve the extracted site with `python -m http.server 8080`. Enable Settings → Pages → Source: GitHub Actions for public deployment. Verify and deploy jobs are distinct. No secret token stored.
