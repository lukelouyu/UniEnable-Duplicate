// Jest runs the tests in apps/mobile/tests (npm run test:jest).
// The planner tests in src/*.test.ts run with Node's own runner instead (npm run test:plan),
// so the two never pick up each other's files.
/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  roots: ['<rootDir>/tests'],
  testMatch: ['<rootDir>/tests/**/*.test.ts', '<rootDir>/tests/**/*.test.tsx'],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  // The app imports Phosphor icons one file at a time (see TabBar.tsx). Those files are raw .tsx,
  // which Jest doesn't compile inside node_modules, so tests use the package's compiled copy instead.
  moduleNameMapper: {
    '^phosphor-react-native/src/icons/(.*)$': '<rootDir>/../../node_modules/phosphor-react-native/lib/commonjs/icons/$1',
  },
  // The first test in a file also pays for compiling React Native and its imports. On a cold
  // cache (every CI run, after `npm ci`) with many files compiling at once, that took up to 23 s
  // on a 22-core PC (finding M13-L3); warm, every test takes under 1 s. 60 s leaves room for
  // that while a test that really hangs still fails.
  testTimeout: 60000,
  clearMocks: true,
  restoreMocks: true,
  collectCoverageFrom: [
    'src/api.ts',
    'src/apiConfig.ts',
    'src/apiErrors.ts',
    'src/apiValidation.ts',
    'src/services/**/*.{ts,tsx}',
  ],
  coverageReporters: ['text', 'text-summary'],
};
