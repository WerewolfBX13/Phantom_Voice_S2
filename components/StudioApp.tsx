'use client';

import { useCallback, useState, useSyncExternalStore } from 'react';
import { motion } from 'motion/react';
import {
  getServerPreferencesSnapshot,
  loadPreferences,
  savePreferences,
  subscribePreferences,
} from '@/lib/preferences';
import type {
  ConnectionStatus,
  GeneratedTake,
  StudioPreferences,
  VoiceReference,
} from '@/lib/types';
import TopNav, { type WorkspaceTab } from './TopNav';
import ServerModal from './ServerModal';
import SynthesisStudio from './SynthesisStudio';
import VoiceVaultView from './VoiceVaultView';
import SetupWizardView from './SetupWizardView';
import OutputsView from './OutputsView';

interface StudioAppProps {
  initialVoices: VoiceReference[];
  initialOutputs: GeneratedTake[];
}

export default function StudioApp({ initialVoices, initialOutputs }: StudioAppProps) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('studio');
  const prefs = useSyncExternalStore(
    subscribePreferences,
    loadPreferences,
    getServerPreferencesSnapshot
  );
  const [voices, setVoices] = useState<VoiceReference[]>(initialVoices);
  const [outputs, setOutputs] = useState<GeneratedTake[]>(initialOutputs);

  const [isServerModalOpen, setIsServerModalOpen] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('idle');
  const [connectionDetail, setConnectionDetail] = useState('');
  const [latencyMs, setLatencyMs] = useState<number | null>(null);

  const updatePrefs = useCallback(
    (patch: Partial<StudioPreferences>) => {
      const current = loadPreferences();
      savePreferences({ ...current, ...patch });
    },
    []
  );

  const probeServer = useCallback(
    async (url: string, healthPath: string) => {
      setConnectionStatus('checking');
      setConnectionDetail('');
      try {
        const res = await fetch('/api/health', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ serverUrl: url, healthEndpoint: healthPath }),
        });
        const data = (await res.json()) as {
          reachable?: boolean;
          latencyMs?: number;
          statusCode?: number;
          error?: string;
        };
        if (data.reachable) {
          setConnectionStatus('connected');
          setLatencyMs(typeof data.latencyMs === 'number' ? data.latencyMs : null);
          setConnectionDetail(
            `HTTP ${data.statusCode ?? 200} responded cleanly at ${url}.`
          );
        } else {
          setConnectionStatus('offline');
          setLatencyMs(null);
          setConnectionDetail(
            data.error || 'Could not reach s2.cpp HTTP server.'
          );
        }
      } catch {
        setConnectionStatus('offline');
        setLatencyMs(null);
        setConnectionDetail('Failed to run health probe through local studio API.');
      }
    },
    []
  );

  const handleSaveAndTestServer = async (
    nextUrl: string,
    nextTtsEndpoint: string,
    nextHealthEndpoint: string
  ) => {
    const cleanUrl = nextUrl.trim() || 'http://127.0.0.1:8080';
    const cleanTts = nextTtsEndpoint.trim() || '/generate';
    const cleanHealth = nextHealthEndpoint.trim() || '/health';
    updatePrefs({
      serverUrl: cleanUrl,
      ttsEndpoint: cleanTts,
      healthEndpoint: cleanHealth,
    });
    await probeServer(cleanUrl, cleanHealth);
  };

  const handleVoiceAdded = (voice: VoiceReference) => {
    setVoices((prev) => [voice, ...prev]);
    updatePrefs({ selectedVoiceId: voice.id });
  };

  const handleDeleteVoice = async (id: string) => {
    const res = await fetch(`/api/voices/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setVoices((prev) => prev.filter((v) => v.id !== id));
    }
  };

  const handleTakeCreated = (take: GeneratedTake) => {
    setOutputs((prev) => [take, ...prev]);
  };

  const handleDeleteTake = async (id: string) => {
    const res = await fetch(`/api/outputs/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setOutputs((prev) => prev.filter((o) => o.id !== id));
    }
  };

  const handleReuseTake = (take: GeneratedTake) => {
    updatePrefs({
      draftText: take.text,
      draftMode: take.mode,
      speakerIndex: take.speakerIndex,
      selectedQuant: take.quantId,
      selectedVoiceId: take.voiceId || prefs.selectedVoiceId,
    });
    setActiveTab('studio');
  };

  const handleUseVoiceInStudio = (voiceId: string) => {
    updatePrefs({
      draftMode: 'clone',
      selectedVoiceId: voiceId,
    });
    setActiveTab('studio');
  };

  const handleApplyServerUrlAndTest = async (url: string) => {
    updatePrefs({ serverUrl: url });
    setIsServerModalOpen(true);
    await probeServer(url, prefs.healthEndpoint);
  };

  return (
    <div className="min-h-screen bg-[#0B0B0E] persona-halftone flex flex-col">
      <TopNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        connectionStatus={connectionStatus}
        serverUrl={prefs.serverUrl}
        onOpenServerModal={() => setIsServerModalOpen(true)}
        voiceCount={voices.length}
        outputCount={outputs.length}
      />

      <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-8 sm:px-6">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
        >
          {activeTab === 'studio' && (
            <SynthesisStudio
              prefs={prefs}
              onUpdatePrefs={updatePrefs}
              voices={voices}
              outputs={outputs}
              connectionStatus={connectionStatus}
              onOpenServerModal={() => setIsServerModalOpen(true)}
              onNavigateToVoices={() => setActiveTab('voices')}
              onNavigateToSetup={() => setActiveTab('setup')}
              onNavigateToOutputs={() => setActiveTab('outputs')}
              onTakeCreated={handleTakeCreated}
              onDeleteTake={handleDeleteTake}
              onReuseTake={handleReuseTake}
            />
          )}

          {activeTab === 'voices' && (
            <VoiceVaultView
              voices={voices}
              onVoiceAdded={handleVoiceAdded}
              onVoiceDeleted={handleDeleteVoice}
              onUseInStudio={handleUseVoiceInStudio}
            />
          )}

          {activeTab === 'setup' && (
            <SetupWizardView
              prefs={prefs}
              onUpdatePrefs={updatePrefs}
              onApplyServerUrlAndTest={handleApplyServerUrlAndTest}
            />
          )}

          {activeTab === 'outputs' && (
            <OutputsView
              outputs={outputs}
              onReuseTake={handleReuseTake}
              onDeleteTake={handleDeleteTake}
              onGoToStudio={() => setActiveTab('studio')}
            />
          )}
        </motion.div>
      </main>

      <footer className="border-t border-[#23232D] bg-[#0B0B0E] py-4 text-xs text-[#8B867E]">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-3 px-4 sm:px-6">
          <span>
            Phantom Voice S2 — Local WebUI for{' '}
            <a
              href="https://github.com/rodrigomatta/s2.cpp"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#F7F4EB] hover:underline"
            >
              s2.cpp
            </a>{' '}
            &amp;{' '}
            <a
              href="https://huggingface.co/rodrigomt/s2-pro-gguf"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#F7F4EB] hover:underline"
            >
              rodrigomt/s2-pro-gguf
            </a>
          </span>
          <span>
            Weights governed by the Fish Audio Research License (non-commercial / research).
          </span>
        </div>
      </footer>

      {isServerModalOpen && (
        <ServerModal
          isOpen={isServerModalOpen}
          onClose={() => setIsServerModalOpen(false)}
          serverUrl={prefs.serverUrl}
          ttsEndpoint={prefs.ttsEndpoint}
          healthEndpoint={prefs.healthEndpoint}
          connectionStatus={connectionStatus}
          connectionDetail={connectionDetail}
          latencyMs={latencyMs}
          onSaveAndTest={handleSaveAndTestServer}
          onGoToSetup={() => setActiveTab('setup')}
        />
      )}
    </div>
  );
}
