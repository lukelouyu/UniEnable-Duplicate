// The Account screen. Says that an account is optional and shows the sign-in state in plain
// words. Guest: Sign in and Create an account. Signed in: the email and Sign out.
import React, { useState } from 'react';
import { ScrollView, Text } from 'react-native';
import { useAuthState } from '../auth/useAuthState';
import { BackButton } from '../components/FormFields';
import { NusmodsButton } from '../components/NusmodsButtons';
import { ReminderSettings } from '../components/ReminderSettings';
import { PrimaryButton } from '../components/UI';
import { useServices } from '../services/ServiceContext';
import { NusmodsFlow } from './NusmodsFlow';
import type { AuthState } from '../authTypes';
import { isEnabled } from '../featureFlags';
import { S } from '../theme';

/** Said once after signing in moved this phone's guest tasks into the account (Track A). */
export const CLAIM_MESSAGE = 'Your tasks from this phone are now in your account.';

/**
 * Plain words for the sign-in state. Never shows tokens; shows the email only when signed in.
 * @param state - The sign-in state.
 * @returns One sentence.
 */
export function describeAuthState(state: AuthState): string {
  switch (state.status) {
    case 'initialising': return 'Checking your account…';
    case 'guest': return 'You are using UniEnable as a guest.';
    case 'authenticating': return 'Signing you in…';
    case 'authenticated':
    case 'refreshing': return `Signed in as ${state.account.email}.`;
    case 'error': return state.message;
  }
}

/** Props of AccountScreen. */
export interface AccountScreenProps {
  /** Leaves the Account screen. */
  onBack: () => void;
  onSignIn: () => void;
  onRegister: () => void;
}

/**
 * Placeholder Account screen.
 * @param props - What Back does.
 * @returns The screen.
 */
export function AccountScreen({ onBack, onSignIn, onRegister }: AccountScreenProps): React.JSX.Element {
  const { auth, nusmods } = useServices();
  /** Track D: the NUSMods imports screen is open. */
  const [managing, setManaging] = useState(false);
  const nusmodsOn = isEnabled('nusmodsEnabled') && nusmods !== undefined;
  const state = useAuthState();
  const [note, setNote] = useState<string | null>(null);
  const signedIn = state.status === 'authenticated' || state.status === 'refreshing';
  const busy = state.status === 'initialising' || state.status === 'authenticating';

  async function signOut(): Promise<void> {
    const { revoked } = await auth.signOut();
    setNote(revoked ? 'You have signed out.' : 'You have signed out on this phone.');
  }

  if (managing) {
    const close = (message?: string) => { setManaging(false); setNote(message ?? null); };
    return <NusmodsFlow start="manage" onBack={() => close()} onDone={close} />;
  }

  return (
    <ScrollView contentContainerStyle={S.scroll}>
      <Text accessibilityRole="header" style={S.h1}>Account</Text>
      <Text style={S.body} accessibilityLiveRegion="polite">{describeAuthState(state)}</Text>
      {state.status === 'authenticated' && state.claimedTasks ? (
        <Text style={S.body} accessibilityLiveRegion="polite">{CLAIM_MESSAGE}</Text>
      ) : null}
      {note && <Text style={S.body} accessibilityLiveRegion="polite">{note}</Text>}
      {signedIn ? (
        <PrimaryButton title="Sign out" variant="outline" onPress={() => { void signOut(); }} />
      ) : (
        <>
          <Text style={S.body}>{"You don't need an account. Today, Talk and Plan my day all work without one."}</Text>
          {!isEnabled('accountsEnabled') && (
            <Text style={S.muted}>For now, accounts are kept only until you close the app.</Text>
          )}
          <PrimaryButton title="Sign in" onPress={() => { setNote(null); onSignIn(); }} disabled={busy} />
          <PrimaryButton title="Create an account" variant="outline" onPress={() => { setNote(null); onRegister(); }} disabled={busy} />
        </>
      )}
      {nusmodsOn && (
        <NusmodsButton title="NUSMods imports" onPress={() => { setNote(null); setManaging(true); }} />
      )}
      <ReminderSettings />
      <BackButton onPress={onBack} />
    </ScrollView>
  );
}
