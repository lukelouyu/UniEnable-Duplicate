// Track C: the "Reminder" row on the task forms: Off, 5, 15 or 30 minutes before.
// Shows only when the reminder service exists (remindersEnabled). Choosing a reminder is the
// moment the phone's permission is asked for, in context. If the student says no, the choice is
// still saved and a plain note says how to turn notifications on; nothing else is blocked.
import React, { useEffect, useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { Chip, PrimaryButton } from './UI';
import { useServices } from '../services/ServiceContext';
import type { ReminderPermission } from '../services/notificationScheduler';
import { S } from '../theme';

/** The choices, in minutes before the start. null = no reminder. */
export const REMINDER_OPTIONS: readonly { minutes: number | null; label: string }[] = [
  { minutes: null, label: 'Off' },
  { minutes: 5, label: '5 min before' },
  { minutes: 15, label: '15 min before' },
  { minutes: 30, label: '30 min before' },
];

/** Shown when notifications are off for the app. */
export const REMINDERS_OFF_NOTE = 'Notifications are off for UniEnable, so this reminder won’t pop up. '
  + 'The task still shows in Up next and your list. To get reminders, turn on notifications in your phone’s Settings.';

/** Props of ReminderField. */
export interface ReminderFieldProps {
  value: number | null;
  onChange: (minutes: number | null) => void;
  disabled?: boolean;
}

/**
 * The reminder choice. Renders nothing when reminders are switched off for this build.
 * @param props - See ReminderFieldProps.
 */
export function ReminderField({ value, onChange, disabled = false }: ReminderFieldProps): React.JSX.Element | null {
  const { reminders } = useServices();
  const [permission, setPermission] = useState<ReminderPermission | null>(null);

  useEffect(() => {
    let live = true;
    if (reminders && value !== null) {
      void reminders.getPermission().then((p) => { if (live) setPermission(p); });
    }
    return () => { live = false; };
  }, [reminders, value]);

  if (!reminders) return null;

  async function choose(minutes: number | null): Promise<void> {
    onChange(minutes);
    if (minutes === null || !reminders) return;
    let p = await reminders.getPermission();
    if (p === 'undetermined') p = await reminders.requestPermission();
    setPermission(p);
  }

  const options = REMINDER_OPTIONS.some((o) => o.minutes === value)
    ? REMINDER_OPTIONS
    : [...REMINDER_OPTIONS, { minutes: value, label: `${value} min before` }];

  return (
    <View style={{ gap: 8 }}>
      <Text accessibilityRole="header" style={S.section}>Reminder</Text>
      <View style={S.wrap}>
        {options.map((o) => {
          const on = o.minutes === value;
          return (
            <Chip key={o.label} title={on ? `✓ ${o.label}` : o.label} label={`Reminder: ${o.label}`}
              selected={on} disabled={disabled} onPress={() => { void choose(o.minutes); }} />
          );
        })}
      </View>
      {value !== null && permission === 'denied' && (
        <View style={{ gap: 8 }} accessibilityLiveRegion="polite">
          <Text style={S.body}>{REMINDERS_OFF_NOTE}</Text>
          <PrimaryButton variant="quiet" title="Open phone Settings" disabled={disabled}
            onPress={() => { void Linking.openSettings(); }} />
        </View>
      )}
    </View>
  );
}
