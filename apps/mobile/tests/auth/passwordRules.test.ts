// M1b FR-03, FR-06: provisional email and password rules (D-D).
import { describe, expect, it } from '@jest/globals';
import {
  emailProblem, newPasswordProblem, PASSWORD_HINT, PASSWORD_MAX, PASSWORD_MIN, signInPasswordProblem,
} from '../../src/auth/passwordRules';

describe('sign-in field rules', () => {
  it('T-PW-01 email: blank, malformed, fine (spaces at the ends ignored)', () => {
    expect(emailProblem('  ')).toBe('Enter your email address.');
    expect(emailProblem('student')).toBe('Enter an email address like name@example.com.');
    expect(emailProblem('a@b')).toMatch(/like name@example.com/);
    expect(emailProblem('  student.one@example.test ')).toBeNull();
  });

  it('T-PW-02 new password: at least 8, says how many there are', () => {
    expect(PASSWORD_MIN).toBe(8);
    expect(newPasswordProblem('')).toBe('Enter a password.');
    expect(newPasswordProblem('1234567')).toBe('Use at least 8 characters. You have 7.');
    expect(newPasswordProblem('12345678')).toBeNull();
  });

  it('T-PW-03 new password: at most 128 (NIST: at least 64 must be allowed)', () => {
    expect(PASSWORD_MAX).toBeGreaterThanOrEqual(64);
    expect(newPasswordProblem('a'.repeat(128))).toBeNull();
    expect(newPasswordProblem('a'.repeat(129))).toBe('Use 128 characters or fewer.');
  });

  it('T-PW-04 no composition rules; spaces and symbols count and are not trimmed', () => {
    expect(newPasswordProblem('aaaaaaaa')).toBeNull();
    expect(newPasswordProblem('correct horse')).toBeNull();
    expect(newPasswordProblem('       x')).toBeNull();
    expect(newPasswordProblem('🙂🙂🙂🙂')).toBeNull(); // 8 UTF-16 units
  });

  it('T-PW-05 sign-in password only needs to be filled in; hint is plain', () => {
    expect(signInPasswordProblem('')).toBe('Enter your password.');
    expect(signInPasswordProblem('x')).toBeNull();
    expect(PASSWORD_HINT).toBe('At least 8 characters. Any letters, numbers, symbols or spaces.');
  });
});
