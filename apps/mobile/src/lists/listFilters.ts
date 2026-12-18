// The rules behind the Plan and Communicate tab lists: time filters and search. No UI here,
// so it is tested on its own.
import { addDays } from '../dates';

/** A time filter on the activity list (dates ahead of today). */
export type ActivityFilter = 'today' | 'week' | 'month' | 'all';

export const ACTIVITY_FILTERS: readonly { id: ActivityFilter; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'Next 7 days' },
  { id: 'month', label: 'Next 30 days' },
  { id: 'all', label: 'All' },
];

/** How far back and ahead "All" reaches, in days. */
export const ALL_DAYS = 365;

/** The inclusive dates an activity filter covers. */
export function activityRange(filter: ActivityFilter, today: string): { from: string; to: string } {
  if (filter === 'today') return { from: today, to: today };
  if (filter === 'week') return { from: today, to: addDays(today, 6) };
  if (filter === 'month') return { from: today, to: addDays(today, 29) };
  return { from: addDays(today, -ALL_DAYS), to: addDays(today, ALL_DAYS) };
}

/** A time filter on the phrase list (when the phrase was added). */
export type PhraseFilter = 'today' | 'week' | 'month' | 'all';

export const PHRASE_FILTERS: readonly { id: PhraseFilter; label: string }[] = [
  { id: 'today', label: 'Added today' },
  { id: 'week', label: 'Last 7 days' },
  { id: 'month', label: 'Last 30 days' },
  { id: 'all', label: 'All' },
];

/**
 * True when a phrase added on `addedOn` belongs under the filter. A built-in phrase has no
 * date (undefined) and shows only under All.
 */
export function phraseInFilter(addedOn: string | undefined, filter: PhraseFilter, today: string): boolean {
  if (filter === 'all') return true;
  if (!addedOn) return false;
  const days = filter === 'today' ? 0 : filter === 'week' ? 6 : 29;
  return addedOn >= addDays(today, -days) && addedOn <= today;
}

/** True when every word typed appears in the text, ignoring case and accents. */
export function matchesSearch(search: string, ...texts: string[]): boolean {
  const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const haystack = fold(texts.join(' '));
  return fold(search).split(/\s+/).filter(Boolean).every((word) => haystack.includes(word));
}
