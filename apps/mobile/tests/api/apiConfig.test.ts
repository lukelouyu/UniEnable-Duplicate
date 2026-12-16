// M0-FR04: API base URL handling. Black-box EP over the shapes a configured value can take.
import { describe, expect, it } from '@jest/globals';
import {
  ApiConfigError, DEFAULT_API_URL, normalizeApiBaseUrl, resolveApiBaseUrl,
} from '../../src/apiConfig';

describe('normalizeApiBaseUrl: valid partitions', () => {
  it.each([
    ['T-CFG-01 https origin', 'https://api.example.test', 'https://api.example.test'],
    ['T-CFG-02 local Django with port', 'http://127.0.0.1:3001', 'http://127.0.0.1:3001'],
    ['T-CFG-03 Android emulator host', 'http://10.0.2.2:3001', 'http://10.0.2.2:3001'],
    ['T-CFG-04 one trailing slash removed', 'https://api.example.test/', 'https://api.example.test'],
    ['T-CFG-05 several trailing slashes removed', 'https://api.example.test///', 'https://api.example.test'],
    ['T-CFG-06 surrounding spaces trimmed', '  http://localhost:3001  ', 'http://localhost:3001'],
    ['T-CFG-07 scheme lower-cased', 'HTTPS://api.example.test', 'https://api.example.test'],
    ['T-CFG-08 IPv6 host', 'http://[::1]:3001', 'http://[::1]:3001'],
  ])('%s', (_name, input, expected) => {
    expect(normalizeApiBaseUrl(input)).toBe(expected);
  });
});

describe('normalizeApiBaseUrl: invalid partitions (one fault each)', () => {
  it.each([
    ['T-CFG-10 empty', ''],
    ['T-CFG-11 only spaces', '   '],
    ['T-CFG-12 no scheme', 'api.example.test'],
    ['T-CFG-13 other scheme', 'ftp://api.example.test'],
    ['T-CFG-14 /api suffix', 'https://api.example.test/api'],
    ['T-CFG-15 /api/ suffix', 'https://api.example.test/api/'],
    ['T-CFG-16 other path', 'https://api.example.test/v1'],
    ['T-CFG-17 query', 'https://api.example.test?x=1'],
    ['T-CFG-18 fragment', 'https://api.example.test#top'],
    ['T-CFG-19 credentials', 'https://user:pass@api.example.test'],
    ['T-CFG-20 inner space', 'https://api.example .test'],
    ['T-CFG-21 scheme only', 'https://'],
  ])('%s is rejected with an actionable ApiConfigError', (_name, input) => {
    expect(() => normalizeApiBaseUrl(input)).toThrow(ApiConfigError);
    expect(() => normalizeApiBaseUrl(input)).toThrow(/EXPO_PUBLIC_API_URL/);
  });

  it('T-CFG-22 /api suffix gets its own explanation', () => {
    expect(() => normalizeApiBaseUrl('https://api.example.test/api')).toThrow(/Leave \/api off/);
  });
});

describe('resolveApiBaseUrl', () => {
  it('T-CFG-30 undefined env uses the documented default', () => {
    expect(resolveApiBaseUrl(undefined)).toBe(DEFAULT_API_URL);
  });

  it('T-CFG-31 empty and blank env use the fallback', () => {
    expect(resolveApiBaseUrl('', 'http://127.0.0.1:3001')).toBe('http://127.0.0.1:3001');
    expect(resolveApiBaseUrl('  ', 'http://127.0.0.1:3001')).toBe('http://127.0.0.1:3001');
  });

  it('T-CFG-32 a set env wins over the fallback, normalised', () => {
    expect(resolveApiBaseUrl('http://127.0.0.1:3001/')).toBe('http://127.0.0.1:3001');
  });

  it('T-CFG-33 an invalid env value is an error, not a silent fallback', () => {
    expect(() => resolveApiBaseUrl('https://api.example.test/api')).toThrow(ApiConfigError);
  });
});
