import { NextRequest, NextResponse } from 'next/server';
import { deleteOutputTake, listOutputs, readOutputFile } from '@/lib/disk-store';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id || typeof id !== 'string') {
    return NextResponse.json({ error: 'Missing output ID.' }, { status: 400 });
  }

  const outputs = await listOutputs();
  const take = outputs.find((o) => o.id === id);
  if (!take) {
    return NextResponse.json({ error: 'Generated output not found.' }, { status: 404 });
  }

  try {
    const buffer = await readOutputFile(take.filename);
    const isDownload = req.nextUrl.searchParams.get('download') === '1';
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': 'audio/wav',
        'Content-Length': String(buffer.byteLength),
        'Content-Disposition': isDownload
          ? `attachment; filename="${take.filename}"`
          : `inline; filename="${take.filename}"`,
        'Cache-Control': 'private, max-age=3600',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Output WAV file missing from disk.' }, { status: 404 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id || typeof id !== 'string') {
    return NextResponse.json({ error: 'Missing output ID.' }, { status: 400 });
  }

  const removed = await deleteOutputTake(id);
  if (!removed) {
    return NextResponse.json({ error: 'Generated output not found.' }, { status: 404 });
  }

  return NextResponse.json({ deleted: true, id });
}
