'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Check } from 'lucide-react';

export interface PersonaSelectOption {
  value: string;
  label: string;
  meta?: string;
}

interface PersonaSelectProps {
  id: string;
  labelId?: string;
  ariaLabel?: string;
  value: string;
  placeholderLabel?: string;
  options: readonly PersonaSelectOption[];
  onChange: (value: string) => void;
  mono?: boolean;
}

export default function PersonaSelect({
  id,
  labelId,
  ariaLabel,
  value,
  placeholderLabel,
  options,
  onChange,
  mono = false,
}: PersonaSelectProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const matched = options.find((opt) => opt.value === value);
  const displayLabel = matched?.label ?? placeholderLabel ?? options[0]?.label ?? '';
  const displayMeta = matched?.meta;

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      const currentIdx = options.findIndex((opt) => opt.value === value);
      const delta = e.key === 'ArrowDown' ? 1 : -1;
      const nextIdx = (currentIdx + delta + options.length) % options.length;
      if (options[nextIdx]) {
        onChange(options[nextIdx].value);
      }
    }
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={labelId}
        aria-label={!labelId ? ariaLabel : undefined}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={handleTriggerKeyDown}
        className={`flex w-full items-center justify-between gap-2 border-2 px-3 py-2.5 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-[#FACC15] ${
          open
            ? 'border-[#FACC15] bg-[#15151B] text-[#F7F4EB] shadow-[4px_4px_0px_#E6192E]'
            : 'border-[#2D2D39] bg-[#0B0B0E] text-[#F7F4EB] hover:border-[#F7F4EB]'
        }`}
      >
        <span className="flex min-w-0 flex-1 items-center justify-between gap-2">
          <span
            className={`truncate font-semibold ${mono ? 'font-mono text-xs sm:text-sm' : ''}`}
          >
            {displayLabel}
          </span>
          {displayMeta && (
            <span className="shrink-0 font-mono text-xs tabular-nums text-[#FACC15]">
              {displayMeta}
            </span>
          )}
        </span>

        <span
          aria-hidden="true"
          className={`flex h-5 w-5 shrink-0 items-center justify-center border transition-transform duration-150 ${
            open
              ? 'border-[#F7F4EB] bg-[#E6192E] text-[#F7F4EB]'
              : 'border-[#2D2D39] bg-[#15151B] text-[#A8A39B]'
          }`}
        >
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform duration-150 ${
              open ? 'rotate-180' : ''
            }`}
          />
        </span>
      </button>

      {open && (
        <div
          role="listbox"
          aria-labelledby={labelId}
          aria-label={!labelId ? ariaLabel : undefined}
          className="absolute right-0 left-0 z-40 mt-1.5 max-h-64 overflow-y-auto border-2 border-[#F7F4EB] bg-[#15151B] p-1 shadow-[6px_6px_0px_#E6192E]"
        >
          {options.map((opt) => {
            const isSelected = opt.value === matched?.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-3 px-2.5 py-2 text-left text-xs sm:text-sm transition-colors ${
                  isSelected
                    ? 'bg-[#E6192E] font-bold text-[#F7F4EB]'
                    : 'text-[#E5E0D5] hover:bg-[#1E1E26] hover:text-[#FACC15]'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <Check
                    className={`h-3.5 w-3.5 shrink-0 ${
                      isSelected ? 'opacity-100 text-[#FACC15]' : 'opacity-0'
                    }`}
                    aria-hidden="true"
                  />
                  <span className={`truncate ${mono ? 'font-mono' : 'font-medium'}`}>
                    {opt.label}
                  </span>
                </span>
                {opt.meta && (
                  <span
                    className={`shrink-0 font-mono text-xs tabular-nums ${
                      isSelected ? 'text-[#F7F4EB]' : 'text-[#A8A39B]'
                    }`}
                  >
                    {opt.meta}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
