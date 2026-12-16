// The SpeechService the app runs with from M3b: Expo Speech (the phone's text-to-speech, or the
// browser's speechSynthesis on the web). Only one phrase is spoken at a time: speak() stops
// anything already speaking first. Nothing is sent or saved.
import { Platform } from 'react-native';
import * as ExpoSpeech from 'expo-speech';
import type { SpeechService, SpeechStatus } from './contracts';

/** The parts of expo-speech this adapter uses (tests pass a fake). */
export interface SpeechEngine {
  speak: typeof ExpoSpeech.speak;
  stop: typeof ExpoSpeech.stop;
}

/** Thrown when the platform can't speak or speaking fails. */
export class SpeechError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SpeechError';
  }
}

/** Shown when speaking isn't possible here. */
export const SPEECH_UNAVAILABLE = 'This device can’t read phrases aloud. You can still show the phrase.';
/** Shown when speaking started but failed. */
export const SPEECH_FAILED = 'The phrase couldn’t be read aloud. Please try again.';

/**
 * Whether this platform can speak: phones always (the system voice), the web only when the
 * browser has speechSynthesis.
 * @returns True when speak() can work.
 */
export function speechSupported(): boolean {
  if (Platform.OS !== 'web') return true;
  return typeof globalThis !== 'undefined' && 'speechSynthesis' in globalThis;
}

/**
 * Makes the Expo Speech service.
 * @param engine - The speech engine (default: expo-speech).
 * @param available - Whether this platform can speak (default: speechSupported()).
 * @returns A new service.
 */
export function createExpoSpeechService(
  engine: SpeechEngine = ExpoSpeech,
  available: boolean = speechSupported(),
): SpeechService {
  let status: SpeechStatus = 'idle';
  /** Ends the current utterance's promise; replaced on each speak(). */
  let finishCurrent: (() => void) | null = null;
  /** Counts speak() calls, so only the newest one reaches the engine. */
  let turn = 0;

  /** Ends the current utterance's promise and marks idle. @returns Whether one was running. */
  function endCurrent(): boolean {
    const finish = finishCurrent;
    finishCurrent = null;
    status = 'idle';
    finish?.();
    return finish !== null;
  }

  return {
    isAvailable: available,
    getStatus: () => status,
    async stop() {
      turn += 1; // a speak() still waiting to start won't start
      if (endCurrent()) await engine.stop();
    },
    speak(text: string) {
      if (!available) return Promise.reject(new SpeechError(SPEECH_UNAVAILABLE));
      turn += 1;
      const mine = turn;
      const wasSpeaking = endCurrent(); // never two phrases at once
      status = 'speaking';
      return new Promise<void>((resolve, reject) => {
        const done = () => {
          if (finishCurrent === done) { finishCurrent = null; status = 'idle'; }
          resolve();
        };
        finishCurrent = done;
        const start = () => {
          if (mine !== turn) { done(); return; } // replaced or stopped before it started
          engine.speak(text, {
            onDone: done,
            onStopped: done,
            onError: () => {
              if (finishCurrent === done) { finishCurrent = null; status = 'idle'; }
              reject(new SpeechError(SPEECH_FAILED));
            },
          });
        };
        if (wasSpeaking) engine.stop().then(start, start);
        else start();
      });
    },
  };
}
