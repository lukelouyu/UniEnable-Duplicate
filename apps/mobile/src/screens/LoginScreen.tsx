// Sign in (M1b, mock until M1c). One task on the screen, plain words, no time limit (SG Enable
// Playbook p.14). Field errors appear under their field when "Sign in" is pressed; a failed
// sign-in uses one message whatever went wrong, so it never reveals whether an email has an account.
import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { emailProblem, signInPasswordProblem } from '../auth/passwordRules';
import { BackButton, PasswordField, TextField } from '../components/FormFields';
import { InlineError, PrimaryButton } from '../components/UI';
import { useServices } from '../services/ServiceContext';
import { S } from '../theme';
import { authErrorMessage } from './authErrorMessage';

/** Props of LoginScreen. */
export interface LoginScreenProps {
  /** The email to start with (kept when coming from Create an account: WCAG 3.3.7). */
  initialEmail?: string;
  /** Called after signing in. */
  onDone: () => void;
  /** Goes to Create an account, passing the email typed so far. */
  onRegister: (email: string) => void;
  onBack: () => void;
}

/**
 * The Sign in screen.
 * @param props - See LoginScreenProps.
 * @returns The screen.
 */
export function LoginScreen({ initialEmail = '', onDone, onRegister, onBack }: LoginScreenProps): React.JSX.Element {
  const { auth } = useServices();
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email: string | null; password: string | null }>({ email: null, password: null });
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(): Promise<void> {
    if (busy) return;
    const next = { email: emailProblem(email), password: signInPasswordProblem(password) };
    setErrors(next);
    setFailure(null);
    if (next.email || next.password) return;
    setBusy(true);
    try {
      await auth.signIn({ email: email.trim(), password });
      onDone();
    } catch (error) {
      setFailure(authErrorMessage(error));
      setBusy(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={S.scroll} keyboardShouldPersistTaps="handled">
      <Text accessibilityRole="header" style={S.h1}>Sign in</Text>
      <Text style={S.body}>An account is optional. You can use UniEnable without one.</Text>
      <View accessibilityState={{ busy }} style={{ gap: 16 }}>
        <TextField label="Email" value={email} onChangeText={setEmail} error={errors.email}
          autoComplete="email" keyboardType="email-address" editable={!busy} />
        <PasswordField label="Password" value={password} onChangeText={setPassword} error={errors.password}
          autoComplete="current-password" editable={!busy} />
        {failure && <InlineError>{failure}</InlineError>}
        <PrimaryButton title={busy ? 'Signing in…' : 'Sign in'} onPress={() => { void submit(); }} disabled={busy} />
        <PrimaryButton title="Create an account instead" variant="outline" onPress={() => onRegister(email)} disabled={busy} />
      </View>
      <BackButton onPress={onBack} />
    </ScrollView>
  );
}
