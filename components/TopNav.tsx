'use client';

import { Server, Wifi, WifiOff, Loader2 } from 'lucide-react';
import type { ConnectionStatus } from '@/lib/types';

export type WorkspaceTab = 'studio' | 'voices' | 'setup' | 'outputs';

interface TopNavProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  connectionStatus: ConnectionStatus;
  serverUrl: string;
  onOpenServerModal: () => void;
  voiceCount: number;
  outputCount: number;
}

const NAV_ITEMS: { id: WorkspaceTab; label: string }[] = [
  { id: 'studio', label: 'Studio' },
  { id: 'voices', label: 'Voice Vault' },
  { id: 'setup', label: 'Build & Setup' },
  { id: 'outputs', label: 'Outputs' },
];

export default function TopNav({
  activeTab,
  onSelectTab,
  connectionStatus,
  serverUrl,
  onOpenServerModal,
  voiceCount,
  outputCount,
}: TopNavProps) {
  let hostPort = serverUrl;
  try {
    const parsed = new URL(serverUrl);
    hostPort = parsed.host;
  } catch {
    hostPort = serverUrl || 'Unconfigured';
  }

  return (
    <header className="border-b-2 border-[#2D2D39] bg-[#0B0B0E]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-3 sm:px-6 lg:flex-nowrap lg:gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('studio')}
          className="group flex items-center gap-2 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FACC15]"
        >
          <span
            aria-hidden="true"
            className="inline-block bg-[#E6192E] px-2 py-0.5 font-[family-name:var(--font-display)] text-sm font-bold tracking-wider text-[#F7F4EB] -skew-x-12 shadow-[3px_3px_0px_#F7F4EB] transition-transform duration-150 group-hover:translate-x-[-1px] group-hover:translate-y-[-1px]"
          >
            <span className="inline-block skew-x-12">S2</span>
          </span>
          <span className="font-[family-name:var(--font-display)] text-lg sm:text-xl font-bold tracking-tight text-[#F7F4EB] uppercase">
            Phantom Voice
          </span>
        </button>

        {/* Zone 2: Primary Navigation Tabs */}
        <nav
          aria-label="Primary workspace navigation"
          className="order-3 flex w-full items-center gap-1 overflow-x-auto border-t border-[#23232D] pt-2 lg:order-2 lg:w-auto lg:border-t-0 lg:pt-0 lg:gap-6"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            const suffix =
              item.id === 'voices' && voiceCount > 0
                ? ` (${voiceCount})`
                : item.id === 'outputs' && outputCount > 0
                  ? ` (${outputCount})`
                  : '';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15] ${
                  isActive
                    ? 'text-[#F7F4EB] font-bold'
                    : 'text-[#A8A39B] hover:text-[#F7F4EB]'
                }`}
              >
                <span>
                  {item.label}
                  {suffix && (
                    <span className="ml-1 font-mono text-xs tabular-nums text-[#A8A39B]">
                      {suffix}
                    </span>
                  )}
                </span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute right-2 bottom-0 left-2 h-[3px] bg-[#E6192E] -skew-x-12"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Server Connection Action */}
        <div className="order-2 flex items-center shrink-0 lg:order-3">
          <button
            type="button"
            onClick={onOpenServerModal}
            aria-label={`Configure s2.cpp server connection (${hostPort})`}
            className={`flex items-center gap-1.5 sm:gap-2 border-2 px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs font-semibold transition-transform duration-150 whitespace-nowrap shrink-0 active:translate-x-[2px] active:translate-y-[2px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15] ${
              connectionStatus === 'connected'
                ? 'border-[#16A34A] bg-[#15151B] text-[#F7F4EB] shadow-[3px_3px_0px_#16A34A]'
                : connectionStatus === 'checking'
                  ? 'border-[#D97706] bg-[#15151B] text-[#F7F4EB] shadow-[3px_3px_0px_#D97706]'
                  : 'border-[#F7F4EB] bg-[#15151B] text-[#F7F4EB] shadow-[3px_3px_0px_#E6192E] hover:bg-[#1E1E26]'
            }`}
          >
            {connectionStatus === 'connected' ? (
              <Wifi className="h-3.5 w-3.5 text-[#16A34A]" aria-hidden="true" />
            ) : connectionStatus === 'checking' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#D97706]" aria-hidden="true" />
            ) : connectionStatus === 'offline' ? (
              <WifiOff className="h-3.5 w-3.5 text-[#E6192E]" aria-hidden="true" />
            ) : (
              <Server className="h-3.5 w-3.5 text-[#FACC15]" aria-hidden="true" />
            )}
            <span className="hidden sm:inline font-mono tabular-nums truncate max-w-[160px]">
              {hostPort}
            </span>
            <span className="hidden sm:inline text-[#A8A39B]" aria-hidden="true">
              /
            </span>
            <span
              className={
                connectionStatus === 'connected'
                  ? 'text-[#4ADE80]'
                  : connectionStatus === 'checking'
                    ? 'text-[#FBBF24]'
                    : connectionStatus === 'offline'
                      ? 'text-[#F87171]'
                      : 'text-[#F7F4EB]'
              }
            >
              {connectionStatus === 'connected'
                ? 'Connected'
                : connectionStatus === 'checking'
                  ? 'Checking'
                  : connectionStatus === 'offline'
                    ? 'Offline'
                    : 'Server'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
