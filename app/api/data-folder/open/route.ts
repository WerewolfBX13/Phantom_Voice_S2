import { NextRequest, NextResponse } from 'next/server';
import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';

export async function POST(req: NextRequest) {
  let sub = 'data';
  try {
    const body = (await req.json().catch(() => ({}))) as { folder?: unknown };
    if (body.folder === 'outputs') sub = path.join('data', 'outputs');
    else if (body.folder === 'voices') sub = path.join('data', 'voices');
  } catch {
    // default to data root
  }

  const targetDir = path.resolve(process.cwd(), sub);
  await fs.mkdir(targetDir, { recursive: true });

  const reqHost = req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? '';
  const hostOnly = reqHost.split(':')[0].toLowerCase();
  const isLocalHost =
    !hostOnly || hostOnly === 'localhost' || hostOnly === '127.0.0.1' || hostOnly === '[::1]';

  if (!isLocalHost) {
    return NextResponse.json({
      opened: false,
      path: targetDir,
      message: `Remote preview cannot launch your local file explorer. Local path: ${sub}`,
    });
  }

  return new Promise<NextResponse>((resolve) => {
    let bin = 'xdg-open';
    let args = [targetDir];

    if (process.platform === 'win32') {
      bin = 'explorer.exe';
      args = [targetDir];
    } else if (process.platform === 'darwin') {
      bin = 'open';
      args = [targetDir];
    }

    execFile(bin, args, { timeout: 4000 }, (err) => {
      if (err) {
        resolve(
          NextResponse.json({
            opened: false,
            path: targetDir,
            message: `Folder ready at ${targetDir}`,
          })
        );
        return;
      }

      resolve(
        NextResponse.json({
          opened: true,
          path: targetDir,
          message: `Opened ${sub}/`,
        })
      );
    });
  });
}
