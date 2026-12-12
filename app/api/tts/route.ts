import { NextRequest, NextResponse } from 'next/server';
import path from 'node:path';
import { getVoiceById, readVoiceFile, saveOutputTake } from '@/lib/disk-store';
import type { QuantId } from '@/lib/s2-config';
import {
  isLoopbackTargetUrl,
  isRemoteAppHost,
  joinServerEndpoint,
  validateS2ServerUrl,
} from '@/lib/url-safety';

const VALID_QUANTS = new Set<QuantId>([
  'f16',
  'q8_0',
  'q6_k',
  'q5_k_m',
  'q4_k_m',
  'q3_k',
  'q2_k',
]);

function mimeForExtension(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  switch (ext) {
    case '.mp3':
      return 'audio/mpeg';
    case '.ogg':
      return 'audio/ogg';
    case '.flac':
      return 'audio/flac';
    case '.wav':
    default:
      return 'audio/wav';
  }
}

function buildS2GenerateForm(params: {
  text: string;
  temperature: number;
  topP: number;
  repetitionPenalty: number;
  mode: 'standard' | 'clone';
  voiceBuffer?: Buffer;
  voiceFilename?: string;
  voiceTranscript?: string;
}): FormData {
  const form = new FormData();
  form.append('text', params.text);
  form.append(
    'params',
    JSON.stringify({
      temperature: params.temperature,
      top_p: params.topP,
      repetition_penalty: params.repetitionPenalty,
    })
  );

  if (
    params.mode === 'clone' &&
    params.voiceBuffer &&
    params.voiceFilename
  ) {
    const blob = new Blob([new Uint8Array(params.voiceBuffer)], {
      type: mimeForExtension(params.voiceFilename),
    });
    form.append('reference', blob, params.voiceFilename);
    form.append('reference_text', params.voiceTranscript ?? '');
  }

  return form;
}

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const rawUrl = typeof body.serverUrl === 'string' ? body.serverUrl : '';
  const urlCheck = validateS2ServerUrl(rawUrl);
  if (!urlCheck.valid || !urlCheck.normalizedUrl) {
    return NextResponse.json(
      { error: urlCheck.error || 'Invalid s2.cpp server URL.' },
      { status: 400 }
    );
  }

  const reqHost = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  if (isRemoteAppHost(reqHost) && isLoopbackTargetUrl(urlCheck.normalizedUrl)) {
    return NextResponse.json(
      {
        error:
          'This cloud preview cannot connect to 127.0.0.1 on your PC. Run Phantom Voice locally via `npm run dev` on your machine, or expose s2.exe with an HTTPS tunnel (cloudflared / ngrok).',
      },
      { status: 400 }
    );
  }

  const text = typeof body.text === 'string' ? body.text.trim() : '';
  if (!text) {
    return NextResponse.json(
      { error: 'Enter text to synthesize before generating audio.' },
      { status: 400 }
    );
  }
  if (text.length > 4000) {
    return NextResponse.json(
      { error: 'Target text is limited to 4,000 characters per take.' },
      { status: 400 }
    );
  }

  const mode = body.mode === 'clone' ? 'clone' : 'standard';
  const ttsEndpoint =
    typeof body.ttsEndpoint === 'string' && body.ttsEndpoint.trim()
      ? body.ttsEndpoint.trim()
      : '/generate';
  const speakerIndex =
    typeof body.speakerIndex === 'number' && Number.isFinite(body.speakerIndex)
      ? Math.max(0, Math.round(body.speakerIndex))
      : 0;
  const quantId: QuantId =
    typeof body.quantId === 'string' && VALID_QUANTS.has(body.quantId as QuantId)
      ? (body.quantId as QuantId)
      : 'q6_k';
  const temperature =
    typeof body.temperature === 'number' && Number.isFinite(body.temperature)
      ? Math.min(2, Math.max(0.1, body.temperature))
      : 0.7;
  const topP =
    typeof body.topP === 'number' && Number.isFinite(body.topP)
      ? Math.min(1, Math.max(0.05, body.topP))
      : 0.8;
  const repetitionPenalty =
    typeof body.repetitionPenalty === 'number' && Number.isFinite(body.repetitionPenalty)
      ? Math.min(2, Math.max(1.0, body.repetitionPenalty))
      : 1.1;

  let voiceName: string | undefined;
  let voiceId: string | undefined;
  let voiceBuffer: Buffer | undefined;
  let voiceFilename: string | undefined;
  let referenceTranscript: string | undefined;

  if (mode === 'clone') {
    const requestedVoiceId = typeof body.voiceId === 'string' ? body.voiceId.trim() : '';
    if (!requestedVoiceId) {
      return NextResponse.json(
        { error: 'Select a reference voice from Voice Vault for Voice Clone mode.' },
        { status: 400 }
      );
    }

    const voice = await getVoiceById(requestedVoiceId);
    if (!voice) {
      return NextResponse.json(
        { error: 'Selected voice reference could not be found in Voice Vault.' },
        { status: 404 }
      );
    }

    try {
      const { buffer } = await readVoiceFile(voice.filename);
      voiceBuffer = buffer;
      voiceFilename = voice.filename;
      referenceTranscript = voice.transcript;
      voiceId = voice.id;
      voiceName = voice.name;
    } catch {
      return NextResponse.json(
        { error: 'Reference audio file is missing on local disk.' },
        { status: 404 }
      );
    }
  }

  const endpointUrl = joinServerEndpoint(urlCheck.normalizedUrl, ttsEndpoint);
  const useMultipartGenerate =
    ttsEndpoint === '/generate' || ttsEndpoint.endsWith('/generate');

  const started = Date.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 180_000);

  try {
    let upstream: Response;

    if (useMultipartGenerate) {
      const form = buildS2GenerateForm({
        text,
        temperature,
        topP,
        repetitionPenalty,
        mode,
        voiceBuffer,
        voiceFilename,
        voiceTranscript: referenceTranscript,
      });
      upstream = await fetch(endpointUrl, {
        method: 'POST',
        headers: {
          Accept: 'audio/wav, application/json',
        },
        body: form,
        signal: controller.signal,
      });
    } else {
      const refBase64 = voiceBuffer ? voiceBuffer.toString('base64') : undefined;
      const s2Payload: Record<string, unknown> = {
        text,
        speaker_id: speakerIndex,
        format: 'wav',
        temperature,
        top_p: topP,
        repetition_penalty: repetitionPenalty,
      };
      if (mode === 'clone' && refBase64) {
        s2Payload.references = [
          {
            audio: refBase64,
            text: referenceTranscript ?? '',
          },
        ];
        s2Payload.reference_audio = refBase64;
        s2Payload.reference_text = referenceTranscript ?? '';
      }

      upstream = await fetch(endpointUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'audio/wav, application/json',
        },
        body: JSON.stringify(s2Payload),
        signal: controller.signal,
      });

      // Fallback automatically to native s2.cpp /generate multipart endpoint if /v1/tts returned 404
      if (upstream.status === 404) {
        const generateUrl = joinServerEndpoint(urlCheck.normalizedUrl, '/generate');
        const form = buildS2GenerateForm({
          text,
          temperature,
          topP,
          repetitionPenalty,
          mode,
          voiceBuffer,
          voiceFilename,
          voiceTranscript: referenceTranscript,
        });
        upstream = await fetch(generateUrl, {
          method: 'POST',
          headers: {
            Accept: 'audio/wav, application/json',
          },
          body: form,
          signal: controller.signal,
        });
      }
    }

    if (!upstream.ok) {
      const errText = await upstream.text().catch(() => '');
      return NextResponse.json(
        {
          error: `s2.cpp server returned HTTP ${upstream.status}${
            errText ? `: ${errText.slice(0, 180)}` : '.'
          }`,
        },
        { status: 502 }
      );
    }

    const contentType = upstream.headers.get('content-type') || '';
    let audioBuffer: Buffer;

    if (contentType.includes('application/json')) {
      const json = (await upstream.json()) as {
        audio?: string;
        audio_base64?: string;
        wav?: string;
      };
      const b64 = json.audio_base64 || json.audio || json.wav;
      if (!b64 || typeof b64 !== 'string') {
        return NextResponse.json(
          { error: 's2.cpp server returned JSON without an audio payload.' },
          { status: 502 }
        );
      }
      audioBuffer = Buffer.from(b64, 'base64');
    } else {
      const arr = await upstream.arrayBuffer();
      audioBuffer = Buffer.from(arr);
    }

    if (audioBuffer.byteLength < 44) {
      return NextResponse.json(
        { error: 's2.cpp server returned an empty or invalid WAV payload.' },
        { status: 502 }
      );
    }

    const generationMs = Date.now() - started;
    const take = await saveOutputTake({
      text,
      mode,
      voiceId,
      voiceName,
      speakerIndex,
      quantId,
      generationMs,
      audioBuffer,
    });

    return NextResponse.json({ take }, { status: 201 });
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    return NextResponse.json(
      {
        error: isTimeout
          ? 's2.cpp synthesis timed out after 180 seconds.'
          : 'Failed to connect to s2.cpp HTTP server. Start s2.cpp in --server mode or copy the CLI command below.',
      },
      { status: 502 }
    );
  } finally {
    clearTimeout(timeout);
  }
}
