// The errors api.ts can throw, and how an HTTP answer becomes one of them.
// Screens can show error.message as it is: it is always plain words, never a stack trace.
//
//   ApiError            the API answered, and said no (400, 401, 403, 404, 409, 413, 429, other 4xx)
//   ApiUnavailableError we couldn't get a usable answer: 5xx, timeout or no connection
//   ApiResponseError    the API answered "OK", but not with what the app expects
//   ApiIdentityError    this phone's device ID wasn't available, so NOTHING was sent
//
// They all extend ApiRequestError, which has `kind`, and `status` when there was an answer.

/** What went wrong, more exactly than the class does. */
export type ApiErrorKind =
  | 'validation'          // 400: the request was wrong, or a limit (like 500 tasks) was reached
  | 'unauthorized'        // 401: not signed in, wrong email/password, or the session ran out
  | 'forbidden'           // 403: signed in, but not allowed. Never fixed by refreshing the token
  | 'not-found'           // 404: no such task (or another phone's task), or no such path
  | 'conflict'            // 409: the plan is out of date
  | 'account-exists'      // 409 from creating an account: the email is already used
  | 'payload-too-large'   // 413: the request body is over 32 KB
  | 'rate-limited'        // 429: too many requests this minute
  | 'rejected'            // any other 4xx (including 422)
  | 'server'              // 5xx, including proxy 502/503/504
  | 'timeout'             // no answer in time
  | 'network'             // couldn't reach the server (offline, DNS, CORS, ...)
  | 'malformed-response'  // a 2xx answer that wasn't the expected JSON
  | 'identity-unavailable'; // no device ID, so the request was not sent

/** Extra facts about a failed request. */
export interface ApiErrorDetails {
  /** The HTTP status, when the server answered. */
  status?: number;
  /** For 429: seconds to wait before trying again (already bounded, see parseRetryAfter). */
  retryAfterSeconds?: number;
  /** The lower-level error, for debugging. Never shown to the student. */
  cause?: unknown;
}

/** The base of every error api.ts throws. */
export class ApiRequestError extends Error {
  /** What went wrong. */
  readonly kind: ApiErrorKind;

  /** The HTTP status, when the server answered. */
  readonly status?: number;

  /** For 429 only: seconds to wait before trying again. */
  readonly retryAfterSeconds?: number;

  /**
   * @param kind - What went wrong.
   * @param message - Plain words that can be shown to the student.
   * @param details - Status, Retry-After and cause, when known.
   */
  constructor(kind: ApiErrorKind, message: string, details: ApiErrorDetails = {}) {
    super(message);
    this.name = new.target.name;
    this.kind = kind;
    this.status = details.status;
    this.retryAfterSeconds = details.retryAfterSeconds;
    if (details.cause !== undefined) {
      Object.defineProperty(this, 'cause', { value: details.cause, enumerable: false });
    }
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** The API answered and said no (4xx). Usually the message says what to fix. */
export class ApiError extends ApiRequestError {}

/** No usable answer: a server error (5xx), a timeout, or no connection. */
export class ApiUnavailableError extends ApiRequestError {}

/** The API said OK, but the answer wasn't the JSON the app expects. */
export class ApiResponseError extends ApiRequestError {}

/** This phone's device ID wasn't available, so the request was NOT sent. */
export class ApiIdentityError extends ApiRequestError {}

/**
 * The messages api.ts uses when the server doesn't give one. Students see these, so they say
 * "UniEnabler", never "the API". `network` is the exact no-internet message from
 * startingkit/WORKFLOW.md (M12).
 */
export const API_MESSAGES = {
  server: 'UniEnabler had a problem. Please try again in a few minutes.',
  timeout: 'UniEnabler took too long to answer. Check your connection and try again.',
  network: 'Can’t reach UniEnabler. Check your connection and try again.',
  malformed: 'UniEnabler sent an answer the app could not read. Please try again.',
  rateLimited: 'Too many requests. Please wait a minute and try again.',
  identity: 'This phone could not be identified, so nothing was sent.',
  unauthorized: 'Please sign in again.',
  forbidden: 'You don\'t have access to this.',
  // Sign-in messages are the same whatever went wrong, so they never reveal whether an email
  // has an account (non-enumerating, roadmap §2.1.1).
  signInFailed: 'That email and password didn\'t work. Check them and try again.',
  accountExists: 'We couldn\'t create an account with that email. If you already have one, sign in instead.',
} as const;

/**
 * Which kind of request failed. 'auth' (sign-in, register, refresh, sign-out, current account)
 * uses fixed, non-revealing messages and reads 409 as 'account-exists'.
 */
export type ErrorContext = 'general' | 'auth';

/** Used when a 429 has no readable Retry-After (on the web, the browser may hide the header). */
export const RETRY_AFTER_FALLBACK_SECONDS = 60;
/** The longest wait the app will honour from Retry-After. */
export const RETRY_AFTER_MAX_SECONDS = 300;

/**
 * Reads a Retry-After header given in whole seconds (the form the API uses).
 * @param header - The raw header value, or null when missing or unreadable.
 * @returns Seconds to wait: the header value bounded to 1–RETRY_AFTER_MAX_SECONDS,
 *   or RETRY_AFTER_FALLBACK_SECONDS when the header is missing or not whole seconds.
 */
export function parseRetryAfter(header: string | null | undefined): number {
  const value = header?.trim() ?? '';
  if (!/^\d+$/.test(value)) {
    return RETRY_AFTER_FALLBACK_SECONDS;
  }
  return Math.min(RETRY_AFTER_MAX_SECONDS, Math.max(1, Number(value)));
}

/** The longest server message the app will show; longer text is replaced by a generic one. */
const MAX_SERVER_MESSAGE = 300;

/**
 * Gets the plain message from an error body like `{ "error": "..." }`.
 * @param body - The parsed JSON body, or undefined when it wasn't JSON.
 * @returns The message, or null when there isn't a usable one.
 */
function serverMessage(body: unknown): string | null {
  if (typeof body !== 'object' || body === null || !('error' in body)) {
    return null;
  }
  const { error } = body; // narrowed by the `in` check: no cast needed
  if (typeof error !== 'string') {
    return null;
  }
  const message = error.trim();
  return message && message.length <= MAX_SERVER_MESSAGE ? message : null;
}

const KIND_BY_STATUS: Record<number, ApiErrorKind> = {
  400: 'validation',
  401: 'unauthorized',
  403: 'forbidden',
  404: 'not-found',
  409: 'conflict',
  413: 'payload-too-large',
  429: 'rate-limited',
};

/** Plain messages for kinds whose server text may be missing. */
const FALLBACK_MESSAGES: Partial<Record<ApiErrorKind, string>> = {
  unauthorized: API_MESSAGES.unauthorized,
  forbidden: API_MESSAGES.forbidden,
};

/**
 * Turns an HTTP answer that wasn't OK into the right error.
 * @param status - The HTTP status (not 2xx).
 * @param body - The parsed JSON body, or undefined if the body wasn't JSON (e.g. a proxy's HTML page).
 * @param retryAfterHeader - The Retry-After header, or null.
 * @param context - 'auth' for sign-in requests: 409 means the account exists, and 401/403/409
 *   use fixed messages that never echo the server's text. Defaults to 'general'.
 * @returns ApiUnavailableError for 5xx; ApiError for everything else.
 */
export function errorFromResponse(
  status: number,
  body: unknown,
  retryAfterHeader: string | null,
  context: ErrorContext = 'general',
): ApiRequestError {
  if (status >= 500) {
    return new ApiUnavailableError('server', API_MESSAGES.server, { status });
  }
  if (context === 'auth') {
    if (status === 401) return new ApiError('unauthorized', API_MESSAGES.signInFailed, { status });
    if (status === 403) return new ApiError('forbidden', API_MESSAGES.forbidden, { status });
    if (status === 409) return new ApiError('account-exists', API_MESSAGES.accountExists, { status });
  }
  const kind = KIND_BY_STATUS[status] ?? 'rejected';
  if (kind === 'rate-limited') {
    return new ApiError(kind, serverMessage(body) ?? API_MESSAGES.rateLimited, {
      status,
      retryAfterSeconds: parseRetryAfter(retryAfterHeader),
    });
  }
  return new ApiError(kind, serverMessage(body) ?? FALLBACK_MESSAGES[kind] ?? `Request failed: ${status}`, { status });
}
