// M4: the remote PhraseService over api.ts, with a fake fetch (no network in tests).
import { describe, expect, it } from '@jest/globals';
import { createApiClient, type FetchLike } from '../../src/api';
import { API_MESSAGES } from '../../src/apiErrors';
import { createRemotePhraseService } from '../../src/services/remotePhraseService';
import { SEED_PHRASES } from '../fixtures/phrases';
import { jsonResponse } from '../mocks/fakeFetch';

const BASE = 'https://api.example.test';

/** A fetch that answers with `status` and `body` (or throws), and records the URLs asked for. */
function fetchWith(answer: { status: number; body: unknown } | Error) {
  const urls: string[] = [];
  const headers: Record<string, string>[] = [];
  const fetchFn: FetchLike = async (url, init) => {
    urls.push(url);
    headers.push({ ...(init.headers as Record<string, string>) });
    if (answer instanceof Error) throw answer;
    return jsonResponse(answer.status, answer.body);
  };
  return { fetchFn, urls, headers };
}

function service(answer: { status: number; body: unknown } | Error) {
  const f = fetchWith(answer);
  const client = createApiClient({ baseUrl: BASE, fetch: f.fetchFn, getDeviceId: async () => 'never-used' });
  return { phrases: createRemotePhraseService(client), ...f };
}

describe('remote phrase service', () => {
  it('T-RPH-01 nine seeded phrases, in order, from GET /api/phrases with no device ID', async () => {
    const { phrases, urls, headers } = service({ status: 200, body: { items: SEED_PHRASES } });
    await expect(phrases.list()).resolves.toEqual(SEED_PHRASES);
    expect(urls).toEqual([`${BASE}/api/phrases`]);
    expect(Object.keys(headers[0]).map((h) => h.toLowerCase())).not.toContain('x-device-id');
  });

  it('T-RPH-02 an empty list is a valid answer', async () => {
    await expect(service({ status: 200, body: { items: [] } }).phrases.list()).resolves.toEqual([]);
  });

  it.each([
    ['no items', { cards: [] }],
    ['a card with no text', { items: [{ id: 'x', group: 'Help', icon: '🙋', label: 'Hi' }] }],
    ['not JSON shape', 'hello'],
  ])('T-RPH-03 malformed answer (%s) is refused, never shown as cards', async (_name, body) => {
    await expect(service({ status: 200, body }).phrases.list()).rejects.toMatchObject({ kind: 'malformed-response' });
  });

  it('T-RPH-04 429 and network failures reject with plain-words api.ts errors', async () => {
    await expect(service({ status: 429, body: { message: API_MESSAGES.rateLimited } }).phrases.list())
      .rejects.toMatchObject({ kind: 'rate-limited' });
    await expect(service(new TypeError('Failed to fetch')).phrases.list())
      .rejects.toMatchObject({ kind: 'network', message: API_MESSAGES.network });
  });
});
