// Track E (voiceEnabled): the audio settings for this session (kept in memory, like chat).
// Kept apart from spokenHints.ts so the app's services load without React Native (the acceptance
// suite runs them in plain Node).
import type { AudioPreferences } from '../services/contracts';

/** Makes the audio settings: spoken hints start off. */
export function createAudioPreferences(): AudioPreferences {
  let hints = false;
  return {
    spokenHints: () => hints,
    setSpokenHints: (on) => { hints = on; },
  };
}
