// Track B (Figma 15): choose which sessions of a weekly series an edit or delete applies to.
// A radio group: each choice says if it is selected, and the current choice is spoken.
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { SCOPE_OPTIONS } from '../seriesForm';
import { C, S } from '../theme';
import type { SeriesScope } from '../types';

/** Props of ScopeChooser. */
export interface ScopeChooserProps {
  /** The question above the choices, e.g. "Delete which sessions?". */
  question: string;
  value: SeriesScope;
  onChange: (scope: SeriesScope) => void;
  disabled?: boolean;
}

/**
 * The three scope choices as radio buttons.
 * @param props - See ScopeChooserProps.
 */
export function ScopeChooser({
  question, value, onChange, disabled = false,
}: ScopeChooserProps): React.JSX.Element {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={question} style={{ gap: 8 }}>
      <Text style={S.label}>{question}</Text>
      {SCOPE_OPTIONS.map((o) => {
        const selected = o.id === value;
        return (
          <Pressable
            key={o.id}
            accessibilityRole="radio"
            accessibilityLabel={o.label}
            accessibilityState={{ checked: selected, disabled }}
            disabled={disabled}
            onPress={() => onChange(o.id)}
            style={[
              S.card,
              {
                minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12,
                borderWidth: selected ? 2 : 1, borderColor: selected ? C.primary : C.border,
              },
            ]}
          >
            {/* The word "Selected" and the filled mark carry the state, not colour alone. */}
            <Text style={S.h3}>{selected ? '◉' : '○'}</Text>
            <Text style={[S.body, { flex: 1 }]}>{o.label}</Text>
            {selected && <Text style={S.muted}>Selected</Text>}
          </Pressable>
        );
      })}
    </View>
  );
}
