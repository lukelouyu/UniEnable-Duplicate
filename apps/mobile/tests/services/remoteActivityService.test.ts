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

  it('T-RACT-03 adding, completing, changing and deleting are not switched on yet (M7–M9)', async () => {
    const service = createRemoteActivityService({ activities: async () => ({ items: [] }) });
    await expect(service.create({} as never)).rejects.toThrow("Adding a task isn't ready yet.");
    await expect(service.setCompleted('x', true)).rejects.toBeInstanceOf(ServiceNotReadyError);
    await expect(service.update('x', {})).rejects.toBeInstanceOf(ServiceNotReadyError);
    await expect(service.remove('x')).rejects.toBeInstanceOf(ServiceNotReadyError);
  });
});
