// Phrase categories and "My phrase" rules for Talk (M2).
import type { Phrase } from '../types';

/** The three categories, in the order the backend seeds them. */
export const PHRASE_GROUPS = ['Help', 'Talking', 'Breaks'] as const;
/** A phrase category. */
export type PhraseGroup = (typeof PHRASE_GROUPS)[number];

/** Most characters a "My phrase" may have, so it still fits large on one screen. */
export const MY_PHRASE_MAX = 200;

/**
 * Groups phrases by category, keeping their order. Known categories come first in
 * PHRASE_GROUPS order; any other category the server sends follows, in first-seen order.
 * Empty categories are left out.
 * @param phrases - The phrases, in display order.
 * @returns [category, phrases] pairs.
 */
export function groupPhrases(phrases: readonly Phrase[]): [string, Phrase[]][] {
  const groups = new Map<string, Phrase[]>(PHRASE_GROUPS.map((g) => [g, []]));
  phrases.forEach((p) => {
    const list = groups.get(p.group) ?? [];
    list.push(p);
    groups.set(p.group, list);
  });
  return [...groups].filter(([, list]) => list.length > 0);
}

/**
 * Checks a "My phrase" text. Spaces at the ends don't count.
 * @param text - As typed.
 * @returns A plain-words problem, or null when it is fine.
 */
export function myPhraseProblem(text: string): string | null {
  const value = text.trim();
  if (value === '') return 'Write a phrase first.';
  if (value.length > MY_PHRASE_MAX) return `Use ${MY_PHRASE_MAX} characters or fewer. You have ${value.length}.`;
  return null;
}

/**
 * Makes a phrase from "My phrase". Kept in memory only, never saved or sent.
 * @param text - The checked text (it is trimmed here).
 * @param group - Its category.
 * @param id - A unique id, e.g. 'my-1'.
 * @returns The phrase. Its card shows the whole sentence.
 */
export function makeMyPhrase(text: string, group: PhraseGroup, id: string): Phrase {
  const value = text.trim();
  return { id, group, icon: '💬', label: value, text: value };
}
