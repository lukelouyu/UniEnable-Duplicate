// Lets a screen read the sign-in state and re-render when it changes.
import { useSyncExternalStore } from 'react';
import type { AuthState } from '../authTypes';
import { useServices } from '../services/ServiceContext';

/**
 * The current sign-in state from the AuthService in the ServiceProvider.
 * @returns The state. Holds no tokens or passwords.
 */
export function useAuthState(): AuthState {
  const { auth } = useServices();
  return useSyncExternalStore(auth.subscribe, auth.getState);
}
