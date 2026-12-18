// The Talk tab (M2): the phrase cards in their categories, plus the student's own phrases.
// Phrases come from the PhraseService (local seed until M4). Pressing a card hands the phrase
// to onShow; showing it big is the Show Phrase screen's job (M3a).
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { ApiRequestError } from '../apiErrors';
import { PhraseCard } from '../components/PhraseCard';
import { InlineError, PrimaryButton } from '../components/UI';
import { useServices } from '../services/ServiceContext';
import { groupPhrases } from '../talk/phraseGroups';
import { C, S } from '../theme';
import type { Phrase } from '../types';

/** Props of TalkScreen. */
export interface TalkScreenProps {
  /** The student's own phrases, made this session (shown first, under "My phrases"). */
  myPhrases?: readonly Phrase[];
  /** Called with the pressed phrase. */
  onShow?: (phrase: Phrase) => void;
  /** Opens the My phrase form. */
  onAddPhrase?: () => void;
  /** Opens the Me / Them conversation. */
  onOpenChat?: () => void;
  /** The student's edits and deletes (Communicate tab list), applied to every card shown. */
  adjust?: (list: readonly Phrase[]) => Phrase[];
}

type Load = { status: 'loading' } | { status: 'ready'; phrases: Phrase[] } | { status: 'error'; message: string };

/**
 * Plain words for a failed load. api.ts errors (offline, too slow, too many requests) say what
 * happened; anything else gets a general sentence.
 * @param error - What list() rejected with.
 * @returns The sentence.
 */
function loadErrorMessage(error: unknown): string {
  const base = 'The phrase cards could not be loaded.';
  return error instanceof ApiRequestError ? `${base} ${error.message}` : base;
}

/**
 * Loads the phrases once, and again on retry. An answer that arrives after the screen has
 * gone (or after a newer retry) is ignored.
 * @returns The load state and retry.
 */
export function usePhrases(): { load: Load; retry: () => void } {
  const { phrases } = useServices();
  const [attempt, setAttempt] = useState(0);
  const [answer, setAnswer] = useState<{ attempt: number; load: Load } | null>(null);
  const latest = useRef(attempt);

  useEffect(() => {
    latest.current = attempt;
    let mounted = true;
    phrases.list().then(
      (items) => { if (mounted && latest.current === attempt) setAnswer({ attempt, load: { status: 'ready', phrases: items } }); },
      (error: unknown) => {
        if (mounted && latest.current === attempt) setAnswer({ attempt, load: { status: 'error', message: loadErrorMessage(error) } });
      },
    );
    return () => { mounted = false; };
  }, [phrases, attempt]);

  const load: Load = answer?.attempt === attempt ? answer.load : { status: 'loading' };
  return { load, retry: () => setAttempt((n) => n + 1) };
}

/**
 * The Talk grid.
 * @param props - See TalkScreenProps.
 * @returns The screen.
 */
export function TalkScreen({
  myPhrases: givenMine = [], onShow = () => undefined, onAddPhrase, onOpenChat, adjust = (l) => [...l],
}: TalkScreenProps): React.JSX.Element {
  const { load, retry } = usePhrases();
  const myPhrases = adjust(givenMine);
  const sections: [string, readonly Phrase[]][] = [
    ...(myPhrases.length > 0 ? [['My phrases', myPhrases] as [string, readonly Phrase[]]] : []),
    ...(load.status === 'ready' ? groupPhrases(adjust(load.phrases)) : []),
  ];

  return (
    <ScrollView contentContainerStyle={S.scroll}>
      <View style={[S.row, { justifyContent: 'space-between', flexWrap: 'wrap' }]}>
        <Text accessibilityRole="header" style={S.h1}>Talk</Text>
        {onAddPhrase && <PrimaryButton title="+ My phrase" variant="quiet" onPress={onAddPhrase} />}
      </View>
      {onOpenChat && <PrimaryButton title="Open chat" variant="quiet" onPress={onOpenChat} />}

      {load.status === 'loading' && (
        <View accessibilityLabel="Loading phrases" accessibilityState={{ busy: true }} style={{ padding: 24 }}>
          <ActivityIndicator color={C.primary} size="large" />
        </View>
      )}
      {load.status === 'error' && (
        <View style={{ gap: 12 }}>
          <InlineError>{load.message}</InlineError>
          <PrimaryButton title="Try again" onPress={retry} />
        </View>
      )}
      {load.status === 'ready' && load.phrases.length === 0 && myPhrases.length === 0 && (
        <Text style={S.body}>There are no phrase cards yet. Add your own with My phrase.</Text>
      )}

      {sections.map(([group, list]) => (
        <View key={group} style={{ gap: 12 }}>
          <Text accessibilityRole="header" style={S.h2}>{group}</Text>
          <View style={S.wrap}>
            {list.map((p) => <PhraseCard key={p.id} phrase={p} onPress={onShow} />)}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}
