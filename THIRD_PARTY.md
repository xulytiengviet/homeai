# Attribution and dependency boundaries

HOMEAI original code: Long Ngo, MIT. The adapted JS/C AGPT forward pass comes from [VI.LLM.ASM at d43cb843d1730725c574ddeb2e9b4ebdffbdd8fc](https://github.com/xulytiengviet/vi.llm.asm/tree/d43cb843d1730725c574ddeb2e9b4ebdffbdd8fc), upstream MIT (Alexey Fateev and Long Ngo); retain LICENSE. NASM trainer is checked out separately at that revision. The original CVNSS4.0 converter 5.0 audit-safe is separately licensed by Long Ngo, not MIT; build uses the authorized pinned file and SHA, **does not redistribute converter in HOMEAI CDN**. Derived phrase table stores source CQN and CVSS, not converter source. User must have permission to use converter.

References only (not copied):
- [esp32-gpio-llm](https://github.com/manjunathshiva/esp32-gpio-llm) MIT; 312K, flash mapping and independent validator. README reports wrong-pin and false actuation failures; do not adopt its GPIO execution.
- [esp32-ai](https://github.com/slvDev/esp32-ai) MIT; PLE/flash, README uses 8MB PSRAM; not evidence of no-PSRAM HOMEAI.
- [BitNet](https://github.com/microsoft/BitNet) MIT; ternary research, not included. [bitnet-t5b](https://github.com/purpleskulll/bitnet-t5b) Apache-2.0, reference only.
- [SmartNLU](https://github.com/ducanhdt/SmartNLU), VN-SLU, Home Assistant Intents, distributed-ai, bitforge, SEA-G2P: reference only, dataset/license not cleared; do not import automatically. No real user speech or third-party corpus redistributed.
- B27-G2P, Bila-G2P, CVNSS-CIR, vLLM-ESP32-S3: future integration interfaces, not claimed connected.
