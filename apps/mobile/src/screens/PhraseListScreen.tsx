// The Communicate tab (bottom bar): every phrase card the student has, built-in and their own,
// with a time filter (when it was added), a search box, and Edit / Delete on each. The phrase
// grid and chat are still reached from Home's Communicate card.
import React, { useState } from 'react';
import { ManageList } from '../components/ManageList';
import { PrimaryButton } from '../components/UI';
import { applyChanges, type PhraseChanges } from '../lists/phraseChanges';
import { matchesSearch, PHRASE_FILTERS, phraseInFilter, type PhraseFilter } from '../lists/listFilters';
import { makeMyPhrase, PHRASE_GROUPS, type PhraseGroup } from '../talk/phraseGroups';
import type { Phrase } from '../types';
import { MyPhraseScreen } from './MyPhraseScreen';
import { usePhrases } from './TalkScreen';

/** Props of PhraseListScreen. */
export interface PhraseListScreenProps {
  today: string;
  /** The student's own phrases (this session). */
  myPhrases: readonly Phrase[];
  changes: PhraseChanges;
  onChange: (next: PhraseChanges) => void;
  /** Adds an own phrase (the app records the day it was added). */
  onAddMyPhrase: (phrase: Phrase) => void;
}

const groupOf = (p: Phrase): PhraseGroup => (PHRASE_GROUPS as readonly string[]).includes(p.group) ? p.group as PhraseGroup : 'Talking';

/**
 * The phrase list with its edit and add forms.
 * @param props - See PhraseListScreenProps.
 */
export function PhraseListScreen({ today, myPhrases, changes, onChange, onAddMyPhrase }: PhraseListScreenProps): React.JSX.Element {
  const { load, retry } = usePhrases();
  const [filter, setFilter] = useState<PhraseFilter>('all');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Phrase | 'new' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const all = applyChanges([...myPhrases, ...(load.status === 'ready' ? load.phrases : [])], changes);
  const shown = load.status === 'loading' && myPhrases.length === 0 ? null : all.filter((p) => (
    phraseInFilter(changes.addedOn[p.id], filter, today) && matchesSearch(search, p.text, p.label, p.group)
  ));

  if (editing) {
    const isNew = editing === 'new';
    return (
      <MyPhraseScreen
        title={isNew ? 'My phrase' : 'Edit phrase'}
        saveTitle={isNew ? 'Save phrase' : 'Save changes'}
        initialText={isNew ? '' : editing.text}
        initialGroup={isNew ? 'Talking' : groupOf(editing)}
        onCancel={() => setEditing(null)}
        onSave={(text, group) => {
          if (isNew) {
            const phrase = makeMyPhrase(text, group, `my-${Date.now()}`);
            onAddMyPhrase(phrase);
            setNotice(`Added “${phrase.text}”.`);
          } else {
            const value = text.trim();
            onChange({ ...changes, edited: { ...changes.edited, [editing.id]: { ...editing, group, text: value, label: value } } });
            setNotice('Phrase saved.');
          }
          setEditing(null);
        }}
      />
    );
  }

  return (
    <ManageList
      title="My phrases"
      actions={<PrimaryButton title="+ Add a phrase" variant="quiet" onPress={() => { setNotice(null); setEditing('new'); }} />}
      filters={PHRASE_FILTERS}
      filter={filter}
      onFilter={(f) => { setFilter(f); setNotice(null); }}
      search={search}
      onSearch={setSearch}
      searchLabel="Search phrases"
      items={shown?.map((p) => ({ id: p.id, title: p.text, detail: p.group })) ?? null}
      error={load.status === 'error' ? load.message : null}
      onRetry={retry}
      empty={search.trim() ? 'No phrases match your search.' : 'No phrases added in this time.'}
      onEdit={(id) => { const p = all.find((x) => x.id === id); if (p) { setNotice(null); setEditing(p); } }}
      onDelete={(id) => {
        const p = all.find((x) => x.id === id);
        onChange({ ...changes, removed: [...changes.removed, id] });
        setNotice(p ? `“${p.text}” deleted.` : null);
      }}
      deleteLabel="Delete phrase"
      notice={notice}
    />
  );
}
