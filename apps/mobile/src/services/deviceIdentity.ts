// The device ID service: makes this phone's random ID once, saves it, and gives back the
// same one every time. It FAILS CLOSED: if storage fails or holds a bad value, it rejects
// instead of quietly making a new ID (which would hide the student's tasks, or send them
// under no scope at all).
//
// M0: built and tested here, but NOT used by the app yet. The app still uses deviceId.ts
// (Luke's file). Switching the app over, with a real storage adapter for phone and web, is M6.
import type { DeviceIdentityService } from './contracts';

/** Where the ID is kept. The same key as deviceId.ts, so existing phones keep their ID after M6. */
export const DEVICE_ID_STORAGE_KEY = 'unienabler.deviceId';

/** The format the API accepts: 8–64 letters, digits or dashes. */
export const DEVICE_ID_PATTERN = /^[A-Za-z0-9-]{8,64}$/;

/** A small key-value store. AsyncStorage fits this; tests use an in-memory one. */
export interface KeyValueStorage {
  /** @returns The saved value, or null when nothing is saved under key. */
  getItem(key: string): Promise<string | null>;
  /** Saves value under key. */
  setItem(key: string, value: string): Promise<void>;
}

/** Why there is no device ID. */
export type DeviceIdentityFailure =
  | 'storage-unavailable'   // reading or saving failed
  | 'corrupt'               // storage holds a value that isn't a valid ID
  | 'generator-unavailable' // no secure random number source
  | 'invalid-generated';    // the generator made a value the API wouldn't accept

/** There is no usable device ID. Nothing should be sent to task or plan endpoints. */
export class DeviceIdentityError extends Error {
  /** Why there is no ID. */
  readonly reason: DeviceIdentityFailure;

  /**
   * @param reason - Why there is no ID.
   * @param cause - The lower-level error, if any.
   */
  constructor(reason: DeviceIdentityFailure, cause?: unknown) {
    super(`Device ID unavailable (${reason}).`);
    this.name = 'DeviceIdentityError';
    this.reason = reason;
    if (cause !== undefined) {
      Object.defineProperty(this, 'cause', { value: cause, enumerable: false });
    }
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/**
 * @param value - Anything.
 * @returns True if value is a string the API accepts as X-Device-Id.
 */
export function isValidDeviceId(value: unknown): value is string {
  return typeof value === 'string' && DEVICE_ID_PATTERN.test(value);
}

/** A secure random byte source, e.g. expo-crypto's getRandomBytes. */
export type SecureRandomBytes = (count: number) => Uint8Array;

/**
 * @param fallback - The byte source to use.
 * @returns 16 secure random bytes.
 * @throws DeviceIdentityError('generator-unavailable') if the source fails or gives the wrong length.
 */
function fallbackBytes(fallback: SecureRandomBytes): Uint8Array {
  let bytes: Uint8Array;
  try {
    bytes = fallback(16);
  } catch (cause) {
    throw new DeviceIdentityError('generator-unavailable', cause);
  }
  if (!(bytes instanceof Uint8Array) || bytes.length !== 16) throw new DeviceIdentityError('generator-unavailable');
  return bytes;
}

/**
 * Makes a random UUID with the platform's secure random source (Web Crypto), or, where there is
 * none (Expo Go's Hermes, DEF-001), with the secure byte source given. Never falls back to Math.random.
 * @param fallback - Secure bytes to use when Web Crypto is missing.
 * @returns A UUID such as `3f2b...-...`.
 * @throws DeviceIdentityError('generator-unavailable') if there is no secure random source.
 */
export function generateRandomDeviceId(fallback?: SecureRandomBytes): string {
  const { crypto } = globalThis;
  if (crypto && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  let bytes: Uint8Array | null = null;
  if (crypto && typeof crypto.getRandomValues === 'function') {
    bytes = crypto.getRandomValues(new Uint8Array(16));
  } else if (fallback) {
    bytes = fallbackBytes(fallback);
  }
  if (bytes) {
    bytes[6] = (bytes[6] & 0x0f) | 0x40; // eslint-disable-line no-bitwise -- UUID version 4
    bytes[8] = (bytes[8] & 0x3f) | 0x80; // eslint-disable-line no-bitwise -- UUID variant
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }
  throw new DeviceIdentityError('generator-unavailable');
}

/** The parts a device identity service is made from. */
export interface DeviceIdentityOptions {
  /** Where the ID is saved. */
  storage: KeyValueStorage;
  /** Makes a new ID. Default: generateRandomDeviceId. Tests pass a fixed one. */
  generateId?: () => string;
  /** Storage key. Default: DEVICE_ID_STORAGE_KEY. */
  storageKey?: string;
}

/**
 * Makes a device identity service.
 *
 * - First call with nothing saved: makes an ID, saves it, gives it back.
 * - Later calls: give back the same ID without reading storage again.
 * - Calls at the same time share one load, so only one ID is ever made.
 * - Failure: rejects with DeviceIdentityError and remembers nothing, so a later call tries
 *   storage again. A saved value is never replaced automatically.
 * @param options - Storage, and optionally the ID generator and key.
 * @returns The service.
 */
export function createDeviceIdentityService(options: DeviceIdentityOptions): DeviceIdentityService {
  const { storage } = options;
  const generateId = options.generateId ?? generateRandomDeviceId;
  const key = options.storageKey ?? DEVICE_ID_STORAGE_KEY;
  let pending: Promise<string> | null = null;

  async function loadOrCreate(): Promise<string> {
    let saved: string | null;
    try {
      saved = await storage.getItem(key);
    } catch (cause) {
      throw new DeviceIdentityError('storage-unavailable', cause);
    }
    if (saved !== null) {
      if (!isValidDeviceId(saved)) {
        throw new DeviceIdentityError('corrupt');
      }
      return saved;
    }

    let id: string;
    try {
      id = generateId();
    } catch (cause) {
      throw cause instanceof DeviceIdentityError ? cause : new DeviceIdentityError('generator-unavailable', cause);
    }
    if (!isValidDeviceId(id)) {
      throw new DeviceIdentityError('invalid-generated');
    }
    try {
      await storage.setItem(key, id);
    } catch (cause) {
      // Not saved means the next launch would make a different ID: don't use this one.
      throw new DeviceIdentityError('storage-unavailable', cause);
    }
    return id;
  }

  return {
    getDeviceId() {
      if (!pending) {
        pending = loadOrCreate().catch((error: unknown) => {
          pending = null;
          throw error;
        });
      }
      return pending;
    },
  };
}
