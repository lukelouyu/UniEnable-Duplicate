// Runs before every Jest test file.
import { beforeEach, jest } from '@jest/globals';

// 1. No real network in tests. Any test that reaches the global fetch or XMLHttpRequest fails
//    straight away; tests pass a fake fetch to createApiClient instead.
const NETWORK_BLOCKED = 'Unexpected network access in a test. Pass a fake fetch to createApiClient instead.';

/** A fetch that always fails, so a forgotten fake can never reach a real server. */
async function blockedFetch(): Promise<never> {
  throw new Error(NETWORK_BLOCKED);
}

/** An XMLHttpRequest that can't be created, for the same reason. */
class BlockedXMLHttpRequest {
  constructor() {
    throw new Error(NETWORK_BLOCKED);
  }
}

beforeEach(() => {
  Object.defineProperty(globalThis, 'fetch', { value: jest.fn(blockedFetch), writable: true, configurable: true });
  Object.defineProperty(globalThis, 'XMLHttpRequest', { value: BlockedXMLHttpRequest, writable: true, configurable: true });
});

// 2. Native modules don't exist in Jest: use the library's own in-memory AsyncStorage mock.
jest.mock('@react-native-async-storage/async-storage', () => jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));

// 3. Safe areas: the library's own mock gives fixed insets, so SafeAreaProvider renders at once.
//    (That mock file puts everything under `default`.)
jest.mock('react-native-safe-area-context', () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default);

// The native date/time picker has no native side in Jest: tests answer it through tests/mocks/datetimepicker.
jest.mock('@react-native-community/datetimepicker', () => ({
  __esModule: true,
  default: jest.requireActual<{ MockPicker: object }>('./tests/mocks/datetimepicker').MockPicker,
}));
