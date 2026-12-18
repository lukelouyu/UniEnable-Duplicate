import { describe, expect, it } from '@jest/globals';
import { activityRange, matchesSearch, phraseInFilter } from '../../src/lists/listFilters';
import { applyChanges } from '../../src/lists/phraseChanges';

describe('list filters', () => {
  it('activity ranges start today', () => {
    expect(activityRange('today', '2026-12-18')).toEqual({ from: '2026-12-18', to: '2026-12-18' });
    expect(activityRange('week', '2026-12-18')).toEqual({ from: '2026-12-18', to: '2026-12-24' });
    expect(activityRange('month', '2026-12-18').to).toBe('2027-01-16');
    expect(activityRange('all', '2026-12-18')).toEqual({ from: '2025-12-18', to: '2027-12-18' });
  });

  it('a phrase shows by the day it was added; built-in ones only under All', () => {
    expect(phraseInFilter('2026-12-18', 'today', '2026-12-18')).toBe(true);
    expect(phraseInFilter('2026-12-17', 'today', '2026-12-18')).toBe(false);
    expect(phraseInFilter('2026-12-12', 'week', '2026-12-18')).toBe(true);
    expect(phraseInFilter('2026-12-11', 'week', '2026-12-18')).toBe(false);
    expect(phraseInFilter(undefined, 'month', '2026-12-18')).toBe(false);
    expect(phraseInFilter(undefined, 'all', '2026-12-18')).toBe(true);
  });

  it('search needs every word, ignoring case and accents', () => {
    expect(matchesSearch('', 'Lab')).toBe(true);
    expect(matchesSearch('tut prep', 'Tutorial preparation')).toBe(true);
    expect(matchesSearch('CAFE', 'Café break')).toBe(true);
    expect(matchesSearch('lab exam', 'Lab session')).toBe(false);
  });

  it('applies edits and deletes', () => {
    const a = { id: 'a', group: 'Help', icon: '', label: 'A', text: 'A' };
    const b = { id: 'b', group: 'Help', icon: '', label: 'B', text: 'B' };
    const out = applyChanges([a, b], { edited: { b: { ...b, text: 'B2' } }, removed: ['a'], addedOn: {} });
    expect(out).toEqual([{ ...b, text: 'B2' }]);
  });
});
