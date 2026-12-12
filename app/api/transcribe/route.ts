import { NextRequest, NextResponse } from 'next/server';
import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { ALLOWED_VOICE_EXTENSIONS } from '@/lib/storage-paths';
import {
  normalizeFasterWhisperDevice,
  normalizeFasterWhisperModel,
  resolveFasterWhisperComputeType,
} from '@/lib/transcribe-config';
import {
  isLoopbackTargetUrl,
  isRemoteAppHost,
  validateS2ServerUrl,
} from '@/lib/url-safety';

const MAX_TRANSCRIBE_BYTES = 25 * 1024 * 1024;

const PYTHON_FASTER_WHISPER_SCRIPT = `
import json, sys
audio_path, model_name, device_name, compute_type = sys.argv[1:5]
from faster_whisper import WhisperModel
model = WhisperModel(model_name, device=device_name, compute_type=compute_type)
segments, info = model.transcribe(audio_path, vad_filter=True)
text = " ".join(seg.text.strip() for seg in segments if seg.text.strip()).strip()
print(json.dumps({"text": text, "language": getattr(info, "language", None)}))
`.trim();

function runPythonWhisper(
  audioPath: string,
  model: string,
  device: string,
  computeType: string
): Promise<{ text: string; language?: string | null }> {
  const candidates: { bin: string; baseArgs: string[] }[] =
    process.platform === 'win32'
      ? [
          { bin: 'python', baseArgs: [] },
          { bin: 'py', baseArgs: ['-3'] },
          { bin: 'python3', baseArgs: [] },
        ]
      : [
          { bin: 'python3', baseArgs: [] },
          { bin: 'python', baseArgs: [] },
        ];

  return new Promise((resolve, reject) => {
    let idx = 0;

    const tryNext = () => {
      if (idx >= candidates.length) {
        const err = new Error('NO_PYTHON') as Error & { code?: string };
        err.code = 'NO_PYTHON';
        reject(err);
        return;
      }

      const candidate = candidates[idx++];
      const args = [
        ...candidate.baseArgs,
        '-c',
        PYTHON_FASTER_WHISPER_SCRIPT,
        audioPath,
        model,
        device,
        computeType,
      ];

      execFile(
        candidate.bin,
        args,
        { timeout: 120_000, maxBuffer: 4 * 1024 * 1024 },
        (error, stdout, stderr) => {
          if (error) {
            const errCode = (error as NodeJS.ErrnoException).code;
            if (errCode === 'ENOENT') {
              tryNext();
              return;
            }
            const combined = `${stderr || ''}\n${error.message || ''}`;
            const wrapped = new Error(combined) as Error & { rawStderr?: string };
            wrapped.rawStderr = stderr || error.message;
            reject(wrapped);
            return;
          }

          const lines = stdout
            .split(/\r?\n/)
            .map((l) => l.trim())
            .filter(Boolean);
          const lastLine = lines[lines.length - 1] || '';
          try {
            const parsed = JSON.parse(lastLine) as {
              text?: string;
              language?: string | null;
            };
            resolve({
              text: typeof parsed.text === 'string' ? parsed.text.trim() : '',
              language: parsed.language ?? null,
            });
          } catch {
            reject(new Error('faster-whisper produced unreadable output.'));
          }
        }
      );
    };

    tryNext();
  });
}

export async function POST(req: NextRequest) {
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json(
      { error: 'Expected multipart/form-data with an audio file.' },
      { status: 400 }
    );
  }

  const file = formData.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: 'Choose or record an audio file before transcribing.' },
      { status: 400 }
    );
  }

  if (file.size === 0 || file.size > MAX_TRANSCRIBE_BYTES) {
    return NextResponse.json(
      { error: 'Audio file must be between 1 byte and 25 MB.' },
      { status: 400 }
    );
  }

  const ext = path.extname(file.name).toLowerCase() || '.wav';
  if (!ALLOWED_VOICE_EXTENSIONS.includes(ext as (typeof ALLOWED_VOICE_EXTENSIONS)[number])) {
    return NextResponse.json(
      { error: 'Supported audio formats for transcription: .wav, .mp3, .ogg, .flac.' },
      { status: 400 }
    );
  }

  const model = normalizeFasterWhisperModel(formData.get('model'));
  const device = normalizeFasterWhisperDevice(formData.get('device'));
  const computeType = resolveFasterWhisperComputeType(device);
  const rawServerUrl =
    typeof formData.get('serverUrl') === 'string'
      ? (formData.get('serverUrl') as string).trim()
      : '';

  // Optional OpenAI-compatible faster-whisper HTTP server mode (e.g. faster-whisper-server / Speaches)
  if (rawServerUrl) {
    const check = validateS2ServerUrl(rawServerUrl);
    if (!check.valid || !check.normalizedUrl) {
      return NextResponse.json(
        { error: check.error || 'Invalid faster-whisper server URL.' },
        { status: 400 }
      );
    }

    const reqHost = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
    if (isRemoteAppHost(reqHost) && isLoopbackTargetUrl(check.normalizedUrl)) {
      return NextResponse.json(
        {
          error:
            'Cloud preview cannot reach a local faster-whisper server on 127.0.0.1. Run Phantom Voice locally or switch to onnx-community/whisper-base (Browser ONNX).',
        },
        { status: 400 }
      );
    }

    const endpoint = check.normalizedUrl.endsWith('/transcriptions')
      ? check.normalizedUrl
      : `${check.normalizedUrl}/v1/audio/transcriptions`;

    const forwardForm = new FormData();
    forwardForm.append('file', file, file.name || `reference${ext}`);
    forwardForm.append('model', model);
    forwardForm.append('response_format', 'json');

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 120_000);
    try {
      const upstream = await fetch(endpoint, {
        method: 'POST',
        body: forwardForm,
        signal: controller.signal,
      });

      if (!upstream.ok) {
        const msg = await upstream.text().catch(() => '');
        return NextResponse.json(
          {
            error: `faster-whisper server returned HTTP ${upstream.status}${
              msg ? `: ${msg.slice(0, 160)}` : '.'
            }`,
          },
          { status: 502 }
        );
      }

      const contentType = upstream.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const json = (await upstream.json()) as { text?: string; language?: string };
        return NextResponse.json({
          text: typeof json.text === 'string' ? json.text.trim() : '',
          language: json.language ?? null,
          engine: 'faster-whisper',
        });
      }
      const plain = await upstream.text();
      return NextResponse.json({
        text: plain.trim(),
        engine: 'faster-whisper',
      });
    } catch (err) {
      const isTimeout = err instanceof Error && err.name === 'AbortError';
      return NextResponse.json(
        {
          error: isTimeout
            ? 'faster-whisper server request timed out after 120 seconds.'
            : 'Could not reach the faster-whisper server URL. Leave the server URL blank to run local Python faster-whisper, or switch to onnx-community/whisper-base.',
        },
        { status: 502 }
      );
    } finally {
      clearTimeout(timer);
    }
  }

  // Local Python faster-whisper mode
  const tmpFile = path.join(os.tmpdir(), `phantom-fw-${randomUUID()}${ext}`);
  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(tmpFile, buffer);

    const result = await runPythonWhisper(tmpFile, model, device, computeType);
    return NextResponse.json({
      text: result.text,
      language: result.language,
      engine: 'faster-whisper',
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : '';
    const errCode = (err as { code?: string })?.code;

    if (errCode === 'NO_PYTHON') {
      return NextResponse.json(
        {
          error:
            'Python was not found on this host. Install Python + `pip install faster-whisper`, or switch to onnx-community/whisper-base (Browser ONNX).',
          missingDependency: 'python',
        },
        { status: 422 }
      );
    }

    if (
      message.includes("No module named 'faster_whisper'") ||
      message.includes('No module named "faster_whisper"')
    ) {
      return NextResponse.json(
        {
          error:
            'faster-whisper is not installed in your local Python environment. Run `pip install faster-whisper` (or switch to onnx-community/whisper-base in Browser ONNX).',
          missingDependency: 'faster-whisper',
        },
        { status: 422 }
      );
    }

    return NextResponse.json(
      {
        error:
          message.split(/\r?\n/).filter(Boolean).pop()?.slice(0, 220) ||
          'Local faster-whisper transcription failed.',
      },
      { status: 422 }
    );
  } finally {
    await fs.unlink(tmpFile).catch(() => {});
  }
}
