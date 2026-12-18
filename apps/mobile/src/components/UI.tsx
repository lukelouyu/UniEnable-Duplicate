// Small building blocks used on many screens.
import React from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { C, S } from '../theme';

// A big button. variant: 'primary' (blue), 'outline' (white with a border) or 'quiet' (light blue).
// `label` is the spoken name when it should say more than the visible words (e.g. "Edit Lab").
export function PrimaryButton({ title, label = title, onPress, variant = 'primary', disabled = false }: {
  title: string; label?: string; onPress: () => void; variant?: 'primary' | 'outline' | 'quiet'; disabled?: boolean;
}) {
  const solid = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [S.button, {
        backgroundColor: solid ? C.primary : variant === 'quiet' ? C.primaryLight : C.paper,
        borderColor: solid ? C.primary : C.border,
        borderWidth: solid ? 0 : 1,
        opacity: pressed || disabled ? 0.65 : 1
      }]}
    >
      <Text style={[S.buttonText, { color: solid ? '#FFFFFF' : C.primary }]}>{title}</Text>
    </Pressable>
  );
}

// A small choice button, e.g. Today / Tomorrow / 7 days.
export function Chip({ title, label = title, selected, onPress, disabled = false }: {
  title: string; label?: string; selected: boolean; onPress: () => void; disabled?: boolean;
}) {
  // The web screen reader hears aria-pressed; phones hear "selected".
  const state = Platform.OS === 'web' ? { disabled } : { selected, disabled };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={state}
      aria-pressed={selected}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [S.chip, {
        borderColor: selected ? C.primary : C.border,
        backgroundColor: selected ? C.primaryLight : C.paper,
        opacity: pressed ? 0.7 : 1
      }]}
    >
      <Text style={[S.chipText, { color: selected ? C.primary : C.ink }]}>{title}</Text>
    </Pressable>
  );
}

// A coloured box with a message.
export function InfoBanner({ children, tone = 'warning' }: { children: React.ReactNode; tone?: 'warning' | 'info' }) {
  return (
    <View style={[S.banner, tone === 'info' && { backgroundColor: C.primaryLight, borderColor: C.border }]}>
      <Text style={[S.bannerText, tone === 'info' && { color: C.primary }]}>{children}</Text>
    </View>
  );
}

// A heading with an optional line under it.
export function SectionTitle({ title, description }: { title: string; description?: string }) {
  return (
    <View style={{ gap: 4 }}>
      <Text accessibilityRole="header" style={S.h2}>{title}</Text>
      {description && <Text style={S.muted}>{description}</Text>}
    </View>
  );
}

// An error message, read out by screen readers straight away.
export function InlineError({ children }: { children: string }) {
  return <Text accessibilityRole="alert" style={[S.body, { color: C.danger }]}>{children}</Text>;
}
