// Track A: the refresh token wrapper over expo-secure-store.
import { describe, expect, it, jest } from '@jest/globals';
import { createTokenStorage, type SecureStoreLike } from '../../src/auth/tokenStorage';

function fakeStore(): SecureStoreLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItemAsync: jest.fn(async (k: string) => data.get(k) ?? null),
    setItemAsync: jest.fn(async (k: string, v: string) => { data.set(k, v); }),
    deleteItemAsync: jest.fn(async (k: string) => { data.delete(k); }),
  };
}

describe('tokenStorage', () => {
  it('saves, reads and clears one value', async () => {
    const store = fakeStore();
    const storage = createTokenStorage(store);
    await expect(storage.read()).resolves.toBeNull();
    await storage.save('refresh-1');
    await expect(storage.read()).resolves.toBe('refresh-1');
    await storage.clear();
    await expect(storage.read()).resolves.toBeNull();
    expect(store.data.size).toBe(0);
  });

  it('clear never rejects', async () => {
    const store = fakeStore();
    store.deleteItemAsync = jest.fn(async () => { throw new Error('keychain'); });
    await expect(createTokenStorage(store).clear()).resolves.toBeUndefined();
  });
});
