import { env, pipeline, type AutomaticSpeechRecognitionPipeline } from '@huggingface/transformers';

env.allowLocalModels = false;

let transcriberPromise: Promise<AutomaticSpeechRecognitionPipeline> | null = null;
let activeDevice: 'webgpu' | 'wasm' = 'wasm';

async function canUseWebGpu(): Promise<boolean> {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & {
    gpu?: { requestAdapter: () => Promise<unknown | null> };
  };
  if (!nav.gpu || typeof nav.gpu.requestAdapter !== 'function') return false;
  try {
    const adapter = await nav.gpu.requestAdapter();
    return Boolean(adapter);
  } catch {
    return false;
  }
}

async function getTranscriber(
  onProgress: (info: { status?: string; file?: string; progress?: number }) => void
): Promise<AutomaticSpeechRecognitionPipeline> {
  if (!transcriberPromise) {
    transcriberPromise = (async () => {
      const useWebGpu = await canUseWebGpu();
      if (useWebGpu) {
        try {
          activeDevice = 'webgpu';
          return await pipeline(
            'automatic-speech-recognition',
            'onnx-community/whisper-base',
            {
              device: 'webgpu',
              dtype: 'q4',
              progress_callback: onProgress,
            }
          );
        } catch {
          // Fall back cleanly to WASM if WebGPU initialization fails on the user's driver
        }
      }

      activeDevice = 'wasm';
      return await pipeline(
        'automatic-speech-recognition',
        'onnx-community/whisper-base',
        {
          device: 'wasm',
          dtype: 'q8',
          progress_callback: onProgress,
        }
      );
    })().catch((err) => {
      transcriberPromise = null;
      throw err;
    });
  }

  return transcriberPromise;
}

self.addEventListener('message', async (event: MessageEvent<{ audio: Float32Array }>) => {
  const { audio } = event.data;
  try {
    self.postMessage({
      status: 'loading',
      message: 'Loading onnx-community/whisper-base...',
    });

    const transcriber = await getTranscriber((info) => {
      self.postMessage({
        status: 'progress',
        info,
      });
    });

    self.postMessage({
      status: 'transcribing',
      device: activeDevice,
      message: `Transcribing on ${activeDevice.toUpperCase()}...`,
    });

    const result = await transcriber(audio, {
      chunk_length_s: 30,
      stride_length_s: 5,
      return_timestamps: false,
    });

    const rawText = Array.isArray(result)
      ? result.map((r) => r.text ?? '').join(' ')
      : result?.text ?? '';

    self.postMessage({
      status: 'complete',
      text: rawText.trim(),
      device: activeDevice,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'ONNX Whisper Base transcription failed.';
    self.postMessage({
      status: 'error',
      message,
    });
  }
});
