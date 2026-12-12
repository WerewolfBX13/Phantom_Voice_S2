export interface UrlValidationResult {
  valid: boolean;
  normalizedUrl?: string;
  error?: string;
}

const BLOCKED_HOSTNAMES = new Set([
  'metadata.google.internal',
  'metadata.goog',
  'instance-data',
]);

function isLinkLocalOrMetadataIp(hostname: string): boolean {
  const clean = hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (BLOCKED_HOSTNAMES.has(clean)) return true;
  if (clean.startsWith('169.254.')) return true;
  if (clean.startsWith('fe80:')) return true;
  return false;
}

export function validateS2ServerUrl(rawUrl: string): UrlValidationResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, error: 'Server URL is required.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      error: 'Enter a valid URL starting with http:// or https:// (e.g. http://127.0.0.1:8080).',
    };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {
      valid: false,
      error: 'Only http:// and https:// URLs are supported.',
    };
  }

  if (!parsed.hostname) {
    return { valid: false, error: 'Server URL must include a hostname or IP address.' };
  }

  if (isLinkLocalOrMetadataIp(parsed.hostname)) {
    return {
      valid: false,
      error: 'Link-local and cloud metadata addresses are not allowed.',
    };
  }

  if (parsed.username || parsed.password) {
    return {
      valid: false,
      error: 'Embedded URL credentials are not allowed.',
    };
  }

  // Normalize without trailing slash
  const base = `${parsed.protocol}//${parsed.host}${parsed.pathname === '/' ? '' : parsed.pathname.replace(/\/+$/, '')}`;
  return { valid: true, normalizedUrl: base };
}

export function joinServerEndpoint(baseUrl: string, endpointPath: string): string {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const cleanPath = endpointPath.trim().startsWith('/')
    ? endpointPath.trim()
    : `/${endpointPath.trim()}`;
  return `${cleanBase}${cleanPath}`;
}

export function isLoopbackTargetUrl(normalizedUrl: string): boolean {
  try {
    const parsed = new URL(normalizedUrl);
    const host = parsed.hostname.replace(/^\[|\]$/g, '').toLowerCase();
    return host === '127.0.0.1' || host === 'localhost' || host === '::1';
  } catch {
    return false;
  }
}

export function isRemoteAppHost(hostHeader: string | null): boolean {
  if (!hostHeader) return false;
  const hostOnly = hostHeader.split(':')[0].toLowerCase();
  return hostOnly !== 'localhost' && hostOnly !== '127.0.0.1' && hostOnly !== '[::1]';
}
