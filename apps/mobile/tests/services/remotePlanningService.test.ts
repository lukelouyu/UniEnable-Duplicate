// M10: Plan my day through api.ts. Exact request bodies, unwrapped plan, adoption result, 409.
import { describe, expect, it, jest } from '@jest/globals';
import { createApiClient } from '../../src/api';
import { createRemotePlanningService } from '../../src/services/remotePlanningService';
import { planWire } from '../fixtures/plans';
import { flexibleTask } from '../fixtures/taskBuilder';
import { jsonResponse } from '../mocks/fakeFetch';

type Init = { method: string; body: string; headers: Record<string, string> };

function clientAnswering(status: number, body: unknown) {
  const fetchFn = jest.fn(async (_url: string, _init: Init) => jsonResponse(status, body));
  const client = createApiClient({ baseUrl: 'https://api.example.test', fetch: fetchFn as never, getDeviceId: async () => 'test-device-0001' });
  return { fetchFn, service: createRemotePlanningService(client) };
}

describe('remote planning service', () => {
  it('T-RPLAN-01 generate(): POST /api/plan { date, preferences } with the device ID; the unwrapped plan comes back', async () => {
    const { fetchFn, service } = clientAnswering(200, planWire);
    expect(service.mode).toBe('remote');
    expect(await service.generate({ date: '2026-12-17' })).toEqual(planWire);
    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toBe('https://api.example.test/api/plan');
    expect(JSON.parse(init.body)).toEqual({ date: '2026-12-17', preferences: {} });
    expect(init.headers['X-Device-Id']).toBe('test-device-0001');
  });

  it('T-RPLAN-02 adopt(): sends exactly date, preferences and id/start/end; persisted with the day\'s tasks', async () => {
    const day = [flexibleTask({ id: 'a1', plannedStart: '08:00', plannedEnd: '08:55' })];
    const { fetchFn, service } = clientAnswering(200, { items: day });
    const result = await service.adopt({ date: '2026-12-17', preferences: { energyBudget: 15 }, items: [{ id: 'a1', start: '08:00', end: '08:55' }] });
    expect(result).toEqual({ persisted: true, items: day });
    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toBe('https://api.example.test/api/plan/adopt');
    expect(JSON.parse(init.body)).toEqual({ date: '2026-12-17', preferences: { energyBudget: 15 }, items: [{ id: 'a1', start: '08:00', end: '08:55' }] });
  });

  it('T-RPLAN-03 a 409 is passed on as conflict with the API\'s words, and not retried', async () => {
    const { fetchFn, service } = clientAnswering(409, { error: 'Your tasks changed since this plan was made. Please make a new plan.' });
    await expect(service.adopt({ date: '2026-12-17', items: [] })).rejects.toMatchObject({ kind: 'conflict' });
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });
});
