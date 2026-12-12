import { NextRequest, NextResponse } from 'next/server';
import {
  isLoopbackTargetUrl,
  isRemoteAppHost,
  joinServerEndpoint,
  validateS2ServerUrl,
} from '@/lib/url-safety';

export async function POST(req: NextRequest) {
  let body: { serverUrl?: unknown; healthEndpoint?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { reachable: false, error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  const rawUrl = typeof body.serverUrl === 'string' ? body.serverUrl : '';
  const validation = validateS2ServerUrl(rawUrl);
  if (!validation.valid || !validation.normalizedUrl) {
    return NextResponse.json(
      { reachable: false, error: validation.error || 'Invalid server URL.' },
      { status: 400 }
    );
  }

  const reqHost = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  if (isRemoteAppHost(reqHost) && isLoopbackTargetUrl(validation.normalizedUrl)) {
    return NextResponse.json({
      reachable: false,
      serverUrl: validation.normalizedUrl,
      error:
        'Cloud preview cannot reach 127.0.0.1 on your PC. Run Phantom Voice locally (npm run dev on your machine) or expose s2.exe with an HTTPS tunnel (e.g. cloudflared tunnel --url http://127.0.0.1:8080).',
    });
  }

  const rawHealth =
    typeof body.healthEndpoint === 'string' && body.healthEndpoint.trim()
      ? body.healthEndpoint.trim()
      : '/health';
  const targetUrl = joinServerEndpoint(validation.normalizedUrl, rawHealth);

  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  try {
    let res = await fetch(targetUrl, {
      method: 'GET',
      signal: controller.signal,
      cache: 'no-store',
    });

    // Some s2.cpp builds do not implement /health or / and return 404 on GET,
    // while still serving synthesis cleanly at POST /generate.
    if (res.status === 404 && rawHealth === '/health') {
      res = await fetch(validation.normalizedUrl, {
        method: 'GET',
        signal: controller.signal,
        cache: 'no-store',
      });
    }

    let note: string | undefined;
    if (res.status === 404) {
      const generateUrl = joinServerEndpoint(validation.normalizedUrl, '/generate');
      const probeForm = new FormData();
      const genProbe = await fetch(generateUrl, {
        method: 'POST',
        body: probeForm,
        signal: controller.signal,
        cache: 'no-store',
      });
      if (genProbe.status !== 404) {
        const latencyMs = Date.now() - started;
        note = `s2.cpp /generate endpoint is live (HTTP ${genProbe.status}; /health returned 404 on this server build).`;
        return NextResponse.json({
          reachable: true,
          statusCode: genProbe.status,
          latencyMs,
          serverUrl: validation.normalizedUrl,
          note,
        });
      }
    }

    const latencyMs = Date.now() - started;
    if (res.ok || res.status === 405) {
      return NextResponse.json({
        reachable: true,
        statusCode: res.status,
        latencyMs,
        serverUrl: validation.normalizedUrl,
      });
    }

    return NextResponse.json({
      reachable: false,
      statusCode: res.status,
      latencyMs,
      serverUrl: validation.normalizedUrl,
      error: `Server responded with HTTP ${res.status}.`,
    });
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    return NextResponse.json({
      reachable: false,
      serverUrl: validation.normalizedUrl,
      error: isTimeout
        ? 'Connection timed out after 5 seconds. Verify s2.cpp --server is running.'
        : 'Could not reach s2.cpp HTTP server at this URL. Check host, port, and firewall.',
    });
  } finally {
    clearTimeout(timer);
  }
}
