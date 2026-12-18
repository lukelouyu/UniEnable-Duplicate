// M7 "Quick add" (Figma 10 · 10.1 Set a due date): only a name is required. When and
// Must / Should / Nice are chips with a default already picked. "More details" and "Add a fixed
// class" (10.2, 10.3) are not in the MVP. Saves with POST /api/activities through the activity
// service; if saving fails, everything typed stays on the screen.
import React, { useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { changeErrorMessage } from '../changeErrors';
import { BackButton, TextField } from '../components/FormFields';
import { Chip, InlineError, PrimaryButton } from '../components/UI';
import {
  buildNewTask, IMPORTANCE_OPTIONS, taskNameProblem, WHEN_OPTIONS,
} from '../newTask';
import type { Importance, When } from '../quickAdd';
import { useServices } from '../services/ServiceContext';
import { S } from '../theme';
import type { Activity } from '../types';

/** Props of AddTaskScreen. */
export interface AddTaskScreenProps {
  /** Today's date (YYYY-MM-DD). */
  today: string;
  /** Called once with the task as the API saved it. */
  onSaved: (task: Activity) => void;
  onBack: () => void;
  /** Track B: opens the set-time class form. Shown under More options only when given. */
  onAddFixed?: () => void;
  /** Track B: opens the flexible work form. Shown under More options only when given. */
  onAddFlexible?: () => void;
}

/**
 * The Add activity screen.
 * @param props - Today's date and what Save and Back do.
 * @returns The screen.
 */
export function AddTaskScreen({
  today, onSaved, onBack, onAddFixed, onAddFlexible,
}: AddTaskScreenProps): React.JSX.Element {
  const [moreOpen, setMoreOpen] = useState(false);
  const { activities } = useServices();
  const [name, setName] = useState('');
  const [when, setWhen] = useState<When>('today');
  const [importance, setImportance] = useState<Importance>('should');
  const [nameError, setNameError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  /** Stops a second press from sending a second POST before the first one answers. */
  const busy = useRef(false);

  async function save(): Promise<void> {
    if (busy.current) return;
    const problem = taskNameProblem(name);
    setNameError(problem);
    setSaveError(null);
    if (problem) return;
    busy.current = true;
    setSaving(true);
    try {
      const saved = await activities.create(buildNewTask({ name, when, importance }, today));
      onSaved(saved);
    } catch (error) {
      setSaveError(changeErrorMessage('save the activity', error));
      busy.current = false;
      setSaving(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={S.scroll} keyboardShouldPersistTaps="handled">
      <BackButton onPress={onBack} />
      <Text accessibilityRole="header" style={S.h1}>Quick add</Text>

      <TextField
        label="Activity name"
        value={name}
        onChangeText={setName}
        error={nameError}
        autoComplete="off"
        autoCapitalize="sentences"
        editable={!saving}
      />

      <View style={{ gap: 8 }}>
        <Text accessibilityRole="header" style={S.label}>When</Text>
        <View style={S.wrap}>
          {WHEN_OPTIONS.map((o) => (
            <Chip key={o.id} title={o.id === when ? `✓ ${o.label}` : o.label} label={`When: ${o.label}`}
              selected={o.id === when} onPress={() => setWhen(o.id)} disabled={saving} />
          ))}
        </View>
      </View>

      <View style={{ gap: 8 }}>
        <Text accessibilityRole="header" style={S.label}>Importance</Text>
        <View style={S.wrap}>
          {IMPORTANCE_OPTIONS.map((o) => (
            <Chip key={o.id} title={o.id === importance ? `✓ ${o.label}` : o.label} label={`Importance: ${o.label}`}
              selected={o.id === importance} onPress={() => setImportance(o.id)} disabled={saving} />
          ))}
        </View>
      </View>

      {saveError && <InlineError>{saveError}</InlineError>}
      <PrimaryButton title={saving ? 'Saving…' : 'Save activity'} onPress={() => { void save(); }} disabled={saving} />

      {(onAddFixed || onAddFlexible) && (
        <View style={{ gap: 8 }}>
          {/* Progressive disclosure: advanced add types stay behind one control. */}
          <PrimaryButton title={moreOpen ? 'Fewer options' : 'More options'} variant="quiet"
            onPress={() => setMoreOpen((o) => !o)} disabled={saving} />
          {moreOpen && onAddFixed && (
            <PrimaryButton title="Add a set-time class" variant="outline" onPress={onAddFixed} disabled={saving} />
          )}
          {moreOpen && onAddFlexible && (
            <PrimaryButton title="Add flexible work" variant="outline" onPress={onAddFlexible} disabled={saving} />
          )}
        </View>
      )}
    </ScrollView>
  );
}
