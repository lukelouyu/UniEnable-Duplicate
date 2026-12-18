// The real sign-in (Track A): the AuthService contract over /api/auth through api.ts.
//
// - The access token lives in memory only (auth/session.ts). The refresh token is kept in
//   secure storage (auth/tokenStorage.ts): the one thing besides the device ID saved on the phone.
// - Tokens never appear in AuthState, screens or logs.
// - After a 401 on a task request, api.ts asks the session to refresh once (shared by every
//   request that failed at the same time). If refreshing fails, the session ends and the app is a
//   guest again; network, 429 and 5xx failures keep the session.
import { API_MESSAGES, ApiError, ApiRequestError } from '../apiErrors';
import type { ApiClient, AuthSessionResponse } from '../api';
import type { Account, AuthState, Credentials, RegisterResult, RegistrationRequest, SignOutResult } from '../authTypes';
import type { SessionHolder } from '../auth/session';
import type { TokenStorage } from '../auth/tokenStorage';
import type { AuthService } from './contracts';

/** The parts of the api.ts client this service uses. */
export type AuthClient = Pick<ApiClient, 'register' | 'login' | 'refreshSession' | 'logout'>;

/** True when the server said the session is no longer valid (so refreshing again won't help). */
function sessionOver(error: unknown): boolean {
  return error instanceof ApiRequestError && error.kind === 'unauthorized';
}

/**
 * Makes the API-backed sign-in service.
 * @param client - The api.ts client (tests pass a fake).
 * @param storage - Where the refresh token is kept (tests pass a fake).
 * @param session - The link api.ts reads the access token from.
 */
export function createRemoteAuthService(client: AuthClient, storage: TokenStorage, session: SessionHolder): AuthService {
  const listeners = new Set<() => void>();
  let state: AuthState = { status: 'initialising' };
  let refreshToken: string | null = null;
  let busy: Promise<Account> | null = null;
  let refreshing: Promise<boolean> | null = null;

  function setState(next: AuthState): void {
    state = next;
    listeners.forEach((listener) => listener());
  }

  function currentStatus(): AuthState['status'] {
    return state.status;
  }

  function signedInAccount(): Account | null {
    return state.status === 'authenticated' || state.status === 'refreshing' ? state.account : null;
  }

  /** Ends the session on this phone only. */
  async function forget(): Promise<void> {
    refreshToken = null;
    session.setAccessToken(null);
    await storage.clear();
    setState({ status: 'guest' });
  }

  /** Starts a session from a sign-in answer. */
  async function begin(answer: AuthSessionResponse, announceClaim: boolean): Promise<Account> {
    refreshToken = answer.refreshToken;
    session.setAccessToken(answer.accessToken);
    try {
      await storage.save(answer.refreshToken);
    } catch {
      // Secure storage failed: still signed in for now, but the next app start will be a guest.
    }
    const claimed = announceClaim && answer.claimedTasks > 0 ? answer.claimedTasks : undefined;
    setState({ status: 'authenticated', account: { ...answer.account }, ...(claimed ? { claimedTasks: claimed } : {}) });
    return { ...answer.account };
  }

  /**
   * Swaps the refresh token for a new pair.
   * @returns True when there is a new access token; false when the session ended.
   */
  function refreshNow(): Promise<boolean> {
    if (refreshing) return refreshing;
    const token = refreshToken;
    const account = signedInAccount();
    if (!token) return Promise.resolve(false);
    if (account) setState({ status: 'refreshing', account });
    refreshing = client.refreshSession(token)
      .then(async (answer) => {
        await begin(answer, false);
        return true;
      })
      .catch(async (error: unknown) => {
        if (sessionOver(error)) {
          await forget();
          return false;
        }
        if (account) setState({ status: 'authenticated', account });
        throw error;
      })
      .finally(() => { refreshing = null; });
    return refreshing;
  }

  session.setRefresher(refreshNow);

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    async restore() {
      if (state.status !== 'initialising') return state;
      let saved: string | null;
      try {
        saved = await storage.read();
      } catch {
        setState({ status: 'error', message: 'We couldn\'t load your sign-in. You can carry on as a guest.', recoverable: true });
        return state;
      }
      if (!saved) {
        setState({ status: 'guest' });
        return state;
      }
      refreshToken = saved;
      setState({ status: 'authenticating' });
      try {
        await refreshNow();
      } catch {
        // Offline or the server is down: carry on as a guest; the saved token is kept for next time.
        refreshToken = saved;
        setState({ status: 'guest' });
      }
      // Read through a function: TypeScript can't see that refreshNow() changed `state`.
      if (currentStatus() === 'authenticating') setState({ status: 'guest' });
      return state;
    },
    signIn(credentials: Credentials) {
      if (busy) return busy; // a second tap gets the same answer; nothing is sent twice
      setState({ status: 'authenticating' });
      busy = client.login(credentials.email.trim(), credentials.password)
        .then((answer) => begin(answer, true))
        .catch((error: unknown) => {
          setState({ status: 'guest' });
          throw error;
        })
        .finally(() => { busy = null; });
      return busy;
    },
    async register(request: RegistrationRequest): Promise<RegisterResult> {
      if (busy) {
        const account = await busy;
        return { account, signedIn: true };
      }
      setState({ status: 'authenticating' });
      busy = client.register(request.email.trim(), request.password)
        .then((answer) => begin(answer, true))
        .catch((error: unknown) => {
          setState({ status: 'guest' });
          throw error;
        })
        .finally(() => { busy = null; });
      const account = await busy;
      return { account, signedIn: true };
    },
    async refresh() {
      if (!signedInAccount()) {
        throw new ApiError('unauthorized', API_MESSAGES.unauthorized, { status: 401 });
      }
      await refreshNow();
    },
    async signOut(): Promise<SignOutResult> {
      const access = session.getAccessToken();
      const token = refreshToken;
      let revoked = false;
      if (access) {
        try {
          revoked = (await client.logout(access, token)).revoked;
        } catch {
          revoked = false; // offline: this phone forgets the session anyway
        }
      }
      await forget();
      return { revoked };
    },
  };
}
