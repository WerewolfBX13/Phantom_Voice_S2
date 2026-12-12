'use client';

import { useState } from 'react';
import { EMOTION_PRESET_CATEGORIES } from '@/lib/emotion-presets';

interface EmotionPresetsInventoryProps {
  onSelectSample: (sampleText: string) => void;
  onInsertTagOnly: (tag: string) => void;
}

export default function EmotionPresetsInventory({
  onSelectSample,
  onInsertTagOnly,
}: EmotionPresetsInventoryProps) {
  const [activeCategoryId, setActiveCategoryId] = useState(
    EMOTION_PRESET_CATEGORIES[0].id
  );
  const [insertMode, setInsertMode] = useState<'sample' | 'tag'>('sample');
  const [sampleCursorMap, setSampleCursorMap] = useState<Record<string, number>>({});
  const [lastSelectedTag, setLastSelectedTag] = useState<string | null>(null);

  const activeCategory =
    EMOTION_PRESET_CATEGORIES.find((c) => c.id === activeCategoryId) ??
    EMOTION_PRESET_CATEGORIES[0];

  const handleTagClick = (tag: string, samples: readonly string[]) => {
    setLastSelectedTag(tag);
    if (insertMode === 'tag') {
      onInsertTagOnly(tag);
      return;
    }

    const prevIdx = sampleCursorMap[tag] ?? 0;
    const sample = samples[prevIdx % samples.length];
    setSampleCursorMap((prev) => ({
      ...prev,
      [tag]: (prevIdx + 1) % samples.length,
    }));
    onSelectSample(sample);
  };

  return (
    <div className="mt-4 border-2 border-[#2D2D39] bg-[#0B0B0E] p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#23232D] pb-2.5">
        <span className="font-[family-name:var(--font-display)] text-xs font-bold tracking-wider text-[#F7F4EB] uppercase">
          Preset Emotions Inventory
        </span>

        <div
          role="group"
          aria-label="Preset insertion mode"
          className="inline-flex border border-[#2D2D39] bg-[#15151B] p-0.5 text-[11px]"
        >
          <button
            type="button"
            onClick={() => setInsertMode('sample')}
            className={`px-2 py-1 font-bold uppercase transition-colors ${
              insertMode === 'sample'
                ? 'bg-[#E6192E] text-[#F7F4EB]'
                : 'text-[#A8A39B] hover:text-[#F7F4EB]'
            }`}
          >
            Preset Line
          </button>
          <button
            type="button"
            onClick={() => setInsertMode('tag')}
            className={`px-2 py-1 font-bold uppercase transition-colors ${
              insertMode === 'tag'
                ? 'bg-[#E6192E] text-[#F7F4EB]'
                : 'text-[#A8A39B] hover:text-[#F7F4EB]'
            }`}
          >
            [tag] Only
          </button>
        </div>
      </div>

      {/* Category Tabs */}
      <div
        role="tablist"
        aria-label="Emotion preset categories"
        className="flex flex-wrap gap-1.5"
      >
        {EMOTION_PRESET_CATEGORIES.map((cat) => {
          const isActive = cat.id === activeCategory.id;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveCategoryId(cat.id)}
              className={`border px-2 py-1 text-[11px] font-bold tracking-wide uppercase transition-colors whitespace-nowrap ${
                isActive
                  ? 'border-[#F7F4EB] bg-[#E6192E] text-[#F7F4EB]'
                  : 'border-[#2D2D39] bg-[#15151B] text-[#A8A39B] hover:border-[#FACC15] hover:text-[#FACC15]'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Inventory Slots — [tag] ONLY */}
      <div className="flex flex-wrap gap-2 pt-1">
        {activeCategory.items.map((item) => {
          const isSelected = lastSelectedTag === item.tag;
          return (
            <button
              key={`${activeCategory.id}-${item.tag}`}
              type="button"
              onClick={() => handleTagClick(item.tag, item.samples)}
              className={`border-2 px-2.5 py-1.5 font-mono text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[#FACC15] ${
                isSelected
                  ? 'border-[#F7F4EB] bg-[#1E1E26] text-[#FACC15] shadow-[2px_2px_0px_#E6192E]'
                  : 'border-[#2D2D39] bg-[#15151B] text-[#E5E0D5] hover:border-[#FACC15] hover:text-[#FACC15]'
              }`}
            >
              {item.tag}
            </button>
          );
        })}
      </div>
    </div>
  );
}
