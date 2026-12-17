// M6: the app's fail-closed device ID over AsyncStorage, and what api.ts does with it.
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createApiClient } from '../../src/api';
import { API_MESSAGES } from '../../src/apiErrors';
import { appGenerateDeviceId, asyncStorageAdapter } from '../../src/services/appDeviceIdentity';
import { createDeviceIdentityService, DEVICE_ID_STORAGE_KEY } from '../../src/services/deviceIdentity';
import { jsonResponse } from '../mocks/fakeFetch';

describe('app device identity', () => {
  beforeEach(async () => { await AsyncStorage.clear(); });

  it('T-DEV-01 same key as the old deviceId.ts; the ID is saved and survives a restart', async () => {
    expect(DEVICE_ID_STORAGE_KEY).toBe('unienabler.deviceId');
    const first = await createDeviceIdentityService({ storage: asyncStorageAdapter }).getDeviceId();
    expect(await AsyncStorage.getItem('unienabler.deviceId')).toBe(first);
    const afterRestart = await createDeviceIdentityService({ storage: asyncStorageAdapter }).getDeviceId();
    expect(afterRestart).toBe(first);
  });

  it.each(['3f2b8c1e-1d2a-4b5c-8d9e-0f1a2b3c4d5e', '0123456789abcdef0123456789abcdef'])(
    'T-DEV-02 an ID saved by the old deviceId.ts (%s) is kept, so the phone keeps its tasks',
    async (old) => {
      await AsyncStorage.setItem('unienabler.deviceId', old);
      expect(await createDeviceIdentityService({ storage: asyncStorageAdapter }).getDeviceId()).toBe(old);
    },
  );

  it('T-DEV-05 DEF-001: with no Web Crypto (Expo Go), the app still makes a valid ID and saves it', async () => {
    const original = globalThis.crypto;
    Object.defineProperty(globalThis, 'crypto', { value: undefined, configurable: true });
    try {
      const id = await createDeviceIdentityService({ storage: asyncStorageAdapter, generateId: appGenerateDeviceId }).getDeviceId();
      expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
      expect(await AsyncStorage.getItem('unienabler.deviceId')).toBe(id);
    } finally {
      Object.defineProperty(globalThis, 'crypto', { value: original, configurable: true });
    }
  });

  it('T-DEV-03 three calls at once make one ID', async () => {
    const identity = createDeviceIdentityService({ storage: asyncStorageAdapter });
    const ids = await Promise.all([identity.getDeviceId(), identity.getDeviceId(), identity.getDeviceId()]);
    expect(new Set(ids).size).toBe(1);
  });

  it.each([
    ['corrupt saved value', async () => { await AsyncStorage.setItem('unienabler.deviceId', 'bad id!'); }],
    ['storage fails', async () => { jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('private window')); }],
  ])('T-DEV-04 %s: the task request is NOT sent, and the message is plain', async (_name, arrange) => {
    await arrange();
    const identity = createDeviceIdentityService({ storage: asyncStorageAdapter });
    const fetchFn = jest.fn(async () => jsonResponse(200, { items: [] }));
    const client = createApiClient({ baseUrl: 'https://api.example.test', fetch: fetchFn, getDeviceId: () => identity.getDeviceId() });
    await expect(client.activities()).rejects.toMatchObject({ kind: 'identity-unavailable', message: API_MESSAGES.identity });
    expect(fetchFn).not.toHaveBeenCalled();
    const saved = await AsyncStorage.getItem('unienabler.deviceId');
    expect(saved === null || !/^[A-Za-z0-9-]{8,64}$/.test(saved)).toBe(true); // no new ID made silently
  });
});
