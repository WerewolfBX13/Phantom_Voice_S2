import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EMOTION_PRESET_CATEGORIES,
  VOICE_ADJUST_PRESETS,
  classifyUploadedVoiceFiles,
  matchVoiceAdjustPreset,
} from './emotion-presets';

test('emotion presets include all 10 requested categories with non-empty [tag] entries', () => {
  assert.equal(EMOTION_PRESET_CATEGORIES.length, 10);
  const labels = EMOTION_PRESET_CATEGORIES.map((c) => c.label);
  assert.ok(labels.includes('ANGER'));
  assert.ok(labels.includes('LAUGHER'));
  assert.ok(labels.includes('RYTHM'));
  assert.ok(labels.includes('WHISPER'));
  assert.ok(labels.includes('SAD'));
  assert.ok(labels.includes('REACTION'));
  assert.ok(labels.includes('OFFICIAL TAGS (REACTION)'));
  assert.ok(labels.includes('OFFICIAL TAGS (TONE)'));
  assert.ok(labels.includes('OFFICIAL TAGS (PAUSE)'));
  assert.ok(labels.includes('OFFICIAL TAGS (EMOTIONS)'));

  for (const cat of EMOTION_PRESET_CATEGORIES) {
    for (const item of cat.items) {
      assert.match(item.tag, /^\[.+\]$/);
      assert.ok(item.samples.length >= 1);
    }
  }
});

test('matchVoiceAdjustPreset resolves Default, Enhance Personality, Tame Loudness, and custom', () => {
  assert.equal(VOICE_ADJUST_PRESETS.length, 3);
  assert.equal(matchVoiceAdjustPreset(0.85, 0.8, 1.0), 'default');
  assert.equal(matchVoiceAdjustPreset(1.3, 0.8, 1.4), 'enhance-personality');
  assert.equal(matchVoiceAdjustPreset(0.6, 0.8, 1.0), 'tame-loudness');
  assert.equal(matchVoiceAdjustPreset(0.75, 0.8, 1.1), 'custom');
});

test('classifyUploadedVoiceFiles detects audio and .txt files in one batch regardless of order', () => {
  const res1 = classifyUploadedVoiceFiles([
    { name: 'line.txt', type: 'text/plain' },
    { name: 'clip.wav', type: 'audio/wav' },
  ]);
  assert.deepEqual(res1, { audioIndex: 1, textIndex: 0 });

  const res2 = classifyUploadedVoiceFiles([{ name: 'only_audio.mp3', type: 'audio/mpeg' }]);
  assert.deepEqual(res2, { audioIndex: 0, textIndex: -1 });
});
