// One Talk phrase card (design guide section 8): white, corner 20, outline, at least 188 tall,
// big emoji, bold centred words. The screen reader says the full sentence.
import React from 'react';
import { Pressable, Text } from 'react-native';
import { C, S } from '../theme';
import type { Phrase } from '../types';

/** Props of PhraseCard. */
export interface PhraseCardProps {
  phrase: Phrase;
  /** Called with the phrase when the card is pressed. */
  onPress: (phrase: Phrase) => void;
}

/**
 * A phrase card. A min height, not a fixed one, so long words and large text wrap instead of
 * being cut off.
 * @param props - The phrase and what pressing does.
 * @returns The card.
 */
export function PhraseCard({ phrase, onPress }: PhraseCardProps): React.JSX.Element {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={phrase.text}
      accessibilityHint="Shows this phrase big"
      onPress={() => onPress(phrase)}
      style={({ pressed }) => [S.phraseCard, { flexBasis: '46%', flexGrow: 1, opacity: pressed ? 0.7 : 1 }]}
    >
      <Text
        style={{ fontSize: 56, lineHeight: 68, color: C.ink }}
        importantForAccessibility="no"
        accessibilityElementsHidden
        aria-hidden
      >
        {phrase.icon}
      </Text>
      <Text style={[S.h3, { textAlign: 'center' }]}>{phrase.label}</Text>
    </Pressable>
  );
}
