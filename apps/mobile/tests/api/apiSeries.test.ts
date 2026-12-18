// Track B: api.ts series endpoints and reading series fields.
import { describe, expect, it } from '@jest/globals';
import { createApiClient } from '../../src/api';
import { readActivity, readSeriesBody } from '../../src/apiValidation';
import { fixedEventWire } from '../fixtures/activities';
import { createFakeFetch, jsonResponse } from '../mocks/fakeFetch';
import type { FakeReply } from '../mocks/fakeFetch';

const session = { ...fixedEventWire, seriesId: '7', occurrenceIndex: 0, seriesOverride: false };
const seriesWire = {
  id: '7', name: 'Lecture', startTime: '14:00', endTime: '16:00', recurrence: 'WEEKLY', firstDate: '2026-12-17',
  lastDate: '2026-12-31', demand: 'MEDIUM', importance: 3, urgency: 3, commitment: 3, source: 'manual',
  sessions: [session], skippedDates: ['2026-12-24'],
};

function setup(replies: FakeReply[]) {
  const fake = createFakeFetch(...replies);
  const client = createApiClient({ baseUrl: 'http://127.0.0.1:3001', getDeviceId: async () => 'test-device-aaaa-0001', fetch: fake.fetch });
  return { client, calls: fake.calls };
}

describe('series endpoints', () => {
  it('createSeries posts to /api/series with X-Device-Id', async () => {
    const { client, calls } = setup([jsonResponse(201, { series: seriesWire })]);
    const made = await client.createSeries({
      name: 'Lecture', startTime: '14:00', endTime: '16:00', demand: 'MEDIUM', firstDate: '2026-12-17', lastDate: '2026-12-31',
    });
    expect(made.sessions[0].seriesId).toBe('7');
    expect(made.skippedDates).toEqual(['2026-12-24']);
    expect(calls[0].url).toBe('http://127.0.0.1:3001/api/series');
    expect(calls[0].init.headers['X-Device-Id']).toBe('test-device-aaaa-0001');
  });

  it('updateSeries puts scope and session in the query', async () => {
    const { client, calls } = setup([jsonResponse(200, { series: seriesWire, changed: 1 })]);
    await client.updateSeries('7', 'future', 'abc', { name: 'X' });
    expect(calls[0].url).toBe('http://127.0.0.1:3001/api/series/7?scope=future&session=abc');
    expect(calls[0].init.method).toBe('PATCH');
  });

  it('whole-series delete sends no session', async () => {
    const { client, calls } = setup([jsonResponse(200, { deleted: true, sessions: 5 })]);
    await expect(client.deleteSeries('7', 'all', 'abc')).resolves.toEqual({ deleted: true });
    expect(calls[0].url).toBe('http://127.0.0.1:3001/api/series/7?scope=all');
  });

  it('a clash is a conflict error with the server message', async () => {
    const { client } = setup([jsonResponse(409, { error: 'This clashes with "Tutorial" on 2026-12-24 09:00–10:00.' })]);
    await expect(client.createSeries({
      name: 'L', startTime: '09:00', endTime: '10:00', demand: 'LOW', firstDate: '2026-12-17', lastDate: '2026-12-31',
    })).rejects.toMatchObject({ kind: 'conflict', message: expect.stringContaining('Tutorial') });
  });
});

describe('reading', () => {
  it('a session keeps its series fields', () => {
    expect(readActivity(session)).toMatchObject({ seriesId: '7', occurrenceIndex: 0, seriesOverride: false });
  });

  it('a one-off task has no series fields', () => {
    expect(readActivity(fixedEventWire)).not.toHaveProperty('seriesId');
  });

  it('bad series fields are rejected', () => {
    expect(readActivity({ ...session, occurrenceIndex: -1 })).toBeNull();
    expect(readSeriesBody({ series: { ...seriesWire, recurrence: 'DAILY' } })).toBeNull();
  });
});
