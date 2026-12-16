// Show Phrase (M3a, M3b; Figma 03 phone 3): the phrase's full sentence, big and dark on light, so
// the student can show it to someone. Speak reads it aloud (Stop ends it); "Flip to show them"
// turns the sentence upside down for the person opposite, and "Flip back" undoes it.
// Leaving the screen stops any speech.
import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, ScrollView, Text, View } from 'react-native';
import { BackButton } from '../components/FormFields';
import { InlineError, PrimaryButton } from '../components/UI';
import { SPEECH_FAILED, SPEECH_UNAVAILABLE } from '../services/expoSpeechService';
import { useServices } from '../services/ServiceContext';
import { S } from '../theme';
import type { Phrase } from '../types';

/** Props of ShowPhraseScreen. */
export interface ShowPhraseScreenProps {
  /** The phrase to show. Null or blank text shows a plain message instead. */
  phrase: Phrase | null;
  onBack: () => void;
}

/**
 * Shows one phrase big, with Speak and Flip. The sentence is announced once when it opens.
 * @param props - See ShowPhraseScreenProps.
 * @returns The screen.
 */
export function ShowPhraseScreen({ phrase, onBack }: ShowPhraseScreenProps): React.JSX.Element {
  const { speech } = useServices();
  const text = phrase?.text.trim() ?? '';
  const [speaking, setSpeaking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [flipped, setFlipped] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    if (text) AccessibilityInfo.announceForAccessibility(text);
  }, [text]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (speech.getStatus() === 'speaking') void speech.stop().catch(() => undefined);
    };
  }, [speech]);

  async function speak(): Promise<void> {
    setError(null);
    if (!speech.isAvailable) { setError(SPEECH_UNAVAILABLE); return; }
    setSpeaking(true);
    try {
      await speech.speak(text);
    } catch {
      if (mounted.current) setError(SPEECH_FAILED);
    } finally {
      if (mounted.current) setSpeaking(false);
    }
  }

  async function stop(): Promise<void> {
    try { await speech.stop(); } catch { /* the phone stops anyway when the next phrase starts */ }
    if (mounted.current) setSpeaking(false);
  }

  return (
    <ScrollView contentContainerStyle={[S.scroll, { flexGrow: 1 }]}>
      <BackButton onPress={onBack} />
      {text ? (
        <>
          <View style={{ flexGrow: 1, justifyContent: 'center', paddingVertical: 24 }}>
            <Text
              accessibilityRole="header"
              accessibilityHint={flipped ? 'Upside down, for the person opposite' : undefined}
              style={[S.bigMessage, flipped && { transform: [{ rotate: '180deg' }] }]}
            >
              {text}
            </Text>
          </View>
          {error && <InlineError>{error}</InlineError>}
          {speaking
            ? <PrimaryButton title="Stop" onPress={() => { void stop(); }} />
            : <PrimaryButton title="Speak" onPress={() => { void speak(); }} />}
          <PrimaryButton
            title={flipped ? 'Flip back' : 'Flip to show them'}
            variant="outline"
            onPress={() => setFlipped((f) => !f)}
          />
        </>
      ) : (
        <InlineError>This phrase could not be shown. Go back and choose another.</InlineError>
      )}
    </ScrollView>
  );
}
