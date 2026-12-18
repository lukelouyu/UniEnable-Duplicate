// A two- or three-part tab bar (Fixed / Flexible, Custom / School semester).
// The chosen tab is filled, outlined and marked ✓, and screen readers hear "selected", so the
// choice never depends on colour alone. Each tab is at least 48 tall.
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { C, F } from '../theme';

/** One tab: its id, the word shown, and an optional longer spoken hint. */
export interface TabOption<T extends string> { id: T; label: string; hint?: string }

/**
 * A tab bar.
 * @param props - The tabs, the chosen one and what a tap does.
 */
export function TabSwitch<T extends string>({ options, value, onChange, disabled }: {
  options: readonly TabOption<T>[]; value: T; onChange: (next: T) => void; disabled?: boolean;
}): React.JSX.Element {
  return (
    <View accessibilityRole="tablist"
      style={{ flexDirection: 'row', gap: 6, padding: 4, borderRadius: 16, backgroundColor: C.primaryLight }}>
      {options.map((t) => {
        const selected = t.id === value;
        return (
          <Pressable key={t.id} accessibilityRole="tab" accessibilityLabel={t.hint ? `${t.label}: ${t.hint}` : t.label}
            accessibilityState={{ selected, disabled }} disabled={disabled}
            onPress={() => { if (!selected) onChange(t.id); }}
            style={({ pressed }) => ({
              flex: 1, minHeight: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
              paddingVertical: 10, paddingHorizontal: 8,
              backgroundColor: selected ? C.paper : 'transparent',
              borderWidth: selected ? 2 : 0, borderColor: C.primary, opacity: pressed || disabled ? 0.7 : 1,
            })}>
            <Text style={{ fontFamily: F.bold, fontSize: 18, textAlign: 'center', color: selected ? C.primary : C.ink }}>
              {selected ? `✓ ${t.label}` : t.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
