import { NextResponse } from 'next/server';
import { listOutputs } from '@/lib/disk-store';

export async function GET() {
  try {
    const outputs = await listOutputs();
    return NextResponse.json({ outputs });
  } catch {
    return NextResponse.json(
      { error: 'Failed to read generated outputs from local disk.' },
      { status: 500 }
    );
  }
}
