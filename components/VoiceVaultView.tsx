'use client';

import { useRef, useState } from 'react';
import { Upload, Mic, Square, Trash2, ArrowRight, AlertTriangle, Loader2 } from 'lucide-react';
import type { VoiceReference } from '@/lib/types';
import { encodeMonoWav, formatBytes, formatDateTime } from '@/lib/wav-utils';

interface VoiceVaultViewProps {
  voices: VoiceReference[];
  onVoiceAdded: (voice: VoiceReference) => void;
  onVoiceDeleted: (id: string) => Promise<void>;
  onUseInStudio: (voiceId: string) => void;
}

export default function VoiceVaultView({
  voices,
  onVoiceAdded,
  onVoiceDeleted,
  onUseInStudio,
}: VoiceVaultViewProps) {
  const [name, setName] = useState('');
  const [transcript, setTranscript] = useState('');
  const [speakerIndex, setSpeakerIndex] = useState(0);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const recorderRef = useRef<{
    stream: MediaStream;
    ctx: AudioContext;
    processor: ScriptProcessorNode;
    chunks: Float32Array[];
    timer: number;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const startRecording = async () => {
    setErrorMsg(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMsg('Microphone recording is unavailable in this browser context. Upload an audio file instead.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new AudioContext();
      const source = ctx.createMediaStreamSource(stream);
      const processor = ctx.createScriptProcessor(4096, 1, 1);
      const chunks: Float32Array[] = [];

      processor.onaudioprocess = (e) => {
        const input = e.inputBuffer.getChannelData(0);
        chunks.push(new Float32Array(input));
      };

      source.connect(processor);
      processor.connect(ctx.destination);

      setRecordingSec(0);
      const timer = window.setInterval(() => {
        setRecordingSec((s) => s + 1);
      }, 1000);

      recorderRef.current = { stream, ctx, processor, chunks, timer };
      setIsRecording(true);
    } catch {
      setErrorMsg('Microphone access was denied. Upload a .wav or .mp3 file instead.');
    }
  };

  const stopRecording = () => {
    const rec = recorderRef.current;
    if (!rec) return;

    window.clearInterval(rec.timer);
    rec.processor.disconnect();
    rec.stream.getTracks().forEach((t) => t.stop());

    const totalLen = rec.chunks.reduce((sum, c) => sum + c.length, 0);
    const merged = new Float32Array(totalLen);
    let offset = 0;
    for (const chunk of rec.chunks) {
      merged.set(chunk, offset);
      offset += chunk.length;
    }

    const blob = encodeMonoWav(merged, rec.ctx.sampleRate);
    void rec.ctx.close();

    const file = new File([blob], `mic_reference_${Date.now()}.wav`, {
      type: 'audio/wav',
    });
    setSelectedFile(file);
    if (!name.trim()) {
      setName('Mic Reference');
    }
    recorderRef.current = null;
    setIsRecording(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!selectedFile) {
      setErrorMsg('Choose an audio file (.wav, .mp3, .ogg, .flac) or record a clip.');
      return;
    }
    if (!name.trim()) {
      setErrorMsg('Enter a descriptive name for this voice reference.');
      return;
    }
    if (!transcript.trim()) {
      setErrorMsg('Enter the exact verbatim transcript (-pt) spoken in the clip.');
      return;
    }

    setIsSaving(true);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('name', name.trim());
      formData.append('transcript', transcript.trim());
      formData.append('speakerIndex', String(speakerIndex));

      const res = await fetch('/api/voices', {
        method: 'POST',
        body: formData,
      });

      const data = (await res.json()) as { voice?: VoiceReference; error?: string };
      if (!res.ok || !data.voice) {
        setErrorMsg(data.error || 'Failed to save voice reference.');
        return;
      }

      onVoiceAdded(data.voice);
      setName('');
      setTranscript('');
      setSpeakerIndex(0);
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch {
      setErrorMsg('Network error uploading voice reference.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b-2 border-[#2D2D39] pb-4">
        <div className="inline-block bg-[#E6192E] px-2.5 py-0.5 -skew-x-6 mb-2">
          <span className="inline-block skew-x-6 font-[family-name:var(--font-display)] text-xs font-bold tracking-wider text-[#F7F4EB] uppercase">
            Zero-Shot Voice Cloning (-pa / -pt)
          </span>
        </div>
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-[#F7F4EB] uppercase">
          Local Voice Reference Vault
        </h1>
        <p className="mt-1.5 text-sm text-[#A8A39B] max-w-2xl">
          Store clean 5–30 second reference recordings and verbatim transcripts directly in{' '}
          <span className="font-mono text-[#F7F4EB]">data/voices/</span> on disk.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Upload / Record Form */}
        <form
          onSubmit={handleSubmit}
          className="border-2 border-[#F7F4EB] bg-[#15151B] p-6 shadow-[6px_6px_0px_#E6192E] lg:col-span-5 space-y-4"
        >
          <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[#F7F4EB] uppercase">
            Add Reference Clip
          </h2>

          <div>
            <label htmlFor="voice-name" className="block text-sm font-bold text-[#F7F4EB] mb-1.5">
              Reference Label
            </label>
            <input
              id="voice-name"
              type="text"
              required
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Studio Narrator Clean"
              className="w-full border-2 border-[#2D2D39] bg-[#0B0B0E] px-3.5 py-2.5 text-sm text-[#F7F4EB] placeholder:text-[#6E6A63] focus:border-[#FACC15] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="voice-file" className="block text-sm font-bold text-[#F7F4EB] mb-1.5">
              Audio File (-pa)
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <label
                htmlFor="voice-file"
                className="inline-flex cursor-pointer items-center gap-2 border-2 border-[#2D2D39] bg-[#0B0B0E] px-4 py-2 text-xs font-bold text-[#F7F4EB] hover:border-[#F7F4EB]"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Choose Audio File</span>
              </label>
              <input
                ref={fileInputRef}
                id="voice-file"
                type="file"
                accept=".wav,.mp3,.ogg,.flac,audio/*"
                onChange={(e) => {
                  const f = e.target.files?.[0] ?? null;
                  setSelectedFile(f);
                  if (f && !name.trim()) {
                    setName(f.name.replace(/\.[^.]+$/, ''));
                  }
                }}
                className="sr-only"
              />

              {!isRecording ? (
                <button
                  type="button"
                  onClick={() => void startRecording()}
                  className="inline-flex items-center gap-2 border-2 border-[#2D2D39] bg-[#1E1E26] px-4 py-2 text-xs font-bold text-[#FACC15] hover:border-[#FACC15]"
                >
                  <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Record Mic WAV</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopRecording}
                  className="inline-flex items-center gap-2 border-2 border-[#E6192E] bg-[#E6192E] px-4 py-2 text-xs font-bold text-[#F7F4EB]"
                >
                  <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  <span className="font-mono tabular-nums">Stop ({recordingSec}s)</span>
                </button>
              )}
            </div>
            {selectedFile && (
              <p className="mt-2 font-mono text-xs text-[#4ADE80]">
                Selected: {selectedFile.name} ({formatBytes(selectedFile.size)})
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="voice-transcript"
              className="block text-sm font-bold text-[#F7F4EB] mb-1.5"
            >
              Verbatim Transcript (-pt)
            </label>
            <textarea
              id="voice-transcript"
              rows={3}
              required
              maxLength={2000}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder="Exact words spoken in the reference audio clip..."
              className="w-full border-2 border-[#2D2D39] bg-[#0B0B0E] p-3 text-sm text-[#F7F4EB] placeholder:text-[#6E6A63] focus:border-[#FACC15] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="voice-speaker-idx"
              className="block text-sm font-bold text-[#F7F4EB] mb-1.5"
            >
              Default Speaker Index (-v)
            </label>
            <input
              id="voice-speaker-idx"
              type="number"
              min={0}
              max={999}
              value={speakerIndex}
              onChange={(e) =>
                setSpeakerIndex(Math.max(0, Number.parseInt(e.target.value || '0', 10) || 0))
              }
              className="w-32 border-2 border-[#2D2D39] bg-[#0B0B0E] px-3 py-2 font-mono text-sm tabular-nums text-[#F7F4EB] focus:border-[#FACC15] focus:outline-none"
            />
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2.5 border border-[#E6192E] bg-[#241015] p-3 text-xs text-[#F7F4EB]"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F87171]" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex w-full items-center justify-center gap-2 border-2 border-[#F7F4EB] bg-[#E6192E] px-5 py-3 font-[family-name:var(--font-display)] text-sm font-bold tracking-wider text-[#F7F4EB] uppercase shadow-[4px_4px_0px_#F7F4EB] transition-transform duration-150 hover:bg-[#C81225] active:translate-x-[2px] active:translate-y-[2px] disabled:opacity-60"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Saving to Disk...</span>
              </>
            ) : (
              <span>Save Reference Clip</span>
            )}
          </button>
        </form>

        {/* Saved Voices List */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[#F7F4EB] uppercase">
              Saved References ({voices.length})
            </h2>
            <span className="font-mono text-xs text-[#A8A39B]">data/voices/</span>
          </div>

          {voices.length === 0 ? (
            <div className="border-2 border-dashed border-[#2D2D39] bg-[#15151B] p-8 text-center">
              <p className="font-[family-name:var(--font-display)] text-lg font-bold text-[#F7F4EB] uppercase">
                Voice Vault Is Empty
              </p>
              <p className="mt-2 text-sm text-[#A8A39B] max-w-md mx-auto">
                Upload a clean 5–30 second WAV or MP3 recording on the left (or record one with your
                microphone) to unlock zero-shot voice cloning in Studio.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {voices.map((voice) => (
                <article
                  key={voice.id}
                  className="border-2 border-[#2D2D39] bg-[#15151B] p-5 transition-colors hover:border-[#454556]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <h3 className="font-[family-name:var(--font-display)] text-lg font-bold text-[#F7F4EB] uppercase">
                        {voice.name}
                      </h3>
                      <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-xs tabular-nums text-[#A8A39B]">
                        <span>{voice.filename}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatBytes(voice.sizeBytes)}</span>
                        <span aria-hidden="true">·</span>
                        <span>-v {voice.speakerIndex}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatDateTime(voice.createdAt)}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onUseInStudio(voice.id)}
                        className="inline-flex items-center gap-1.5 border-2 border-[#F7F4EB] bg-[#E6192E] px-3.5 py-1.5 text-xs font-bold text-[#F7F4EB] uppercase hover:bg-[#C81225] whitespace-nowrap"
                      >
                        <span>Use in Studio</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void onVoiceDeleted(voice.id)}
                        aria-label={`Delete voice reference "${voice.name}"`}
                        className="border border-[#2D2D39] bg-[#1E1E26] p-2 text-[#A8A39B] hover:border-[#E6192E] hover:text-[#F87171]"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <p className="mt-3 border border-[#2D2D39] bg-[#0B0B0E] p-3 text-xs leading-relaxed text-[#E5E0D5]">
                    <span className="font-semibold text-[#FACC15]">-pt: </span>
                    {voice.transcript}
                  </p>

                  <div className="mt-3">
                    <audio
                      controls
                      preload="none"
                      src={`/api/voices/${encodeURIComponent(voice.id)}`}
                      className="h-9 w-full"
                    />
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
