// M0-FR07: the device identity service. State-based tests: storage state (empty / valid /
// corrupt / failing), the generator, and calls at the same time are the inputs.
import {
  describe, expect, it, jest,
} from '@jest/globals';
import {
  createDeviceIdentityService, DEVICE_ID_STORAGE_KEY, DeviceIdentityError, generateRandomDeviceId, isValidDeviceId,
} from '../../src/services/deviceIdentity';
import { createApiClient } from '../../src/api';
import { createFakeFetch, jsonResponse } from '../mocks/fakeFetch';
import { createMemoryStorage } from '../mocks/memoryStorage';

const FIXED_ID = 'test-device-aaaa-0001';
const OTHER_ID = 'test-device-bbbb-0002';

describe('isValidDeviceId (BVA on the API\'s 8–64 rule)', () => {
  it.each([
    ['7 chars', 'abcdefg', false],
    ['8 chars', 'abcdefgh', true],
    ['64 chars', 'a'.repeat(64), true],
    ['65 chars', 'a'.repeat(65), false],
    ['UUID', '3f2b6a4e-1c2d-4e5f-8a9b-0c1d2e3f4a5b', true],
    ['underscore', 'abcd_efgh', false],
    ['number', 12345678, false],
    ['null', null, false],
  ])('T-ID-01 %s → %s', (_name, value, expected) => {
    expect(isValidDeviceId(value)).toBe(expected);
  });
});

describe('createDeviceIdentityService', () => {
  it('T-ID-02 missing ID: makes one, saves it under the shared key, and gives it back', async () => {
    const storage = createMemoryStorage();
    const service = createDeviceIdentityService({ storage, generateId: () => FIXED_ID });
    await expect(service.getDeviceId()).resolves.toBe(FIXED_ID);
    expect(storage.data.get(DEVICE_ID_STORAGE_KEY)).toBe(FIXED_ID);
    expect(DEVICE_ID_STORAGE_KEY).toBe('unienabler.deviceId'); // same key as deviceId.ts
  });

  it('T-ID-03 existing ID: reused, and no new one is made', async () => {
    const storage = createMemoryStorage({ [DEVICE_ID_STORAGE_KEY]: OTHER_ID });
    const generateId = jest.fn(() => FIXED_ID);
    const service = createDeviceIdentityService({ storage, generateId });
    await expect(service.getDeviceId()).resolves.toBe(OTHER_ID);
    expect(generateId).not.toHaveBeenCalled();
    expect(storage.writes).toBe(0);
  });

  it('T-ID-04 stable: later calls give the same ID without reading storage again', async () => {
    const storage = createMemoryStorage();
    const service = createDeviceIdentityService({ storage, generateId: () => FIXED_ID });
    const ids = [await service.getDeviceId(), await service.getDeviceId(), await service.getDeviceId()];
    expect(new Set(ids)).toEqual(new Set([FIXED_ID]));
    expect(storage.reads).toBe(1);
  });

  it('T-ID-05 a new service on the same storage (an app restart) gets the same ID', async () => {
    const storage = createMemoryStorage();
    let n = 0;
    const generateId = () => { n += 1; return `generated-id-000${n}`; };
    const first = await createDeviceIdentityService({ storage, generateId }).getDeviceId();
    const second = await createDeviceIdentityService({ storage, generateId }).getDeviceId();
    expect(second).toBe(first);
  });

  it('T-ID-06 calls at the same time share one load: one ID made, one write', async () => {
    const storage = createMemoryStorage();
    let n = 0;
    const generateId = jest.fn(() => { n += 1; return `generated-id-000${n}`; });
    const service = createDeviceIdentityService({ storage, generateId });
    const ids = await Promise.all([service.getDeviceId(), service.getDeviceId(), service.getDeviceId()]);
    expect(new Set(ids).size).toBe(1);
    expect(generateId).toHaveBeenCalledTimes(1);
    expect(storage.writes).toBe(1);
  });

  it.each([
    ['too short', 'abc'],
    ['bad characters', 'not a valid id!'],
    ['empty string', ''],
  ])('T-ID-07 corrupt stored value (%s): fails closed, never replaced', async (_name, stored) => {
    const storage = createMemoryStorage({ [DEVICE_ID_STORAGE_KEY]: stored });
    const generateId = jest.fn(() => FIXED_ID);
    const service = createDeviceIdentityService({ storage, generateId });
    await expect(service.getDeviceId()).rejects.toMatchObject({ name: 'DeviceIdentityError', reason: 'corrupt' });
    expect(generateId).not.toHaveBeenCalled();
    expect(storage.data.get(DEVICE_ID_STORAGE_KEY)).toBe(stored);
  });

  it('T-ID-08 storage read fails: fails closed, no ID made', async () => {
    const storage = createMemoryStorage();
    storage.failReads = true;
    const generateId = jest.fn(() => FIXED_ID);
    const service = createDeviceIdentityService({ storage, generateId });
    await expect(service.getDeviceId()).rejects.toMatchObject({ reason: 'storage-unavailable' });
    expect(generateId).not.toHaveBeenCalled();
  });

  it('T-ID-09 storage write fails: the unsaved ID is NOT used (it would change next launch)', async () => {
    const storage = createMemoryStorage();
    storage.failWrites = true;
    const service = createDeviceIdentityService({ storage, generateId: () => FIXED_ID });
    await expect(service.getDeviceId()).rejects.toMatchObject({ reason: 'storage-unavailable' });
  });

  it('T-ID-10 after a failure, a later call tries storage again and can succeed', async () => {
    const storage = createMemoryStorage({ [DEVICE_ID_STORAGE_KEY]: OTHER_ID });
    storage.failReads = true;
    const service = createDeviceIdentityService({ storage, generateId: () => FIXED_ID });
    await expect(service.getDeviceId()).rejects.toBeInstanceOf(DeviceIdentityError);
    storage.failReads = false;
    await expect(service.getDeviceId()).resolves.toBe(OTHER_ID); // the SAVED ID, not a new one
  });

  it('T-ID-11 a generator that makes an invalid ID is refused, and nothing is saved', async () => {
    const storage = createMemoryStorage();
    const service = createDeviceIdentityService({ storage, generateId: () => 'short' });
    await expect(service.getDeviceId()).rejects.toMatchObject({ reason: 'invalid-generated' });
    expect(storage.writes).toBe(0);
  });

  it('T-ID-12 a generator that throws gives generator-unavailable', async () => {
    const service = createDeviceIdentityService({ storage: createMemoryStorage(), generateId: () => { throw new Error('no crypto'); } });
    await expect(service.getDeviceId()).rejects.toMatchObject({ reason: 'generator-unavailable' });
  });

  it('T-ID-12b a generator that throws DeviceIdentityError is passed through as the same error, not wrapped', async () => {
    const original = new DeviceIdentityError('generator-unavailable');
    const generateId = () => { throw original; };
    const service = createDeviceIdentityService({ storage: createMemoryStorage(), generateId });
    await expect(service.getDeviceId()).rejects.toBe(original);
  });

  it('T-ID-13 separate test identities stay separate (isolated storages)', async () => {
    const a = createDeviceIdentityService({ storage: createMemoryStorage(), generateId: () => FIXED_ID });
    const b = createDeviceIdentityService({ storage: createMemoryStorage(), generateId: () => OTHER_ID });
    expect(await a.getDeviceId()).not.toBe(await b.getDeviceId());
  });
});

describe('generateRandomDeviceId', () => {
  it('T-ID-20 makes valid, different UUIDs with the secure random source', () => {
    const ids = Array.from({ length: 20 }, generateRandomDeviceId);
    expect(ids.every(isValidDeviceId)).toBe(true);
    expect(new Set(ids).size).toBe(20);
  });

  it('T-ID-21 uses getRandomValues when randomUUID is missing, as a version-4 UUID', () => {
    const original = globalThis.crypto;
    Object.defineProperty(globalThis, 'crypto', {
      value: { getRandomValues: (bytes: Uint8Array) => bytes.fill(0xab) },
      configurable: true,
    });
    try {
      expect(generateRandomDeviceId()).toBe('abababab-abab-4bab-abab-abababababab');
    } finally {
      Object.defineProperty(globalThis, 'crypto', { value: original, configurable: true });
    }
  });

  it('T-ID-22 no secure random source: throws, never falls back to Math.random', () => {
    const original = globalThis.crypto;
    const random = jest.spyOn(Math, 'random');
    Object.defineProperty(globalThis, 'crypto', { value: undefined, configurable: true });
    try {
      expect(() => generateRandomDeviceId()).toThrow(DeviceIdentityError);
      expect(random).not.toHaveBeenCalled();
    } finally {
      Object.defineProperty(globalThis, 'crypto', { value: original, configurable: true });
    }
  });

  it('T-ID-23 DEF-001: no Web Crypto (Expo Go Hermes) but a secure byte source is given: a version-4 UUID from it', () => {
    const original = globalThis.crypto;
    const random = jest.spyOn(Math, 'random');
    Object.defineProperty(globalThis, 'crypto', { value: undefined, configurable: true });
    try {
      const id = generateRandomDeviceId((n) => new Uint8Array(n).fill(0xab));
      expect(id).toBe('abababab-abab-4bab-abab-abababababab');
      expect(isValidDeviceId(id)).toBe(true);
      expect(random).not.toHaveBeenCalled();
    } finally {
      Object.defineProperty(globalThis, 'crypto', { value: original, configurable: true });
    }
  });

  it('T-ID-24 a byte source that fails or gives the wrong length: generator-unavailable, no ID', () => {
    const original = globalThis.crypto;
    Object.defineProperty(globalThis, 'crypto', { value: undefined, configurable: true });
    try {
      expect(() => generateRandomDeviceId(() => { throw new Error('no native module'); }))
        .toThrow(expect.objectContaining({ reason: 'generator-unavailable' }));
      expect(() => generateRandomDeviceId(() => new Uint8Array(4)))
        .toThrow(expect.objectContaining({ reason: 'generator-unavailable' }));
    } finally {
      Object.defineProperty(globalThis, 'crypto', { value: original, configurable: true });
    }
  });
});

describe('identity + api.ts together (the injection seam)', () => {
  it('T-ID-30 a failing identity service means api.ts sends no request at all', async () => {
    const storage = createMemoryStorage({ [DEVICE_ID_STORAGE_KEY]: 'corrupt!' });
    const identity = createDeviceIdentityService({ storage });
    const fake = createFakeFetch();
    const client = createApiClient({ baseUrl: 'http://127.0.0.1:3001', getDeviceId: identity.getDeviceId, fetch: fake.fetch });
    await expect(client.activities()).rejects.toMatchObject({ kind: 'identity-unavailable' });
    expect(fake.calls).toHaveLength(0);
  });

  it('T-ID-31 a working identity service gives the same header on every request', async () => {
    const identity = createDeviceIdentityService({ storage: createMemoryStorage(), generateId: () => FIXED_ID });
    const fake = createFakeFetch(jsonResponse(200, { items: [] }), jsonResponse(200, { items: [] }));
    const client = createApiClient({ baseUrl: 'http://127.0.0.1:3001', getDeviceId: identity.getDeviceId, fetch: fake.fetch });
    await client.activities();
    await client.activities({ order: 'demand' });
    expect(fake.calls.map((c) => c.init.headers['X-Device-Id'])).toEqual([FIXED_ID, FIXED_ID]);
  });
});
