// "My phrase" (M2, Figma 03 phone 2): write a phrase you use often, pick its category, then
// "Save and show". Kept in memory only: never saved on the phone or sent anywhere.
import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { BackButton, TextField } from '../components/FormFields';
import { Chip, PrimaryButton } from '../components/UI';
import { MY_PHRASE_MAX, PHRASE_GROUPS, type PhraseGroup, myPhraseProblem } from '../talk/phraseGroups';
import { S } from '../theme';

/** Props of MyPhraseScreen. */
export interface MyPhraseScreenProps {
  /** Called with the checked text (not yet trimmed) and its category. */
  onSave: (text: string, group: PhraseGroup) => void;
  onCancel: () => void;
  /** Editing: the phrase's current text and group, and the screen's words. */
  initialText?: string;
  initialGroup?: PhraseGroup;
  title?: string;
  saveTitle?: string;
}

/**
 * The My phrase form.
 * @param props - What Save and Cancel do.
 * @returns The screen.
 */
export function MyPhraseScreen({
  onSave, onCancel, initialText = '', initialGroup = 'Talking', title = 'My phrase', saveTitle = 'Save and show',
}: MyPhraseScreenProps): React.JSX.Element {
  const [text, setText] = useState(initialText);
  const [group, setGroup] = useState<PhraseGroup>(initialGroup);
  const [error, setError] = useState<string | null>(null);

  function save(): void {
    const problem = myPhraseProblem(text);
    setError(problem);
    if (!problem) onSave(text, group);
  }

  return (
    <ScrollView contentContainerStyle={S.scroll} keyboardShouldPersistTaps="handled">
      <BackButton onPress={onCancel} />
      <Text accessibilityRole="header" style={S.h1}>{title}</Text>
      <Text style={S.body}>Write a phrase you use often.</Text>
      <TextField
        label="My phrase"
        hint={`For example: Please speak slowly. Up to ${MY_PHRASE_MAX} characters.`}
        value={text}
        onChangeText={setText}
        error={error}
        autoComplete="off"
        autoCapitalize="sentences"
      />
      <View style={{ gap: 8 }}>
        <Text style={S.label} accessibilityRole="header">Group</Text>
        <View style={S.wrap}>
          {PHRASE_GROUPS.map((g) => (
            <Chip key={g} title={g} label={`Group: ${g}`} selected={group === g} onPress={() => setGroup(g)} />
          ))}
        </View>
      </View>
      <PrimaryButton title={saveTitle} onPress={save} />
      <PrimaryButton title="Cancel" variant="outline" onPress={onCancel} />
      <Text style={S.muted}>Your phrases are kept until you close the app.</Text>
    </ScrollView>
  );
}
