// M6: reading tasks through api.ts; changes are not switched on until M7–M9.
import { describe, expect, it, jest } from '@jest/globals';
import { createApiClient } from '../../src/api';
import { createRemoteActivityService } from '../../src/services/remoteActivityService';
import { ServiceNotReadyError } from '../../src/services/notReady';
import { flexibleTask } from '../fixtures/taskBuilder';
import { jsonResponse } from '../mocks/fakeFetch';

describe('remote activity service', () => {
  it('T-RACT-01 list(): GET /api/activities with from, to, order and the X-Device-Id', async () => {
    const task = flexibleTask({ name: 'Study session' });
    const fetchFn = jest.fn(async (_url: string, _init: { headers: Record<string, string> }) => jsonResponse(200, { items: [task] }));
    const client = createApiClient({ baseUrl: 'https://api.example.test', fetch: fetchFn as never, getDeviceId: async () => 'test-device-0001' });
    const items = await createRemoteActivityService(client).list({ from: '2026-12-16', to: '2026-12-22', order: 'priority' });
    expect(items).toEqual([task]);
    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toBe('https://api.example.test/api/activities?from=2026-12-16&to=2026-12-22&order=priority');
    expect(init.headers['X-Device-Id']).toBe('test-device-0001');
  });

  it('T-RACT-02 a malformed answer is refused, not shown', async () => {
    const client = createApiClient({
      baseUrl: 'https://api.example.test', fetch: async () => jsonResponse(200, { items: [{ id: 1 }] }), getDeviceId: async () => 'test-device-0001',
    });
    await expect(createRemoteActivityService(client).list()).rejects.toMatchObject({ kind: 'malformed-response' });
  });

  it('T-RACT-03 create(): POST with only the new-task fields, gives back the saved task', async () => {
    const saved = flexibleTask({ name: 'Read chapter 3' });
    const fetchFn = jest.fn(async (_url: string, _init: { method: string; body: string }) => jsonResponse(201, { item: saved }));
    const client = createApiClient({ baseUrl: 'https://api.example.test', fetch: fetchFn as never, getDeviceId: async () => 'test-device-0001' });
    const body = {
      name: 'Read chapter 3', date: '2026-12-17', startTime: '08:00', endTime: '22:00', demand: 'MEDIUM' as const, durationMin: 30, importance: 3, urgency: 4, commitment: 3,
    };
    expect(await createRemoteActivityService(client).create(body)).toEqual(saved);
    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toBe('https://api.example.test/api/activities');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual(body);
  });

  it.each([true, false])('T-RACT-04 setCompleted(%s): PATCH with exactly { completed } (a set, not a toggle)', async (completed) => {
    const fetchFn = jest.fn(async (_url: string, _init: { method: string; body: string }) => jsonResponse(200, { item: flexibleTask({ id: 'a-1', completed }) }));
    const client = createApiClient({ baseUrl: 'https://api.example.test', fetch: fetchFn as never, getDeviceId: async () => 'test-device-0001' });
    const item = await createRemoteActivityService(client).setCompleted('a-1', completed);
    expect(item.completed).toBe(completed);
    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toBe('https://api.example.test/api/activities/a-1');
    expect(init.method).toBe('PATCH');
    expect(JSON.parse(init.body)).toEqual({ completed });
  });

  it('T-RACT-05 remove(): DELETE; a 404 is passed on as not-found', async () => {
    const fetchFn = jest.fn(async (_url: string, init: { method: string }) => (init.method === 'DELETE' && fetchFn.mock.calls.length > 1
      ? jsonResponse(404, { error: 'Task not found' }) : jsonResponse(200, { deleted: true })));
    const client = createApiClient({ baseUrl: 'https://api.example.test', fetch: fetchFn as never, getDeviceId: async () => 'test-device-0001' });
    const service = createRemoteActivityService(client);
    await expect(service.remove('a-1')).resolves.toBeUndefined();
    await expect(service.remove('a-1')).rejects.toMatchObject({ kind: 'not-found' });
  });

  it('T-RACT-06 general editing has no screen in the MVP, so update() is not switched on', async () => {
    const service = createRemoteActivityService({} as never);
    await expect(service.update('x', { name: 'y' })).rejects.toBeInstanceOf(ServiceNotReadyError);
  });
});
