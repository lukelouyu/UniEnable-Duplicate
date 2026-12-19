// Track E (voiceEnabled): spoken hints and the audio settings behind them.
//
// Spoken hints are short cues the phone says aloud, such as "Listening" and "Stopped listening",
// for students who don't use a screen reader. They are off by default. With TalkBack or
// VoiceOver on, the app never speaks a hint, even if hints are on: the screen reader already
// announces the same thing, and hearing it twice is confusing.
import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import type { AudioPreferences, SpeechService } from '../services/contracts';

/** Makes the audio settings for this session (kept in memory, like chat). */
export function createAudioPreferences(): AudioPreferences {
  let hints = false;
  return {
    spokenHints: () => hints,
    setSpokenHints: (on) => { hints = on; },
  };
}

/**
 * Whether a hint should be spoken.
 * @param hintsOn - The student's setting.
 * @param screenReaderOn - Whether TalkBack or VoiceOver is running.
 */
export function shouldSpeakHint(hintsOn: boolean, screenReaderOn: boolean): boolean {
  return hintsOn && !screenReaderOn;
}

/** Tracks whether a screen reader is running. Starts as false until the phone answers. */
export function useScreenReader(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let live = true;
    Promise.resolve(AccessibilityInfo.isScreenReaderEnabled()).then((v) => { if (live) setOn(v === true); }, () => undefined);
    const sub = AccessibilityInfo.addEventListener('screenReaderChanged', setOn);
    return () => { live = false; sub?.remove(); };
  }, []);
  return on;
}

/**
 * Speaks a hint when the settings allow it; otherwise does nothing.
 * @returns A function to call with the hint.
 */
export function useSpokenHint(prefs: AudioPreferences | undefined, speech: SpeechService): (hint: string) => void {
  const screenReaderOn = useScreenReader();
  return (hint: string) => {
    if (!prefs || !speech.isAvailable || !shouldSpeakHint(prefs.spokenHints(), screenReaderOn)) return;
    speech.speak(hint).catch(() => undefined);
  };
}
