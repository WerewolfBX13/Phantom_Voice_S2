import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatWhisperProgress,
  normalizeFasterWhisperDevice,
  normalizeFasterWhisperModel,
  resampleMonoPcm,
  resolveFasterWhisperComputeType,
} from './transcribe-config';

test('normalizeFasterWhisperModel accepts allowlisted models and falls back cleanly', () => {
  assert.equal(normalizeFasterWhisperModel('large-v3-turbo'), 'large-v3-turbo');
  assert.equal(normalizeFasterWhisperModel('small'), 'small');
  assert.equal(normalizeFasterWhisperModel('rm -rf /'), 'base');
  assert.equal(normalizeFasterWhisperModel(undefined), 'base');
});

test('normalizeFasterWhisperDevice and compute type resolve safely', () => {
  assert.equal(normalizeFasterWhisperDevice('cuda'), 'cuda');
  assert.equal(normalizeFasterWhisperDevice('invalid'), 'auto');
  assert.equal(resolveFasterWhisperComputeType('cuda'), 'float16');
  assert.equal(resolveFasterWhisperComputeType('cpu'), 'int8');
  assert.equal(resolveFasterWhisperComputeType('auto'), 'auto');
});

test('resampleMonoPcm downsamples 48kHz to 16kHz cleanly', () => {
  const input = new Float32Array([0, 0.25, 0.5, 0.75, 1.0, 0.5]);
  const output = resampleMonoPcm(input, 48000, 16000);
  assert.equal(output.length, 2);
  assert.ok(Math.abs(output[0] - 0) < 1e-6);
  assert.ok(Math.abs(output[1] - 0.75) < 1e-6);
});

test('resampleMonoPcm returns unchanged array when rate already matches target', () => {
  const input = new Float32Array([0.1, -0.2, 0.3]);
  const output = resampleMonoPcm(input, 16000, 16000);
  assert.equal(output, input);
});

test('formatWhisperProgress produces readable progress label', () => {
  const msg = formatWhisperProgress({
    status: 'progress',
    file: 'onnx/encoder_model_quantized.onnx',
    progress: 64.4,
  });
  assert.equal(
    msg,
    'Downloading onnx-community/whisper-base (encoder_model_quantized.onnx): 64%'
  );
});
