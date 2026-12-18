// PROVISIONAL account types for optional sign-in (roadmap §2.1.1, decision D-C).
//
// ⚠️ The backend has NO sign-in routes yet (unienabler-backend 0f3d0b7). These shapes are
// placeholders so screens and tests can be built against a mock. They are NOT a verified wire
// contract: M1c replaces them with the backend's real data shapes once those exist and are tested.
// Nothing here is sent anywhere in M0–M1b.

/** PROVISIONAL. What a student types to sign in. Never stored, logged or kept in app state. */
export interface Credentials {
  /** The email address, as typed (the service trims it and ignores letter case). */
  email: string;
  /** The password, as typed. Never stored. */
  password: string;
}

/** PROVISIONAL. What a student types to create an account. A separate type from Credentials on purpose. */
export interface RegistrationRequest {
  email: string;
  /** The new password. Never stored. Rules are provisional too (decision D-D, built in M1b). */
  password: string;
}

/** PROVISIONAL. The signed-in account, as the app may show it. Never holds a password or token. */
export interface Account {
  /** The server's ID for the account. */
  id: string;
  /** The account's email address. */
  email: string;
}

/**
 * PROVISIONAL. The two tokens the backend is planned to issue (Bearer JWT, roadmap §2.1.1).
 * Only the auth service and its token storage may hold these. They must never appear in
 * AuthState, screens, logs or URLs.
 */
export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

/** Where the sign-in lifecycle is. Guest is the normal, default way to use the app. */
export type AuthStatus = 'initialising' | 'guest' | 'authenticating' | 'authenticated' | 'refreshing' | 'error';

/**
 * The sign-in state screens see. A discriminated union, so an account is only present
 * when someone is signed in. Holds no tokens and no password.
 */
export type AuthState =
  /** Starting up: checking for a saved session. */
  | { status: 'initialising' }
  /** No account in use. Today, Talk, tasks and planning all work in this state. */
  | { status: 'guest' }
  /** Signing in or creating an account. */
  | { status: 'authenticating' }
  /**
   * Signed in. `claimedTasks` is set right after signing in when this phone's guest tasks moved
   * into the account, so the Account screen can say so once.
   */
  | { status: 'authenticated'; account: Account; claimedTasks?: number }
  /** Signed in, while a new access token is being fetched. */
  | { status: 'refreshing'; account: Account }
  /**
   * Starting up failed (e.g. saved session unreadable). `recoverable`: the student can carry on
   * as a guest or try again; the app must never show a blank screen or lock them out.
   */
  | { status: 'error'; message: string; recoverable: boolean };

/** The result of signing out. */
export interface SignOutResult {
  /**
   * True only when the server confirmed the session was revoked. False means only this phone
   * forgot the session (e.g. offline): say so, don't claim a server sign-out.
   */
  revoked: boolean;
}

/** The result of creating an account. */
export interface RegisterResult {
  account: Account;
  /** PROVISIONAL: whether registering also signed the student in (TBD by the backend contract). */
  signedIn: boolean;
}
