// Feature flags for UniEnable v0.2.0.
//
// Each v0.2.0 track ships behind one flag. A flag that is off means the app behaves exactly
// like v0.1.0. All seven are off by default.
//
// Turn one on for a build with an EXPO_PUBLIC_ variable in apps/mobile/.env.local (or the EAS
// build's env), for example:  EXPO_PUBLIC_FLAG_VOICE=true
// Only the exact text "true" (any case) or "1" turns a flag on.
//
// Screens must use isEnabled('voiceEnabled') (or featureFlags) and never read env vars directly.

export type FeatureFlag =
  | 'accountsEnabled'
  | 'seriesEnabled'
  | 'remindersEnabled'
  | 'nusmodsEnabled'
  | 'voiceEnabled'
  | 'focusEnabled'
  | 'listsEnabled';

export type FeatureFlags = Readonly<Record<FeatureFlag, boolean>>;

/** Reads one env value as a flag: "true" or "1" is on, anything else (including unset) is off. */
export function parseFlag(raw: string | undefined): boolean {
  if (raw === undefined) return false;
  const value = raw.trim().toLowerCase();
  return value === 'true' || value === '1';
}

// Expo only inlines EXPO_PUBLIC_ variables written out in full, so each one is spelled here.
export const featureFlags: FeatureFlags = Object.freeze({
  accountsEnabled: parseFlag(process.env.EXPO_PUBLIC_FLAG_ACCOUNTS),
  seriesEnabled: parseFlag(process.env.EXPO_PUBLIC_FLAG_SERIES),
  remindersEnabled: parseFlag(process.env.EXPO_PUBLIC_FLAG_REMINDERS),
  nusmodsEnabled: parseFlag(process.env.EXPO_PUBLIC_FLAG_NUSMODS),
  voiceEnabled: parseFlag(process.env.EXPO_PUBLIC_FLAG_VOICE),
  focusEnabled: parseFlag(process.env.EXPO_PUBLIC_FLAG_FOCUS),
  // The Plan and Communicate tabs open the activity and phrase lists (filter, search, edit, delete).
  listsEnabled: parseFlag(process.env.EXPO_PUBLIC_FLAG_LISTS),
});

/** True when the named track is switched on for this build. */
export function isEnabled(flag: FeatureFlag): boolean {
  return featureFlags[flag];
}
