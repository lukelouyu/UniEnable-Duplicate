// Track D: the NUSMods service, and that it only exists when nusmodsEnabled is on.
import {
  describe, expect, it, jest,
} from '@jest/globals';
import { createAppServices } from '../../src/services/appServices';
import { createRemoteNusmodsService, type NusmodsClient } from '../../src/services/remoteNusmodsService';

/** The flags that are on in this file's tests. */
const mockFlagsOn = new Set<string>();
jest.mock('../../src/featureFlags', () => ({ isEnabled: (flag: string) => mockFlagsOn.has(flag) }));

function fakeClient(): NusmodsClient {
  return {
    nusmodsPreview: jest.fn(async () => { throw new Error('unused'); }),
    nusmodsImport: jest.fn(async () => { throw new Error('unused'); }),
    nusmodsReimport: jest.fn(async () => ({ diff: { added: [], changed: [], removed: [], unchanged: 0 }, applied: false })),
    nusmodsImports: jest.fn(async () => []),
    nusmodsRemove: jest.fn(async () => ({ deleted: true })),
  };
}

describe('remote NUSMods service', () => {
  it('compare never applies; applyReimport does', async () => {
    const client = fakeClient();
    const service = createRemoteNusmodsService(client);
    await service.compare('4', 'link');
    await service.applyReimport('4', 'link');
    expect(client.nusmodsReimport).toHaveBeenNthCalledWith(1, '4', 'link', false);
    expect(client.nusmodsReimport).toHaveBeenNthCalledWith(2, '4', 'link', true);
  });
});

describe('nusmodsEnabled', () => {
  it('off: no NUSMods service, so no import screen or request', () => {
    mockFlagsOn.clear();
    expect(createAppServices({ ...fakeClient() } as never).nusmods).toBeUndefined();
  });

  it('on: the service is there', () => {
    mockFlagsOn.add('nusmodsEnabled');
    expect(createAppServices({ ...fakeClient() } as never).nusmods).toBeDefined();
    mockFlagsOn.clear();
  });
});
