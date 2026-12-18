// Track C (Figma 24): the Reminders part of Account. Says whether the phone allows notifications,
// explains how to turn them on if not, and holds the lock-screen privacy switch. Private (no task
// name) is the default; showing names is an explicit opt-in. Renders nothing when remindersEnabled
// is off.
import React, { useEffect, useState } from 'react';
import { Linking, Switch, Text, View } from 'react-native';
import { PrimaryButton } from './UI';
import { useServices } from '../services/ServiceContext';
import type { ReminderPermission } from '../services/notificationScheduler';
import { C, S } from '../theme';

/** The status line for each permission state. */
export const PERMISSION_TEXT: Record<ReminderPermission, string> = {
  granted: 'Reminders are on. Choose one on a task to get a notification before it starts.',
  undetermined: 'Reminders are off until you allow notifications.',
  denied: 'Notifications are off for UniEnable. Your tasks still show in Up next and your list. '
    + 'To get reminders, turn on notifications in your phone’s Settings.',
};

/**
 * The reminder settings.
 * @returns The section, or null when reminders are switched off for this build.
 */
export function ReminderSettings(): React.JSX.Element | null {
  const { reminders } = useServices();
  const [permission, setPermission] = useState<ReminderPermission | null>(null);
  const [detailed, setDetailed] = useState(reminders?.getPrivacy() === 'detailed');

  useEffect(() => {
    let live = true;
    void reminders?.getPermission().then((p) => { if (live) setPermission(p); });
    return () => { live = false; };
  }, [reminders]);

  if (!reminders) return null;

  return (
    <View style={{ gap: 12 }}>
      <Text accessibilityRole="header" style={S.section}>Reminders</Text>
      {permission && <Text style={S.body} accessibilityLiveRegion="polite">{PERMISSION_TEXT[permission]}</Text>}
      {permission === 'undetermined' && (
        <PrimaryButton title="Allow notifications" variant="outline"
          onPress={() => { void reminders.requestPermission().then(setPermission); }} />
      )}
      {permission === 'denied' && (
        <PrimaryButton title="Open phone Settings" variant="outline" onPress={() => { void Linking.openSettings(); }} />
      )}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }}>
        <Text style={[S.body, { flex: 1 }]} nativeID="lockScreenLabel">Show task names on the lock screen</Text>
        <Switch
          accessibilityRole="switch"
          accessibilityLabel="Show task names on the lock screen"
          accessibilityState={{ checked: detailed }}
          value={detailed}
          trackColor={{ true: C.primary }}
          onValueChange={(on) => {
            setDetailed(on);
            void reminders.setPrivacy(on ? 'detailed' : 'private');
          }}
        />
      </View>
      <Text style={S.muted}>
        {detailed
          ? 'Anyone who sees your lock screen can read the task name.'
          : 'Off: the lock screen just says “Time for your task”.'}
      </Text>
    </View>
  );
}
