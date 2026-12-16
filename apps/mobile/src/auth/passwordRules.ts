// PROVISIONAL sign-in field rules (decision D-D). Checked when a button is pressed, never while
// typing. Plain words; each message says how to fix the problem (WCAG 3.3.3).
// No composition rules on purpose: user-chosen passwords are easier to remember (HCI Handbook
// p.81) and NIST SP 800-63B-4 advises against them. Revisit when the backend is built (D-D).

/** Fewest characters a new password may have (D-D, provisional). */
export const PASSWORD_MIN = 8;
/** Most characters a password may have (NIST: at least 64). */
export const PASSWORD_MAX = 128;

/** The hint shown under a new-password field. */
export const PASSWORD_HINT = `At least ${PASSWORD_MIN} characters. Any letters, numbers, symbols or spaces.`;

/**
 * Checks an email address loosely (the server will have the final say).
 * @param email - As typed. Spaces at the ends are ignored.
 * @returns A plain-words problem, or null when it looks fine.
 */
export function emailProblem(email: string): string | null {
  const value = email.trim();
  if (value === '') return 'Enter your email address.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Enter an email address like name@example.com.';
  return null;
}

/**
 * Checks a NEW password. Nothing is trimmed: spaces count.
 * @param password - As typed.
 * @returns A plain-words problem, or null when it is allowed.
 */
export function newPasswordProblem(password: string): string | null {
  if (password === '') return 'Enter a password.';
  if (password.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters. You have ${password.length}.`;
  if (password.length > PASSWORD_MAX) return `Use ${PASSWORD_MAX} characters or fewer.`;
  return null;
}

/**
 * Checks a password typed to sign in: only that it isn't blank (old rules may differ).
 * @param password - As typed.
 * @returns A plain-words problem, or null.
 */
export function signInPasswordProblem(password: string): string | null {
  return password === '' ? 'Enter your password.' : null;
}
