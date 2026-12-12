import { promises as fs } from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  ALLOWED_OUTPUT_EXTENSIONS,
  ALLOWED_VOICE_EXTENSIONS,
  resolveConfinedPath,
  sanitizeFilename,
} from './storage-paths';
import type { GeneratedTake, VoiceReference } from './types';

export const DATA_ROOT = path.resolve(process.cwd(), 'data');
export const VOICES_DIR = path.join(DATA_ROOT, 'voices');
export const OUTPUTS_DIR = path.join(DATA_ROOT, 'outputs');

const VOICES_MANIFEST = path.join(VOICES_DIR, 'voices.json');
const OUTPUTS_MANIFEST = path.join(OUTPUTS_DIR, 'outputs.json');

async function ensureDirs(): Promise<void> {
  await fs.mkdir(VOICES_DIR, { recursive: true });
  await fs.mkdir(OUTPUTS_DIR, { recursive: true });
}

async function readJsonManifest<T>(filePath: string, fallback: T): Promise<T> {
  await ensureDirs();
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJsonManifest<T>(filePath: string, data: T): Promise<void> {
  await ensureDirs();
  const tempPath = `${filePath}.${crypto.randomUUID()}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tempPath, filePath);
}

export async function listVoices(): Promise<VoiceReference[]> {
  const items = await readJsonManifest<VoiceReference[]>(VOICES_MANIFEST, []);
  return items.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function getVoiceById(id: string): Promise<VoiceReference | null> {
  const items = await listVoices();
  return items.find((item) => item.id === id) ?? null;
}

export async function saveVoice(params: {
  name: string;
  originalFilename: string;
  transcript: string;
  speakerIndex: number;
  buffer: Buffer;
}): Promise<VoiceReference> {
  await ensureDirs();
  const id = crypto.randomUUID();
  const safeOriginal = sanitizeFilename(
    params.originalFilename,
    ALLOWED_VOICE_EXTENSIONS,
    'voice'
  );
  const storedFilename = `${id.slice(0, 8)}_${safeOriginal}`;
  const targetPath = resolveConfinedPath(VOICES_DIR, storedFilename);
  await fs.writeFile(targetPath, params.buffer);

  const entry: VoiceReference = {
    id,
    name: params.name.trim().slice(0, 80) || safeOriginal,
    filename: storedFilename,
    transcript: params.transcript.trim().slice(0, 2000),
    speakerIndex: Number.isFinite(params.speakerIndex)
      ? Math.max(0, Math.round(params.speakerIndex))
      : 0,
    sizeBytes: params.buffer.byteLength,
    createdAt: new Date().toISOString(),
  };

  const current = await readJsonManifest<VoiceReference[]>(VOICES_MANIFEST, []);
  current.unshift(entry);
  await writeJsonManifest(VOICES_MANIFEST, current);
  return entry;
}

export async function readVoiceFile(filename: string): Promise<{ buffer: Buffer; filePath: string }> {
  await ensureDirs();
  const filePath = resolveConfinedPath(VOICES_DIR, filename);
  const buffer = await fs.readFile(filePath);
  return { buffer, filePath };
}

export async function deleteVoice(id: string): Promise<boolean> {
  const current = await readJsonManifest<VoiceReference[]>(VOICES_MANIFEST, []);
  const target = current.find((v) => v.id === id);
  if (!target) return false;

  const updated = current.filter((v) => v.id !== id);
  await writeJsonManifest(VOICES_MANIFEST, updated);

  try {
    const filePath = resolveConfinedPath(VOICES_DIR, target.filename);
    await fs.unlink(filePath);
  } catch {
    // Ignore missing file on disk during cleanup
  }
  return true;
}

export async function listOutputs(): Promise<GeneratedTake[]> {
  const items = await readJsonManifest<GeneratedTake[]>(OUTPUTS_MANIFEST, []);
  return items.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function saveOutputTake(params: {
  text: string;
  mode: 'standard' | 'clone';
  voiceId?: string;
  voiceName?: string;
  speakerIndex: number;
  quantId: GeneratedTake['quantId'];
  generationMs: number;
  audioBuffer: Buffer;
}): Promise<GeneratedTake> {
  await ensureDirs();
  const id = crypto.randomUUID();
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const filename = sanitizeFilename(
    `s2_${stamp}_${id.slice(0, 6)}.wav`,
    ALLOWED_OUTPUT_EXTENSIONS,
    'take'
  );
  const targetPath = resolveConfinedPath(OUTPUTS_DIR, filename);
  await fs.writeFile(targetPath, params.audioBuffer);

  const entry: GeneratedTake = {
    id,
    text: params.text.trim(),
    mode: params.mode,
    voiceId: params.voiceId,
    voiceName: params.voiceName,
    speakerIndex: params.speakerIndex,
    quantId: params.quantId,
    filename,
    sizeBytes: params.audioBuffer.byteLength,
    generationMs: Math.max(0, Math.round(params.generationMs)),
    createdAt: new Date().toISOString(),
  };

  const current = await readJsonManifest<GeneratedTake[]>(OUTPUTS_MANIFEST, []);
  current.unshift(entry);
  await writeJsonManifest(OUTPUTS_MANIFEST, current);
  return entry;
}

export async function readOutputFile(filename: string): Promise<Buffer> {
  await ensureDirs();
  const filePath = resolveConfinedPath(OUTPUTS_DIR, filename);
  return fs.readFile(filePath);
}

export async function deleteOutputTake(id: string): Promise<boolean> {
  const current = await readJsonManifest<GeneratedTake[]>(OUTPUTS_MANIFEST, []);
  const target = current.find((item) => item.id === id);
  if (!target) return false;

  const updated = current.filter((item) => item.id !== id);
  await writeJsonManifest(OUTPUTS_MANIFEST, updated);

  try {
    const filePath = resolveConfinedPath(OUTPUTS_DIR, target.filename);
    await fs.unlink(filePath);
  } catch {
    // Ignore missing file on disk during cleanup
  }
  return true;
}
