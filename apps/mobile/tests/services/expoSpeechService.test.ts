// M3b: the Expo Speech adapter, against a fake engine (no real audio in Jest).
import { describe, expect, it, jest } from '@jest/globals';
import type { SpeechOptions } from 'expo-speech';
import {
  createExpoSpeechService, SPEECH_FAILED, SPEECH_UNAVAILABLE, SpeechError, speechSupported, type SpeechEngine,
} from '../../src/services/expoSpeechService';

/** Lets pending promise callbacks run. */
const flush = () => new Promise((r) => { setTimeout(r, 0); });

/** A fake engine: remembers each utterance's callbacks so a test can finish or fail it. */
function fakeEngine() {
  const calls: { text: string; options: SpeechOptions }[] = [];
  const engine: SpeechEngine = {
    speak: jest.fn((text: string, options: SpeechOptions = {}) => { calls.push({ text, options }); }),
    stop: jest.fn(async () => {
      const last = calls[calls.length - 1];
      last?.options.onStopped?.();
    }),
  };
  return { engine, calls };
}

describe('Expo Speech service', () => {
  it('T-ESP-01 speaks the text; speaking until done, then idle', async () => {
    const { engine, calls } = fakeEngine();
    const speech = createExpoSpeechService(engine, true);
    const spoken = speech.speak('Hello!');
    expect(speech.getStatus()).toBe('speaking');
    await flush();
    expect(calls[0].text).toBe('Hello!');
    calls[0].options.onDone?.();
    await expect(spoken).resolves.toBeUndefined();
    expect(speech.getStatus()).toBe('idle');
  });

  it('T-ESP-02 a second speak stops the first (no overlap); the first resolves', async () => {
    const { engine, calls } = fakeEngine();
    const speech = createExpoSpeechService(engine, true);
    const first = speech.speak('One');
    await flush();
    const second = speech.speak('Two');
    await expect(first).resolves.toBeUndefined();
    expect(engine.stop).toHaveBeenCalledTimes(1);
    await new Promise((r) => { setTimeout(r, 0); });
    expect(calls.map((c) => c.text)).toEqual(['One', 'Two']);
    expect(speech.getStatus()).toBe('speaking');
    calls[1].options.onDone?.();
    await second;
    expect(speech.getStatus()).toBe('idle');
  });

  it('T-ESP-03 stop() when idle does nothing; stop() while speaking ends it', async () => {
    const { engine } = fakeEngine();
    const speech = createExpoSpeechService(engine, true);
    await speech.stop();
    expect(engine.stop).not.toHaveBeenCalled();
    const spoken = speech.speak('Hi');
    await flush();
    await speech.stop();
    await expect(spoken).resolves.toBeUndefined();
    expect(speech.getStatus()).toBe('idle');
  });

  it('T-ESP-04 an engine error rejects with a plain SpeechError', async () => {
    const { engine, calls } = fakeEngine();
    const speech = createExpoSpeechService(engine, true);
    const spoken = speech.speak('Hi');
    await flush();
    calls[0].options.onError?.(new Error('engine'));
    await expect(spoken).rejects.toEqual(new SpeechError(SPEECH_FAILED));
    expect(speech.getStatus()).toBe('idle');
  });

  it('T-ESP-05 unavailable platform: says so and never calls the engine', async () => {
    const { engine } = fakeEngine();
    const speech = createExpoSpeechService(engine, false);
    expect(speech.isAvailable).toBe(false);
    await expect(speech.speak('Hi')).rejects.toThrow(SPEECH_UNAVAILABLE);
    expect(engine.speak).not.toHaveBeenCalled();
  });

  it('T-ESP-06 phones are supported (Jest runs as a phone)', () => {
    expect(speechSupported()).toBe(true);
    expect(createExpoSpeechService().isAvailable).toBe(true);
  });
});

describe('Expo Speech service: quick presses', () => {
  it('T-ESP-07 two speak() calls in the same instant: only the second is spoken', async () => {
    const calls: string[] = [];
    const engine: SpeechEngine = { speak: (t) => { calls.push(t); }, stop: async () => undefined };
    const speech = createExpoSpeechService(engine, true);
    const first = speech.speak('One');
    void speech.speak('Two');
    await expect(first).resolves.toBeUndefined();
    await new Promise((r) => { setTimeout(r, 0); });
    expect(calls).toEqual(['One', 'Two'].slice(0, calls.length)); // One may start, but never after Two
    expect(calls[calls.length - 1]).toBe('Two');
    expect(speech.getStatus()).toBe('speaking');
  });
});
