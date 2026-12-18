// DateField and TimeField: one shared way to pick a date or a time (docs/v0.2.0_DATETIME_INPUT.md).
// The value is shown as a big button in plain words; a tap opens the phone's own calendar or time
// picker, which TalkBack and VoiceOver already know how to read. Nothing is typed, so there is no
// format to remember and no hyphen or colon to find (recognition over recall).
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import React, { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { addDays } from '../dates';
import {
  dateShort, dateSpoken, dateToIso, dateToTime, isoToDate, timeShort, timeSpoken, timeToDate,
} from '../dateTimeInput';
import { C, F, S } from '../theme';
import { Chip } from './UI';

/** What DateField and TimeField share. */
interface FieldBase {
  /** Visible label, also the start of what a screen reader says. */
  label: string;
  /** A short line under the label. */
  hint?: string;
  /** A plain-words problem, or null. */
  error?: string | null;
  disabled?: boolean;
}

/** Props of DateField. */
export interface DateFieldProps extends FieldBase {
  /** YYYY-MM-DD. Never blank. */
  value: string;
  onChange: (iso: string) => void;
  /** Today (YYYY-MM-DD): turns on the Today / Tomorrow shortcuts and is the earliest date offered. */
  today?: string;
}

/** Props of TimeField. */
export interface TimeFieldProps extends FieldBase {
  /** 24-hour HH:MM. Never blank. */
  value: string;
  onChange: (time: string) => void;
}

function ValueButton({ label, shown, spoken, hint, error, disabled, onPress }: {
  label: string; shown: string; spoken: string; hint?: string; error?: string | null; disabled?: boolean;
  onPress: () => void;
}): React.JSX.Element {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${spoken}`}
      accessibilityHint={[error, hint, 'Double tap to change'].filter(Boolean).join('. ')}
      accessibilityState={{ disabled }}
      aria-invalid={error ? true : undefined}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [S.field, {
        minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        borderColor: error ? C.danger : C.border, borderWidth: error ? 2 : 1,
        opacity: disabled ? 0.55 : pressed ? 0.7 : 1,
      }]}
    >
      <Text style={[S.body, { flexShrink: 1 }]}>{shown}</Text>
      <Text style={{ fontFamily: F.bold, fontSize: 16, color: disabled ? C.muted : C.primary }}>
        {disabled ? 'Locked' : 'Change'}
      </Text>
    </Pressable>
  );
}

function FieldShell({ label, hint, error, children }: FieldBase & { children: React.ReactNode }): React.JSX.Element {
  return (
    <View style={{ gap: 6 }}>
      <Text style={S.label}>{label}</Text>
      {hint && <Text style={S.muted}>{hint}</Text>}
      {children}
      {error && (
        <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[S.body, { color: C.danger }]}>
          {error}
        </Text>
      )}
    </View>
  );
}

/**
 * A date chosen from the phone's calendar, with Today / Tomorrow shortcuts.
 * @param props - See DateFieldProps.
 */
export function DateField({ label, hint, error, disabled, value, onChange, today }: DateFieldProps): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const picked = (event: DateTimePickerEvent, date?: Date) => {
    setOpen(Platform.OS === 'ios');
    if (event.type === 'set' && date) onChange(dateToIso(date));
  };
  const tomorrow = today ? addDays(today, 1) : undefined;
  return (
    <FieldShell label={label} hint={hint} error={error}>
      {today && tomorrow && (
        <View style={S.wrap}>
          <Chip title={value === today ? '✓ Today' : 'Today'} label={`${label}: Today`} selected={value === today}
            onPress={() => onChange(today)} disabled={disabled} />
          <Chip title={value === tomorrow ? '✓ Tomorrow' : 'Tomorrow'} label={`${label}: Tomorrow`}
            selected={value === tomorrow} onPress={() => onChange(tomorrow)} disabled={disabled} />
        </View>
      )}
      <ValueButton label={label} shown={dateShort(value)} spoken={dateSpoken(value)} hint={hint} error={error}
        disabled={disabled} onPress={() => setOpen((o) => !o)} />
      {open && (
        <DateTimePicker testID={`${label} picker`} mode="date" value={isoToDate(value)}
          minimumDate={today ? isoToDate(today) : undefined}
          display={Platform.OS === 'ios' ? 'inline' : 'default'} onChange={picked} />
      )}
    </FieldShell>
  );
}

/**
 * A 24-hour time chosen from the phone's time picker.
 * @param props - See TimeFieldProps.
 */
export function TimeField({ label, hint, error, disabled, value, onChange }: TimeFieldProps): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const picked = (event: DateTimePickerEvent, date?: Date) => {
    setOpen(Platform.OS === 'ios');
    if (event.type === 'set' && date) onChange(dateToTime(date));
  };
  return (
    <FieldShell label={label} hint={hint} error={error}>
      <ValueButton label={label} shown={timeShort(value)} spoken={timeSpoken(value)} hint={hint} error={error}
        disabled={disabled} onPress={() => setOpen((o) => !o)} />
      {open && (
        <DateTimePicker testID={`${label} picker`} mode="time" is24Hour value={timeToDate(value)}
          minuteInterval={5} display={Platform.OS === 'ios' ? 'spinner' : 'default'} onChange={picked} />
      )}
    </FieldShell>
  );
}
