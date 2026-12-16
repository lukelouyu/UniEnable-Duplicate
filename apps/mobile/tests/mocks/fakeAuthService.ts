// A stateful in-memory AuthService for tests (test-only double, roadmap M0 addendum).
// It follows the PROVISIONAL contract in src/services/contracts.ts. It is NOT a production
// sign-in: nothing is sent, stored on the phone or kept after the test.
import { API_MESSAGES, ApiError, ApiUnavailableError } from '../../src/apiErrors';
import type {
  Account, AuthState, Credentials, RegisterResult, RegistrationRequest, SignOutResult,
} from '../../src/authTypes';
import type { AuthService } from '../../src/services/contracts';
import { EXISTING_ACCOUNT, FAKE_TOKENS, VALID_CREDENTIALS } from '../fixtures/auth';

/** Settings for createFakeAuthService. */
export interface FakeAuthOptions {
  /** What restore() finds: no session (default), a saved session, or unreadable storage. */
  startWith?: 'guest' | 'session' | 'storage-error';
  /** Accounts that already exist, with their passwords. Defaults to the one fixture account. */
  accounts?: { account: Account; password: string }[];
}

/** The fake, plus test controls. */
export interface FakeAuthService extends AuthService {
  /** Makes the next sign-in / register / refresh / sign-out fail with this error. */
  failNext(error: Error): void;
  /** Makes the next sign-in / register wait until releaseNext() is called. */
  holdNext(): void;
  /** Lets a held call continue. */
  releaseNext(): void;
  /** How many sign-in, register, refresh and sign-out calls actually ran (coalesced calls count once). */
  readonly calls: { signIn: number; register: number; refresh: number; signOut: number };
  /** Whether the fake holds tokens now (for checking they never reach AuthState). */
  hasTokens(): boolean;
}

/** Trims and lower-cases an email, as the service does before comparing. */
const normalise = (email: string) => email.trim().toLowerCase();

/**
 * Makes a fake AuthService.
 * @param options - Start state and existing accounts.
 * @returns A new, separate fake.
 */
export function createFakeAuthService(options: FakeAuthOptions = {}): FakeAuthService {
  const accounts = new Map((options.accounts ?? [{ account: EXISTING_ACCOUNT, password: VALID_CREDENTIALS.password }])
    .map((a) => [normalise(a.account.email), a]));
  const listeners = new Set<() => void>();
  let state: AuthState = { status: 'initialising' };
  let tokens: typeof FAKE_TOKENS | null = null;
  let pendingError: Error | null = null;
  let hold: Promise<void> | null = null;
  let release: (() => void) | null = null;
  let signingIn: Promise<Account> | null = null;
  let nextId = 2;
  const calls = { signIn: 0, register: 0, refresh: 0, signOut: 0 };

  /** Changes the state and tells every listener. */
  function setState(next: AuthState): void {
    state = next;
    listeners.forEach((listener) => listener());
  }

  /** Waits if held, then throws the prepared error once, if any. */
  async function gate(): Promise<void> {
    if (hold) await hold;
    if (pendingError) {
      const error = pendingError;
      pendingError = null;
      throw error;
    }
  }

  /** Signs an account in: tokens are kept inside the fake, only the account goes into state. */
  function startSession(account: Account): void {
    tokens = { ...FAKE_TOKENS };
    setState({ status: 'authenticated', account: { ...account } });
  }

  return {
    calls,
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    async restore() {
      if (options.startWith === 'session') startSession(EXISTING_ACCOUNT);
      else if (options.startWith === 'storage-error') {
        setState({ status: 'error', message: 'Your saved sign-in could not be read. You can carry on as a guest.', recoverable: true });
      } else setState({ status: 'guest' });
      return state;
    },
    signIn(credentials: Credentials) {
      if (signingIn) return signingIn; // a second tap gets the same result; nothing sent twice
      calls.signIn += 1;
      setState({ status: 'authenticating' });
      signingIn = (async () => {
        try {
          await gate();
          const found = accounts.get(normalise(credentials.email));
          if (!found || found.password !== credentials.password) {
            // Same kind and message for an unknown email and a wrong password (non-enumerating).
            throw new ApiError('unauthorized', API_MESSAGES.signInFailed, { status: 401 });
          }
          startSession(found.account);
          return { ...found.account };
        } catch (error) {
          setState({ status: 'guest' });
          throw error;
        } finally {
          signingIn = null;
        }
      })();
      return signingIn;
    },
    async register(request: RegistrationRequest): Promise<RegisterResult> {
      calls.register += 1;
      setState({ status: 'authenticating' });
      try {
        await gate();
        if (accounts.has(normalise(request.email))) {
          throw new ApiError('account-exists', API_MESSAGES.accountExists, { status: 409 });
        }
        const account = { id: `acct-${String(nextId).padStart(4, '0')}`, email: normalise(request.email) };
        nextId += 1;
        accounts.set(account.email, { account, password: request.password });
        startSession(account);
        return { account: { ...account }, signedIn: true };
      } catch (error) {
        setState({ status: 'guest' });
        throw error;
      }
    },
    async refresh() {
      if (state.status !== 'authenticated') {
        throw new ApiError('unauthorized', API_MESSAGES.unauthorized, { status: 401 });
      }
      calls.refresh += 1;
      const { account } = state;
      setState({ status: 'refreshing', account });
      try {
        await gate();
        tokens = { ...FAKE_TOKENS };
        setState({ status: 'authenticated', account });
      } catch (error) {
        if (error instanceof ApiError && error.kind === 'unauthorized') {
          tokens = null; // the session is definitely over
          setState({ status: 'guest' });
        } else {
          setState({ status: 'authenticated', account }); // network / 429 / 5xx: keep the session
        }
        throw error;
      }
    },
    async signOut(): Promise<SignOutResult> {
      calls.signOut += 1;
      let revoked = true;
      try {
        await gate();
      } catch (error) {
        if (!(error instanceof ApiUnavailableError)) throw error;
        revoked = false; // offline: this phone forgets the session, the server didn't confirm
      }
      tokens = null;
      setState({ status: 'guest' });
      return { revoked };
    },
    failNext(error) { pendingError = error; },
    holdNext() { hold = new Promise((resolve) => { release = () => { hold = null; resolve(); }; }); },
    releaseNext() { release?.(); },
    hasTokens: () => tokens !== null,
  };
}
