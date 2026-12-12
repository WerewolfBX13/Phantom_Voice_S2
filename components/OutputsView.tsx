'use client';

import { useState } from 'react';
import { Search, FolderOpen } from 'lucide-react';
import type { GeneratedTake } from '@/lib/types';
import AudioTakeCard from './AudioTakeCard';

interface OutputsViewProps {
  outputs: GeneratedTake[];
  onReuseTake: (take: GeneratedTake) => void;
  onDeleteTake: (id: string) => Promise<void>;
  onGoToStudio: () => void;
}

export default function OutputsView({
  outputs,
  onReuseTake,
  onDeleteTake,
  onGoToStudio,
}: OutputsViewProps) {
  const [query, setQuery] = useState('');
  const [modeFilter, setModeFilter] = useState<'all' | 'standard' | 'clone'>('all');
  const [folderFeedback, setFolderFeedback] = useState<string | null>(null);
  const [isOpeningFolder, setIsOpeningFolder] = useState(false);

  const handleOpenDataFolder = async () => {
    if (isOpeningFolder) return;
    setIsOpeningFolder(true);
    setFolderFeedback(null);
    try {
      const res = await fetch('/api/data-folder/open', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ folder: 'data' }),
      });
      const data = (await res.json()) as {
        opened?: boolean;
        message?: string;
      };
      setFolderFeedback(data.message || 'Data folder located at data/');
    } catch {
      setFolderFeedback('Could not reach local API to open data/ folder.');
    } finally {
      setIsOpeningFolder(false);
    }
  };

  const filtered = outputs.filter((take) => {
    if (modeFilter !== 'all' && take.mode !== modeFilter) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      take.text.toLowerCase().includes(q) ||
      take.filename.toLowerCase().includes(q) ||
      (take.voiceName && take.voiceName.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-[#2D2D39] pb-4">
        <div>
          <div className="inline-block bg-[#E6192E] px-2.5 py-0.5 -skew-x-6 mb-2">
            <span className="inline-block skew-x-6 font-[family-name:var(--font-display)] text-xs font-bold tracking-wider text-[#F7F4EB] uppercase">
              Local Disk Archive (data/outputs/)
            </span>
          </div>
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-[#F7F4EB] uppercase">
            Generated Audio Takes ({outputs.length})
          </h1>
        </div>

        <div className="flex flex-col items-end gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#A8A39B]"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Filter generated takes"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search prompt or filename..."
                className="w-60 border-2 border-[#2D2D39] bg-[#15151B] py-2 pr-3 pl-9 text-xs text-[#F7F4EB] placeholder:text-[#6E6A63] focus:border-[#FACC15] focus:outline-none"
              />
            </div>

            <button
              type="button"
              disabled={isOpeningFolder}
              onClick={() => void handleOpenDataFolder()}
              className="inline-flex items-center gap-1.5 border-2 border-[#2D2D39] bg-[#15151B] px-3.5 py-2 text-xs font-bold text-[#F7F4EB] hover:border-[#FACC15] hover:text-[#FACC15] whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Open Data Folder</span>
            </button>

            <div
              role="group"
              aria-label="Filter by synthesis mode"
              className="inline-flex border-2 border-[#2D2D39] bg-[#15151B] p-0.5"
            >
              {(['all', 'standard', 'clone'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setModeFilter(m)}
                  className={`px-3 py-1.5 text-xs font-bold uppercase transition-colors ${
                    modeFilter === m
                      ? 'bg-[#E6192E] text-[#F7F4EB]'
                      : 'text-[#A8A39B] hover:text-[#F7F4EB]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {folderFeedback && (
            <p className="font-mono text-xs text-[#A8A39B]">{folderFeedback}</p>
          )}
        </div>
      </div>

      {outputs.length === 0 ? (
        <div className="border-2 border-dashed border-[#2D2D39] bg-[#15151B] p-10 text-center">
          <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[#F7F4EB] uppercase">
            No Generated Takes Saved Yet
          </h2>
          <p className="mt-2 text-sm text-[#A8A39B] max-w-md mx-auto">
            Synthesize your first line in Studio while connected to your{' '}
            <span className="font-mono text-[#F7F4EB]">s2.cpp</span> HTTP server. Outputs are
            automatically stored in <span className="font-mono text-[#F7F4EB]">data/outputs/</span>.
          </p>
          <button
            type="button"
            onClick={onGoToStudio}
            className="mt-5 border-2 border-[#F7F4EB] bg-[#E6192E] px-5 py-2.5 text-xs font-bold text-[#F7F4EB] uppercase shadow-[4px_4px_0px_#F7F4EB]"
          >
            Go to Synthesis Studio
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="border-2 border-[#2D2D39] bg-[#15151B] p-8 text-center text-sm text-[#A8A39B]">
          No takes match your current search or filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((take) => (
            <AudioTakeCard
              key={take.id}
              take={take}
              onReuseSettings={onReuseTake}
              onDelete={onDeleteTake}
            />
          ))}
        </div>
      )}
    </div>
  );
}
