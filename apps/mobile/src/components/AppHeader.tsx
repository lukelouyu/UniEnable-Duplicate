// The small bar above the tabs (decision D-F: not a third tab). It shows the sign-in status in a
// few words and has the "Account" button, where the student signs in or out (M1d).
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useAuthState } from '../auth/useAuthState';
import type { AuthState } from '../authTypes';
import { C, S, SIZE } from '../theme';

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
    // A quiet white bar with one thin divider. Account is a text button: a light pill would have
    // no visible edge on white (about 1.1:1), and it stays at least SIZE.tapMin tall.
    <View
      testID="app-header"
      style={[S.row, {
        justifyContent: 'flex-end',
        flexWrap: 'wrap',
        paddingHorizontal: SIZE.screenPadding,
        paddingTop: 4,
        paddingBottom: 8,
        backgroundColor: C.paper,
        borderBottomWidth: 1,
        borderBottomColor: C.border,
      }]}
    >
      <Text style={[S.muted, { textAlign: 'right' }]} importantForAccessibility="no" accessibilityElementsHidden>{headerStatus(state)}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint="Opens your account, to sign in or sign out"
        onPress={onAccount}
        style={({ pressed }) => [S.textButton, { minHeight: SIZE.tapMin, opacity: pressed ? 0.7 : 1 }]}
      >
        <Text style={S.textButtonText}>Account</Text>
      </Pressable>
    </View>
  );
}
