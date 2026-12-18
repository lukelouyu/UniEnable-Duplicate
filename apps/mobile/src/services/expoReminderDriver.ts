// Track C: the ReminderDriver the app runs with, on expo-notifications. Local notifications only:
// no push token is asked for and nothing is sent anywhere.
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import type { PlannedReminder, ReminderDriver, ReminderPermission } from './notificationScheduler';

const CHANNEL = 'reminders';
let ready: Promise<void> | null = null;

/** Sets up once: show reminders while the app is open too, and the Android channel. */
function setUp(): Promise<void> {
  ready ??= (async () => {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false,
      }),
    });
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL, {
        name: 'Task reminders',
        importance: Notifications.AndroidImportance.HIGH,
      });
    }
  })();
  return ready;
}

/**
 * Android says "denied" even before the app has asked; canAskAgain tells the two apart, so a
 * phone that can still show the prompt counts as not asked yet.
 */
export function toPermission({ status, canAskAgain }: { status: string; canAskAgain: boolean }): ReminderPermission {
  if (status === 'granted') return 'granted';
  return canAskAgain ? 'undetermined' : 'denied';
}

/**
 * Makes the expo-notifications driver.
 * @returns The driver.
 */
export function createExpoReminderDriver(): ReminderDriver {
  return {
    getPermission: async () => toPermission(await Notifications.getPermissionsAsync()),
    requestPermission: async () => {
      await setUp(); // Android 13+ asks only once a channel exists
      // After asking, anything but a yes is a no (Expo Go never shows the prompt and says "denied").
      return (await Notifications.requestPermissionsAsync()).status === 'granted' ? 'granted' : 'denied';
    },
    scheduledIds: async () => (await Notifications.getAllScheduledNotificationsAsync()).map((n) => n.identifier),
    cancel: (id) => Notifications.cancelScheduledNotificationAsync(id),
    schedule: async (reminder: PlannedReminder) => {
      await setUp();
      await Notifications.scheduleNotificationAsync({
        identifier: reminder.id,
        content: { title: reminder.title, body: reminder.body },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: reminder.fireAt, channelId: CHANNEL },
      });
    },
  };
}
