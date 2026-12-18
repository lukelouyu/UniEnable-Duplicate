// The refresh token on this phone (Track A). This is the one documented exception to "nothing
// saved on the phone" besides the device ID: it is not student content, and it is kept in the
// phone's secure storage (Keychain / Keystore) through expo-secure-store.
// Only the refresh token is stored. The access token lives in memory only (auth/session.ts).
import * as SecureStore from 'expo-secure-store';

const KEY = 'unienable.refreshToken';

/** The parts of expo-secure-store this file uses. Tests pass a fake. */
export interface SecureStoreLike {
  getItemAsync(key: string): Promise<string | null>;
  setItemAsync(key: string, value: string): Promise<void>;
  deleteItemAsync(key: string): Promise<void>;
}

/** Saves, reads and clears the refresh token. */
export interface TokenStorage {
  /** @returns The saved refresh token, or null. Rejects if secure storage can't be read. */
  read(): Promise<string | null>;
  save(refreshToken: string): Promise<void>;
  /** Forgets the refresh token. Never rejects: a failure is swallowed so sign-out always works. */
  clear(): Promise<void>;
}

/**
 * Makes the token storage.
 * @param store - expo-secure-store by default; tests pass a fake.
 */
export function createTokenStorage(store: SecureStoreLike = SecureStore): TokenStorage {
  return {
    read: () => store.getItemAsync(KEY),
    save: (refreshToken) => store.setItemAsync(KEY, refreshToken),
    async clear() {
      try {
        await store.deleteItemAsync(KEY);
      } catch {
        // Nothing else to do: the server-side token is revoked on sign-out anyway.
      }
    },
  };
}
