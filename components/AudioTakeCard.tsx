'use client';

import { Download, Trash2, RotateCcw } from 'lucide-react';
import type { GeneratedTake } from '@/lib/types';
import { formatBytes, formatDateTime } from '@/lib/wav-utils';

interface AudioTakeCardProps {
  take: GeneratedTake;
  compact?: boolean;
  onReuseSettings: (take: GeneratedTake) => void;
  onDelete: (id: string) => Promise<void>;
}

export default function AudioTakeCard({
  take,
  compact = false,
  onReuseSettings,
  onDelete,
}: AudioTakeCardProps) {
  const audioSrc = `/api/outputs/${encodeURIComponent(take.id)}`;

  return (
    <article className="border-2 border-[#2D2D39] bg-[#15151B] p-4 transition-colors hover:border-[#454556]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#A8A39B] font-mono tabular-nums">
            <span className="font-semibold text-[#FACC15]">
              {take.mode === 'clone' ? `Clone: ${take.voiceName || 'Reference'}` : `Speaker -v ${take.speakerIndex}`}
            </span>
            <span aria-hidden="true">·</span>
            <span>{take.quantId}</span>
            <span aria-hidden="true">·</span>
            <span>{formatBytes(take.sizeBytes)}</span>
            {!compact && (
              <>
                <span aria-hidden="true">·</span>
                <span>{take.generationMs} ms</span>
              </>
            )}
          </div>
          <p
            className={`mt-1.5 text-sm font-medium text-[#F7F4EB] ${
              compact ? 'line-clamp-2' : 'leading-relaxed'
            }`}
          >
            {take.text}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onReuseSettings(take)}
            aria-label={`Reuse prompt and settings from take "${take.text.slice(0, 28)}"`}
            title="Load prompt & settings into Studio"
            className="border border-[#2D2D39] bg-[#1E1E26] p-2 text-[#A8A39B] transition-colors hover:border-[#F7F4EB] hover:text-[#F7F4EB] focus-visible:outline-2 focus-visible:outline-[#FACC15]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <a
            href={`${audioSrc}?download=1`}
            download={take.filename}
            aria-label={`Download WAV for "${take.text.slice(0, 28)}"`}
            title="Download WAV"
            className="border border-[#2D2D39] bg-[#1E1E26] p-2 text-[#A8A39B] transition-colors hover:border-[#F7F4EB] hover:text-[#F7F4EB] focus-visible:outline-2 focus-visible:outline-[#FACC15]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          <button
            type="button"
            onClick={() => void onDelete(take.id)}
            aria-label={`Delete take "${take.text.slice(0, 28)}"`}
            title="Delete take"
            className="border border-[#2D2D39] bg-[#1E1E26] p-2 text-[#A8A39B] transition-colors hover:border-[#E6192E] hover:text-[#F87171] focus-visible:outline-2 focus-visible:outline-[#FACC15]"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="mt-3">
        <audio
          controls
          preload="none"
          src={audioSrc}
          className="h-9 w-full accent-[#E6192E]"
        />
      </div>

      <div className="mt-2 flex items-center justify-between text-[11px] font-mono tabular-nums text-[#8B867E]">
        <span className="truncate max-w-[200px]">{take.filename}</span>
        <span>{formatDateTime(take.createdAt)}</span>
      </div>
    </article>
  );
}
