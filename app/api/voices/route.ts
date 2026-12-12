import { NextRequest, NextResponse } from 'next/server';
import { listVoices, saveVoice } from '@/lib/disk-store';
import { ALLOWED_VOICE_EXTENSIONS } from '@/lib/storage-paths';
import path from 'node:path';

const MAX_VOICE_BYTES = 25 * 1024 * 1024; // 25 MB

export async function GET() {
  try {
    const voices = await listVoices();
    return NextResponse.json({ voices });
  } catch {
    return NextResponse.json(
      { error: 'Failed to read voice references from local disk.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file');
    const name = formData.get('name');
    const transcript = formData.get('transcript');
    const speakerRaw = formData.get('speakerIndex');

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: 'An audio reference file (.wav, .mp3, .ogg, or .flac) is required.' },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_VOICE_BYTES) {
      return NextResponse.json(
        { error: 'Audio file must be between 1 byte and 25 MB.' },
        { status: 400 }
      );
    }

    const ext = path.extname(file.name).toLowerCase();
    if (!ALLOWED_VOICE_EXTENSIONS.includes(ext as (typeof ALLOWED_VOICE_EXTENSIONS)[number])) {
      return NextResponse.json(
        { error: 'Supported reference formats: .wav, .mp3, .ogg, .flac.' },
        { status: 400 }
      );
    }

    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanTranscript = typeof transcript === 'string' ? transcript.trim() : '';
    if (!cleanName) {
      return NextResponse.json({ error: 'Voice reference name is required.' }, { status: 400 });
    }
    if (!cleanTranscript) {
      return NextResponse.json(
        { error: 'Verbatim reference transcript (-pt) is required for zero-shot cloning.' },
        { status: 400 }
      );
    }

    const speakerIndex =
      typeof speakerRaw === 'string' && speakerRaw.trim() !== ''
        ? Number.parseInt(speakerRaw, 10)
        : 0;

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const voice = await saveVoice({
      name: cleanName,
      originalFilename: file.name,
      transcript: cleanTranscript,
      speakerIndex: Number.isFinite(speakerIndex) ? speakerIndex : 0,
      buffer,
    });

    return NextResponse.json({ voice }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: 'Failed to save voice reference to local disk.' },
      { status: 500 }
    );
  }
}
