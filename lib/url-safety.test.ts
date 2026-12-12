import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isLoopbackTargetUrl,
  isRemoteAppHost,
  joinServerEndpoint,
  validateS2ServerUrl,
} from './url-safety';

test('validateS2ServerUrl accepts local and LAN HTTP/HTTPS URLs', () => {
  const local = validateS2ServerUrl('http://127.0.0.1:8080/');
  assert.equal(local.valid, true);
  assert.equal(local.normalizedUrl, 'http://127.0.0.1:8080');

  const lan = validateS2ServerUrl('https://voice-box.local:9000/api/');
  assert.equal(lan.valid, true);
  assert.equal(lan.normalizedUrl, 'https://voice-box.local:9000/api');
});

test('validateS2ServerUrl blocks unsafe protocols, credentials, and metadata IPs', () => {
  assert.equal(validateS2ServerUrl('').valid, false);
  assert.equal(validateS2ServerUrl('ftp://127.0.0.1:8080').valid, false);
  assert.equal(validateS2ServerUrl('javascript:alert(1)').valid, false);
  assert.equal(validateS2ServerUrl('http://169.254.169.254/latest/meta-data').valid, false);
  assert.equal(validateS2ServerUrl('http://metadata.google.internal').valid, false);
  assert.equal(validateS2ServerUrl('http://user:pass@127.0.0.1:8080').valid, false);
});

test('joinServerEndpoint cleanly joins base URL and endpoint path', () => {
  assert.equal(joinServerEndpoint('http://127.0.0.1:8080/', 'v1/tts'), 'http://127.0.0.1:8080/v1/tts');
  assert.equal(joinServerEndpoint('http://127.0.0.1:8080', '/health'), 'http://127.0.0.1:8080/health');
});

test('isLoopbackTargetUrl and isRemoteAppHost detect cloud-to-localhost mismatch', () => {
  assert.equal(isLoopbackTargetUrl('http://127.0.0.1:8080'), true);
  assert.equal(isLoopbackTargetUrl('http://localhost:8080'), true);
  assert.equal(isLoopbackTargetUrl('https://my-tunnel.trycloudflare.com'), false);

  assert.equal(isRemoteAppHost('localhost:3000'), false);
  assert.equal(isRemoteAppHost('127.0.0.1:3000'), false);
  assert.equal(isRemoteAppHost('ais-dev-example.us-east1.run.app'), true);
});
