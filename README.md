# Phantom Voice S2

A Persona-styled Next.js WebUI studio, build configurator, and local audio vault for **Fish Speech S2 Pro GGUF** ([`rodrigomt/s2-pro-gguf`](https://huggingface.co/rodrigomt/s2-pro-gguf)) running on [`s2.cpp`](https://github.com/rodrigomatta/s2.cpp).

Eliminate manual CMake flags and repetitive `./build/s2` command typing—connect to your running `s2.cpp` HTTP server, manage zero-shot voice cloning references (`-pa` / `-pt`), export `CUDA` / `Vulkan` / `CPU` setup scripts, and archive generated `.wav` takes locally on disk.

## Features

- **Speech Synthesis Studio**: Switch between Standard Speaker (`-v`) and Zero-Shot Voice Clone (`-pa` / `-pt`), adjust `Temperature`, `Top-P`, and `Repetition Penalty`, and send synthesis jobs to your configured `s2.cpp` HTTP server.
- **Synchronized CLI Mirror**: Every studio input stays live-synced to an equivalent `./build/s2` CLI command you can copy in one click.
- **CUDA, Vulkan & CPU Build Wizard**: Pick your OS (`Linux Bash .sh` or `Windows PowerShell .ps1`), compute backend (`CUDA`, `Vulkan`, or `CPU`), and GPU VRAM tier (`< 3 GB` to `8+ GB`) to get the recommended `rodrigomt/s2-pro-gguf` quantization and export an end-to-end build + download + server launch script.
- **Local Voice Vault (`data/voices/`)**: Upload `.wav`, `.mp3`, `.ogg`, or `.flac` clips (or record directly from your microphone) paired with verbatim transcripts (`-pt`).
- **Generated Takes Archive (`data/outputs/`)**: Automatically saves generated `.wav` files to disk with inline playback, prompt search, mode filtering, one-click download, and settings reuse.

## Quick Start (Running Locally Outside AI Studio)

Because `s2.exe` / `s2` runs on `127.0.0.1:8080` on your own machine, **run Phantom Voice locally** (do not use a remote cloud preview to reach `127.0.0.1`):

1. Download or clone this repository to your PC (e.g. from GitHub or AI Studio's Download / Export to GitHub option).
2. Install dependencies and start the WebUI:

```bash
npm install
npm run dev
```

3. Start your compiled `s2.cpp` HTTP server in another terminal (for example on Windows with CUDA):

```powershell
.\build\bin\Release\s2.exe --server -m .\models\s2-pro-q8_0.gguf -t .\models\tokenizer.json -c 0 -ngl 36 -P 8080 --codec-follow-backend
```

4. Open `http://localhost:3000`, verify `http://127.0.0.1:8080` in the top **Server** dialog, and generate audio.

> **Optional remote preview access**: If you want to test from the hosted AI Studio preview instead of running `npm run dev` locally, expose port `8080` with an HTTPS tunnel such as `cloudflared tunnel --url http://127.0.0.1:8080` and paste the generated `https://...trycloudflare.com` URL into the **Server** dialog.

## `rodrigomt/s2-pro-gguf` Quantization Guide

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

## License & Attribution

- Inference engine: [`rodrigomatta/s2.cpp`](https://github.com/rodrigomatta/s2.cpp)
- GGUF weights: [`rodrigomt/s2-pro-gguf`](https://huggingface.co/rodrigomt/s2-pro-gguf) — distributed under the **Fish Audio Research License** (free for research and non-commercial use; commercial deployments require a separate license from Fish Audio).
