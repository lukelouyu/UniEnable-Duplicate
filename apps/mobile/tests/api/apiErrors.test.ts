// M0-FR05: classifying failed HTTP answers, and Retry-After. EP over status classes, BVA on Retry-After.
import { describe, expect, it } from '@jest/globals';
import {
  API_MESSAGES, ApiError, ApiRequestError, ApiUnavailableError, errorFromResponse, parseRetryAfter,
  RETRY_AFTER_FALLBACK_SECONDS, RETRY_AFTER_MAX_SECONDS,
} from '../../src/apiErrors';

describe('errorFromResponse: status partitions', () => {
  it.each([
    ['T-ERR-01', 400, 'validation'],
    ['T-ERR-02', 404, 'not-found'],
    ['T-ERR-03', 409, 'conflict'],
    ['T-ERR-04', 413, 'payload-too-large'],
    ['T-ERR-05', 429, 'rate-limited'],
    ['T-ERR-06 (422 is not the main validation contract)', 422, 'rejected'],
    ['T-ERR-07 (changed in the M0 auth addendum: was rejected)', 401, 'unauthorized'],
    ['T-ERR-07b', 403, 'forbidden'],
    ['T-ERR-07c (402 is still the catch-all)', 402, 'rejected'],
  ] as const)('%s: %i is an ApiError of kind %s', (_id, status, kind) => {
    const error = errorFromResponse(status, { error: 'A plain message' }, null);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toBeInstanceOf(ApiRequestError);
    expect(error.kind).toBe(kind);
    expect(error.status).toBe(status);
  });

  it.each([500, 502, 503, 504, 599])('T-ERR-08: %i is ApiUnavailableError kind server, and hides the server text', (status) => {
    const error = errorFromResponse(status, { error: 'Traceback: secret detail' }, null);
    expect(error).toBeInstanceOf(ApiUnavailableError);
    expect(error.kind).toBe('server');
    expect(error.message).toBe('The API had a problem.');
  });

  it('T-ERR-09 the API\'s plain message is kept for 4xx', () => {
    expect(errorFromResponse(400, { error: 'Name must be 1–120 characters' }, null).message).toBe('Name must be 1–120 characters');
  });

  it.each([
    ['no body (not JSON)', undefined],
    ['error is not a string', { error: 42 }],
    ['error is blank', { error: '  ' }],
    ['no error key', { detail: 'x' }],
    ['body is an array', ['x']],
    ['message too long', { error: 'x'.repeat(301) }],
  ])('T-ERR-10 generic message when the body has no usable error (%s)', (_name, body) => {
    expect(errorFromResponse(400, body, null).message).toBe('Request failed: 400');
  });

  it('T-ERR-11 message of exactly 300 characters is kept (boundary)', () => {
    const message = 'x'.repeat(300);
    expect(errorFromResponse(400, { error: message }, null).message).toBe(message);
  });

  it('T-ERR-12 429 carries retryAfterSeconds from the header', () => {
    const error = errorFromResponse(429, { error: 'Too many requests. Please wait a minute and try again.' }, '17');
    expect(error.retryAfterSeconds).toBe(17);
    expect(error.message).toBe('Too many requests. Please wait a minute and try again.');
  });

  it('T-ERR-13 429 without a JSON body still has a plain message and the fallback wait', () => {
    const error = errorFromResponse(429, undefined, null);
    expect(error.message).toMatch(/Too many requests/);
    expect(error.retryAfterSeconds).toBe(RETRY_AFTER_FALLBACK_SECONDS);
  });

  it('T-ERR-14 non-429 errors have no retryAfterSeconds', () => {
    expect(errorFromResponse(400, undefined, '30').retryAfterSeconds).toBeUndefined();
  });
});

describe('errorFromResponse: sign-in context (M0 auth addendum)', () => {
  it.each([
    ['T-ERR-20', 401, 'unauthorized', API_MESSAGES.signInFailed],
    ['T-ERR-21', 403, 'forbidden', API_MESSAGES.forbidden],
    ['T-ERR-22', 409, 'account-exists', API_MESSAGES.accountExists],
  ] as const)('%s: auth %i is %s with a fixed message that never echoes the server', (_id, status, kind, message) => {
    const error = errorFromResponse(status, { error: 'No account for ana@example.test' }, null, 'auth');
    expect(error).toBeInstanceOf(ApiError);
    expect(error.kind).toBe(kind);
    expect(error.status).toBe(status);
    expect(error.message).toBe(message);
    expect(error.message).not.toContain('example.test');
  });

  it('T-ERR-23 auth: other statuses keep their usual kinds (400, 429 with Retry-After, 5xx)', () => {
    expect(errorFromResponse(400, { error: 'Email is not valid' }, null, 'auth')).toMatchObject({ kind: 'validation', message: 'Email is not valid' });
    expect(errorFromResponse(429, {}, '12', 'auth')).toMatchObject({ kind: 'rate-limited', retryAfterSeconds: 12 });
    expect(errorFromResponse(503, {}, null, 'auth')).toBeInstanceOf(ApiUnavailableError);
  });

  it('T-ERR-24 general context: 409 is still the plan conflict, not account-exists', () => {
    expect(errorFromResponse(409, { error: 'Your tasks changed' }, null).kind).toBe('conflict');
  });

  it('T-ERR-25 general 401/403 without a server message get plain fallback words', () => {
    expect(errorFromResponse(401, undefined, null).message).toBe(API_MESSAGES.unauthorized);
    expect(errorFromResponse(403, undefined, null).message).toBe(API_MESSAGES.forbidden);
    expect(errorFromResponse(401, { error: 'Token expired' }, null).message).toBe('Token expired');
  });
});

describe('parseRetryAfter: boundaries', () => {
  it.each([
    ['T-RA-01 missing', null, RETRY_AFTER_FALLBACK_SECONDS],
    ['T-RA-02 empty', '', RETRY_AFTER_FALLBACK_SECONDS],
    ['T-RA-03 not a number', 'soon', RETRY_AFTER_FALLBACK_SECONDS],
    ['T-RA-04 negative', '-5', RETRY_AFTER_FALLBACK_SECONDS],
    ['T-RA-05 decimal', '1.5', RETRY_AFTER_FALLBACK_SECONDS],
    ['T-RA-06 HTTP-date form (API never sends it)', 'Wed, 16 Dec 2026 10:00:00 GMT', RETRY_AFTER_FALLBACK_SECONDS],
    ['T-RA-07 zero → at least 1', '0', 1],
    ['T-RA-08 lower bound', '1', 1],
    ['T-RA-09 API maximum', '60', 60],
    ['T-RA-10 just above API maximum', '61', 61],
    ['T-RA-11 at app maximum', String(RETRY_AFTER_MAX_SECONDS), RETRY_AFTER_MAX_SECONDS],
    ['T-RA-12 above app maximum is capped', String(RETRY_AFTER_MAX_SECONDS + 1), RETRY_AFTER_MAX_SECONDS],
    ['T-RA-13 spaces trimmed', ' 30 ', 30],
  ])('%s', (_name, header, expected) => {
    expect(parseRetryAfter(header)).toBe(expected);
  });
});
