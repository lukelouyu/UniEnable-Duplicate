// M2: categories, the local seed copy and the My phrase rules (EP/BVA).
import { describe, expect, it } from '@jest/globals';
import {
  groupPhrases, makeMyPhrase, MY_PHRASE_MAX, myPhraseProblem, PHRASE_GROUPS,
} from '../../src/talk/phraseGroups';
import { SEED_PHRASES } from '../fixtures/phrases';

describe('Talk phrases', () => {
  it('T-PHR-02 grouped in category order, keeping card order', () => {
    const groups = groupPhrases(SEED_PHRASES);
    expect(groups.map(([g, l]) => [g, l.length])).toEqual([['Help', 2], ['Talking', 5], ['Breaks', 2]]);
    expect(groups[1][1].map((p) => p.id)).toEqual(['hello', 'wait', 'cant-talk', 'type', 'repeat']);
    expect(PHRASE_GROUPS).toEqual(['Help', 'Talking', 'Breaks']);
  });

  it('T-PHR-03 empty categories are left out; an unknown server category is kept, after the known ones', () => {
    const odd = { ...SEED_PHRASES[0], id: 'x', group: 'Campus' };
    expect(groupPhrases([odd, SEED_PHRASES[8]]).map(([g]) => g)).toEqual(['Breaks', 'Campus']);
    expect(groupPhrases([])).toEqual([]);
  });

  it('T-PHR-04 My phrase: blank and spaces-only are refused (EP)', () => {
    expect(myPhraseProblem('')).toBe('Write a phrase first.');
    expect(myPhraseProblem('   \n ')).toBe('Write a phrase first.');
  });

  it('T-PHR-05 My phrase: 1 and 200 ok, 201 refused; end spaces do not count (BVA)', () => {
    expect(MY_PHRASE_MAX).toBe(200);
    expect(myPhraseProblem('a')).toBeNull();
    expect(myPhraseProblem('a'.repeat(200))).toBeNull();
    expect(myPhraseProblem(`  ${'a'.repeat(200)}  `)).toBeNull();
    expect(myPhraseProblem('a'.repeat(201))).toBe('Use 200 characters or fewer. You have 201.');
  });

  it('T-PHR-06 makeMyPhrase trims and shows the whole sentence', () => {
    expect(makeMyPhrase('  Please speak slowly.  ', 'Talking', 'my-1')).toEqual({
      id: 'my-1', group: 'Talking', icon: '💬', label: 'Please speak slowly.', text: 'Please speak slowly.',
    });
  });
});
