// Track B: the Fixed / Flexible switch at the top of the add screens.
// A two-part tab bar: the chosen tab is filled and says "Selected" to screen readers,
// so the choice never depends on colour alone. Each tab is at least 48 tall.
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { C, F } from '../theme';

/** Which kind of task is being added. */
export type AddType = 'fixed' | 'flexible';

const TABS: { id: AddType; label: string; hint: string }[] = [
  { id: 'fixed', label: 'Fixed', hint: 'A class or event at a set time' },
  { id: 'flexible', label: 'Flexible', hint: 'Work you can do any time' },
];

/**
 * The Fixed / Flexible tab bar.
 * @param props - The chosen tab and what a tap does.
 */
export function AddTypeTabs({ value, onChange }: { value: AddType; onChange: (next: AddType) => void }): React.JSX.Element {
  return (
    <View accessibilityRole="tablist"
      style={{ flexDirection: 'row', gap: 6, padding: 4, borderRadius: 16, backgroundColor: C.primaryLight }}>
      {TABS.map((t) => {
        const selected = t.id === value;
        return (
          <Pressable key={t.id} accessibilityRole="tab" accessibilityLabel={`${t.label}: ${t.hint}`}
            accessibilityState={{ selected }} onPress={() => { if (!selected) onChange(t.id); }}
            style={({ pressed }) => ({
              flex: 1, minHeight: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
              paddingVertical: 10, paddingHorizontal: 8,
              backgroundColor: selected ? C.paper : 'transparent',
              borderWidth: selected ? 2 : 0, borderColor: C.primary, opacity: pressed ? 0.7 : 1,
            })}>
            <Text style={{ fontFamily: F.bold, fontSize: 18, color: selected ? C.primary : C.ink }}>
              {selected ? `✓ ${t.label}` : t.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
