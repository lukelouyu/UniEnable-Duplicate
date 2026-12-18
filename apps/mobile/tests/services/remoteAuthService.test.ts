// Track A: the real sign-in service, with a fake client, fake secure storage and a session holder.
import {
  describe, expect, it, jest,
} from '@jest/globals';
import { ApiError, ApiUnavailableError } from '../../src/apiErrors';
import { createSessionHolder } from '../../src/auth/session';
import type { TokenStorage } from '../../src/auth/tokenStorage';
import { createRemoteAuthService, type AuthClient } from '../../src/services/remoteAuthService';

const ACCOUNT = { id: '1', email: 'student@example.com' };
const answer = (n: number, claimedTasks = 0) => ({
  account: ACCOUNT, accessToken: `access-${n}`, refreshToken: `refresh-${n}`, claimedTasks,
});
const unauthorized = () => new ApiError('unauthorized', 'no', { status: 401 });

function memoryStorage(initial: string | null = null): TokenStorage & { value: string | null } {
  const store = {
    value: initial,
    read: jest.fn(async () => store.value),
    save: jest.fn(async (v: string) => { store.value = v; }),
    clear: jest.fn(async () => { store.value = null; }),
  };
  return store;
}

function fakeClient(overrides: Partial<AuthClient> = {}): AuthClient {
  return {
    register: jest.fn(async () => answer(1, 3)),
    login: jest.fn(async () => answer(1)),
    refreshSession: jest.fn(async () => answer(2)),
    logout: jest.fn(async () => ({ revoked: true })),
    ...overrides,
  } as AuthClient;
}

function setup(client = fakeClient(), storage = memoryStorage()) {
  const session = createSessionHolder();
  const auth = createRemoteAuthService(client, storage, session);
  return { auth, client, storage, session };
}

describe('restore', () => {
  it('no saved token → guest', async () => {
    const { auth } = setup();
    await expect(auth.restore()).resolves.toEqual({ status: 'guest' });
  });

  it('a saved token is refreshed → authenticated', async () => {
    const { auth, storage, session } = setup(fakeClient(), memoryStorage('refresh-0'));
    const state = await auth.restore();
    expect(state).toMatchObject({ status: 'authenticated', account: ACCOUNT });
    expect(storage.value).toBe('refresh-2');
    expect(session.getAccessToken()).toBe('access-2');
  });

  it('a rejected saved token → guest and the token is cleared', async () => {
    const client = fakeClient({ refreshSession: jest.fn(async () => { throw unauthorized(); }) });
    const { auth, storage } = setup(client, memoryStorage('refresh-0'));
    await expect(auth.restore()).resolves.toEqual({ status: 'guest' });
    expect(storage.value).toBeNull();
  });

  it('offline at start → guest, token kept for later', async () => {
    const client = fakeClient({ refreshSession: jest.fn(async () => { throw new ApiUnavailableError('network', 'x'); }) });
    const { auth, storage } = setup(client, memoryStorage('refresh-0'));
    await expect(auth.restore()).resolves.toEqual({ status: 'guest' });
    expect(storage.value).toBe('refresh-0');
  });

  it('secure storage failing → recoverable error, never a lock-out', async () => {
    const storage = memoryStorage();
    storage.read = jest.fn(async () => { throw new Error('keychain'); });
    const { auth } = setup(fakeClient(), storage);
    await expect(auth.restore()).resolves.toMatchObject({ status: 'error', recoverable: true });
  });
});

describe('sign in and register', () => {
  it('sign in stores the refresh token and the access token in memory only', async () => {
    const { auth, storage, session } = setup();
    await auth.restore();
    await expect(auth.signIn({ email: ' student@example.com ', password: 'pw-12345678' })).resolves.toEqual(ACCOUNT);
    expect(storage.value).toBe('refresh-1');
    expect(session.getAccessToken()).toBe('access-1');
    expect(JSON.stringify(auth.getState())).not.toContain('access-1');
  });

  it('a double tap sends once', async () => {
    const { auth, client } = setup();
    await auth.restore();
    const creds = { email: 'student@example.com', password: 'pw-12345678' };
    await Promise.all([auth.signIn(creds), auth.signIn(creds)]);
    expect(client.login).toHaveBeenCalledTimes(1);
  });

  it('a failed sign-in goes back to guest', async () => {
    const { auth } = setup(fakeClient({ login: jest.fn(async () => { throw unauthorized(); }) }));
    await auth.restore();
    await expect(auth.signIn({ email: 'a@example.com', password: 'x' })).rejects.toMatchObject({ kind: 'unauthorized' });
    expect(auth.getState()).toEqual({ status: 'guest' });
  });

  it('register announces claimed tasks', async () => {
    const { auth } = setup();
    await auth.restore();
    await expect(auth.register({ email: 'a@example.com', password: 'pw-12345678' })).resolves.toEqual({ account: ACCOUNT, signedIn: true });
    expect(auth.getState()).toMatchObject({ status: 'authenticated', claimedTasks: 3 });
  });

  it('register account-exists goes back to guest', async () => {
    const err = new ApiError('account-exists', 'exists', { status: 409 });
    const { auth } = setup(fakeClient({ register: jest.fn(async () => { throw err; }) }));
    await auth.restore();
    await expect(auth.register({ email: 'a@example.com', password: 'pw-12345678' })).rejects.toBe(err);
    expect(auth.getState()).toEqual({ status: 'guest' });
  });
});

describe('refresh after a 401 (through the session)', () => {
  it('rotates and keeps the account', async () => {
    const { auth, session, storage } = setup();
    await auth.restore();
    await auth.signIn({ email: 'a@example.com', password: 'pw-12345678' });
    await expect(session.refreshAfterUnauthorized()).resolves.toBe(true);
    expect(session.getAccessToken()).toBe('access-2');
    expect(storage.value).toBe('refresh-2');
    expect(auth.getState()).toMatchObject({ status: 'authenticated' });
  });

  it('a rejected refresh clears the session and falls back to guest', async () => {
    const { auth, session, storage } = setup(fakeClient({ refreshSession: jest.fn(async () => { throw unauthorized(); }) }));
    await auth.restore();
    await auth.signIn({ email: 'a@example.com', password: 'pw-12345678' });
    await expect(session.refreshAfterUnauthorized()).resolves.toBe(false);
    expect(auth.getState()).toEqual({ status: 'guest' });
    expect(session.getAccessToken()).toBeNull();
    expect(storage.value).toBeNull();
  });

  it('a network failure during refresh keeps the session', async () => {
    const client = fakeClient({ refreshSession: jest.fn(async () => { throw new ApiUnavailableError('network', 'x'); }) });
    const { auth, session } = setup(client);
    await auth.restore();
    await auth.signIn({ email: 'a@example.com', password: 'pw-12345678' });
    await expect(session.refreshAfterUnauthorized()).resolves.toBe(false);
    expect(auth.getState()).toMatchObject({ status: 'authenticated' });
  });
});

describe('sign out', () => {
  it('revokes on the server and becomes guest', async () => {
    const { auth, client, storage } = setup();
    await auth.restore();
    await auth.signIn({ email: 'a@example.com', password: 'pw-12345678' });
    await expect(auth.signOut()).resolves.toEqual({ revoked: true });
    expect(client.logout).toHaveBeenCalledWith('access-1', 'refresh-1');
    expect(storage.value).toBeNull();
    expect(auth.getState()).toEqual({ status: 'guest' });
  });

  it('offline sign-out still forgets the session and says so', async () => {
    const { auth } = setup(fakeClient({ logout: jest.fn(async () => { throw new ApiUnavailableError('network', 'x'); }) }));
    await auth.restore();
    await auth.signIn({ email: 'a@example.com', password: 'pw-12345678' });
    await expect(auth.signOut()).resolves.toEqual({ revoked: false });
    expect(auth.getState()).toEqual({ status: 'guest' });
  });
});
