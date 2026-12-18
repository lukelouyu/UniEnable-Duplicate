// The link between api.ts and the sign-in service (Track A).
//
// api.ts reads the access token from here to add `Authorization: Bearer ...`, and asks here for
// a fresh one after a 401. The remote AuthService fills it in. Kept in memory only, never saved.
// Separate from both so neither has to import the other.

/** What api.ts needs to know about the session. */
export interface SessionLink {
  /** The current access token, or null for a guest. */
  getAccessToken(): string | null;
  /**
   * Gets a new access token after a 401. Calls made while one is running share it.
   * @returns True when there is a new token to retry with; false when the session is over.
   */
  refreshAfterUnauthorized(): Promise<boolean>;
}

/** A session link that the AuthService controls. */
export interface SessionHolder extends SessionLink {
  setAccessToken(token: string | null): void;
  /** Sets the function that really refreshes (the AuthService's). */
  setRefresher(refresher: (() => Promise<boolean>) | null): void;
}

/** Makes a session holder. One for the app; tests make their own. */
export function createSessionHolder(): SessionHolder {
  let accessToken: string | null = null;
  let refresher: (() => Promise<boolean>) | null = null;
  let inFlight: Promise<boolean> | null = null;

  return {
    getAccessToken: () => accessToken,
    setAccessToken(token) {
      accessToken = token;
    },
    setRefresher(next) {
      refresher = next;
    },
    refreshAfterUnauthorized() {
      if (!refresher) return Promise.resolve(false);
      if (!inFlight) {
        inFlight = refresher()
          .catch(() => false)
          .finally(() => { inFlight = null; });
      }
      return inFlight;
    },
  };
}

/** The app's one session holder. */
export const appSession: SessionHolder = createSessionHolder();
