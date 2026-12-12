'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PersonaSliderProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}

function clampAndRound(val: number, min: number, max: number): number {
  const clamped = Math.min(max, Math.max(min, val));
  return Math.round(clamped * 100) / 100;
}

export default function PersonaSlider({
  id,
  label,
  value,
  min,
  max,
  step,
  onChange,
}: PersonaSliderProps) {
  const span = Math.max(0.0001, max - min);
  const ratio = Math.min(1, Math.max(0, (value - min) / span));

  const stepDown = () => {
    onChange(clampAndRound(value - step, min, max));
  };

  const stepUp = () => {
    onChange(clampAndRound(value + step, min, max));
  };

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-semibold text-[#A8A39B]">
          {label}
        </label>
        <span className="font-mono text-xs font-bold tabular-nums text-[#FACC15]">
          {value.toFixed(2)}
        </span>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={stepDown}
          disabled={value <= min}
          aria-label={`Decrease ${label}`}
          className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-[#2D2D39] bg-[#15151B] text-[#F7F4EB] transition-colors hover:border-[#FACC15] hover:text-[#FACC15] active:bg-[#E6192E] disabled:opacity-40 disabled:hover:border-[#2D2D39] disabled:hover:text-[#F7F4EB]"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="relative flex h-8 flex-1 items-center">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 h-3 border-2 border-[#2D2D39] bg-[#15151B]"
          >
            <div
              className="h-full w-full origin-left bg-[#E6192E]"
              style={{ transform: `scaleX(${ratio})` }}
            />
          </div>
          <input
            id={id}
            type="range"
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={(e) => onChange(clampAndRound(Number.parseFloat(e.target.value), min, max))}
            className="persona-range relative z-10 w-full cursor-pointer"
          />
        </div>

        <button
          type="button"
          onClick={stepUp}
          disabled={value >= max}
          aria-label={`Increase ${label}`}
          className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-[#2D2D39] bg-[#15151B] text-[#F7F4EB] transition-colors hover:border-[#FACC15] hover:text-[#FACC15] active:bg-[#E6192E] disabled:opacity-40 disabled:hover:border-[#2D2D39] disabled:hover:text-[#F7F4EB]"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
