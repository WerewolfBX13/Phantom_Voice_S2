import path from 'node:path';

export const ALLOWED_VOICE_EXTENSIONS = ['.wav', '.mp3', '.ogg', '.flac'] as const;
export const ALLOWED_OUTPUT_EXTENSIONS = ['.wav'] as const;

export function sanitizeFilename(
  rawName: string,
  allowedExts: readonly string[],
  fallbackBase = 'audio'
): string {
  const baseName = path.basename(rawName.trim());
  const extRaw = path.extname(baseName).toLowerCase();
  const ext = allowedExts.includes(extRaw) ? extRaw : allowedExts[0];
  const stemRaw = extRaw ? baseName.slice(0, -extRaw.length) : baseName;
  const cleanStem = stemRaw
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);

  return `${cleanStem || fallbackBase}${ext}`;
}

export function resolveConfinedPath(baseDir: string, filename: string): string {
  if (!filename || filename.includes('\0')) {
    throw new Error('Invalid filename.');
  }
  const safeBase = path.basename(filename);
  if (safeBase !== filename || safeBase === '.' || safeBase === '..') {
    throw new Error('Directory traversal is not permitted.');
  }

  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(resolvedBase, safeBase);

  if (!resolvedTarget.startsWith(resolvedBase + path.sep)) {
    throw new Error('Resolved path escapes target directory.');
  }

  return resolvedTarget;
}
