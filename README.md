 <div align="center"> Phantom Voice S2 </div>

<div align="center">
<img width="800" height="400" alt="G" src="https://github.com/WerewolfBX13/Phantom_Voice_S2/blob/edb84f09fa4a859bcc85fef40f6f7a65b8616b2a/banner.png" />
</div>

---

A WebUI for **Fish Speech S2 Pro GGUF** local inference ([`rodrigomt/s2-pro-gguf`](https://huggingface.co/rodrigomt/s2-pro-gguf)) running on [`s2.cpp`](https://github.com/rodrigomatta/s2.cpp). It supports text-to-speech and voice cloning.

---

## Quick Start

1. Clone this repository or download the zip file in releases.
2. Open CMD in Phantom S2 folder and Install npm dependencies, start the WebUI with:

```
npm install
npm run dev
```

3. You still need to compile [s2.cpp](https://github.com/rodrigomatta/s2.cpp). Start your compiled `s2.cpp` HTTP server:

```
.\build\bin\Release\s2.exe --server -m .\models\s2-pro-q8_0.gguf -t .\models\tokenizer.json -c 0 -ngl 36 -P 8080 --codec-follow-backend
```

4. Open `http://localhost:3000`, verify `http://127.0.0.1:8080` in the top **Server** dialog, and generate audio.

> **Optional remote access**: If you want to use it across your network, expose port `8080` with an HTTPS tunnel such as `cloudflared tunnel --url http://127.0.0.1:8080` and paste the generated `https://...trycloudflare.com` URL into the **Server** dialog.

## Quantization Guide

| File | Size | VRAM Target |
| :--- | :--- | :--- |
| `s2-pro-f16.gguf` | 9.3 GB | 12+ GB VRAM |
| `s2-pro-q8_0.gguf` | 5.3 GB | 8+ GB VRAM |
| `s2-pro-q6_k.gguf` | 4.3 GB | 6–8 GB VRAM |
| `s2-pro-q5_k_m.gguf` | 3.8 GB | 4–6 GB VRAM |
| `s2-pro-q4_k_m.gguf` | 3.4 GB | 3–4 GB VRAM / CPU |
| `s2-pro-q3_k.gguf` | 2.9 GB | < 3 GB VRAM |
| `s2-pro-q2_k.gguf` | 2.4 GB | < 3 GB VRAM |

All GGUF weights also require `tokenizer.json` (12 MB) from `rodrigomt/s2-pro-gguf`.

---

Fish Speech S2 supports [tag] prefix for emotions, although these might not really work with calm/monotonous reference audios. It is recommended to use description-based [shouting out angrily] type tags instead of single words and a high temperature/repetition penalty for better results.

---

## WebUI Preview

<div align="center">
<img width="800" height="400" alt="G" src="https://github.com/WerewolfBX13/Phantom_Voice_S2/blob/4570e44610b0fc503b88a855839a75cee8ce2506/screensho0t.png" />
</div>
<div align="center">
<img width="800" height="400" alt="G" src="https://github.com/WerewolfBX13/Phantom_Voice_S2/blob/4570e44610b0fc503b88a855839a75cee8ce2506/screenshots.png" />
</div>

## License & Attribution

- Inference engine: [`rodrigomatta/s2.cpp`](https://github.com/rodrigomatta/s2.cpp)
- GGUF weights: [`rodrigomt/s2-pro-gguf`](https://huggingface.co/rodrigomt/s2-pro-gguf) — distributed under the **Fish Audio Research License** (free for research and non-commercial use; commercial deployments require a separate license from Fish Audio).
