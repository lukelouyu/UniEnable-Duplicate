// The app's device ID from M6 (Luke approved the switch on 16 Dec 2026): DeviceIdentityService
// over AsyncStorage (phone storage; localStorage on the web), with the SAME key deviceId.ts used,
// so a phone keeps its ID and its tasks. It fails closed: if storage fails or holds a bad value,
// task requests are not sent at all (api.ts then shows "This phone could not be identified").
// deviceId.ts is left as it was, but the app no longer uses it.
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { DeviceIdentityService } from './contracts';
import { createDeviceIdentityService, type KeyValueStorage } from './deviceIdentity';

/** AsyncStorage as the identity service's key-value storage. */
export const asyncStorageAdapter: KeyValueStorage = {
  getItem: (key) => AsyncStorage.getItem(key),
  setItem: (key, value) => AsyncStorage.setItem(key, value),
};

/** The one device identity the app uses (one per installation / browser storage). */
export const appDeviceIdentity: DeviceIdentityService = createDeviceIdentityService({ storage: asyncStorageAdapter });
