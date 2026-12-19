// Track F screens: the focus timer flow and its entry points.
import {
  afterEach, beforeEach, describe, expect, it, jest,
} from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { AccessibilityInfo } from 'react-native';
import { FocusFlow, STALE_MESSAGE } from '../../src/screens/FocusFlow';
import { TaskDetailsScreen } from '../../src/screens/TaskDetailsScreen';
import { ServiceProvider, type Services } from '../../src/services/ServiceContext';
import type { ReminderService } from '../../src/services/notificationScheduler';
import type { Activity, PlanRound } from '../../src/types';
import { createFakeActivityService, createFakeServices } from '../mocks/fakeServices';

const DAY = '2026-12-18';
const T0 = Date.parse(`${DAY}T09:00:00+08:00`);
const MIN = 60_000;
const ROUNDS: PlanRound[] = [
  { id: 'e', name: 'Essay', start: '09:00', minutes: 25, breakMinutes: 5 },
  { id: 'e', name: 'Essay', start: '09:30', minutes: 25, breakMinutes: 5 },
];

let clockNow = T0;
const now = () => clockNow;

beforeEach(() => { jest.useFakeTimers(); clockNow = T0; });
afterEach(() => { jest.useRealTimers(); });

/** Moves the fake clock and the timers on together. */
async function pass(ms: number) {
  clockNow += ms;
  await act(async () => { jest.advanceTimersByTime(1000); });
}

function fakeReminders(): ReminderService {
  return {
    getPermission: jest.fn(async () => 'granted' as const),
    requestPermission: jest.fn(async () => 'granted' as const),
    getPrivacy: () => 'private',
    setPrivacy: jest.fn(async () => 'scheduled' as const),
    refresh: jest.fn(async () => 'scheduled' as const),
    notifyBreakOver: jest.fn(async () => 'scheduled' as const),
    cancelBreakOver: jest.fn(async () => undefined),
  };
}

async function show(overrides: Partial<Services> = {}, props: Partial<React.ComponentProps<typeof FocusFlow>> = {}) {
  const onNewPlan = jest.fn();
  await render(
    <ServiceProvider services={createFakeServices(overrides)}>
      <FocusFlow date={DAY} rounds={ROUNDS} onBack={jest.fn()} onNewPlan={onNewPlan} now={now} {...props} />
    </ServiceProvider>,
  );
  return { onNewPlan };
}

describe('FocusFlow', () => {
  it('T-FOC-40 intro, then each round waits for Start; pause and resume are explicit', async () => {
    await show();
    expect(screen.getByRole('header', { name: 'Focus rounds' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Start round 1' }));
    expect(screen.getByLabelText('25 minutes left')).toBeOnTheScreen();
    await pass(10 * MIN);
    await fireEvent.press(screen.getByRole('button', { name: 'Pause round 1' }));
    expect(screen.getByRole('header', { name: 'Paused' })).toBeOnTheScreen();
    await pass(2 * MIN);
    expect(screen.getByLabelText('15 minutes left')).toBeOnTheScreen(); // stood still
    await fireEvent.press(screen.getByRole('button', { name: 'Resume round 1' }));
    expect(screen.getByLabelText('15 minutes left')).toBeOnTheScreen();
  });

  it('T-FOC-41 a break follows the round; afterwards round 2 waits for the student', async () => {
    await show();
    await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Start round 1' }));
    await pass(25 * MIN);
    expect(screen.getByRole('header', { name: 'Break' })).toBeOnTheScreen();
    expect(screen.getByText('Round 1 done. Take a 5-minute break.')).toBeOnTheScreen();
    await pass(5 * MIN);
    expect(screen.getByText('Your break is over. Start when you’re ready.')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Start round 2' })).toBeOnTheScreen();
    await pass(1 * MIN);
    expect(screen.getByRole('button', { name: 'Start round 2' })).toBeOnTheScreen(); // still waiting
  });

  it('T-FOC-42 a break can be ended early; the last round ends the cycle', async () => {
    await show({}, { rounds: [ROUNDS[0]] });
    await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Start round 1' }));
    await pass(25 * MIN);
    await fireEvent.press(screen.getByRole('button', { name: 'End break now' }));
    expect(screen.getByRole('header', { name: 'Cycle complete' })).toBeOnTheScreen();
  });

  it('T-FOC-43 time left is announced on request', async () => {
    const say = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => undefined);
    await show();
    await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Start round 1' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Say the time left' }));
    expect(say).toHaveBeenCalledWith('25 minutes left');
  });

  it('T-FOC-44 stale-time guard: an old plan asks for a new one instead of running', async () => {
    clockNow = T0 + 40 * MIN; // round 1 (09:00–09:30 with its break) has gone
    const { onNewPlan } = await show();
    await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    expect(screen.getByText(STALE_MESSAGE)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /Start round/ })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Make a new plan' }));
    expect(onNewPlan).toHaveBeenCalled();
  });

  it('T-FOC-45 the break prompt is optional and uses the reminders service', async () => {
    const reminders = fakeReminders();
    await show({ reminders });
    await fireEvent(screen.getByRole('switch', { name: 'Tell me when a break is over' }), 'valueChange', true);
    await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Start round 1' }));
    await pass(25 * MIN);
    expect(reminders.notifyBreakOver).toHaveBeenCalledWith(new Date(T0 + 30 * MIN), 'Essay');
    await fireEvent.press(screen.getByRole('button', { name: 'End break now' }));
    expect(reminders.cancelBreakOver).toHaveBeenCalled();
  });

  it('T-FOC-46 without the switch, no break prompt is set', async () => {
    const reminders = fakeReminders();
    await show({ reminders });
    await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Start round 1' }));
    await pass(25 * MIN);
    expect(reminders.notifyBreakOver).not.toHaveBeenCalled();
  });

  it('T-FOC-48 without the reminders service there is no break-prompt switch', async () => {
    await show();
    expect(screen.queryByRole('switch')).toBeNull();
  });

  it('T-FOC-47 from a task: its rounds come from the day\'s saved plan', async () => {
    jest.useRealTimers();
    const activities = createFakeActivityService([{
      id: 'r', name: 'Reading', date: DAY, startTime: '08:00', endTime: '22:00', demand: 'LOW', importance: null,
      urgency: null, commitment: null, completed: false, priorityScore: null, durationMin: 50, plannedStart: '09:00', plannedEnd: '09:55',
    }]);
    await show({ activities }, { rounds: undefined, taskId: 'r' });
    expect(await screen.findByText('2 rounds planned, first at 09:00')).toBeOnTheScreen();
  });
});

describe('Start focus rounds on a task', () => {
  const planned: Activity = {
    id: 'r', name: 'Reading', date: DAY, startTime: '08:00', endTime: '22:00', demand: 'LOW', importance: null,
    urgency: null, commitment: null, completed: false, priorityScore: null, durationMin: 50, plannedStart: '09:00', plannedEnd: '09:55',
  };

  it('T-FOC-50 shown for a planned task when focus is on; hidden when off', async () => {
    const onFocus = jest.fn();
    await render(<ServiceProvider services={createFakeServices()}>
      <TaskDetailsScreen task={planned} today={DAY} onBack={jest.fn()} onDelete={jest.fn()} onFocus={onFocus} />
    </ServiceProvider>);
    await fireEvent.press(screen.getByRole('button', { name: 'Start focus rounds' }));
    expect(onFocus).toHaveBeenCalled();
    screen.unmount();
    await render(<ServiceProvider services={createFakeServices()}>
      <TaskDetailsScreen task={planned} today={DAY} onBack={jest.fn()} onDelete={jest.fn()} />
    </ServiceProvider>);
    expect(screen.queryByRole('button', { name: 'Start focus rounds' })).toBeNull();
  });
});
