// Plain words for a failed sign-in or register. api.ts errors already carry plain, non-revealing
// messages; anything else gets a calm general one (no technical detail on screen).
import { ApiRequestError } from '../apiErrors';

/**
 * @param error - What the AuthService rejected with.
 * @returns A sentence to show.
 */
export function authErrorMessage(error: unknown): string {
  if (error instanceof ApiRequestError) return error.message;
  return 'Something went wrong. Please try again.';
}
