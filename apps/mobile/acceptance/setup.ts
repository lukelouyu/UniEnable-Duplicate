// Runs before each acceptance file. api.ts imports the app's device identity, which imports
// AsyncStorage; that native module doesn't exist in Node, so use the library's own memory mock.
// The harness never uses the app's stored ID: every test phone gets its own ID.
import { jest } from '@jest/globals';

// Node cannot load Expo's native crypto module. Test phones supply their own IDs.
jest.mock('expo-crypto', () => ({
  getRandomBytes() {
    throw new Error('Acceptance tests must use the test phone ID.');
  },
}));

jest.mock('@react-native-async-storage/async-storage', () => jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));
