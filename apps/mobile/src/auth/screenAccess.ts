// The screen guard seam (M1a addendum). Decides whether a screen may open in a sign-in state.
//
// Rule (roadmap: guest is the default): Home, Plan, Communicate, "not available yet", Account, Sign in and Create an account are 'public' and ALWAYS open,
// whatever the state, including 'initialising' and 'error'. A later milestone may add a screen
// that needs an account; it must be added here as 'account-only' and given a guest-friendly
// fallback. The tests check that no state can ever block a public screen.
import type { AuthState } from '../authTypes';

/** Every screen the app can show. */
export type ScreenId = 'home' | 'plan' | 'communicate' | 'unavailable' | 'account' | 'login' | 'register';

/** Who may open a screen. */
export type ScreenAccess = 'public' | 'account-only';

/** Who may open each screen. */
export const SCREEN_ACCESS: Readonly<Record<ScreenId, ScreenAccess>> = {
  home: 'public',
  plan: 'public',
  communicate: 'public',
  unavailable: 'public',
  account: 'public',
  login: 'public',
  register: 'public',
};

/**
 * Whether a screen may open now.
 * @param screen - The screen.
 * @param state - The sign-in state.
 * @param access - Who may open each screen (tests pass their own).
 * @returns True for every public screen; account-only screens need a signed-in account.
 */
export function canOpenScreen(
  screen: ScreenId,
  state: AuthState,
  access: Readonly<Record<ScreenId, ScreenAccess>> = SCREEN_ACCESS,
): boolean {
  if (access[screen] === 'public') return true;
  return state.status === 'authenticated' || state.status === 'refreshing';
}
