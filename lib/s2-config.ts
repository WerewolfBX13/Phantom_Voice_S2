export type ComputeBackend = 'cuda' | 'vulkan' | 'cpu';

export type VramTier = 'cpu-only' | '3-4gb' | '4-6gb' | '6-8gb' | '8gb-plus';

export type OsTarget = 'linux' | 'windows';

export type QuantId =
  | 'f16'
  | 'q8_0'
  | 'q6_k'
  | 'q5_k_m'
  | 'q4_k_m'
  | 'q3_k'
  | 'q2_k';

export interface QuantSpec {
  id: QuantId;
  filename: string;
  sizeLabel: string;
  sizeGb: number;
  recommendedVram: string;
  qualityNote: string;
}

export const HF_REPO_ID = 'rodrigomt/s2-pro-gguf';
export const S2_CPP_REPO_URL = 'https://github.com/rodrigomatta/s2.cpp.git';
export const TOKENIZER_FILENAME = 'tokenizer.json';
export const TOKENIZER_SIZE_LABEL = '12 MB';

export const QUANT_CATALOG: readonly QuantSpec[] = [
  {
    id: 'f16',
    filename: 's2-pro-f16.gguf',
    sizeLabel: '9.3 GB',
    sizeGb: 9.3,
    recommendedVram: '12+ GB VRAM',
    qualityNote: 'Full half-precision reference weights and codec.',
  },
  {
    id: 'q8_0',
    filename: 's2-pro-q8_0.gguf',
    sizeLabel: '5.3 GB',
    sizeGb: 5.3,
    recommendedVram: '8+ GB VRAM',
    qualityNote: 'Near-lossless fidelity for 8 GB+ GPUs.',
  },
  {
    id: 'q6_k',
    filename: 's2-pro-q6_k.gguf',
    sizeLabel: '4.3 GB',
    sizeGb: 4.3,
    recommendedVram: '6–8 GB VRAM',
    qualityNote: 'Balanced quality and speed for 6–8 GB GPUs.',
  },
  {
    id: 'q5_k_m',
    filename: 's2-pro-q5_k_m.gguf',
    sizeLabel: '3.8 GB',
    sizeGb: 3.8,
    recommendedVram: '4–6 GB VRAM',
    qualityNote: 'Sweet spot for mid-range 4–6 GB GPUs.',
  },
  {
    id: 'q4_k_m',
    filename: 's2-pro-q4_k_m.gguf',
    sizeLabel: '3.4 GB',
    sizeGb: 3.4,
    recommendedVram: '3–4 GB VRAM',
    qualityNote: 'Compact 4-bit quant; also best starting point for CPU.',
  },
  {
    id: 'q3_k',
    filename: 's2-pro-q3_k.gguf',
    sizeLabel: '2.9 GB',
    sizeGb: 2.9,
    recommendedVram: '< 3 GB VRAM',
    qualityNote: 'Ultra-compact; noticeable quality trade-off.',
  },
  {
    id: 'q2_k',
    filename: 's2-pro-q2_k.gguf',
    sizeLabel: '2.4 GB',
    sizeGb: 2.4,
    recommendedVram: '< 3 GB VRAM',
    qualityNote: 'Minimum footprint; experimental low-bit compression.',
  },
];

export const BACKEND_OPTIONS: readonly {
  id: ComputeBackend;
  label: string;
  cmakeFlag: string;
  summary: string;
}[] = [
  {
    id: 'cuda',
    label: 'NVIDIA CUDA',
    cmakeFlag: '-DS2_CUDA=ON',
    summary: 'Fastest GPU inference on NVIDIA cards with CUDA Toolkit.',
  },
  {
    id: 'vulkan',
    label: 'Vulkan GPU',
    cmakeFlag: '-DS2_VULKAN=ON',
    summary: 'Cross-vendor GPU acceleration for AMD, Intel, and NVIDIA.',
  },
  {
    id: 'cpu',
    label: 'CPU Only',
    cmakeFlag: '',
    summary: 'Zero GPU required; portable C++ build (slower inference).',
  },
];

export const VRAM_TIERS: readonly {
  id: VramTier;
  label: string;
  detail: string;
}[] = [
  { id: '8gb-plus', label: '8+ GB VRAM', detail: 'High headroom for q8_0 / f16' },
  { id: '6-8gb', label: '6–8 GB VRAM', detail: 'Optimal for q6_k' },
  { id: '4-6gb', label: '4–6 GB VRAM', detail: 'Optimal for q5_k_m' },
  { id: '3-4gb', label: '3–4 GB VRAM', detail: 'Optimal for q4_k_m' },
  { id: 'cpu-only', label: '< 3 GB / CPU', detail: 'q4_k_m or q3_k / q2_k' },
];

export function getQuantById(id: QuantId): QuantSpec {
  return QUANT_CATALOG.find((q) => q.id === id) ?? QUANT_CATALOG[2];
}

export function recommendQuant(
  backend: ComputeBackend,
  vramTier: VramTier
): { quant: QuantSpec; reason: string } {
  if (backend === 'cpu') {
    const quant = vramTier === 'cpu-only' ? getQuantById('q4_k_m') : getQuantById('q4_k_m');
    return {
      quant,
      reason:
        'CPU inference favors q4_k_m for manageable RAM bandwidth while preserving clear speech.',
    };
  }

  switch (vramTier) {
    case '8gb-plus':
      return {
        quant: getQuantById('q8_0'),
        reason: '8+ GB VRAM comfortably fits q8_0 (~5.3 GB) plus KV-cache overhead.',
      };
    case '6-8gb':
      return {
        quant: getQuantById('q6_k'),
        reason: '6–8 GB VRAM pairs best with q6_k (~4.3 GB) without spilling to system RAM.',
      };
    case '4-6gb':
      return {
        quant: getQuantById('q5_k_m'),
        reason: '4–6 GB VRAM fits q5_k_m (~3.8 GB) cleanly with room for audio buffers.',
      };
    case '3-4gb':
      return {
        quant: getQuantById('q4_k_m'),
        reason: '3–4 GB VRAM requires q4_k_m (~3.4 GB) to stay inside GPU memory.',
      };
    case 'cpu-only':
    default:
      return {
        quant: getQuantById('q3_k'),
        reason: 'Under 3 GB VRAM needs q3_k (~2.9 GB) or q2_k to prevent allocation errors.',
      };
  }
}

export interface SetupScriptOptions {
  os: OsTarget;
  backend: ComputeBackend;
  quantId: QuantId;
  host: string;
  port: number;
  modelDir: string;
}

export interface GeneratedSetupCommands {
  cloneCmd: string;
  cmakeCmd: string;
  buildCmd: string;
  downloadCmd: string;
  launchCmd: string;
  fullScript: string;
  scriptFilename: string;
}

function sanitizeShellToken(value: string, fallback: string): string {
  const cleaned = value.trim().replace(/[^a-zA-Z0-9._:/-]/g, '');
  return cleaned || fallback;
}

export function buildSetupCommands(opts: SetupScriptOptions): GeneratedSetupCommands {
  const quant = getQuantById(opts.quantId);
  const host = sanitizeShellToken(opts.host, '127.0.0.1');
  const port = Number.isFinite(opts.port) && opts.port > 0 && opts.port <= 65535 ? Math.round(opts.port) : 8080;
  const modelDir = sanitizeShellToken(opts.modelDir, './models');

  const backendFlag =
    opts.backend === 'cuda'
      ? ' -DS2_CUDA=ON'
      : opts.backend === 'vulkan'
        ? ' -DS2_VULKAN=ON'
        : '';

  const cloneCmd = `git clone --recurse-submodules ${S2_CPP_REPO_URL}`;

  const nglFlag = opts.backend === 'cpu' ? '-ngl 0' : '-ngl -1 --codec-follow-backend';

  if (opts.os === 'windows') {
    const cmakeCmd = `cmake -B build -DCMAKE_BUILD_TYPE=Release${backendFlag}`;
    const buildCmd = `cmake --build build --config Release --parallel`;
    const downloadCmd = `huggingface-cli download ${HF_REPO_ID} ${quant.filename} ${TOKENIZER_FILENAME} --local-dir ${modelDir}`;
    const launchCmd = `.\\build\\bin\\Release\\s2.exe --server -m "${modelDir}\\${quant.filename}" -t "${modelDir}\\${TOKENIZER_FILENAME}" -c 0 ${nglFlag} -P ${port}`;

    const fullScript = [
      '# Phantom Voice S2 — Windows Setup & Server Launch',
      `# Backend: ${opts.backend.toUpperCase()} | Quant: ${quant.filename} (${quant.sizeLabel})`,
      '$ErrorActionPreference = "Stop"',
      '',
      'if (-not (Test-Path "s2.cpp")) {',
      `  ${cloneCmd}`,
      '}',
      'Set-Location s2.cpp',
      cmakeCmd,
      buildCmd,
      `New-Item -ItemType Directory -Force -Path "${modelDir}" | Out-Null`,
      downloadCmd,
      '',
      `Write-Host "Starting s2.cpp HTTP server on http://${host}:${port}..."`,
      launchCmd,
      '',
    ].join('\n');

    return {
      cloneCmd,
      cmakeCmd,
      buildCmd,
      downloadCmd,
      launchCmd,
      fullScript,
      scriptFilename: `setup-s2-${opts.backend}.ps1`,
    };
  }

  const cmakeCmd = `cmake -B build -DCMAKE_BUILD_TYPE=Release${backendFlag}`;
  const buildCmd = `cmake --build build --parallel $(nproc)`;
  const downloadCmd = `huggingface-cli download ${HF_REPO_ID} ${quant.filename} ${TOKENIZER_FILENAME} --local-dir ${modelDir}`;
  const launchCmd = `./build/bin/s2 --server -m "${modelDir}/${quant.filename}" -t "${modelDir}/${TOKENIZER_FILENAME}" -c 0 ${nglFlag} -P ${port}`;

  const fullScript = [
    '#!/usr/bin/env bash',
    'set -euo pipefail',
    '# Phantom Voice S2 — Linux Setup & Server Launch',
    `# Backend: ${opts.backend.toUpperCase()} | Quant: ${quant.filename} (${quant.sizeLabel})`,
    '',
    'if [ ! -d "s2.cpp" ]; then',
    `  ${cloneCmd}`,
    'fi',
    'cd s2.cpp',
    cmakeCmd,
    buildCmd,
    `mkdir -p "${modelDir}"`,
    downloadCmd,
    '',
    `echo "Starting s2.cpp HTTP server on http://${host}:${port}..."`,
    launchCmd,
    '',
  ].join('\n');

  return {
    cloneCmd,
    cmakeCmd,
    buildCmd,
    downloadCmd,
    launchCmd,
    fullScript,
    scriptFilename: `setup-s2-${opts.backend}.sh`,
  };
}

export interface CliCommandParams {
  modelFilename: string;
  tokenizerPath: string;
  text: string;
  mode: 'standard' | 'clone';
  speakerIndex: number;
  referenceAudioPath?: string;
  referenceTranscript?: string;
  outputFilename: string;
  os?: OsTarget;
}

function escapeDoubleQuoted(input: string): string {
  return input
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r?\n/g, ' ')
    .trim();
}

export function buildCliCommand(params: CliCommandParams): string {
  const binary = params.os === 'windows' ? '.\\build\\bin\\Release\\s2.exe' : './build/bin/s2';
  const model = escapeDoubleQuoted(params.modelFilename || 's2-pro-q6_k.gguf');
  const tokenizer = escapeDoubleQuoted(params.tokenizerPath || 'tokenizer.json');
  const text = escapeDoubleQuoted(params.text || 'Hello from Fish Speech S2.');
  const output = escapeDoubleQuoted(params.outputFilename || 'output.wav');
  const speaker = Number.isFinite(params.speakerIndex) ? Math.max(0, Math.round(params.speakerIndex)) : 0;

  const parts = [
    binary,
    `-m "${model}"`,
    `-t "${tokenizer}"`,
  ];

  if (params.mode === 'clone' && params.referenceAudioPath) {
    parts.push(`-pa "${escapeDoubleQuoted(params.referenceAudioPath)}"`);
    if (params.referenceTranscript) {
      parts.push(`-pt "${escapeDoubleQuoted(params.referenceTranscript)}"`);
    }
  }

  parts.push(`-text "${text}"`);
  parts.push(`-v ${speaker}`);
  parts.push(`-o "${output}"`);

  const joiner = params.os === 'windows' ? ' `\n  ' : ' \\\n  ';
  return parts.join(joiner);
}
