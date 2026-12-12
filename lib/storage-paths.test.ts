import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {
  ALLOWED_OUTPUT_EXTENSIONS,
  ALLOWED_VOICE_EXTENSIONS,
  resolveConfinedPath,
  sanitizeFilename,
} from './storage-paths';

test('sanitizeFilename removes traversal and enforces allowed extensions', () => {
  assert.equal(
    sanitizeFilename('../../etc/passwd.wav', ALLOWED_VOICE_EXTENSIONS),
    'passwd.wav'
  );
  assert.equal(
    sanitizeFilename('My Cool Voice!!.mp3', ALLOWED_VOICE_EXTENSIONS),
    'My_Cool_Voice.mp3'
  );
  assert.equal(
    sanitizeFilename('sketchy.exe', ALLOWED_OUTPUT_EXTENSIONS, 'take'),
    'sketchy.wav'
  );
});

test('resolveConfinedPath confines paths strictly inside base directory', () => {
  const base = '/tmp/phantom-voice/voices';
  const ok = resolveConfinedPath(base, 'clip_01.wav');
  assert.equal(ok, path.resolve(base, 'clip_01.wav'));

  assert.throws(() => resolveConfinedPath(base, '../secret.txt'));
  assert.throws(() => resolveConfinedPath(base, 'sub/clip.wav'));
  assert.throws(() => resolveConfinedPath(base, '..'));
  assert.throws(() => resolveConfinedPath(base, 'bad\0file.wav'));
});
