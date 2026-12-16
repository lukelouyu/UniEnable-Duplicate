// Create an account (M1b, mock until M1c). One password field with Show password and no confirm
// field (decision D-D); no composition rules (HCI Handbook p.81). If the email is taken, the
// student is offered "Sign in instead" with the email kept (WCAG 3.3.7).
import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { ApiRequestError } from '../apiErrors';
import { emailProblem, newPasswordProblem, PASSWORD_HINT } from '../auth/passwordRules';
import { BackButton, PasswordField, TextField } from '../components/FormFields';
import { InlineError, PrimaryButton } from '../components/UI';
import { useServices } from '../services/ServiceContext';
import { S } from '../theme';
import { authErrorMessage } from './authErrorMessage';

/** Props of RegisterScreen. */
export interface RegisterScreenProps {
  initialEmail?: string;
  /** Called after the account is made (and signed in). */
  onDone: () => void;
  /** Goes to Sign in, passing the email typed so far. */
  onSignIn: (email: string) => void;
  onBack: () => void;
}

/**
 * The Create an account screen.
 * @param props - See RegisterScreenProps.
 * @returns The screen.
 */
export function RegisterScreen({ initialEmail = '', onDone, onSignIn, onBack }: RegisterScreenProps): React.JSX.Element {
  const { auth } = useServices();
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email: string | null; password: string | null }>({ email: null, password: null });
  const [failure, setFailure] = useState<{ message: string; exists: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(): Promise<void> {
    if (busy) return;
    const next = { email: emailProblem(email), password: newPasswordProblem(password) };
    setErrors(next);
    setFailure(null);
    if (next.email || next.password) return;
    setBusy(true);
    try {
      await auth.register({ email: email.trim(), password });
      onDone();
    } catch (error) {
      const exists = error instanceof ApiRequestError && error.kind === 'account-exists';
      setFailure({ message: authErrorMessage(error), exists });
      setBusy(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={S.scroll} keyboardShouldPersistTaps="handled">
      <Text accessibilityRole="header" style={S.h1}>Create an account</Text>
      <Text style={S.body}>An account is optional. You can use UniEnable without one.</Text>
      <View accessibilityState={{ busy }} style={{ gap: 16 }}>
        <TextField label="Email" value={email} onChangeText={setEmail} error={errors.email}
          autoComplete="email" keyboardType="email-address" editable={!busy} />
        <PasswordField label="Password" hint={PASSWORD_HINT} value={password} onChangeText={setPassword}
          error={errors.password} autoComplete="new-password" editable={!busy} />
        {failure && <InlineError>{failure.message}</InlineError>}
        {failure?.exists && <PrimaryButton title="Sign in instead" variant="quiet" onPress={() => onSignIn(email)} />}
        <PrimaryButton title={busy ? 'Creating your account…' : 'Create account'} onPress={() => { void submit(); }} disabled={busy} />
        {!failure?.exists && (
          <PrimaryButton title="I already have an account" variant="outline" onPress={() => onSignIn(email)} disabled={busy} />
        )}
      </View>
      <BackButton onPress={onBack} />
    </ScrollView>
  );
}
