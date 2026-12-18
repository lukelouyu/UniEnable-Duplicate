// Track B (Figma 12): add flexible work. A time window and how long it takes; Plan my day finds
// the best time inside the window and keeps it clear of set-time classes.
import React, { useRef, useState } from 'react';
import { addMinutes, endTimeProblem, isTime } from '../dateTimeInput';
import { ScrollView, Text, View } from 'react-native';
import { changeErrorMessage } from '../changeErrors';
import { DateField, TimeField } from '../components/DateTimeField';
import { BackButton, TextField } from '../components/FormFields';
import { ReminderField } from '../components/ReminderField';
import { Chip, InlineError, PrimaryButton } from '../components/UI';
import { taskNameProblem, withReminder } from '../newTask';
import {
  buildFlexibleTask, dateProblem, DEFAULT_RATING, LENGTH_OPTIONS, lengthProblem, timesProblem,
} from '../seriesForm';
import { useServices } from '../services/ServiceContext';
import { S } from '../theme';
import type { Activity } from '../types';

/** Props of FlexibleTaskScreen. */
export interface FlexibleTaskScreenProps {
  today: string;
  onSaved: (task: Activity) => void;
  onBack: () => void;
}

const IMPORTANCE = [
  { value: 5, label: 'Must do' },
  { value: DEFAULT_RATING, label: 'Should do' },
  { value: 1, label: 'Nice to do' },
];

/**
 * The flexible work form.
 * @param props - See FlexibleTaskScreenProps.
 */
export function FlexibleTaskScreen({ today, onSaved, onBack }: FlexibleTaskScreenProps): React.JSX.Element {
  const { activities } = useServices();
  const [name, setName] = useState('');
  const [date, setDate] = useState(today);
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('22:00');
  const [minutes, setMinutes] = useState(LENGTH_OPTIONS[1].minutes);
  const [importance, setImportance] = useState(DEFAULT_RATING);
  const [reminder, setReminder] = useState<number | null>(null);
  const [errors, setErrors] = useState<{ name?: string | null; date?: string | null; times?: string | null }>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);

  async function save(): Promise<void> {
    if (busy.current) return;
    const next = {
      name: taskNameProblem(name),
      date: dateProblem(date),
      times: timesProblem(startTime, endTime) ?? lengthProblem({ startTime, endTime, minutes }),
    };
    setErrors(next);
    setSaveError(null);
    if (next.name || next.date || next.times) return;
    busy.current = true;
    setSaving(true);
    try {
      onSaved(await activities.create(withReminder(buildFlexibleTask({
        name, date, startTime, endTime, minutes, importance,
      }), reminder)));
    } catch (e) {
      setSaveError(changeErrorMessage('save the activity', e));
      busy.current = false;
      setSaving(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={S.scroll} keyboardShouldPersistTaps="handled">
      <BackButton onPress={onBack} />
      <Text accessibilityRole="header" style={S.h1}>Add flexible work</Text>
      <Text style={S.muted}>Plan my day picks the best time inside your window.</Text>
      <TextField label="Activity name" value={name} onChangeText={setName} error={errors.name}
        autoComplete="off" autoCapitalize="sentences" editable={!saving} />
      <DateField label="Date" value={date} onChange={setDate} today={today} error={errors.date} disabled={saving} />
      <TimeField label="Earliest start" value={startTime} disabled={saving} onChange={(t) => {
        setStartTime(t);
        setErrors((e) => ({ ...e, times: endTimeProblem(t, endTime) }));
      }} />
      <TimeField label="Finish by" value={endTime} error={errors.times} disabled={saving}
        errorFix={isTime(startTime) && endTimeProblem(startTime, endTime)
          ? { label: `Use ${addMinutes(startTime, 60)}`, onPress: () => { setEndTime(addMinutes(startTime, 60)); setErrors((e) => ({ ...e, times: null })); } }
          : undefined}
        onChange={(t) => {
        setEndTime(t);
        setErrors((e) => ({ ...e, times: endTimeProblem(startTime, t) }));
      }} />

      <View style={{ gap: 8 }}>
        <Text accessibilityRole="header" style={S.section}>How long it takes</Text>
        <View style={S.wrap}>
          {LENGTH_OPTIONS.map((o) => (
            <Chip key={o.minutes} title={o.minutes === minutes ? `✓ ${o.label}` : o.label} label={`How long: ${o.label}`}
              selected={o.minutes === minutes} onPress={() => setMinutes(o.minutes)} disabled={saving} />
          ))}
        </View>
      </View>

      <View style={{ gap: 8 }}>
        <Text accessibilityRole="header" style={S.section}>Importance</Text>
        <View style={S.wrap}>
          {IMPORTANCE.map((o) => (
            <Chip key={o.value} title={o.value === importance ? `✓ ${o.label}` : o.label} label={`Importance: ${o.label}`}
              selected={o.value === importance} onPress={() => setImportance(o.value)} disabled={saving} />
          ))}
        </View>
      </View>

      <ReminderField value={reminder} onChange={setReminder} disabled={saving} />

      {saveError && <InlineError>{saveError}</InlineError>}
      <PrimaryButton title={saving ? 'Saving…' : 'Save activity'} onPress={() => { void save(); }} disabled={saving} />
    </ScrollView>
  );
}
