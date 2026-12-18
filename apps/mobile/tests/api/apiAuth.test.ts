// Track A: api.ts sign-in endpoints, Bearer on task requests, and one refresh-and-retry on 401.
import {
  describe, expect, it, jest,
} from '@jest/globals';
import { ApiError, createApiClient } from '../../src/api';
import { createSessionHolder } from '../../src/auth/session';
import { fixedEventWire } from '../fixtures/activities';
import { createFakeFetch, jsonResponse } from '../mocks/fakeFetch';
import type { FakeReply } from '../mocks/fakeFetch';

const BASE = 'http://127.0.0.1:3001';
const DEVICE_ID = 'test-device-aaaa-0001';
const SESSION = {
  account: { id: '1', email: 'student@example.com' }, accessToken: 'access-1', refreshToken: 'refresh-1', claimedTasks: 2,
};

function setup(replies: FakeReply[], token: string | null = null, refresher?: () => Promise<boolean>) {
  const fake = createFakeFetch(...replies);
  const session = createSessionHolder();
  session.setAccessToken(token);
  if (refresher) session.setRefresher(refresher);
  const client = createApiClient({
    baseUrl: BASE, getDeviceId: async () => DEVICE_ID, fetch: fake.fetch, session,
  });
  return { client, calls: fake.calls, session };
}

describe('sign-in endpoints', () => {
  it('login posts email and password with X-Device-Id and reads the session', async () => {
    const { client, calls } = setup([jsonResponse(200, SESSION)]);
    await expect(client.login('student@example.com', 'secret-pass')).resolves.toEqual(SESSION);
    expect(calls[0].url).toBe(`${BASE}/api/auth/login`);
    expect(calls[0].init.headers['X-Device-Id']).toBe(DEVICE_ID);
    expect(calls[0].init.headers.Authorization).toBeUndefined();
  });

  it('register 409 is account-exists', async () => {
    const { client } = setup([jsonResponse(409, { error: 'exists', code: 'account-exists' })]);
    await expect(client.register('a@example.com', 'secret-pass')).rejects.toMatchObject({ kind: 'account-exists' });
  });

  it('login 401 uses the fixed non-revealing message', async () => {
    const { client } = setup([jsonResponse(401, { error: 'server words' })]);
    await expect(client.login('a@example.com', 'x')).rejects.toMatchObject({ kind: 'unauthorized' });
  });

  it('logout sends the Bearer token', async () => {
    const { client, calls } = setup([jsonResponse(200, { revoked: true })]);
    await expect(client.logout('access-1', 'refresh-1')).resolves.toEqual({ revoked: true });
    expect(calls[0].init.headers.Authorization).toBe('Bearer access-1');
  });

  it('a session answer without tokens is malformed', async () => {
    const { client } = setup([jsonResponse(200, { account: SESSION.account })]);
    await expect(client.login('a@example.com', 'secret-pass')).rejects.toMatchObject({ kind: 'malformed-response' });
  });
});

describe('Bearer on task requests', () => {
  it('a guest sends no Authorization', async () => {
    const { client, calls } = setup([jsonResponse(200, { items: [] })]);
    await client.activities();
    expect(calls[0].init.headers.Authorization).toBeUndefined();
  });

  it('a signed-in request carries the access token', async () => {
    const { client, calls } = setup([jsonResponse(200, { items: [] })], 'access-1');
    await client.activities();
    expect(calls[0].init.headers.Authorization).toBe('Bearer access-1');
  });

  it('on 401 it refreshes once and replays with the new token', async () => {
    let holder: ReturnType<typeof createSessionHolder> | null = null;
    const refresher = jest.fn(async () => { holder?.setAccessToken('access-2'); return true; });
    const { client, calls, session } = setup(
      [jsonResponse(401, { error: 'expired' }), jsonResponse(200, { items: [fixedEventWire] })],
      'access-1',
      refresher,
    );
    holder = session;
    await client.activities();
    expect(refresher).toHaveBeenCalledTimes(1);
    expect(calls).toHaveLength(2);
    expect(calls[1].init.headers.Authorization).toBe('Bearer access-2');
  });

  it('a create replayed after refresh keeps its Idempotency-Key', async () => {
    let holder: ReturnType<typeof createSessionHolder> | null = null;
    const { client, calls, session } = setup(
      [jsonResponse(401, {}), jsonResponse(201, { item: fixedEventWire })],
      'access-1',
      async () => { holder?.setAccessToken('access-2'); return true; },
    );
    holder = session;
    await client.createActivity({
      name: 'X', date: '2099-01-01', startTime: '09:00', endTime: '10:00', demand: 'LOW',
    } as never);
    expect(calls[1].init.headers['Idempotency-Key']).toBe(calls[0].init.headers['Idempotency-Key']);
  });

  it('if refresh fails, the 401 is thrown and there is no second try', async () => {
    const { client, calls } = setup([jsonResponse(401, {})], 'access-1', async () => false);
    await expect(client.activities()).rejects.toBeInstanceOf(ApiError);
    expect(calls).toHaveLength(1);
  });

  it('a second 401 after the retry is not retried again', async () => {
    const refresher = jest.fn(async () => true);
    const { client, calls } = setup([jsonResponse(401, {}), jsonResponse(401, {})], 'access-1', refresher);
    await expect(client.activities()).rejects.toMatchObject({ kind: 'unauthorized' });
    expect(calls).toHaveLength(2);
    expect(refresher).toHaveBeenCalledTimes(1);
  });

  it('a guest 401 never asks for a refresh', async () => {
    const refresher = jest.fn(async () => true);
    const { client } = setup([jsonResponse(401, {})], null, refresher);
    await expect(client.activities()).rejects.toMatchObject({ kind: 'unauthorized' });
    expect(refresher).not.toHaveBeenCalled();
  });
});

describe('session holder', () => {
  it('shares one in-flight refresh between callers', async () => {
    const session = createSessionHolder();
    let resolve: (v: boolean) => void = () => undefined;
    const refresher = jest.fn(() => new Promise<boolean>((r) => { resolve = r; }));
    session.setRefresher(refresher);
    const a = session.refreshAfterUnauthorized();
    const b = session.refreshAfterUnauthorized();
    resolve(true);
    await expect(Promise.all([a, b])).resolves.toEqual([true, true]);
    expect(refresher).toHaveBeenCalledTimes(1);
  });

  it('with no refresher it says no', async () => {
    await expect(createSessionHolder().refreshAfterUnauthorized()).resolves.toBe(false);
  });
});
