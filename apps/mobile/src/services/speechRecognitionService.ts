// Track E (voiceEnabled): speech to text for Voice conversation, on the phone only.
//
// The real engine is expo-speech-recognition, a native module. Expo Go can't load it, so it is
// loaded lazily: when the module is missing (Expo Go, web, tests) the app gets the no-op service
// and Voice conversation stays a typed chat. Nothing heard is recorded, saved or sent by the app;
// we ask the phone to recognise on the device whenever it can.
import type { MicPermission, SpeechRecognitionHandlers, SpeechRecognitionService } from './contracts';

/** Shown when the phone can't turn speech into text here. */
export const RECOGNITION_UNAVAILABLE = 'Listening isn’t available on this phone. You can type, or use Speak on a phrase.';
/** Shown when the microphone permission is off. */
export const MIC_DENIED = 'Microphone access is off. You can still type a reply or show a phrase.';
/** Shown when nothing was heard. */
export const NOTHING_HEARD = 'Nothing was heard. Try again closer to the phone, or type instead.';
/** Shown for any other recognition problem. */
export const RECOGNITION_FAILED = 'Listening stopped because of a problem. Try again, or type instead.';

/** The parts of expo-speech-recognition this adapter uses (tests pass a fake). */
export interface RecognitionEngine {
  requestPermissionsAsync(): Promise<{ granted: boolean }>;
  isRecognitionAvailable(): boolean;
  supportsOnDeviceRecognition(): boolean;
  start(options: {
    lang: string; interimResults: boolean; continuous: boolean; requiresOnDeviceRecognition: boolean;
  }): void;
  stop(): void;
  abort(): void;
  addListener(event: 'result', fn: (e: { results: { transcript: string }[]; isFinal: boolean }) => void): { remove(): void };
  addListener(event: 'error', fn: (e: { error: string; message?: string }) => void): { remove(): void };
  addListener(event: 'end', fn: () => void): { remove(): void };
}

/** A service for phones that can't recognise speech: every call says so. */
export function createNoopSpeechRecognition(): SpeechRecognitionService {
  return {
    isAvailable: false,
    requestPermission: async () => 'denied',
    start: async () => { throw new Error(RECOGNITION_UNAVAILABLE); },
    stop: () => undefined,
  };
}

/**
 * Loads the native module, or null when this build doesn't have it (Expo Go, web, tests).
 * @returns The engine, or null.
 */
export function loadRecognitionEngine(): RecognitionEngine | null {
  try {
    // Ask first, so the package (which throws on import without its native half) is never loaded in
    // Expo Go. Loaded here, not at the top, so plain Node (the acceptance suite) never loads it either.
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- see above
    const core = require('expo-modules-core') as { requireOptionalNativeModule(name: string): unknown };
    if (!core.requireOptionalNativeModule('ExpoSpeechRecognition')) return null;
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- lazy: the module throws on import in Expo Go
    const mod = require('expo-speech-recognition') as { ExpoSpeechRecognitionModule: RecognitionEngine };
    return mod.ExpoSpeechRecognitionModule ?? null;
  } catch {
    return null;
  }
}

/** Maps the engine's error codes to plain words. */
export function recognitionErrorMessage(code: string): string {
  if (code === 'not-allowed' || code === 'service-not-allowed') return MIC_DENIED;
  if (code === 'no-speech' || code === 'speech-timeout') return NOTHING_HEARD;
  if (code === 'language-not-supported' || code === 'audio-capture') return RECOGNITION_UNAVAILABLE;
  return RECOGNITION_FAILED;
}

/**
 * Makes the speech-to-text service.
 * @param engine - The native engine (default: loaded lazily; null gives the no-op service).
 * @param lang - The language to listen for.
 */
export function createSpeechRecognitionService(
  engine: RecognitionEngine | null = loadRecognitionEngine(),
  lang = 'en-SG',
): SpeechRecognitionService {
  let available = false;
  try { available = engine !== null && engine.isRecognitionAvailable(); } catch { available = false; }
  if (!engine || !available) return createNoopSpeechRecognition();
  const e = engine;
  let subs: { remove(): void }[] = [];

  function unsubscribe(): void {
    subs.forEach((s) => s.remove());
    subs = [];
  }

  return {
    isAvailable: true,
    async requestPermission(): Promise<MicPermission> {
      try {
        return (await e.requestPermissionsAsync()).granted ? 'granted' : 'denied';
      } catch {
        return 'denied';
      }
    },
    async start(handlers: SpeechRecognitionHandlers) {
      unsubscribe();
      let ended = false;
      const end = () => {
        if (ended) return;
        ended = true;
        unsubscribe();
        handlers.onEnd();
      };
      subs = [
        e.addListener('result', (r) => handlers.onText(r.results[0]?.transcript ?? '', r.isFinal)),
        e.addListener('error', (r) => { handlers.onError(recognitionErrorMessage(r.error)); end(); }),
        e.addListener('end', end),
      ];
      let onDevice = false;
      try { onDevice = e.supportsOnDeviceRecognition(); } catch { onDevice = false; }
      e.start({ lang, interimResults: true, continuous: false, requiresOnDeviceRecognition: onDevice });
    },
    stop() {
      e.stop();
    },
  };
}
