// The student's changes to their phrases, kept in memory for this session like My phrases:
// edited text, deleted phrases, and the day each own phrase was added. Built-in cards come from
// the phrase service; edits and deletes of them change only this phone's view.
import type { Phrase } from '../types';

/** Everything the student changed. */
export interface PhraseChanges {
  /** Phrase id → its edited version. */
  edited: Readonly<Record<string, Phrase>>;
  /** Ids of deleted phrases. */
  removed: readonly string[];
  /** Own phrase id → the day it was added (YYYY-MM-DD). */
  addedOn: Readonly<Record<string, string>>;
}

export const NO_CHANGES: PhraseChanges = { edited: {}, removed: [], addedOn: {} };

/** The phrases as the student sees them: deleted ones left out, edited ones replaced. */
export function applyChanges(list: readonly Phrase[], changes: PhraseChanges): Phrase[] {
  return list.filter((p) => !changes.removed.includes(p.id)).map((p) => changes.edited[p.id] ?? p);
}
