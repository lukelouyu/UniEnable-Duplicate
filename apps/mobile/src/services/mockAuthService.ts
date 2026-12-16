// The app's sign-in until M1c (decision D-C): an in-memory mock behind the PROVISIONAL AuthService.
// - Nothing is sent and nothing is saved on the phone or in the browser (decision D-E): accounts
//   and the session live in memory, so closing or reloading the app signs you out and forgets
//   accounts made here. Passwords are compared in memory only and never logged.
// - Messages match the real service's: one sign-in failure message whatever went wrong
//   (non-enumerating), 'account-exists' on register.
// M1c replaces this file with an API-backed AuthService; screens don't change.
import { API_MESSAGES, ApiError } from '../apiErrors';
import type { Account, AuthState, Credentials, RegisterResult, RegistrationRequest } from '../authTypes';
import type { AuthService } from './contracts';

/** Trims and lower-cases an email for comparing. */
const normalise = (email: string) => email.trim().toLowerCase();

/**
 * Makes the in-memory sign-in service. Starts 'initialising'; restore() makes it 'guest'
 * (there is never a saved session to find).
 * @returns A new, separate service.
 */
export function createMockAuthService(): AuthService {
  const accounts = new Map<string, { account: Account; password: string }>();
  const listeners = new Set<() => void>();
  let state: AuthState = { status: 'initialising' };
  let hasSession = false; // stands in for the tokens: never put in state
  let signingIn: Promise<Account> | null = null;
  let nextId = 1;

  /** Changes the state and tells every listener. */
  function setState(next: AuthState): void {
    state = next;
    listeners.forEach((listener) => listener());
  }

  /** Starts a session for an account. */
  function startSession(account: Account): void {
    hasSession = true;
    setState({ status: 'authenticated', account: { ...account } });
  }

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    restore() {
      if (state.status === 'initialising') setState({ status: 'guest' });
      return Promise.resolve(state);
    },
    signIn(credentials: Credentials) {
      if (signingIn) return signingIn; // a second tap gets the same answer
      setState({ status: 'authenticating' });
      signingIn = Promise.resolve().then(() => {
        const found = accounts.get(normalise(credentials.email));
        if (!found || found.password !== credentials.password) {
          setState({ status: 'guest' });
          throw new ApiError('unauthorized', API_MESSAGES.signInFailed, { status: 401 });
        }
        startSession(found.account);
        return { ...found.account };
      }).finally(() => { signingIn = null; });
      return signingIn;
    },
    register(request: RegistrationRequest): Promise<RegisterResult> {
      setState({ status: 'authenticating' });
      return Promise.resolve().then(() => {
        const email = normalise(request.email);
        if (accounts.has(email)) {
          setState({ status: 'guest' });
          throw new ApiError('account-exists', API_MESSAGES.accountExists, { status: 409 });
        }
        const account = { id: `mock-${nextId}`, email };
        nextId += 1;
        accounts.set(email, { account, password: request.password });
        startSession(account);
        return { account: { ...account }, signedIn: true };
      });
    },
    refresh() {
      if (!hasSession || state.status !== 'authenticated') {
        return Promise.reject(new ApiError('unauthorized', API_MESSAGES.unauthorized, { status: 401 }));
      }
      return Promise.resolve(); // nothing expires in memory
    },
    signOut() {
      hasSession = false;
      setState({ status: 'guest' });
      return Promise.resolve({ revoked: false }); // no server took part, so never claim one did
    },
  };
}
