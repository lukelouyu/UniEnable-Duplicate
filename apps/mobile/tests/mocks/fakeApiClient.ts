// A stand-in for the parts of the api.ts client that createAppServices uses. No network.
import type { ApiClient } from '../../src/api';
import type { Activity, Phrase } from '../../src/types';

/**
 * @param data - What phrases() and activities() give back. Defaults: nothing.
 * @returns A fake client.
 */
export function fakeApiClient(data: { phrases?: readonly Phrase[]; activities?: readonly Activity[] } = {}): Pick<ApiClient, 'phrases' | 'activities'> {
  return {
    phrases: async () => ({ items: [...(data.phrases ?? [])] }),
    activities: async () => ({ items: [...(data.activities ?? [])] }),
  };
}
