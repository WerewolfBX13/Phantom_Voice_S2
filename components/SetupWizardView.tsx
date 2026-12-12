'use client';

import { useState } from 'react';
import { Copy, Check, Download, Cpu, ExternalLink, Sparkles, Server } from 'lucide-react';
import {
  BACKEND_OPTIONS,
  HF_REPO_ID,
  QUANT_CATALOG,
  TOKENIZER_FILENAME,
  TOKENIZER_SIZE_LABEL,
  VRAM_TIERS,
  buildSetupCommands,
  recommendQuant,
  type ComputeBackend,
  type OsTarget,
  type QuantId,
  type VramTier,
} from '@/lib/s2-config';
import type { StudioPreferences } from '@/lib/types';

interface SetupWizardViewProps {
  prefs: StudioPreferences;
  onUpdatePrefs: (patch: Partial<StudioPreferences>) => void;
  onApplyServerUrlAndTest: (url: string) => Promise<void>;
}

export default function SetupWizardView({
  prefs,
  onUpdatePrefs,
  onApplyServerUrlAndTest,
}: SetupWizardViewProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const recommendation = recommendQuant(prefs.backend, prefs.vramTier);
  const commands = buildSetupCommands({
    os: prefs.osTarget,
    backend: prefs.backend,
    quantId: prefs.selectedQuant,
    host: prefs.host,
    port: prefs.port,
    modelDir: prefs.modelDir,
  });

  const copyBlock = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const downloadScript = () => {
    const blob = new Blob([commands.fullScript], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = commands.scriptFilename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const applyRecommended = () => {
    onUpdatePrefs({ selectedQuant: recommendation.quant.id });
  };

  const syncServerToStudio = async () => {
    const hostClean = prefs.host === '0.0.0.0' ? '127.0.0.1' : prefs.host;
    const url = `http://${hostClean}:${prefs.port}`;
    await onApplyServerUrlAndTest(url);
  };

  const steps = [
    { id: 'clone', title: '01. Clone s2.cpp Repository', cmd: commands.cloneCmd },
    { id: 'cmake', title: `02. Configure CMake (${prefs.backend.toUpperCase()})`, cmd: commands.cmakeCmd },
    { id: 'build', title: '03. Compile Native Binary', cmd: commands.buildCmd },
    {
      id: 'download',
      title: `04. Download ${prefs.selectedQuant} GGUF & Tokenizer`,
      cmd: commands.downloadCmd,
    },
    { id: 'launch', title: '05. Launch s2.cpp HTTP Server', cmd: commands.launchCmd },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-[#2D2D39] pb-4">
        <div>
          <div className="inline-block bg-[#E6192E] px-2.5 py-0.5 -skew-x-6 mb-2">
            <span className="inline-block skew-x-6 font-[family-name:var(--font-display)] text-xs font-bold tracking-wider text-[#F7F4EB] uppercase">
              Zero-Friction Build &amp; Quantization Wizard
            </span>
          </div>
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-[#F7F4EB] uppercase">
            CUDA, Vulkan &amp; CPU Setup Generator
          </h1>
          <p className="mt-1.5 text-sm text-[#A8A39B] max-w-2xl">
            Configure your hardware backend and VRAM tier to generate exact CMake build commands,{' '}
            <span className="font-mono text-[#F7F4EB]">{HF_REPO_ID}</span> download instructions,
            and one-click <span className="font-mono text-[#F7F4EB]">--server</span> scripts.
          </p>
        </div>

        <a
          href="https://huggingface.co/rodrigomt/s2-pro-gguf"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 border-2 border-[#2D2D39] bg-[#15151B] px-4 py-2 text-xs font-bold text-[#F7F4EB] hover:border-[#F7F4EB] whitespace-nowrap shrink-0"
        >
          <span>rodrigomt/s2-pro-gguf on Hugging Face</span>
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>

      {/* Hardware & OS Controls */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 border-2 border-[#2D2D39] bg-[#15151B] p-6 lg:col-span-5">
          {/* OS Target */}
          <div>
            <span className="block text-xs font-bold tracking-wider text-[#A8A39B] uppercase mb-2">
              Target Shell &amp; OS
            </span>
            <div className="grid grid-cols-2 gap-2">
              {([
                { id: 'linux', label: 'Linux (Bash .sh)' },
                { id: 'windows', label: 'Windows (PowerShell .ps1)' },
              ] as { id: OsTarget; label: string }[]).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdatePrefs({ osTarget: opt.id })}
                  className={`border-2 px-3 py-2.5 text-xs font-bold transition-colors ${
                    prefs.osTarget === opt.id
                      ? 'border-[#F7F4EB] bg-[#E6192E] text-[#F7F4EB]'
                      : 'border-[#2D2D39] bg-[#0B0B0E] text-[#A8A39B] hover:text-[#F7F4EB]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Compute Backend (CUDA / Vulkan / CPU ONLY) */}
          <div>
            <span className="block text-xs font-bold tracking-wider text-[#A8A39B] uppercase mb-2">
              Compute Backend
            </span>
            <div className="space-y-2">
              {BACKEND_OPTIONS.map((b) => {
                const active = prefs.backend === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      const nextRec = recommendQuant(b.id as ComputeBackend, prefs.vramTier);
                      onUpdatePrefs({ backend: b.id, selectedQuant: nextRec.quant.id });
                    }}
                    className={`w-full border-2 p-3 text-left transition-colors ${
                      active
                        ? 'border-[#F7F4EB] bg-[#1E1E26] shadow-[3px_3px_0px_#E6192E]'
                        : 'border-[#2D2D39] bg-[#0B0B0E] hover:border-[#454556]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-sm font-bold text-[#F7F4EB]">
                        <Cpu className="h-4 w-4 text-[#FACC15]" aria-hidden="true" />
                        <span>{b.label}</span>
                      </span>
                      <span className="font-mono text-xs text-[#A8A39B]">
                        {b.cmakeFlag || 'Release CPU'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#A8A39B]">{b.summary}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* VRAM Tier */}
          <div>
            <label
              htmlFor="vram-tier-select"
              className="block text-xs font-bold tracking-wider text-[#A8A39B] uppercase mb-2"
            >
              GPU VRAM / Memory Budget
            </label>
            <select
              id="vram-tier-select"
              value={prefs.vramTier}
              onChange={(e) => {
                const nextTier = e.target.value as VramTier;
                const nextRec = recommendQuant(prefs.backend, nextTier);
                onUpdatePrefs({ vramTier: nextTier, selectedQuant: nextRec.quant.id });
              }}
              className="w-full border-2 border-[#2D2D39] bg-[#0B0B0E] px-3.5 py-2.5 text-sm font-medium text-[#F7F4EB] focus:border-[#FACC15] focus:outline-none"
            >
              {VRAM_TIERS.map((tier) => (
                <option key={tier.id} value={tier.id}>
                  {tier.label} — {tier.detail}
                </option>
              ))}
            </select>

            <div className="mt-3 border border-[#2D2D39] bg-[#0B0B0E] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FACC15]">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Recommended: {recommendation.quant.filename}</span>
                </span>
                {prefs.selectedQuant !== recommendation.quant.id && (
                  <button
                    type="button"
                    onClick={applyRecommended}
                    className="text-xs font-bold text-[#F7F4EB] underline hover:text-[#FACC15]"
                  >
                    Apply
                  </button>
                )}
              </div>
              <p className="mt-1 text-xs text-[#A8A39B] leading-relaxed">
                {recommendation.reason}
              </p>
            </div>
          </div>

          {/* Host / Port / Dir */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="setup-host" className="block text-xs font-semibold text-[#A8A39B] mb-1">
                Bind Host
              </label>
              <input
                id="setup-host"
                type="text"
                value={prefs.host}
                onChange={(e) => onUpdatePrefs({ host: e.target.value })}
                className="w-full border-2 border-[#2D2D39] bg-[#0B0B0E] px-2.5 py-2 font-mono text-xs text-[#F7F4EB] focus:border-[#FACC15] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="setup-port" className="block text-xs font-semibold text-[#A8A39B] mb-1">
                Port
              </label>
              <input
                id="setup-port"
                type="number"
                min={1}
                max={65535}
                value={prefs.port}
                onChange={(e) =>
                  onUpdatePrefs({
                    port: Math.max(1, Math.min(65535, Number.parseInt(e.target.value || '8080', 10) || 8080)),
                  })
                }
                className="w-full border-2 border-[#2D2D39] bg-[#0B0B0E] px-2.5 py-2 font-mono text-xs tabular-nums text-[#F7F4EB] focus:border-[#FACC15] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="setup-dir" className="block text-xs font-semibold text-[#A8A39B] mb-1">
                Model Dir
              </label>
              <input
                id="setup-dir"
                type="text"
                value={prefs.modelDir}
                onChange={(e) => onUpdatePrefs({ modelDir: e.target.value })}
                className="w-full border-2 border-[#2D2D39] bg-[#0B0B0E] px-2.5 py-2 font-mono text-xs text-[#F7F4EB] focus:border-[#FACC15] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Right 7 cols: Step-by-Step Script & Export */}
        <div className="space-y-5 lg:col-span-7">
          <div className="border-2 border-[#F7F4EB] bg-[#15151B] p-6 shadow-[6px_6px_0px_#E6192E]">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#2D2D39] pb-4">
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[#F7F4EB] uppercase">
                  Generated Build &amp; Launch Pipeline
                </h2>
                <p className="text-xs text-[#A8A39B] font-mono mt-0.5">
                  {commands.scriptFilename} · {prefs.backend.toUpperCase()} · {prefs.selectedQuant}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void syncServerToStudio()}
                  className="inline-flex items-center gap-1.5 border border-[#FACC15] bg-[#0B0B0E] px-3.5 py-2 text-xs font-bold text-[#FACC15] hover:bg-[#1E1E26] whitespace-nowrap"
                >
                  <Server className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Use Host &amp; Port in Studio</span>
                </button>
                <button
                  type="button"
                  onClick={downloadScript}
                  className="inline-flex items-center gap-1.5 border-2 border-[#F7F4EB] bg-[#E6192E] px-4 py-2 text-xs font-bold text-[#F7F4EB] uppercase shadow-[3px_3px_0px_#F7F4EB] hover:bg-[#C81225] whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Download {commands.scriptFilename}</span>
                </button>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              {steps.map((step) => (
                <div key={step.id} className="border border-[#2D2D39] bg-[#0B0B0E] p-3.5">
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <h3 className="text-xs font-bold tracking-wide text-[#F7F4EB] uppercase">
                      {step.title}
                    </h3>
                    <button
                      type="button"
                      onClick={() => void copyBlock(step.id, step.cmd)}
                      aria-label={`Copy ${step.title}`}
                      className="inline-flex items-center gap-1 border border-[#2D2D39] bg-[#15151B] px-2.5 py-1 text-[11px] font-semibold text-[#F7F4EB] hover:border-[#F7F4EB] whitespace-nowrap"
                    >
                      {copiedKey === step.id ? (
                        <>
                          <Check className="h-3 w-3 text-[#4ADE80]" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" aria-hidden="true" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="overflow-x-auto whitespace-pre-wrap break-all border border-[#2D2D39] bg-[#0B0B0E] p-2.5 font-mono text-xs leading-relaxed text-[#E5E0D5]">
                    <code>{step.cmd}</code>
                  </pre>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Quantization Matrix */}
      <section className="border-2 border-[#2D2D39] bg-[#15151B] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[#F7F4EB] uppercase">
              rodrigomt/s2-pro-gguf Weight Matrix
            </h2>
            <p className="text-xs text-[#A8A39B]">
              Every GGUF bundles both the S2 Pro transformer and audio codec. Also requires{' '}
              <span className="font-mono text-[#F7F4EB]">
                {TOKENIZER_FILENAME} ({TOKENIZER_SIZE_LABEL})
              </span>
              .
            </p>
          </div>
          <span className="text-xs text-[#A8A39B]">
            License: Fish Audio Research License (non-commercial / research)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b-2 border-[#2D2D39] text-xs font-bold tracking-wider text-[#A8A39B] uppercase">
                <th className="py-2.5 pr-4">Quant File</th>
                <th className="py-2.5 pr-4">File Size</th>
                <th className="py-2.5 pr-4">VRAM Target</th>
                <th className="py-2.5 pr-4">Notes</th>
                <th className="py-2.5 text-right">Select</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#23232D]">
              {QUANT_CATALOG.map((q) => {
                const isSelected = prefs.selectedQuant === q.id;
                const isRecommended = recommendation.quant.id === q.id;
                return (
                  <tr
                    key={q.id}
                    className={`transition-colors ${
                      isSelected ? 'bg-[#1E1E26]' : 'hover:bg-[#191921]'
                    }`}
                  >
                    <td className="py-3 pr-4 font-mono text-xs font-semibold text-[#F7F4EB] whitespace-nowrap">
                      {q.filename}
                      {isRecommended && (
                        <span className="ml-2 text-[#FACC15] font-sans font-bold">
                          Recommended
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs tabular-nums text-[#E5E0D5] whitespace-nowrap">
                      {q.sizeLabel}
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-[#A8A39B] whitespace-nowrap">
                      {q.recommendedVram}
                    </td>
                    <td className="py-3 pr-4 text-xs text-[#A8A39B]">{q.qualityNote}</td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onUpdatePrefs({ selectedQuant: q.id as QuantId })}
                        className={`border px-3 py-1 text-xs font-bold uppercase whitespace-nowrap ${
                          isSelected
                            ? 'border-[#F7F4EB] bg-[#E6192E] text-[#F7F4EB]'
                            : 'border-[#2D2D39] bg-[#0B0B0E] text-[#A8A39B] hover:border-[#F7F4EB] hover:text-[#F7F4EB]'
                        }`}
                      >
                        {isSelected ? 'Selected' : 'Use'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
