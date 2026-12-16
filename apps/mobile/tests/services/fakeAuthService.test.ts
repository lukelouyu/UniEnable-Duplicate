// M0 auth addendum (M0-FR11–FR14): the PROVISIONAL AuthService contract, checked through its
// test double. State transitions, guest default, non-enumerating failures, no token leaks.
import {
  describe, expect, it, jest,
} from '@jest/globals';
import { API_MESSAGES, ApiError, ApiUnavailableError } from '../../src/apiErrors';
import type { AuthState } from '../../src/authTypes';
import { EXISTING_ACCOUNT, FAKE_TOKENS, VALID_CREDENTIALS } from '../fixtures/auth';
import { createFakeAuthService } from '../mocks/fakeAuthService';
import { createFakeServices } from '../mocks/fakeServices';

/** Starts a fake as a guest, recording every state it passes through. */
async function startedFake(options = {}) {
  const auth = createFakeAuthService(options);
  const seen: AuthState['status'][] = [];
  auth.subscribe(() => seen.push(auth.getState().status));
  await auth.restore();
  return { auth, seen };
}

describe('AuthService contract (fake)', () => {
  it('T-AUTH-01 starts initialising; restore with no session gives guest (the default)', async () => {
    const auth = createFakeAuthService();
    expect(auth.getState()).toEqual({ status: 'initialising' });
    expect(await auth.restore()).toEqual({ status: 'guest' });
  });

  it('T-AUTH-02 restore with a saved session gives authenticated with the account', async () => {
    const { auth } = await startedFake({ startWith: 'session' });
    expect(auth.getState()).toEqual({ status: 'authenticated', account: EXISTING_ACCOUNT });
  });

  it('T-AUTH-03 restore with unreadable storage never rejects: a recoverable error state', async () => {
    const auth = createFakeAuthService({ startWith: 'storage-error' });
    await expect(auth.restore()).resolves.toMatchObject({ status: 'error', recoverable: true });
  });

  it('T-AUTH-04 sign in: guest → authenticating → authenticated; email case and spaces ignored', async () => {
    const { auth, seen } = await startedFake();
    const account = await auth.signIn({ email: '  Student.One@EXAMPLE.test ', password: VALID_CREDENTIALS.password });
    expect(account).toEqual(EXISTING_ACCOUNT);
    expect(seen).toEqual(['guest', 'authenticating', 'authenticated']);
  });

  it.each([
    ['wrong password', { email: VALID_CREDENTIALS.email, password: 'not-it' }],
    ['unknown email', { email: 'nobody@example.test', password: VALID_CREDENTIALS.password }],
    ['empty password', { email: VALID_CREDENTIALS.email, password: '' }],
  ])('T-AUTH-05 sign-in with %s: 401 unauthorized, the same message, back to guest', async (_case, credentials) => {
    const { auth } = await startedFake();
    await expect(auth.signIn(credentials)).rejects.toMatchObject({
      kind: 'unauthorized', status: 401, message: API_MESSAGES.signInFailed,
    });
    expect(auth.getState()).toEqual({ status: 'guest' });
  });

  it('T-AUTH-06 a second sign-in while one is running gets the same result; it runs once', async () => {
    const { auth } = await startedFake();
    auth.holdNext();
    const first = auth.signIn(VALID_CREDENTIALS);
    const second = auth.signIn(VALID_CREDENTIALS);
    expect(auth.getState()).toEqual({ status: 'authenticating' });
    auth.releaseNext();
    expect(await second).toEqual(await first);
    expect(auth.calls.signIn).toBe(1);
  });

  it('T-AUTH-07 network failure during sign-in: the error passes through, back to guest', async () => {
    const { auth } = await startedFake();
    auth.failNext(new ApiUnavailableError('network', API_MESSAGES.network));
    await expect(auth.signIn(VALID_CREDENTIALS)).rejects.toMatchObject({ kind: 'network' });
    expect(auth.getState()).toEqual({ status: 'guest' });
  });

  it('T-AUTH-08 register a new email: signed in, email stored trimmed and lower-case', async () => {
    const { auth } = await startedFake();
    const result = await auth.register({ email: ' New.Student@Example.test', password: 'fake-password-two' });
    expect(result).toMatchObject({ signedIn: true, account: { email: 'new.student@example.test' } });
    expect(auth.getState().status).toBe('authenticated');
    await auth.signOut();
    await expect(auth.signIn({ email: 'new.student@example.test', password: 'fake-password-two' })).resolves.toBeDefined();
  });

  it('T-AUTH-09 register an email that exists (any case): 409 account-exists, back to guest', async () => {
    const { auth } = await startedFake();
    await expect(auth.register({ email: 'STUDENT.ONE@example.test', password: 'x' })).rejects.toMatchObject({
      kind: 'account-exists', status: 409, message: API_MESSAGES.accountExists,
    });
    expect(auth.getState()).toEqual({ status: 'guest' });
  });

  it('T-AUTH-10 refresh: authenticated → refreshing → authenticated', async () => {
    const { auth, seen } = await startedFake({ startWith: 'session' });
    await auth.refresh();
    expect(seen.slice(-2)).toEqual(['refreshing', 'authenticated']);
  });

  it('T-AUTH-11 refresh told 401: session cleared, guest', async () => {
    const { auth } = await startedFake({ startWith: 'session' });
    auth.failNext(new ApiError('unauthorized', API_MESSAGES.unauthorized, { status: 401 }));
    await expect(auth.refresh()).rejects.toMatchObject({ kind: 'unauthorized' });
    expect(auth.getState()).toEqual({ status: 'guest' });
    expect(auth.hasTokens()).toBe(false);
  });

  it.each([
    ['network', new ApiUnavailableError('network', API_MESSAGES.network)],
    ['429', new ApiError('rate-limited', API_MESSAGES.rateLimited, { status: 429, retryAfterSeconds: 30 })],
    ['5xx', new ApiUnavailableError('server', API_MESSAGES.server, { status: 503 })],
  ])('T-AUTH-12 refresh failing with %s keeps the session (not proof the sign-in is invalid)', async (_case, error) => {
    const { auth } = await startedFake({ startWith: 'session' });
    auth.failNext(error);
    await expect(auth.refresh()).rejects.toBe(error);
    expect(auth.getState()).toEqual({ status: 'authenticated', account: EXISTING_ACCOUNT });
  });

  it('T-AUTH-13 refresh as a guest rejects unauthorized without changing state', async () => {
    const { auth } = await startedFake();
    await expect(auth.refresh()).rejects.toMatchObject({ kind: 'unauthorized' });
    expect(auth.getState()).toEqual({ status: 'guest' });
    expect(auth.calls.refresh).toBe(0);
  });

  it('T-AUTH-14 sign out online: guest, revoked true', async () => {
    const { auth } = await startedFake({ startWith: 'session' });
    expect(await auth.signOut()).toEqual({ revoked: true });
    expect(auth.getState()).toEqual({ status: 'guest' });
    expect(auth.hasTokens()).toBe(false);
  });

  it('T-AUTH-15 sign out offline: still guest locally, but revoked false (no false claim)', async () => {
    const { auth } = await startedFake({ startWith: 'session' });
    auth.failNext(new ApiUnavailableError('network', API_MESSAGES.network));
    expect(await auth.signOut()).toEqual({ revoked: false });
    expect(auth.getState()).toEqual({ status: 'guest' });
  });

  it('T-AUTH-16 state never holds a token or a password, in any state', async () => {
    const { auth } = await startedFake();
    const states: string[] = [];
    auth.subscribe(() => states.push(JSON.stringify(auth.getState())));
    await auth.signIn(VALID_CREDENTIALS);
    await auth.refresh();
    await auth.signOut();
    expect(auth.hasTokens()).toBe(false);
    states.forEach((s) => {
      expect(s).not.toContain(FAKE_TOKENS.accessToken);
      expect(s).not.toContain(FAKE_TOKENS.refreshToken);
      expect(s).not.toContain(VALID_CREDENTIALS.password);
    });
  });

  it('T-AUTH-17 unsubscribe stops calls', async () => {
    const auth = createFakeAuthService();
    const listener = jest.fn();
    const stop = auth.subscribe(listener);
    await auth.restore();
    stop();
    await auth.signIn(VALID_CREDENTIALS);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('T-AUTH-18 every set of fake services has its own auth fake, starting initialising', () => {
    const a = createFakeServices();
    const b = createFakeServices();
    expect(a.auth).not.toBe(b.auth);
    expect(a.auth.getState()).toEqual({ status: 'initialising' });
  });
});
