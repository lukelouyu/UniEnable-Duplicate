// Track C screens: the Reminder row on the task forms and the Reminders part of Account.
import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { Linking } from 'react-native';
import { PERMISSION_TEXT, ReminderSettings } from '../../src/components/ReminderSettings';
import { REMINDERS_OFF_NOTE } from '../../src/components/ReminderField';
import { FlexibleTaskScreen } from '../../src/screens/FlexibleTaskScreen';
import { TaskDetailsScreen } from '../../src/screens/TaskDetailsScreen';
import { ServiceProvider, type Services } from '../../src/services/ServiceContext';
import type { ReminderPermission, ReminderPrivacy, ReminderService } from '../../src/services/notificationScheduler';
import { createFakeActivityService, createFakeServices } from '../mocks/fakeServices';
import type { Activity } from '../../src/types';

const TODAY = '2026-12-18';

function fakeReminders(start: ReminderPermission, afterAsk: ReminderPermission = 'granted') {
  const state = { permission: start, privacy: 'private' as ReminderPrivacy };
  const service: ReminderService = {
    getPermission: jest.fn(async () => state.permission),
    requestPermission: jest.fn(async () => { state.permission = afterAsk; return afterAsk; }),
    getPrivacy: () => state.privacy,
    setPrivacy: jest.fn(async (p: ReminderPrivacy) => { state.privacy = p; return 'scheduled' as const; }),
    refresh: jest.fn(async () => 'scheduled' as const),
    notifyBreakOver: jest.fn(async () => 'scheduled' as const),
    cancelBreakOver: jest.fn(async () => undefined),
  };
  return { service, state };
}

function show(ui: React.ReactElement, overrides: Partial<Services>) {
  return render(<ServiceProvider services={createFakeServices(overrides)}>{ui}</ServiceProvider>);
}

describe('Reminder row', () => {
  it('T-REM-30 hidden when reminders are off for this build', async () => {
    await show(<FlexibleTaskScreen today={TODAY} onSaved={jest.fn()} onBack={jest.fn()} />, {});
    expect(screen.queryByText('Reminder')).toBeNull();
  });

  it('T-REM-31 Off by default; choosing one asks for permission in context and saves it with the task', async () => {
    const { service } = fakeReminders('undetermined');
    const activities = createFakeActivityService();
    const onSaved = jest.fn();
    await show(<FlexibleTaskScreen today={TODAY} onSaved={onSaved} onBack={jest.fn()} />, { activities, reminders: service });
    expect(screen.getByRole('button', { name: 'Reminder: Off' })).toBeSelected();
    expect(service.requestPermission).not.toHaveBeenCalled();
    await fireEvent.changeText(screen.getByLabelText('Activity name'), 'Essay draft');
    await fireEvent.press(screen.getByRole('button', { name: 'Reminder: 15 min before' }));
    expect(service.requestPermission).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Save activity' }));
    expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ reminderMinutes: 15 }));
  });

  it('T-REM-32 a denied permission shows a plain note and a way to Settings, and saving still works', async () => {
    const { service } = fakeReminders('undetermined', 'denied');
    const onSaved = jest.fn();
    const open = jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);
    await show(<FlexibleTaskScreen today={TODAY} onSaved={onSaved} onBack={jest.fn()} />, { reminders: service });
    await fireEvent.changeText(screen.getByLabelText('Activity name'), 'Essay draft');
    await fireEvent.press(screen.getByRole('button', { name: 'Reminder: 5 min before' }));
    expect(await screen.findByText(REMINDERS_OFF_NOTE)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Open phone Settings' }));
    expect(open).toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Save activity' }));
    expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ reminderMinutes: 5 }));
  });

  it('T-REM-33 on a task\'s details, changing the reminder saves it at once', async () => {
    const { service } = fakeReminders('granted');
    const activities = createFakeActivityService();
    const task: Activity = await activities.create({ name: 'Lab', date: TODAY, startTime: '14:00', endTime: '15:00', demand: 'LOW' });
    await show(<TaskDetailsScreen task={task} today={TODAY} onBack={jest.fn()} onDelete={jest.fn()} />, { activities, reminders: service });
    await fireEvent.press(screen.getByRole('button', { name: 'Reminder: 30 min before' }));
    expect(await screen.findByRole('button', { name: 'Reminder: 30 min before' })).toBeSelected();
    expect((await activities.list())[0].reminderMinutes).toBe(30);
    await fireEvent.press(screen.getByRole('button', { name: 'Reminder: Off' }));
    expect((await activities.list())[0].reminderMinutes).toBeUndefined();
  });
});

describe('Reminder settings (Account)', () => {
  it('T-REM-40 hidden when reminders are off for this build', async () => {
    await show(<ReminderSettings />, {});
    expect(screen.queryByText('Reminders')).toBeNull();
  });

  it('T-REM-41 private by default; the switch opts in to task names', async () => {
    const { service, state } = fakeReminders('granted');
    await show(<ReminderSettings />, { reminders: service });
    expect(await screen.findByText(PERMISSION_TEXT.granted)).toBeOnTheScreen();
    const toggle = screen.getByRole('switch', { name: 'Show task names on the lock screen' });
    expect(toggle).not.toBeChecked();
    expect(screen.queryByText(/lock screen can read/)).toBeNull();
    await fireEvent(toggle, 'valueChange', true);
    expect(state.privacy).toBe('detailed');
    expect(screen.getByText('Anyone who sees your lock screen can read the task name.')).toBeOnTheScreen();
  });

  it('T-REM-42 denied: explains how to turn notifications on', async () => {
    const { service } = fakeReminders('denied');
    await show(<ReminderSettings />, { reminders: service });
    expect(await screen.findByText(PERMISSION_TEXT.denied)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Open phone Settings' })).toBeOnTheScreen();
  });

  it('T-REM-43 not asked yet: Allow notifications asks once', async () => {
    const { service } = fakeReminders('undetermined');
    await show(<ReminderSettings />, { reminders: service });
    await fireEvent.press(await screen.findByRole('button', { name: 'Allow notifications' }));
    expect(service.requestPermission).toHaveBeenCalledTimes(1);
    expect(await screen.findByText(PERMISSION_TEXT.granted)).toBeOnTheScreen();
  });
});
