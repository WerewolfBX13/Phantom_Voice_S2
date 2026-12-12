export type TranscriptionEngine = 'onnx-whisper-base' | 'faster-whisper';

export type FasterWhisperModel =
  | 'base'
  | 'small'
  | 'medium'
  | 'large-v3-turbo'
  | 'large-v3';

export type FasterWhisperDevice = 'auto' | 'cuda' | 'cpu';

export const TRANSCRIPTION_ENGINES: readonly {
  id: TranscriptionEngine;
  label: string;
  badge: string;
  description: string;
}[] = [
  {
    id: 'onnx-whisper-base',
    label: 'onnx-community/whisper-base',
    badge: 'Browser ONNX',
    description: 'Runs in-browser via WebGPU/WASM with zero Python setup.',
  },
  {
    id: 'faster-whisper',
    label: 'faster-whisper',
    badge: 'Local Python / API',
    description: 'Uses local Python faster-whisper or an OpenAI-compatible server URL.',
  },
];

export const FASTER_WHISPER_MODELS: readonly {
  id: FasterWhisperModel;
  label: string;
  note: string;
}[] = [
  { id: 'base', label: 'base', note: '~145 MB' },
  { id: 'small', label: 'small', note: '~465 MB' },
  { id: 'medium', label: 'medium', note: '~1.5 GB' },
  { id: 'large-v3-turbo', label: 'large-v3-turbo', note: '~1.6 GB' },
  { id: 'large-v3', label: 'large-v3', note: '~3.0 GB' },
];

export const FASTER_WHISPER_DEVICES: readonly {
  id: FasterWhisperDevice;
  label: string;
}[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'cuda', label: 'CUDA' },
  { id: 'cpu', label: 'CPU' },
];

const ALLOWED_MODELS = new Set<FasterWhisperModel>(
  FASTER_WHISPER_MODELS.map((m) => m.id)
);
const ALLOWED_DEVICES = new Set<FasterWhisperDevice>(
  FASTER_WHISPER_DEVICES.map((d) => d.id)
);

export function normalizeFasterWhisperModel(value: unknown): FasterWhisperModel {
  if (typeof value === 'string' && ALLOWED_MODELS.has(value as FasterWhisperModel)) {
    return value as FasterWhisperModel;
  }
  return 'base';
}

export function normalizeFasterWhisperDevice(value: unknown): FasterWhisperDevice {
  if (typeof value === 'string' && ALLOWED_DEVICES.has(value as FasterWhisperDevice)) {
    return value as FasterWhisperDevice;
  }
  return 'auto';
}

export function resolveFasterWhisperComputeType(device: FasterWhisperDevice): string {
  if (device === 'cuda') return 'float16';
  if (device === 'cpu') return 'int8';
  return 'auto';
}

/**
 * Linear interpolation resampling of mono PCM Float32Array to target sample rate (16 kHz for Whisper).
 */
export function resampleMonoPcm(
  samples: Float32Array,
  sourceRate: number,
  targetRate = 16000
): Float32Array {
  if (samples.length === 0) return new Float32Array(0);
  if (!Number.isFinite(sourceRate) || sourceRate <= 0 || sourceRate === targetRate) {
    return samples;
  }

  const ratio = sourceRate / targetRate;
  const targetLength = Math.max(1, Math.round(samples.length / ratio));
  const out = new Float32Array(targetLength);

  for (let i = 0; i < targetLength; i++) {
    const srcIdx = i * ratio;
    const left = Math.floor(srcIdx);
    const right = Math.min(samples.length - 1, left + 1);
    const frac = srcIdx - left;
    out[i] = samples[left] * (1 - frac) + samples[right] * frac;
  }

  return out;
}

export function formatWhisperProgress(event: {
  status?: string;
  file?: string;
  progress?: number;
}): string {
  if (event.status === 'progress' && typeof event.progress === 'number') {
    const pct = Math.min(100, Math.max(0, Math.round(event.progress)));
    const fileLabel = event.file ? ` (${event.file.split('/').pop()})` : '';
    return `Downloading onnx-community/whisper-base${fileLabel}: ${pct}%`;
  }
  if (event.status === 'initiate' || event.status === 'download') {
    return 'Loading onnx-community/whisper-base ONNX weights...';
  }
  if (event.status === 'ready') {
    return 'Model ready. Decoding speech...';
  }
  return 'Initializing onnx-community/whisper-base...';
}
