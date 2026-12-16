// PROVISIONAL, made-up sign-in data for tests (roadmap §2.1.1: placeholder shapes until M1c).
// Fake accounts only: the .test domain can never receive email, and these passwords are not
// used anywhere real. No real person, student or secret.
import type { Account, Credentials, TokenPair } from '../../src/authTypes';

/** An account that exists in the fake service. */
export const EXISTING_ACCOUNT: Account = { id: 'acct-0001', email: 'student.one@example.test' };

/** The right sign-in for EXISTING_ACCOUNT. */
export const VALID_CREDENTIALS: Credentials = { email: 'student.one@example.test', password: 'fake-password-one' };

/** A made-up token pair, only for checking that tokens never leak into state. */
export const FAKE_TOKENS: TokenPair = { accessToken: 'fake-access-token', refreshToken: 'fake-refresh-token' };
