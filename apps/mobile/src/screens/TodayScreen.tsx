// The Today tab: a placeholder until M1b (the "Do next" dashboard with fake tasks).
import React from 'react';
import { ScrollView, Text } from 'react-native';
import { S } from '../theme';

/**
 * Placeholder for the Today tab. Makes no requests.
 * @returns A heading and a short note.
 */
export function TodayScreen(): React.JSX.Element {
  return (
    <ScrollView contentContainerStyle={S.scroll}>
      <Text accessibilityRole="header" style={S.h1}>Today</Text>
      <Text style={S.body}>Your tasks for today will be shown here.</Text>
    </ScrollView>
  );
}
