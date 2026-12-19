// Track E: the speech-to-text adapter and the no-op path.
import { describe, expect, it, jest } from '@jest/globals';
import {
  MIC_DENIED, NOTHING_HEARD, RECOGNITION_FAILED, createSpeechRecognitionService, loadRecognitionEngine,
  recognitionErrorMessage, type RecognitionEngine,
} from '../../src/services/speechRecognitionService';
import { shouldSpeakHint, createAudioPreferences } from '../../src/voice/spokenHints';

type Listener = (e: never) => void;

function fakeEngine(over: Partial<RecognitionEngine> = {}) {
  const listeners: Record<string, Listener[]> = {};
  const engine = {
    requestPermissionsAsync: jest.fn(async () => ({ granted: true })),
    isRecognitionAvailable: () => true,
    supportsOnDeviceRecognition: () => true,
    start: jest.fn(),
    stop: jest.fn(),
    abort: jest.fn(),
    addListener: (event: string, fn: Listener) => {
      (listeners[event] ??= []).push(fn);
      return { remove: () => { listeners[event] = listeners[event].filter((f) => f !== fn); } };
    },
    ...over,
  } as unknown as RecognitionEngine;
  const emit = (event: string, e?: unknown) => (listeners[event] ?? []).forEach((f) => f(e as never));
  return { engine, emit, listeners };
}

describe('speech recognition service', () => {
  it('T-VOI-01 without the native module (Expo Go, tests) the no-op service is used', async () => {
    expect(loadRecognitionEngine()).toBeNull();
    const s = createSpeechRecognitionService(null);
    expect(s.isAvailable).toBe(false);
    await expect(s.requestPermission()).resolves.toBe('denied');
    await expect(s.start({ onText: jest.fn(), onError: jest.fn(), onEnd: jest.fn() })).rejects.toThrow();
  });

  it('T-VOI-02 a phone with no recogniser also gets the no-op service', () => {
    const { engine } = fakeEngine({ isRecognitionAvailable: () => false });
    expect(createSpeechRecognitionService(engine).isAvailable).toBe(false);
  });

  it('T-VOI-03 permission can be granted or denied', async () => {
    const yes = fakeEngine();
    await expect(createSpeechRecognitionService(yes.engine).requestPermission()).resolves.toBe('granted');
    const no = fakeEngine({ requestPermissionsAsync: async () => ({ granted: false }) });
    await expect(createSpeechRecognitionService(no.engine).requestPermission()).resolves.toBe('denied');
  });

  it('T-VOI-04 listens on the device, reports words, then ends once', async () => {
    const { engine, emit } = fakeEngine();
    const s = createSpeechRecognitionService(engine);
    const onText = jest.fn(); const onEnd = jest.fn();
    await s.start({ onText, onError: jest.fn(), onEnd });
    expect(engine.start).toHaveBeenCalledWith(expect.objectContaining({ requiresOnDeviceRecognition: true }));
    emit('result', { results: [{ transcript: 'where is' }], isFinal: false });
    emit('result', { results: [{ transcript: 'where is the lift' }], isFinal: true });
    emit('end'); emit('end');
    expect(onText).toHaveBeenLastCalledWith('where is the lift', true);
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it('T-VOI-05 errors are plain words', () => {
    expect(recognitionErrorMessage('not-allowed')).toBe(MIC_DENIED);
    expect(recognitionErrorMessage('no-speech')).toBe(NOTHING_HEARD);
    expect(recognitionErrorMessage('network')).toBe(RECOGNITION_FAILED);
  });
});

describe('spoken hints', () => {
  it('T-VOI-06 off by default; never spoken while a screen reader runs', () => {
    expect(createAudioPreferences().spokenHints()).toBe(false);
    expect(shouldSpeakHint(true, false)).toBe(true);
    expect(shouldSpeakHint(true, true)).toBe(false);
    expect(shouldSpeakHint(false, false)).toBe(false);
  });
});
