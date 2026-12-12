import { NextRequest, NextResponse } from 'next/server';
import { deleteVoice, getVoiceById, readVoiceFile } from '@/lib/disk-store';
import path from 'node:path';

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

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id || typeof id !== 'string') {
    return NextResponse.json({ error: 'Missing voice ID.' }, { status: 400 });
  }

  const voice = await getVoiceById(id);
  if (!voice) {
    return NextResponse.json({ error: 'Voice reference not found.' }, { status: 404 });
  }

  try {
    const { buffer } = await readVoiceFile(voice.filename);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': mimeForExtension(voice.filename),
        'Content-Length': String(buffer.byteLength),
        'Cache-Control': 'private, max-age=3600',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Voice audio file missing from disk.' }, { status: 404 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id || typeof id !== 'string') {
    return NextResponse.json({ error: 'Missing voice ID.' }, { status: 400 });
  }

  const removed = await deleteVoice(id);
  if (!removed) {
    return NextResponse.json({ error: 'Voice reference not found.' }, { status: 404 });
  }

  return NextResponse.json({ deleted: true, id });
}
