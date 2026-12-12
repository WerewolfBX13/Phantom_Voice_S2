import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BACKEND_OPTIONS,
  HF_REPO_ID,
  QUANT_CATALOG,
  buildCliCommand,
  buildSetupCommands,
  recommendQuant,
} from './s2-config';

test('supported backends are strictly CUDA, Vulkan, and CPU', () => {
  const ids = BACKEND_OPTIONS.map((b) => b.id);
  assert.deepEqual(ids, ['cuda', 'vulkan', 'cpu']);
});

test('recommendQuant selects VRAM-appropriate rodrigomt/s2-pro-gguf weights', () => {
  assert.equal(recommendQuant('cuda', '8gb-plus').quant.id, 'q8_0');
  assert.equal(recommendQuant('vulkan', '6-8gb').quant.id, 'q6_k');
  assert.equal(recommendQuant('cuda', '4-6gb').quant.id, 'q5_k_m');
  assert.equal(recommendQuant('vulkan', '3-4gb').quant.id, 'q4_k_m');
  assert.equal(recommendQuant('cpu', '8gb-plus').quant.id, 'q4_k_m');
});

test('buildSetupCommands generates backend-specific CMake flags and HF download commands', () => {
  const cudaLinux = buildSetupCommands({
    os: 'linux',
    backend: 'cuda',
    quantId: 'q6_k',
    host: '127.0.0.1',
    port: 8080,
    modelDir: './models',
  });
  assert.match(cudaLinux.cmakeCmd, /-DS2_CUDA=ON/);
  assert.match(cudaLinux.downloadCmd, new RegExp(`${HF_REPO_ID} s2-pro-q6_k\\.gguf tokenizer\\.json`));
  assert.match(cudaLinux.launchCmd, /\.\/build\/bin\/s2 --server .* -P 8080/);
  assert.equal(cudaLinux.scriptFilename, 'setup-s2-cuda.sh');

  const vulkanWin = buildSetupCommands({
    os: 'windows',
    backend: 'vulkan',
    quantId: 'q5_k_m',
    host: '0.0.0.0',
    port: 9090,
    modelDir: 'models',
  });
  assert.match(vulkanWin.cmakeCmd, /-DS2_VULKAN=ON/);
  assert.match(vulkanWin.launchCmd, /build\\bin\\Release\\s2\.exe --server .* -P 9090/);
  assert.equal(vulkanWin.scriptFilename, 'setup-s2-vulkan.ps1');

  const cpuLinux = buildSetupCommands({
    os: 'linux',
    backend: 'cpu',
    quantId: 'q4_k_m',
    host: '127.0.0.1',
    port: 8080,
    modelDir: './models',
  });
  assert.doesNotMatch(cpuLinux.cmakeCmd, /-DS2_CUDA=ON|-DS2_VULKAN=ON|-DS2_METAL=ON/);
});

test('buildCliCommand constructs valid standard and voice-cloning CLI flags', () => {
  const stdCmd = buildCliCommand({
    modelFilename: 's2-pro-q6_k.gguf',
    tokenizerPath: 'tokenizer.json',
    text: 'Test "quoted" line',
    mode: 'standard',
    speakerIndex: 2,
    outputFilename: 'take.wav',
    os: 'linux',
  });
  assert.match(stdCmd, /-m "s2-pro-q6_k\.gguf"/);
  assert.match(stdCmd, /-v 2/);
  assert.match(stdCmd, /-text "Test \\"quoted\\" line"/);
  assert.doesNotMatch(stdCmd, /-pa /);

  const cloneCmd = buildCliCommand({
    modelFilename: 's2-pro-q8_0.gguf',
    tokenizerPath: 'tokenizer.json',
    text: 'Cloned line',
    mode: 'clone',
    speakerIndex: 0,
    referenceAudioPath: 'data/voices/ref.wav',
    referenceTranscript: 'Verbatim reference speech.',
    outputFilename: 'cloned.wav',
    os: 'linux',
  });
  assert.match(cloneCmd, /-pa "data\/voices\/ref\.wav"/);
  assert.match(cloneCmd, /-pt "Verbatim reference speech\."/);
});

test('QUANT_CATALOG includes all 7 quantized variants from f16 down to q2_k', () => {
  assert.equal(QUANT_CATALOG.length, 7);
  assert.equal(QUANT_CATALOG[0].id, 'f16');
  assert.equal(QUANT_CATALOG[6].id, 'q2_k');
});
