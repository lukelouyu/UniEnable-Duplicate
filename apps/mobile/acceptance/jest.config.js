// Acceptance checks against a PRIVATE local Django (npm run test:acceptance).
// Kept apart from `npm test`, which must never touch a network. Start the server first:
// see private-api/launch_private_api.py and docs/qa/2026-12-16/11-manual-testing-checklist.md.
/** @type {import('jest').Config} */
module.exports = {
  rootDir: '..',
  // No jest-expo preset: its setup replaces the global fetch with a stub, so no request would
  // reach the server. Plain Node gives the real fetch; babel-preset-expo compiles the TypeScript.
  testEnvironment: 'node',
  transform: { '\\.[jt]sx?$': ['babel-jest', { presets: ['babel-preset-expo'] }] },
  transformIgnorePatterns: ['/node_modules/(?!(@react-native|react-native|expo|@expo)/)'],
  roots: ['<rootDir>/acceptance'],
  testMatch: ['<rootDir>/acceptance/**/*.test.ts'],
  setupFilesAfterEnv: ['<rootDir>/acceptance/setup.ts'],
  // One server, one clock file: run the files one after another.
  maxWorkers: 1,
  testTimeout: 30000,
};
