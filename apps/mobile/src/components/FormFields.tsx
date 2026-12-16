// Labelled text fields for the sign-in forms. The label is always visible above the field; a hint
// and an error sit directly under it (Thoughtworks Handbook p.35). Paste and password managers
// are never blocked (WCAG 2.2 SC 3.3.8).
import React, { useState } from 'react';
import { Pressable, Text, TextInput, type TextInputProps, View } from 'react-native';
import { C, S } from '../theme';

/** Props of TextField. */
export interface TextFieldProps {
  /** The visible label, also the screen-reader name. */
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  /** A short line under the label. */
  hint?: string;
  /** A plain-words problem to show under the field, or null. */
  error?: string | null;
  /** What a password manager / autofill should offer. */
  autoComplete: TextInputProps['autoComplete'];
  /** Hide the characters (passwords). */
  secure?: boolean;
  keyboardType?: TextInputProps['keyboardType'];
  /** Disables typing while a request runs. */
  editable?: boolean;
  /** Capital letters: 'none' (default, for emails and passwords) or 'sentences'. */
  autoCapitalize?: 'none' | 'sentences';
}

/**
 * A labelled field with an optional hint and error.
 * @param props - See TextFieldProps.
 * @returns The field.
 */
export function TextField({
  label, value, onChangeText, hint, error, autoComplete, secure = false, keyboardType, editable = true,
  autoCapitalize = 'none',
}: TextFieldProps): React.JSX.Element {
  const described = [hint, error].filter(Boolean).join(' ');
  return (
    <View style={{ gap: 6 }}>
      <Text style={S.label}>{label}</Text>
      {hint && <Text style={S.muted}>{hint}</Text>}
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={described || undefined}
        aria-invalid={error ? true : undefined}
        value={value}
        onChangeText={onChangeText}
        autoComplete={autoComplete}
        autoCapitalize={autoCapitalize}
        autoCorrect={autoCapitalize !== 'none'}
        secureTextEntry={secure}
        keyboardType={keyboardType}
        editable={editable}
        style={[S.field, error ? { borderColor: C.danger, borderWidth: 2 } : null]}
      />
      {error && <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[S.body, { color: C.danger }]}>{error}</Text>}
    </View>
  );
}

/** Props of PasswordField: a TextField without `secure`. */
export type PasswordFieldProps = Omit<TextFieldProps, 'secure' | 'keyboardType'>;

/**
 * A password field with a Show password / Hide password button (decision D-D: no confirm field).
 * @param props - See TextFieldProps.
 * @returns The field and its toggle.
 */
export function PasswordField(props: PasswordFieldProps): React.JSX.Element {
  const [shown, setShown] = useState(false);
  const toggle = shown ? 'Hide password' : 'Show password';
  return (
    <View style={{ gap: 4 }}>
      <TextField {...props} secure={!shown} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={toggle}
        onPress={() => setShown((s) => !s)}
        style={({ pressed }) => [S.textButton, { alignSelf: 'flex-start', opacity: pressed ? 0.7 : 1 }]}
      >
        <Text style={S.textButtonText}>{toggle}</Text>
      </Pressable>
    </View>
  );
}

/** Props of BackButton. */
export interface BackButtonProps {
  onPress: () => void;
  /** Defaults to "Back". */
  label?: string;
}

/**
 * A plain "Back" text button, at least 48 tall.
 * @param props - What it does and says.
 * @returns The button.
 */
export function BackButton({ onPress, label = 'Back' }: BackButtonProps): React.JSX.Element {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [S.textButton, { alignSelf: 'flex-start', opacity: pressed ? 0.7 : 1 }]}
    >
      <Text style={S.textButtonText}>{label}</Text>
    </Pressable>
  );
}
