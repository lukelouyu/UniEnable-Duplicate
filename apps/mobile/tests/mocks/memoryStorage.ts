// An in-memory KeyValueStorage for device identity tests, with switches to make it fail.
// Each call to createMemoryStorage() is separate: no state is shared between tests.
import type { KeyValueStorage } from '../../src/services/deviceIdentity';

/** An in-memory storage with failure switches and call counts. */
export interface MemoryStorage extends KeyValueStorage {
  /** The saved values. Tests may read and change this directly. */
  readonly data: Map<string, string>;
  /** When true, getItem rejects. */
  failReads: boolean;
  /** When true, setItem rejects. */
  failWrites: boolean;
  /** How many times getItem was called. */
  readonly reads: number;
  /** How many times setItem was called. */
  readonly writes: number;
}

/**
 * Makes an empty in-memory storage, or one with initial values.
 * @param initial - Values to start with.
 */
export function createMemoryStorage(initial: Record<string, string> = {}): MemoryStorage {
  const data = new Map(Object.entries(initial));
  let reads = 0;
  let writes = 0;
  const storage = {
    data,
    failReads: false,
    failWrites: false,
    get reads() { return reads; },
    get writes() { return writes; },
    async getItem(key: string) {
      reads += 1;
      if (storage.failReads) throw new Error('Storage read failed (test)');
      return data.get(key) ?? null;
    },
    async setItem(key: string, value: string) {
      writes += 1;
      if (storage.failWrites) throw new Error('Storage write failed (test)');
      data.set(key, value);
    },
  };
  return storage;
}
