// The Talk tab: a placeholder until M2 (the phrase cards). Same as startingkit/M1_FIRST_STEP.md section 9.1,
// with plain words instead of a milestone number.
import React from 'react';
import { ScrollView, Text } from 'react-native';
import { S } from '../theme';

/**
 * Placeholder for the Talk tab. Makes no requests.
 * @returns A heading and a short note.
 */
export function TalkScreen(): React.JSX.Element {
  return (
    <ScrollView contentContainerStyle={S.scroll}>
      <Text accessibilityRole="header" style={S.h1}>Talk</Text>
      <Text style={S.body}>Phrase cards you can show or speak will be shown here.</Text>
    </ScrollView>
  );
}
