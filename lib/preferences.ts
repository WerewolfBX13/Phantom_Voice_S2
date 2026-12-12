import type { StudioPreferences } from './types';

const STORAGE_KEY = 'phantom_voice_s2_prefs_v1';
const PREFS_EVENT = 'phantom-voice-prefs-changed';

export const DEFAULT_PREFERENCES: StudioPreferences = {
  serverUrl: 'http://127.0.0.1:8080',
  ttsEndpoint: '/generate',
  healthEndpoint: '/health',
  backend: 'cuda',
  vramTier: '6-8gb',
  selectedQuant: 'q6_k',
  osTarget: 'linux',
  modelDir: './models',
  host: '127.0.0.1',
  port: 8080,
  temperature: 0.85,
  topP: 0.8,
  repetitionPenalty: 1.0,
  speakerIndex: 0,
  draftText:
    'Welcome to Phantom Voice S2. Local Fish Speech S2 synthesis is configured and ready.',
  draftMode: 'standard',
  selectedVoiceId: '',
};

let cachedRaw: string | null = null;
let cachedSnapshot: StudioPreferences = DEFAULT_PREFERENCES;

export function loadPreferences(): StudioPreferences {
  if (typeof window === 'undefined') {
    return DEFAULT_PREFERENCES;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      cachedRaw = null;
      cachedSnapshot = DEFAULT_PREFERENCES;
      return DEFAULT_PREFERENCES;
    }
    if (raw === cachedRaw) {
      return cachedSnapshot;
    }
    const parsed = JSON.parse(raw) as Partial<StudioPreferences>;
    const migratedEndpoint =
      !parsed.ttsEndpoint || parsed.ttsEndpoint === '/v1/tts'
        ? '/generate'
        : parsed.ttsEndpoint;
    const next: StudioPreferences = {
      ...DEFAULT_PREFERENCES,
      ...parsed,
      ttsEndpoint: migratedEndpoint,
      backend:
        parsed.backend === 'cuda' ||
        parsed.backend === 'vulkan' ||
        parsed.backend === 'cpu'
          ? parsed.backend
          : DEFAULT_PREFERENCES.backend,
    };
    cachedRaw = raw;
    cachedSnapshot = next;
    return next;
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function getServerPreferencesSnapshot(): StudioPreferences {
  return DEFAULT_PREFERENCES;
}

export function subscribePreferences(onStoreChange: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }
  const handler = () => onStoreChange();
  window.addEventListener('storage', handler);
  window.addEventListener(PREFS_EVENT, handler);
  return () => {
    window.removeEventListener('storage', handler);
    window.removeEventListener(PREFS_EVENT, handler);
  };
}

export function savePreferences(prefs: StudioPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    const serialized = JSON.stringify(prefs);
    cachedRaw = serialized;
    cachedSnapshot = prefs;
    window.localStorage.setItem(STORAGE_KEY, serialized);
    window.dispatchEvent(new Event(PREFS_EVENT));
  } catch {
    // Ignore quota or storage restriction errors
  }
}
