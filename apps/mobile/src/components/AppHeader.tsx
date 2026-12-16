// The small bar above the tabs (decision D-F: not a third tab). It shows the sign-in status in a
// few words and has the "Account" button, where the student signs in or out (M1d).
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useAuthState } from '../auth/useAuthState';
import type { AuthState } from '../authTypes';
import { S, SIZE } from '../theme';

/**
 * A short status for the header. Shows no email (it can be long); the button's label has it.
 * @param state - The sign-in state.
 * @returns A few words.
 */
export function headerStatus(state: AuthState): string {
  switch (state.status) {
    case 'authenticated':
    case 'refreshing': return 'Signed in';
    case 'authenticating': return 'Signing in…';
    default: return 'Guest';
  }
}

/** Props of AppHeader. */
export interface AppHeaderProps {
  /** Opens the Account screen. */
  onAccount: () => void;
}

/**
 * The status, then one "Account" button (at least 48 tall).
 * @param props - What pressing Account does.
 * @returns The header.
 */
export function AppHeader({ onAccount }: AppHeaderProps): React.JSX.Element {
  const state = useAuthState();
  const signedIn = state.status === 'authenticated' || state.status === 'refreshing';
  const label = signedIn ? `Account, signed in as ${state.account.email}` : 'Account, using as a guest';
  return (
    <View style={[S.row, { justifyContent: 'flex-end', flexWrap: 'wrap', paddingHorizontal: SIZE.screenPadding, paddingTop: 4 }]}>
      <Text style={S.muted} importantForAccessibility="no" accessibilityElementsHidden>{headerStatus(state)}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint="Opens your account, to sign in or sign out"
        onPress={onAccount}
        style={({ pressed }) => [S.buttonSoft, { opacity: pressed ? 0.7 : 1 }]}
      >
        <Text style={S.buttonSoftText}>Account</Text>
      </Pressable>
    </View>
  );
}
