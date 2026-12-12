'use client';

import { useState } from 'react';
import {
  Play,
  Copy,
  Check,
  SlidersHorizontal,
  AlertTriangle,
  Loader2,
  Mic,
  Volume2,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { QUANT_CATALOG, buildCliCommand } from '@/lib/s2-config';
import type {
  ConnectionStatus,
  GeneratedTake,
  StudioPreferences,
  VoiceReference,
} from '@/lib/types';
import AudioTakeCard from './AudioTakeCard';

interface SynthesisStudioProps {
  prefs: StudioPreferences;
  onUpdatePrefs: (patch: Partial<StudioPreferences>) => void;
  voices: VoiceReference[];
  outputs: GeneratedTake[];
  connectionStatus: ConnectionStatus;
  onOpenServerModal: () => void;
  onNavigateToVoices: () => void;
  onNavigateToSetup: () => void;
  onNavigateToOutputs: () => void;
  onTakeCreated: (take: GeneratedTake) => void;
  onDeleteTake: (id: string) => Promise<void>;
  onReuseTake: (take: GeneratedTake) => void;
}

const SAMPLE_PROMPTS = [
  'The phantom signal cuts through the static. Local Fish Speech S2 synthesis is running cleanly on your own hardware.',
  'Wait—did you actually compile the entire C++ inference engine without touching a single Python environment?',
  'Zero-shot voice cloning needs just five to thirty seconds of clean reference audio and an exact verbatim transcript.',
];

export default function SynthesisStudio({
  prefs,
  onUpdatePrefs,
  voices,
  outputs,
  connectionStatus,
  onOpenServerModal,
  onNavigateToVoices,
  onNavigateToSetup,
  onNavigateToOutputs,
  onTakeCreated,
  onDeleteTake,
  onReuseTake,
}: SynthesisStudioProps) {
  const [showSampling, setShowSampling] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedCli, setCopiedCli] = useState(false);
  const [sampleIdx, setSampleIdx] = useState(0);

  const selectedVoice =
    voices.find((v) => v.id === prefs.selectedVoiceId) ?? voices[0] ?? null;

  const activeQuantSpec =
    QUANT_CATALOG.find((q) => q.id === prefs.selectedQuant) ?? QUANT_CATALOG[2];

  const liveCliCommand = buildCliCommand({
    modelFilename: `${prefs.modelDir}/${activeQuantSpec.filename}`,
    tokenizerPath: `${prefs.modelDir}/tokenizer.json`,
    text: prefs.draftText,
    mode: prefs.draftMode,
    speakerIndex: prefs.speakerIndex,
    referenceAudioPath: selectedVoice ? `data/voices/${selectedVoice.filename}` : 'reference.wav',
    referenceTranscript: selectedVoice?.transcript ?? 'Transcript of reference audio.',
    outputFilename: 'data/outputs/output.wav',
    os: prefs.osTarget,
  });

  const handleCopyCli = async () => {
    try {
      await navigator.clipboard.writeText(liveCliCommand);
      setCopiedCli(true);
      setTimeout(() => setCopiedCli(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleFillSample = () => {
    const nextText = SAMPLE_PROMPTS[sampleIdx % SAMPLE_PROMPTS.length];
    setSampleIdx((i) => i + 1);
    onUpdatePrefs({ draftText: nextText });
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!prefs.draftText.trim()) {
      setErrorMsg('Enter target text before generating audio.');
      return;
    }

    if (prefs.draftMode === 'clone' && !selectedVoice) {
      setErrorMsg('Add and select a reference clip in Voice Vault before using Voice Clone mode.');
      return;
    }

    setIsGenerating(true);
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serverUrl: prefs.serverUrl,
          ttsEndpoint: prefs.ttsEndpoint,
          text: prefs.draftText,
          mode: prefs.draftMode,
          voiceId: prefs.draftMode === 'clone' ? selectedVoice?.id : undefined,
          speakerIndex: prefs.speakerIndex,
          quantId: prefs.selectedQuant,
          temperature: prefs.temperature,
          topP: prefs.topP,
          repetitionPenalty: prefs.repetitionPenalty,
        }),
      });

      const data = (await res.json()) as { take?: GeneratedTake; error?: string };
      if (!res.ok || !data.take) {
        setErrorMsg(
          data.error || 'Synthesis request failed. Check your s2.cpp HTTP server connection.'
        );
        return;
      }

      onTakeCreated(data.take);
    } catch {
      setErrorMsg('Network error reaching the local studio API route.');
    } finally {
      setIsGenerating(false);
    }
  };

  const recentTakes = outputs.slice(0, 4);

  return (
    <div className="space-y-8">
      {/* Hero Banner Strip */}
      <section className="relative border-2 border-[#F7F4EB] bg-[#15151B] p-5 sm:p-6 shadow-[6px_6px_0px_#E6192E] overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-1/3 persona-slash-bg opacity-80"
        />
        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-block bg-[#E6192E] px-3 py-0.5 -skew-x-6 mb-3">
              <span className="inline-block skew-x-6 font-[family-name:var(--font-display)] text-xs font-bold tracking-wider text-[#F7F4EB] uppercase">
                Fish Speech S2 Pro GGUF
              </span>
            </div>
            <h1 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold tracking-tight text-[#F7F4EB] uppercase [text-wrap:balance]">
              Speech Synthesis &amp; Zero-Shot Voice Studio
            </h1>
            <p className="mt-2 text-sm sm:text-base text-[#A8A39B] leading-relaxed max-w-xl">
              Drive your local <span className="font-mono text-[#F7F4EB]">s2.cpp</span> HTTP server
              without typing long terminal commands, or copy the synchronized CLI flags anytime.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onNavigateToSetup}
              className="border-2 border-[#F7F4EB] bg-[#0B0B0E] px-4 py-2 text-xs font-bold text-[#F7F4EB] uppercase tracking-wide transition-colors hover:bg-[#1E1E26] whitespace-nowrap shrink-0"
            >
              CUDA / Vulkan / CPU Setup
            </button>
            <button
              type="button"
              onClick={onOpenServerModal}
              className="border-2 border-[#FACC15] bg-[#1E1E26] px-4 py-2 text-xs font-bold text-[#FACC15] uppercase tracking-wide transition-colors hover:bg-[#2A2A35] whitespace-nowrap shrink-0"
            >
              Configure Server URL
            </button>
          </div>
        </div>
      </section>

      {/* Main 12-column Studio Split */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left 7 cols: Synthesis Form + CLI Mirror */}
        <div className="space-y-6 lg:col-span-7">
          <form
            onSubmit={handleGenerate}
            className="border-2 border-[#2D2D39] bg-[#15151B] p-6 shadow-[5px_5px_0px_#000000]"
          >
            {/* Mode Switcher */}
            <div className="flex flex-col gap-3 border-b border-[#2D2D39] pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div
                role="tablist"
                aria-label="Synthesis mode"
                className="grid w-full grid-cols-2 border-2 border-[#2D2D39] bg-[#0B0B0E] p-1 sm:inline-flex sm:w-auto"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={prefs.draftMode === 'standard'}
                  onClick={() => onUpdatePrefs({ draftMode: 'standard' })}
                  className={`flex items-center justify-center gap-1.5 px-2.5 py-2 text-[11px] font-bold uppercase tracking-wide transition-colors whitespace-nowrap sm:px-4 sm:text-xs ${
                    prefs.draftMode === 'standard'
                      ? 'bg-[#E6192E] text-[#F7F4EB]'
                      : 'text-[#A8A39B] hover:text-[#F7F4EB]'
                  }`}
                >
                  <Volume2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Standard (-v)</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={prefs.draftMode === 'clone'}
                  onClick={() => onUpdatePrefs({ draftMode: 'clone' })}
                  className={`flex items-center justify-center gap-1.5 px-2.5 py-2 text-[11px] font-bold uppercase tracking-wide transition-colors whitespace-nowrap sm:px-4 sm:text-xs ${
                    prefs.draftMode === 'clone'
                      ? 'bg-[#E6192E] text-[#F7F4EB]'
                      : 'text-[#A8A39B] hover:text-[#F7F4EB]'
                  }`}
                >
                  <Mic className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Voice Clone (-pa)</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleFillSample}
                className="inline-flex items-center gap-1.5 self-start text-xs font-semibold text-[#FACC15] hover:underline whitespace-nowrap shrink-0 sm:self-auto"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Insert Sample Line</span>
              </button>
            </div>

            {/* Target Text Prompt */}
            <div className="mt-5">
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="target-speech-text"
                  className="text-sm font-bold text-[#F7F4EB]"
                >
                  Target Speech Text (-text)
                </label>
                <span className="font-mono text-xs tabular-nums text-[#A8A39B]">
                  {prefs.draftText.length} / 4000 chars
                </span>
              </div>
              <textarea
                id="target-speech-text"
                rows={4}
                maxLength={4000}
                value={prefs.draftText}
                onChange={(e) => onUpdatePrefs({ draftText: e.target.value })}
                placeholder="Type or paste the dialogue you want Fish Speech S2 to speak..."
                className="w-full border-2 border-[#2D2D39] bg-[#0B0B0E] p-3.5 text-sm leading-relaxed text-[#F7F4EB] placeholder:text-[#6E6A63] focus:border-[#FACC15] focus:outline-none"
              />
            </div>

            {/* Mode-Specific Controls */}
            {prefs.draftMode === 'standard' ? (
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="speaker-index-input"
                    className="block text-sm font-bold text-[#F7F4EB] mb-1.5"
                  >
                    Speaker Index (-v)
                  </label>
                  <input
                    id="speaker-index-input"
                    type="number"
                    min={0}
                    max={999}
                    value={prefs.speakerIndex}
                    onChange={(e) =>
                      onUpdatePrefs({
                        speakerIndex: Math.max(0, Number.parseInt(e.target.value || '0', 10) || 0),
                      })
                    }
                    className="w-full border-2 border-[#2D2D39] bg-[#0B0B0E] px-3.5 py-2.5 font-mono text-sm tabular-nums text-[#F7F4EB] focus:border-[#FACC15] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="active-quant-select"
                    className="block text-sm font-bold text-[#F7F4EB] mb-1.5"
                  >
                    Active GGUF Quant Tag
                  </label>
                  <select
                    id="active-quant-select"
                    value={prefs.selectedQuant}
                    onChange={(e) =>
                      onUpdatePrefs({
                        selectedQuant: e.target.value as StudioPreferences['selectedQuant'],
                      })
                    }
                    className="w-full border-2 border-[#2D2D39] bg-[#0B0B0E] px-3.5 py-2.5 font-mono text-sm text-[#F7F4EB] focus:border-[#FACC15] focus:outline-none"
                  >
                    {QUANT_CATALOG.map((q) => (
                      <option key={q.id} value={q.id}>
                        {q.filename} ({q.sizeLabel})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ) : (
              <div className="mt-5 space-y-3 border border-[#2D2D39] bg-[#0B0B0E] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="voice-clone-select"
                    className="text-sm font-bold text-[#F7F4EB]"
                  >
                    Reference Clip (-pa &amp; -pt)
                  </label>
                  <button
                    type="button"
                    onClick={onNavigateToVoices}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#FACC15] hover:underline"
                  >
                    <span>Manage in Voice Vault</span>
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>

                {voices.length === 0 ? (
                  <div className="py-3 text-sm text-[#A8A39B]">
                    <p>No reference clips saved in <span className="font-mono text-[#F7F4EB]">data/voices/</span> yet.</p>
                    <button
                      type="button"
                      onClick={onNavigateToVoices}
                      className="mt-3 border-2 border-[#F7F4EB] bg-[#E6192E] px-4 py-2 text-xs font-bold text-[#F7F4EB] uppercase shadow-[3px_3px_0px_#F7F4EB]"
                    >
                      Upload or Record Reference Voice
                    </button>
                  </div>
                ) : (
                  <>
                    <select
                      id="voice-clone-select"
                      value={selectedVoice?.id || ''}
                      onChange={(e) => onUpdatePrefs({ selectedVoiceId: e.target.value })}
                      className="w-full border-2 border-[#2D2D39] bg-[#15151B] px-3.5 py-2.5 text-sm font-medium text-[#F7F4EB] focus:border-[#FACC15] focus:outline-none"
                    >
                      {voices.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name} ({v.filename})
                        </option>
                      ))}
                    </select>
                    {selectedVoice && (
                      <div className="space-y-2 pt-1">
                        <p className="text-xs text-[#A8A39B]">
                          <span className="font-semibold text-[#F7F4EB]">Transcript (-pt): </span>
                          {selectedVoice.transcript}
                        </p>
                        <audio
                          controls
                          preload="none"
                          src={`/api/voices/${encodeURIComponent(selectedVoice.id)}`}
                          className="h-8 w-full"
                        />
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Collapsible Sampling Controls */}
            <div className="mt-5">
              <button
                type="button"
                aria-expanded={showSampling}
                onClick={() => setShowSampling((prev) => !prev)}
                className="inline-flex items-center gap-2 text-xs font-semibold text-[#A8A39B] hover:text-[#F7F4EB]"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{showSampling ? 'Hide Sampling Parameters' : 'Show Sampling Parameters'}</span>
              </button>

              {showSampling && (
                <div className="mt-3 grid grid-cols-1 gap-4 border border-[#2D2D39] bg-[#0B0B0E] p-4 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="param-temp"
                      className="block text-xs font-semibold text-[#A8A39B] mb-1"
                    >
                      Temperature ({prefs.temperature.toFixed(2)})
                    </label>
                    <input
                      id="param-temp"
                      type="range"
                      min={0.1}
                      max={1.5}
                      step={0.05}
                      value={prefs.temperature}
                      onChange={(e) =>
                        onUpdatePrefs({ temperature: Number.parseFloat(e.target.value) })
                      }
                      className="w-full accent-[#E6192E]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="param-top-p"
                      className="block text-xs font-semibold text-[#A8A39B] mb-1"
                    >
                      Top-P ({prefs.topP.toFixed(2)})
                    </label>
                    <input
                      id="param-top-p"
                      type="range"
                      min={0.1}
                      max={1.0}
                      step={0.05}
                      value={prefs.topP}
                      onChange={(e) =>
                        onUpdatePrefs({ topP: Number.parseFloat(e.target.value) })
                      }
                      className="w-full accent-[#E6192E]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="param-rep-pen"
                      className="block text-xs font-semibold text-[#A8A39B] mb-1"
                    >
                      Repetition Penalty ({prefs.repetitionPenalty.toFixed(2)})
                    </label>
                    <input
                      id="param-rep-pen"
                      type="range"
                      min={1.0}
                      max={1.6}
                      step={0.05}
                      value={prefs.repetitionPenalty}
                      onChange={(e) =>
                        onUpdatePrefs({
                          repetitionPenalty: Number.parseFloat(e.target.value),
                        })
                      }
                      className="w-full accent-[#E6192E]"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Inline Error State */}
            {errorMsg && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-3 border-2 border-[#E6192E] bg-[#241015] p-3.5 text-sm text-[#F7F4EB]"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F87171]" aria-hidden="true" />
                <div className="space-y-1.5">
                  <p className="font-medium">{errorMsg}</p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    <button
                      type="button"
                      onClick={onOpenServerModal}
                      className="font-bold text-[#FACC15] hover:underline"
                    >
                      Check Server URL
                    </button>
                    <button
                      type="button"
                      onClick={onNavigateToSetup}
                      className="font-bold text-[#F7F4EB] hover:underline"
                    >
                      Open s2.cpp Server Setup
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Primary CTA Row */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#2D2D39] pt-5">
              <div className="text-xs text-[#A8A39B] font-mono">
                Target:{' '}
                <span className="text-[#F7F4EB]">
                  {prefs.serverUrl}
                  {prefs.ttsEndpoint}
                </span>
                {connectionStatus === 'offline' && (
                  <span className="ml-2 text-[#F87171]">(Server offline)</span>
                )}
              </div>

              <button
                type="submit"
                disabled={isGenerating}
                className="inline-flex items-center gap-2.5 border-2 border-[#F7F4EB] bg-[#E6192E] px-6 py-3 font-[family-name:var(--font-display)] text-base font-bold tracking-wider text-[#F7F4EB] uppercase shadow-[4px_4px_0px_#F7F4EB] transition-transform duration-150 hover:bg-[#C81225] active:translate-x-[2px] active:translate-y-[2px] disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Synthesizing WAV...</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    <span>Generate Audio</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Synchronized CLI Mirror */}
          <section className="border-2 border-[#2D2D39] bg-[#15151B] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-lg font-bold tracking-wide text-[#F7F4EB] uppercase">
                  Equivalent CLI Command
                </h2>
                <p className="text-xs text-[#A8A39B]">
                  Live-synced with your studio inputs if you prefer running the binary directly.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyCli}
                aria-label="Copy equivalent CLI command"
                className="inline-flex items-center gap-1.5 border border-[#F7F4EB] bg-[#0B0B0E] px-3 py-1.5 text-xs font-bold text-[#F7F4EB] hover:bg-[#1E1E26] whitespace-nowrap shrink-0"
              >
                {copiedCli ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#4ADE80]" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy Command</span>
                  </>
                )}
              </button>
            </div>
            <pre className="overflow-x-auto whitespace-pre-wrap break-words border border-[#2D2D39] bg-[#0B0B0E] p-3.5 font-mono text-xs leading-relaxed text-[#E5E0D5]">
              <code>{liveCliCommand}</code>
            </pre>
          </section>
        </div>

        {/* Right 5 cols: Recent Generated Takes */}
        <aside className="space-y-4 lg:col-span-5">
          <div className="flex items-center justify-between border-b-2 border-[#2D2D39] pb-3">
            <div className="inline-block bg-[#F7F4EB] px-3 py-0.5 -skew-x-6">
              <h2 className="inline-block skew-x-6 font-[family-name:var(--font-display)] text-base font-bold tracking-wide text-[#0B0B0E] uppercase">
                Recent Generated Takes
              </h2>
            </div>
            {outputs.length > 0 && (
              <button
                type="button"
                onClick={onNavigateToOutputs}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#FACC15] hover:underline"
              >
                <span>View All ({outputs.length})</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {recentTakes.length === 0 ? (
            <div className="border-2 border-dashed border-[#2D2D39] bg-[#15151B] p-6 text-center">
              <p className="font-[family-name:var(--font-display)] text-lg font-bold text-[#F7F4EB] uppercase">
                No Takes Saved Yet
              </p>
              <p className="mt-2 text-sm text-[#A8A39B] leading-relaxed">
                Generated <span className="font-mono text-[#F7F4EB]">.wav</span> outputs from your
                connected <span className="font-mono text-[#F7F4EB]">s2.cpp</span> server are saved
                to <span className="font-mono text-[#F7F4EB]">data/outputs/</span> and appear here
                for instant replay.
              </p>
              <button
                type="button"
                onClick={onNavigateToSetup}
                className="mt-4 border-2 border-[#F7F4EB] bg-[#1E1E26] px-4 py-2 text-xs font-bold text-[#F7F4EB] uppercase hover:bg-[#2A2A35]"
              >
                Prepare s2.cpp Server
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {recentTakes.map((take) => (
                <AudioTakeCard
                  key={take.id}
                  take={take}
                  compact
                  onReuseSettings={onReuseTake}
                  onDelete={onDeleteTake}
                />
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
