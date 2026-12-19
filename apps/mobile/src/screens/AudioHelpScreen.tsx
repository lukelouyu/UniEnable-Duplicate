// Track E (voiceEnabled, deck slide 8): Audio help and Audio preferences, opened from Home's
// Audio help button. Spoken hints are off by default; with a screen reader on, the app never
// speaks them, so labels are not heard twice. The setting lasts for this session only.
import React, { useState } from 'react';
import { ScrollView, Text } from 'react-native';
import { BackButton } from '../components/FormFields';
import { PrimaryButton } from '../components/UI';
import type { AudioPreferences } from '../services/contracts';
import { S } from '../theme';
import { useScreenReader } from '../voice/spokenHints';

/** Props of AudioHelpScreen. */
export interface AudioHelpScreenProps {
  preferences: AudioPreferences;
  onDone: () => void;
}

/**
 * Audio help, then Audio preferences.
 * @param props - The settings and what Done does.
 */
export function AudioHelpScreen({ preferences, onDone }: AudioHelpScreenProps): React.JSX.Element {
  const [view, setView] = useState<'help' | 'preferences'>('help');
  const [hints, setHints] = useState(preferences.spokenHints());
  const screenReaderOn = useScreenReader();

  const choose = (on: boolean) => {
    preferences.setSpokenHints(on);
    setHints(on);
  };

  if (view === 'preferences') {
    return (
      <ScrollView style={S.screen} contentContainerStyle={S.scroll}>
        <BackButton onPress={() => setView('help')} />
        <Text accessibilityRole="header" style={S.h1}>Audio preferences</Text>
        <Text style={S.label}>Spoken hints</Text>
        <Text style={S.body} accessibilityLiveRegion="polite">
          {hints ? 'Spoken hints are on.' : 'Spoken hints are off.'}
        </Text>
        <Text style={S.muted}>
          Spoken hints say short cues aloud, like “Listening”. Screen reader users can leave hints off to avoid
          hearing labels twice.
        </Text>
        {screenReaderOn && hints && (
          <Text style={S.muted}>Your screen reader is on, so the app won’t speak hints while it runs.</Text>
        )}
        <PrimaryButton title="Turn on spoken hints" onPress={() => choose(true)} disabled={hints} />
        <PrimaryButton title="Keep hints off" variant="outline" onPress={() => choose(false)} disabled={!hints} />
      </ScrollView>
    );
  }

  return (
    <ScrollView style={S.screen} contentContainerStyle={S.scroll}>
      <BackButton onPress={onDone} />
      <Text accessibilityRole="header" style={S.h1}>Audio help</Text>
      <Text style={S.h3}>Hear what each button does</Text>
      <Text style={S.body}>
        With VoiceOver or TalkBack, move focus to hear the control name. Double-tap to activate it.
      </Text>
      <Text style={S.body}>
        Without a screen reader, turn on spoken hints to hear short cues. Only Speak reads your message aloud.
      </Text>
      <PrimaryButton title="Audio preferences" variant="outline" onPress={() => setView('preferences')} />
      <PrimaryButton title="Done" onPress={onDone} />
    </ScrollView>
  );
}
