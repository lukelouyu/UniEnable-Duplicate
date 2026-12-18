// Track C: reading the phone's notification permission.
import { describe, expect, it } from '@jest/globals';
import { toPermission } from '../../src/services/expoReminderDriver';

describe('toPermission', () => {
  it('T-REM-50 Android says "denied" before asking: still askable counts as not asked yet', () => {
    expect(toPermission({ status: 'denied', canAskAgain: true })).toBe('undetermined');
    expect(toPermission({ status: 'undetermined', canAskAgain: true })).toBe('undetermined');
  });

  it('T-REM-51 granted, and denied for good', () => {
    expect(toPermission({ status: 'granted', canAskAgain: true })).toBe('granted');
    expect(toPermission({ status: 'denied', canAskAgain: false })).toBe('denied');
  });
});
