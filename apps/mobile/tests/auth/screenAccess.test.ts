// M1a auth addendum: the screen guard seam can never block a tab (Home, Plan, Communicate) or Account.
import { describe, expect, it } from '@jest/globals';
import { canOpenScreen, SCREEN_ACCESS, type ScreenId } from '../../src/auth/screenAccess';
import type { AuthState } from '../../src/authTypes';
import { EXISTING_ACCOUNT } from '../fixtures/auth';

const ALL_STATES: AuthState[] = [
  { status: 'initialising' },
  { status: 'guest' },
  { status: 'authenticating' },
  { status: 'authenticated', account: EXISTING_ACCOUNT },
  { status: 'refreshing', account: EXISTING_ACCOUNT },
  { status: 'error', message: 'Could not read', recoverable: true },
  { status: 'error', message: 'Could not read', recoverable: false },
];

describe('screen guard', () => {
  it('T-GUARD-01 every screen is public', () => {
    expect(SCREEN_ACCESS).toEqual({
      home: 'public', plan: 'public', communicate: 'public', unavailable: 'public', account: 'public', login: 'public', register: 'public',
    });
  });

  it.each(ALL_STATES)('T-GUARD-02 every public screen opens in state %o', (state) => {
    (['home', 'plan', 'communicate', 'unavailable', 'account', 'login', 'register'] as ScreenId[]).forEach((id) => expect(canOpenScreen(id, state)).toBe(true));
  });

  it('T-GUARD-03 an account-only screen opens only when signed in', () => {
    const access = { ...SCREEN_ACCESS, account: 'account-only' as const };
    const allowed = ALL_STATES.filter((s) => canOpenScreen('account', s, access)).map((s) => s.status);
    expect(allowed).toEqual(['authenticated', 'refreshing']);
    expect(canOpenScreen('home', { status: 'guest' }, access)).toBe(true);
    expect(canOpenScreen('plan', { status: 'guest' }, access)).toBe(true);
  });
});
