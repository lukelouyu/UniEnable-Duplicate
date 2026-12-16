// Works out which server the app talks to. Only api.ts uses this file.
//
// EXPO_PUBLIC_API_URL is the server's ORIGIN: scheme + host (+ port), with no path.
// The API functions add /api/... themselves.
//   Good: https://example.test   http://127.0.0.1:3001   http://10.0.2.2:3001
//   Bad:  https://example.test/api  (the /api would be added twice)
// Public settings only: never put secrets or database links in an EXPO_PUBLIC_ variable.

/**
 * The documented default server: Luke's online Django API (README.md, API.md, AGENTS.md).
 * Used only when EXPO_PUBLIC_API_URL is empty. For a local Django server, set
 * EXPO_PUBLIC_API_URL=http://127.0.0.1:3001 (Android emulator: http://10.0.2.2:3001).
 */
export const DEFAULT_API_URL = 'https://unienabler-api.onrender.com';

/** The API link is set up wrongly. The message says how to fix it. */
export class ApiConfigError extends Error {
  /**
   * @param message - What is wrong and how to fix it, in plain words.
   */
  constructor(message: string) {
    super(message);
    this.name = 'ApiConfigError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

// scheme :// host [:port] [/path]. Host: letters, digits, dots and dashes, or an [IPv6] address.
const ORIGIN = /^(https?):\/\/([A-Za-z0-9.-]+|\[[0-9A-Fa-f:.]+\])(:\d{1,5})?(\/.*)?$/i;

/**
 * Checks an API link and gives it back in one standard form: lower-case scheme, no trailing slash.
 * @param raw - The link, e.g. from EXPO_PUBLIC_API_URL.
 * @returns The origin, e.g. `https://example.test` or `http://127.0.0.1:3001`.
 * @throws ApiConfigError if the link is empty, not http(s), has a path (such as `/api`),
 *   a query, a fragment, a user name or spaces.
 */
export function normalizeApiBaseUrl(raw: string): string {
  const value = raw.trim();
  const fix = ' Set EXPO_PUBLIC_API_URL in apps/mobile/.env.local to the server origin, e.g. http://127.0.0.1:3001, then restart with: npx expo start -c';
  if (!value) {
    throw new ApiConfigError(`The API link is empty.${fix}`);
  }
  if (/[\s?#@]/.test(value)) {
    throw new ApiConfigError(`The API link must not contain spaces, ?, # or @.${fix}`);
  }
  const match = ORIGIN.exec(value);
  if (!match) {
    throw new ApiConfigError(`The API link must start with http:// or https:// and name a server.${fix}`);
  }
  const [, scheme, host, port = '', rawPath = ''] = match;
  const path = rawPath.replace(/\/+$/, '');
  if (/^\/api$/i.test(path)) {
    throw new ApiConfigError(`Leave /api off the end of the API link: the app adds it.${fix}`);
  }
  if (path) {
    throw new ApiConfigError(`The API link must be just the server, with no path (found "${path}").${fix}`);
  }
  return `${scheme.toLowerCase()}://${host}${port}`;
}

/**
 * The server the app uses: EXPO_PUBLIC_API_URL when it is set, else the documented default.
 * @param envValue - The value of EXPO_PUBLIC_API_URL (may be undefined or empty).
 * @param fallback - The server to use when envValue is empty.
 * @returns The normalised origin.
 * @throws ApiConfigError if the value that is used is not a valid origin.
 */
export function resolveApiBaseUrl(envValue: string | undefined, fallback: string = DEFAULT_API_URL): string {
  return normalizeApiBaseUrl(envValue && envValue.trim() ? envValue : fallback);
}
