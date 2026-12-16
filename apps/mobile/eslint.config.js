// ESLint (npm run lint). Three layers:
// 1. Expo's recommended rules (React, hooks, TypeScript, imports) for every file.
// 2. The architecture rule: only src/api.ts may make HTTP requests.
// 3. Airbnb-style rules for code written from M0 on. The official Airbnb packages only support
//    ESLint 8 and typescript-eslint 7, so the closest rules are listed here instead
//    (docs/DEVELOPMENT_PROGRESS.md, "Lint deviations"). Older prototype files (scheduler.ts,
//    Planner.tsx, FocusTimer.tsx, ...) get layers 1 and 2 only, until a milestone changes them.
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

const NEW_CODE = [
  'App.tsx',
  'src/components/TabBar.tsx',
  'src/components/TaskCard.tsx',
  'src/components/AppHeader.tsx',
  'src/components/FormFields.tsx',
  'src/components/PhraseCard.tsx',
  'src/auth/**/*.{ts,tsx}',
  'src/talk/**/*.{ts,tsx}',
  'src/dates.ts',
  'src/activityOrder.ts',
  'src/activityText.ts',
  'src/screens/**/*.{ts,tsx}',
  'src/api.ts',
  'src/apiConfig.ts',
  'src/apiErrors.ts',
  'src/apiValidation.ts',
  'src/types.ts',
  'src/authTypes.ts',
  'src/services/**/*.{ts,tsx}',
  'tests/**/*.{ts,tsx}',
  'jest.setup.ts',
];

const HTTP_ONLY_IN_API = 'Only src/api.ts may make HTTP requests (AGENTS.md). Call a function in api.ts instead.';

module.exports = defineConfig([
  expoConfig,
  { ignores: ['dist/*', '.expo/*', 'web-build/*', 'coverage/*'] },
  {
    // TypeScript already checks that every `ns.member` exists (npm run typecheck). This rule
    // can't follow some `export *` chains and wrongly flags expo-notifications' AndroidImportance,
    // so typescript-eslint recommends turning it off for TS files.
    files: ['**/*.{ts,tsx}'],
    rules: { 'import/namespace': 'off' },
  },
  {
    files: ['src/**/*.{ts,tsx}', 'App.tsx', 'index.ts'],
    ignores: ['src/api.ts'],
    rules: {
      'no-restricted-globals': ['error',
        { name: 'fetch', message: HTTP_ONLY_IN_API },
        { name: 'XMLHttpRequest', message: HTTP_ONLY_IN_API }],
      'no-restricted-properties': ['error',
        { object: 'globalThis', property: 'fetch', message: HTTP_ONLY_IN_API },
        { object: 'window', property: 'fetch', message: HTTP_ONLY_IN_API },
        { object: 'global', property: 'fetch', message: HTTP_ONLY_IN_API }],
      'no-restricted-imports': ['error', { paths: [{ name: 'axios', message: HTTP_ONLY_IN_API }] }],
    },
  },
  {
    files: NEW_CODE,
    rules: {
      semi: ['error', 'always'],
      quotes: ['error', 'single', { avoidEscape: true }],
      'jsx-quotes': ['error', 'prefer-double'],
      'comma-dangle': ['error', 'always-multiline'],
      eqeqeq: ['error', 'always'],
      'no-var': 'error',
      'prefer-const': 'error',
      'object-shorthand': 'error',
      'prefer-template': 'error',
      'no-param-reassign': 'error',
      'no-nested-ternary': 'error',
      'no-console': 'error',
      'no-bitwise': 'error',
      'no-plusplus': 'error',
      'default-param-last': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/ban-ts-comment': 'error',
      'react/self-closing-comp': 'error',
      'react/jsx-no-useless-fragment': 'error',
      'react/no-array-index-key': 'error',
      'react/jsx-pascal-case': 'error',
    },
  },
]);
