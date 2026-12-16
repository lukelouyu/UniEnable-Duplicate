// M0-NFR03: automated tests can't reach any server, including the production API.
// The default `api` client uses the global fetch, which jest.setup.ts replaces with one that fails.
import { describe, expect, it } from '@jest/globals';
import { api, ApiUnavailableError } from '../../src/api';

describe('network isolation', () => {
  it('T-NET-01 the global fetch fails fast', async () => {
    await expect(globalThis.fetch('https://example.test')).rejects.toThrow(/Unexpected network access/);
  });

  it('T-NET-02 XMLHttpRequest cannot be created', () => {
    expect(() => new XMLHttpRequest()).toThrow(/Unexpected network access/);
  });

  it('T-NET-03 the app\'s default api client cannot reach the real server from a test', async () => {
    const fetchSpy = globalThis.fetch;
    await expect(api.phrases()).rejects.toBeInstanceOf(ApiUnavailableError);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('T-NET-04 the default client\'s task requests use deviceId.ts (mocked storage), and still never leave the test', async () => {
    await expect(api.activities()).rejects.toMatchObject({ kind: 'network' });
  });
});
