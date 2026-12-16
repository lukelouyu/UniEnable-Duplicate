// Plain words for a change (add, mark done, reopen, delete, use a plan) that failed.
// Some failures are CERTAIN (the API said no, or nothing was sent). Others are UNCERTAIN: the
// request may have reached the API before the answer was lost, so the change may have happened.
// The app never resends a change by itself; it says so and asks the student to check the list.
import { ApiRequestError, type ApiErrorKind } from './apiErrors';

/** Failures where the change may still have happened. */
const UNCERTAIN: readonly ApiErrorKind[] = ['timeout', 'network', 'server', 'malformed-response'];

/**
 * Whether a failed change may still have happened on the API.
 * @param error - What the service rejected with.
 * @returns True for timeouts, lost connections, server errors and unreadable answers.
 */
export function isUncertain(error: unknown): boolean {
  return error instanceof ApiRequestError && UNCERTAIN.includes(error.kind);
}

/**
 * The message to show after a failed change.
 * @param action - What failed, e.g. 'save the activity'.
 * @param error - What the service rejected with.
 * @returns e.g. "Couldn't save the activity. Could not reach the API. It may still have worked:
 *   check your list before you try again."
 */
export function changeErrorMessage(action: string, error: unknown): string {
  const base = `Couldn’t ${action}.`;
  if (!(error instanceof ApiRequestError)) return `${base} Please try again.`;
  if (isUncertain(error)) {
    return `${base} ${error.message} It may still have worked: check your list before you try again.`;
  }
  return `${base} ${error.message}`;
}
