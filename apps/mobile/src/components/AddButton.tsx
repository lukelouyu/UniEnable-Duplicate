// The round light-blue "+" on a title row (UI plan B7): Today's Plan and My activities.
import React from 'react';
import { Pressable, Text } from 'react-native';
import { C, F, S, SIZE } from '../theme';

/**
 * Drawn as tall as the title (S.h1 line height, owner 17 Dec); an invisible touch margin
 * (ADD_SLOP) keeps the area you can press at least SIZE.tapMin.
 */
const ADD_SIZE = S.h1.lineHeight;
const ADD_SLOP = Math.ceil((SIZE.tapMin - ADD_SIZE) / 2);
const ADD_BUTTON = {
  width: ADD_SIZE, height: ADD_SIZE, borderRadius: ADD_SIZE / 2,
  alignItems: 'center', justifyContent: 'center', backgroundColor: C.primaryLight,
  borderWidth: 1.5, borderColor: C.border,
} as const;
// The "+" is a symbol, not words: capped so it stays inside the circle at the largest text.
const ADD_PLUS = { fontFamily: F.bold, fontSize: 26, lineHeight: 30, color: C.primary } as const;

/**
 * The round "+" button.
 * @param props - What it does, and its spoken name.
 */
export function AddButton({ onPress, label = 'Add activity' }: { onPress: () => void; label?: string }): React.JSX.Element {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={{
        top: ADD_SLOP, bottom: ADD_SLOP, left: ADD_SLOP, right: ADD_SLOP,
      }}
      style={({ pressed }) => [ADD_BUTTON, { opacity: pressed ? 0.7 : 1 }]}
    >
      <Text style={ADD_PLUS} maxFontSizeMultiplier={1.2}>+</Text>
    </Pressable>
  );
}
