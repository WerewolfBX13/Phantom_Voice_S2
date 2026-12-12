'use client';

import { useState } from 'react';
import { X, Wifi, WifiOff, Loader2, Terminal, ArrowRight } from 'lucide-react';
import type { ConnectionStatus } from '@/lib/types';

interface ServerModalProps {
  isOpen: boolean;
  onClose: () => void;
  serverUrl: string;
  ttsEndpoint: string;
  healthEndpoint: string;
  connectionStatus: ConnectionStatus;
  connectionDetail: string;
  latencyMs: number | null;
  onSaveAndTest: (nextUrl: string, nextTtsEndpoint: string, nextHealthEndpoint: string) => Promise<void>;
  onGoToSetup: () => void;
}

export default function ServerModal({
  isOpen,
  onClose,
  serverUrl,
  ttsEndpoint,
  healthEndpoint,
  connectionStatus,
  connectionDetail,
  latencyMs,
  onSaveAndTest,
  onGoToSetup,
}: ServerModalProps) {
  const [urlInput, setUrlInput] = useState(serverUrl);
  const [ttsInput, setTtsInput] = useState(ttsEndpoint);
  const [healthInput, setHealthInput] = useState(healthEndpoint);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveAndTest(urlInput, ttsInput, healthInput);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="server-modal-title"
    >
      <div className="w-full max-w-lg border-2 border-[#F7F4EB] bg-[#15151B] p-6 shadow-[8px_8px_0px_#E6192E]">
        <div className="flex items-start justify-between gap-4 border-b border-[#2D2D39] pb-4">
          <div>
            <div className="inline-block bg-[#E6192E] px-2.5 py-0.5 -skew-x-6 mb-2">
              <span className="inline-block skew-x-6 font-[family-name:var(--font-display)] text-xs font-bold tracking-wider text-[#F7F4EB] uppercase">
                HTTP Bridge Configuration
              </span>
            </div>
            <h2
              id="server-modal-title"
              className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-[#F7F4EB] uppercase"
            >
              s2.cpp Server Connection
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close server settings dialog"
            className="border border-[#2D2D39] bg-[#1E1E26] p-2 text-[#A8A39B] transition-colors hover:border-[#F7F4EB] hover:text-[#F7F4EB] focus-visible:outline-2 focus-visible:outline-[#FACC15]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="s2-server-url"
              className="block text-sm font-semibold text-[#F7F4EB] mb-1.5"
            >
              s2.cpp HTTP Server URL
            </label>
            <input
              id="s2-server-url"
              type="url"
              required
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="http://127.0.0.1:8080"
              className="w-full border-2 border-[#2D2D39] bg-[#0B0B0E] px-3.5 py-2.5 font-mono text-sm text-[#F7F4EB] placeholder:text-[#6E6A63] focus:border-[#FACC15] focus:outline-none"
            />
            <p className="mt-1 text-xs text-[#A8A39B]">
              Point to your local or LAN s2.cpp instance started with{' '}
              <code className="font-mono text-[#F7F4EB]">--server</code>.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="s2-tts-endpoint"
                className="block text-sm font-semibold text-[#F7F4EB] mb-1.5"
              >
                TTS Endpoint Path
              </label>
              <input
                id="s2-tts-endpoint"
                type="text"
                value={ttsInput}
                onChange={(e) => setTtsInput(e.target.value)}
                placeholder="/generate"
                className="w-full border-2 border-[#2D2D39] bg-[#0B0B0E] px-3 py-2 font-mono text-sm text-[#F7F4EB] focus:border-[#FACC15] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="s2-health-endpoint"
                className="block text-sm font-semibold text-[#F7F4EB] mb-1.5"
              >
                Health Probe Path
              </label>
              <input
                id="s2-health-endpoint"
                type="text"
                value={healthInput}
                onChange={(e) => setHealthInput(e.target.value)}
                placeholder="/health"
                className="w-full border-2 border-[#2D2D39] bg-[#0B0B0E] px-3 py-2 font-mono text-sm text-[#F7F4EB] focus:border-[#FACC15] focus:outline-none"
              />
            </div>
          </div>

          {/* Connection Diagnostic Readout */}
          <div className="border border-[#2D2D39] bg-[#0B0B0E] p-3.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold">
                {connectionStatus === 'connected' ? (
                  <>
                    <Wifi className="h-4 w-4 text-[#4ADE80]" aria-hidden="true" />
                    <span className="text-[#4ADE80]">Server Reachable</span>
                  </>
                ) : connectionStatus === 'checking' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-[#FBBF24]" aria-hidden="true" />
                    <span className="text-[#FBBF24]">Probing Endpoint...</span>
                  </>
                ) : connectionStatus === 'offline' ? (
                  <>
                    <WifiOff className="h-4 w-4 text-[#F87171]" aria-hidden="true" />
                    <span className="text-[#F87171]">Server Unreachable</span>
                  </>
                ) : (
                  <>
                    <Terminal className="h-4 w-4 text-[#A8A39B]" aria-hidden="true" />
                    <span className="text-[#F7F4EB]">Ready to Probe</span>
                  </>
                )}
              </div>
              {latencyMs !== null && connectionStatus === 'connected' && (
                <span className="font-mono text-xs tabular-nums text-[#A8A39B]">
                  {latencyMs} ms
                </span>
              )}
            </div>
            {connectionDetail && (
              <p className="mt-1.5 text-xs text-[#A8A39B] leading-relaxed">
                {connectionDetail}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onGoToSetup();
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FACC15] hover:underline focus-visible:outline-2 focus-visible:outline-[#FACC15]"
            >
              <span>Need to compile &amp; launch s2.cpp?</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="border border-[#2D2D39] bg-[#1E1E26] px-4 py-2 text-sm font-medium text-[#F7F4EB] hover:border-[#F7F4EB]"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={connectionStatus === 'checking'}
                className="border-2 border-[#F7F4EB] bg-[#E6192E] px-5 py-2 text-sm font-bold text-[#F7F4EB] shadow-[3px_3px_0px_#F7F4EB] transition-transform duration-150 hover:bg-[#C81225] active:translate-x-[2px] active:translate-y-[2px] disabled:opacity-60"
              >
                {connectionStatus === 'checking' ? 'Testing...' : 'Save & Test'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
