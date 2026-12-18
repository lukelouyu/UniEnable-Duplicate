// The Talk tab's screens: the grid and the My phrase form (M2), Show Phrase (M3a/M3b) and
// the Me / Them conversation (M5).
import React, { useState } from 'react';
import { makeMyPhrase, type PhraseGroup } from '../talk/phraseGroups';
import type { Phrase } from '../types';
import { ChatScreen } from './ChatScreen';
import { MyPhraseScreen } from './MyPhraseScreen';
import { ShowPhraseScreen } from './ShowPhraseScreen';
import { TalkScreen } from './TalkScreen';

/** Props of TalkFlow. */
export interface TalkFlowProps {
  /** The student's own phrases (kept by the app so they survive switching tabs). */
  myPhrases: readonly Phrase[];
  /** Adds one of the student's own phrases. */
  onAddMyPhrase: (phrase: Phrase) => void;
  /** Called whenever a phrase is picked (by a card, or by Save and show). */
  onSelect?: (phrase: Phrase) => void;
  /** Opens straight on the chat (Home's Voice conversation), with this note. */
  initialChatNote?: string;
  /** Back from that first chat: return where the student came from (Home). */
  onExit?: () => void;
  /** The student's phrase edits and deletes, applied to the grid. */
  adjust?: (list: readonly Phrase[]) => Phrase[];
}

/**
 * Switches between the Talk grid and the My phrase form.
 * @param props - See TalkFlowProps.
 * @returns The current Talk screen.
 */
export function TalkFlow({
  myPhrases, onAddMyPhrase, onSelect = () => undefined, initialChatNote, onExit, adjust,
}: TalkFlowProps): React.JSX.Element {
  const [view, setView] = useState<'grid' | 'my-phrase' | 'show' | 'chat' | 'home-chat'>(
    initialChatNote === undefined ? 'grid' : 'home-chat',
  );
  const [selected, setSelected] = useState<Phrase | null>(null);

  function select(phrase: Phrase): void {
    setSelected(phrase);
    setView('show');
    onSelect(phrase);
  }

  function save(text: string, group: PhraseGroup): void {
    const phrase = makeMyPhrase(text, group, `my-${myPhrases.length + 1}`);
    onAddMyPhrase(phrase);
    select(phrase);
  }

  if (view === 'chat') return <ChatScreen onBack={() => setView('grid')} />;
  if (view === 'home-chat') return <ChatScreen note={initialChatNote} onBack={onExit ?? (() => setView('grid'))} />;
  if (view === 'show') return <ShowPhraseScreen phrase={selected} onBack={() => setView('grid')} />;
  if (view === 'my-phrase') return <MyPhraseScreen onSave={save} onCancel={() => setView('grid')} />;
  return <TalkScreen myPhrases={myPhrases} adjust={adjust} onShow={select} onAddPhrase={() => setView('my-phrase')} onOpenChat={() => setView('chat')} />;
}
