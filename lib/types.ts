import type { ComputeBackend, OsTarget, QuantId, VramTier } from './s2-config';

export interface VoiceReference {
  id: string;
  name: string;
  filename: string;
  transcript: string;
  speakerIndex: number;
  sizeBytes: number;
  createdAt: string;
}

export interface GeneratedTake {
  id: string;
  text: string;
  mode: 'standard' | 'clone';
  voiceId?: string;
  voiceName?: string;
  speakerIndex: number;
  quantId: QuantId;
  filename: string;
  sizeBytes: number;
  generationMs: number;
  createdAt: string;
}

export interface StudioPreferences {
  serverUrl: string;
  ttsEndpoint: string;
  healthEndpoint: string;
  backend: ComputeBackend;
  vramTier: VramTier;
  selectedQuant: QuantId;
  osTarget: OsTarget;
  modelDir: string;
  host: string;
  port: number;
  temperature: number;
  topP: number;
  repetitionPenalty: number;
  speakerIndex: number;
  draftText: string;
  draftMode: 'standard' | 'clone';
  selectedVoiceId: string;
}

export type ConnectionStatus = 'idle' | 'checking' | 'connected' | 'offline';
