// M1b-FR01–FR08, NFR02, NFR04: the Today screen with fake activity services.
import {
  describe, expect, it, jest,
} from '@jest/globals';
import {
  act, fireEvent, render, screen,
} from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';
import { C, S, SIZE } from '../../src/theme';
import { API_MESSAGES, ApiError, ApiIdentityError } from '../../src/apiErrors';
import { TodayScreen } from '../../src/screens/TodayScreen';
import type { ActivityService } from '../../src/services/contracts';
import { ServiceProvider } from '../../src/services/ServiceContext';
import { createMockActivityService, demoActivities } from '../../src/services/mockActivityService';
import type { Activity, ActivityQuery } from '../../src/types';
import { fixedTask, flexibleTask, TODAY } from '../fixtures/taskBuilder';
import { createFakeServices } from '../mocks/fakeServices';

/**
 * Renders Today with the given activity service.
 * @param activities - The service.
 * @param onOpenTask - Optional press handler.
 */
async function renderToday(activities: ActivityService, onOpenTask?: (t: Activity) => void) {
  await render(
    <ServiceProvider services={createFakeServices({ activities })}>
      <TodayScreen today={TODAY} onOpenTask={onOpenTask} />
    </ServiceProvider>,
  );
}

const withTasks = (tasks: Activity[]) => createMockActivityService(tasks);
const cardNames = () => screen.queryAllByText(/^\d\.\s+/).map((t) => t.props.children as string);

/** A service whose list() calls can be answered by hand, in any order. */
function manualService() {
  const calls: { query: ActivityQuery; resolve: (a: Activity[]) => void; reject: (e: Error) => void }[] = [];
  const service = {
    ...createMockActivityService([]),
    list: jest.fn((query: ActivityQuery = {}) => new Promise<Activity[]>((resolve, reject) => {
      calls.push({ query, resolve, reject });
    })),
  };
  return { service, calls };
}

describe('TodayScreen', () => {
  it('B7 "+ Add activity" is a round light-blue + as tall as the title, with a 48 touch area, spoken as "Add activity"', async () => {
    const onAdd = jest.fn();
    await render(
      <ServiceProvider services={createFakeServices({ activities: withTasks([]) })}>
        <TodayScreen today={TODAY} onAdd={onAdd} />
      </ServiceProvider>,
    );
    expect(screen.queryByText('+ Add activity')).toBeNull();
    const add = screen.getByRole('button', { name: 'Add activity' });
    const style = StyleSheet.flatten(add.props.style);
    // Drawn as tall as the title (owner, 17 Dec); an invisible margin keeps the touch area 48 × 48.
    expect(style.width).toBe(S.h1.lineHeight);
    expect(style.height).toBe(style.width);
    expect(style.borderRadius).toBe(style.width / 2);
    const slop = add.props.hitSlop;
    expect(style.height + slop.top + slop.bottom).toBeGreaterThanOrEqual(SIZE.tapMin);
    expect(style.width + slop.left + slop.right).toBeGreaterThanOrEqual(SIZE.tapMin);
    expect(style.backgroundColor).toBe(C.primaryLight);
    expect(screen.getByText('+').props.style).toMatchObject({ color: C.primary });
    const row = screen.getByTestId('today-title-row');
    const inRow = (n: { parent: unknown } | null): boolean => { for (let x = n; x; x = x.parent as typeof n) if (x === row) return true; return false; };
    expect(inRow(add)).toBe(true);
    expect(inRow(screen.getByRole('header', { name: "Today's Plan" }))).toBe(true);
    await fireEvent.press(add);
    expect(onAdd).toHaveBeenCalledTimes(1);
  });

  it('T-TODAY-01 starts on Today: title, ✓ Today chip selected, asks for today only, by priority', async () => {
    const { service, calls } = manualService();
    await renderToday(service);
    expect(screen.getByRole('header', { name: "Today's Plan" })).toBeOnTheScreen();
    expect(screen.getByText('✓ Today')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Today' })).toBeSelected();
    expect(calls[0].query).toEqual({ from: TODAY, to: TODAY, order: 'priority' });
  });

  it.each([
    ['Tomorrow', "Tomorrow's Plan", { from: '2026-12-17', to: '2026-12-17' }],
    ['7 days', 'Next 7 days', { from: TODAY, to: '2026-12-22' }],
  ])('T-TODAY-02 the %s chip: its title, its selection, its exact date range', async (chip, title, range) => {
    const { service, calls } = manualService();
    await renderToday(service);
    await fireEvent.press(screen.getByRole('button', { name: chip }));
    expect(screen.getByRole('header', { name: title })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: chip })).toBeSelected();
    expect(screen.getByRole('button', { name: 'Today' })).not.toBeSelected();
    expect(calls.at(-1)?.query).toEqual({ ...range, order: 'priority' });
  });

  it('T-TODAY-03 demo data: 7 days shows the day on each card; the task 7 days away is not included', async () => {
    await renderToday(createMockActivityService(demoActivities(TODAY)));
    await fireEvent.press(screen.getByRole('button', { name: '7 days' }));
    expect(await screen.findByLabelText(/^1\.\s+Submit essay\. Tomorrow · Priority 250/)).toBeOnTheScreen();
    expect(screen.queryByText('Project meeting')).toBeNull();
    expect(screen.getByLabelText('CS2113 Tutorial. Tue 22 Dec · 10:00 – 11:00 · Set time')).toBeOnTheScreen();
  });

  it('T-TODAY-04 switching back to Today shows today again (no day on cards)', async () => {
    await renderToday(createMockActivityService(demoActivities(TODAY)));
    await fireEvent.press(screen.getByRole('button', { name: 'Tomorrow' }));
    expect(await screen.findByText('1.  Submit essay')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Today' }));
    expect(await screen.findByText('1.  Study session')).toBeOnTheScreen();
    expect(screen.getByLabelText('CS2113 Tutorial. 10:00 – 11:00 · Set time')).toBeOnTheScreen();
  });

  it('T-TODAY-05 Do next: top 3 by priority, numbered, then how many more', async () => {
    await renderToday(withTasks([1, 2, 3, 4, 5].map((n) => flexibleTask({ name: `u${n}`, urgency: n }))));
    expect(await screen.findByText('1.  u5')).toBeOnTheScreen();
    expect(cardNames()).toEqual(['1.  u5', '2.  u4', '3.  u3']);
    expect(screen.getByText('2 more tasks to do.')).toBeOnTheScreen();
  });

  it('T-TODAY-06 a single task: one card, no "more" line, no Schedule or Done headings', async () => {
    await renderToday(withTasks([flexibleTask({ name: 'Only one' })]));
    expect(await screen.findByText('1.  Only one')).toBeOnTheScreen();
    expect(screen.queryByText(/more tasks? to do/)).toBeNull();
    expect(screen.queryByRole('header', { name: 'Schedule' })).toBeNull();
    expect(screen.queryByRole('header', { name: 'Done' })).toBeNull();
  });

  it('T-TODAY-07 Schedule lists fixed events by time; a done one says Done', async () => {
    await renderToday(withTasks([
      fixedTask({ name: 'Lecture', startTime: '14:00', endTime: '15:00' }),
      fixedTask({ name: 'Tutorial', completed: true }),
    ]));
    expect(await screen.findByRole('header', { name: 'Schedule' })).toBeOnTheScreen();
    const labels = screen.getAllByLabelText(/Set time/).map((e) => e.props.accessibilityLabel);
    expect(labels).toEqual(['Tutorial. 10:00 – 11:00 · Set time · Done', 'Lecture. 14:00 – 15:00 · Set time']);
    expect(screen.getByText('No tasks left to do here.')).toBeOnTheScreen();
  });

  it('T-TODAY-08 finished flexible tasks move to Done, with a tick', async () => {
    await renderToday(withTasks([flexibleTask({ name: 'Finished', completed: true }), flexibleTask({ name: 'Open' })]));
    expect(await screen.findByRole('header', { name: 'Done' })).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Finished\. .* · Done$/)).toBeOnTheScreen();
    expect(cardNames()).toEqual(['1.  Open']);
    expect(screen.getByTestId('phosphor-react-native-check-circle-fill', { includeHiddenElements: true })).toBeOnTheScreen();
  });

  it('T-TODAY-09 while loading: a busy indicator, no sections', async () => {
    const { service } = manualService();
    await renderToday(service);
    expect(screen.getByLabelText('Loading tasks')).toBeBusy();
    expect(screen.queryByRole('header', { name: 'Do next' })).toBeNull();
  });

  it.each([
    ['Today', 'Nothing planned for today.'],
    ['Tomorrow', 'Nothing planned for tomorrow.'],
    ['7 days', 'Nothing planned for the next 7 days.'],
  ])('T-TODAY-10 empty %s: its own message, no sections', async (chip, message) => {
    await renderToday(withTasks([]));
    await fireEvent.press(screen.getByRole('button', { name: chip }));
    expect(await screen.findByText(message)).toBeOnTheScreen();
    expect(screen.queryByRole('header', { name: 'Do next' })).toBeNull();
  });

  it('T-TODAY-11 error: an announced message and Try again; retry loads the tasks', async () => {
    const { service, calls } = manualService();
    await renderToday(service);
    await act(async () => calls[0].reject(new Error('offline')));
    expect(screen.getByRole('alert')).toHaveTextContent('Couldn’t load your tasks. Check your connection, then try again.');
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.getByLabelText('Loading tasks')).toBeBusy();
    expect(calls).toHaveLength(2);
    expect(calls[1].query).toEqual(calls[0].query);
    await act(async () => calls[1].resolve([flexibleTask({ name: 'Back again' })]));
    expect(screen.getByText('1.  Back again')).toBeOnTheScreen();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('T-TODAY-12 a slow answer for an old range is ignored (no stale tasks)', async () => {
    const { service, calls } = manualService();
    await renderToday(service);
    await fireEvent.press(screen.getByRole('button', { name: 'Tomorrow' }));
    await act(async () => calls[1].resolve([flexibleTask({ name: 'Tomorrow task' })]));
    await act(async () => calls[0].resolve([flexibleTask({ name: 'Old today task' })]));
    expect(screen.getByText('1.  Tomorrow task')).toBeOnTheScreen();
    expect(screen.queryByText('1.  Old today task')).toBeNull();
    await act(async () => calls[0].reject(new Error('late failure')));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('T-TODAY-13 no network: nothing calls fetch', async () => {
    await renderToday(createMockActivityService(demoActivities(TODAY)));
    await screen.findByText('1.  Study session');
    await fireEvent.press(screen.getByRole('button', { name: '7 days' }));
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it('T-TODAY-14 cards are pressable only with onOpenTask, which gets the pressed task', async () => {
    const onOpenTask = jest.fn<(t: Activity) => void>();
    const task = flexibleTask({ name: 'Press me' });
    await renderToday(withTasks([task]), onOpenTask);
    await fireEvent.press(await screen.findByRole('button', { name: /^1\.\s+Press me\./ }));
    expect(onOpenTask).toHaveBeenCalledWith(task);
  });

  it('T-TODAY-15 without onOpenTask, cards are not buttons (nowhere to go yet)', async () => {
    await renderToday(withTasks([flexibleTask({ name: 'Plain' })]));
    await screen.findByText('1.  Plain');
    expect(screen.queryByRole('button', { name: /Plain/ })).toBeNull();
  });

  it('T-TODAY-M6-01 api.ts errors add their plain words (phone not identified, too many requests)', async () => {
    const { service, calls } = manualService();
    await renderToday(service);
    await act(async () => calls[0].reject(new ApiIdentityError('identity-unavailable', API_MESSAGES.identity)));
    expect(screen.getByRole('alert')).toHaveTextContent(`Couldn’t load your tasks. ${API_MESSAGES.identity}`);
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    await act(async () => calls[1].reject(new ApiError('rate-limited', API_MESSAGES.rateLimited, { status: 429 })));
    expect(screen.getByRole('alert')).toHaveTextContent(`Couldn’t load your tasks. ${API_MESSAGES.rateLimited}`);
  });

  it('T-TODAY-M6-02 Refresh asks again with the same range and shows the new answer', async () => {
    const { service, calls } = manualService();
    await renderToday(service);
    await act(async () => calls[0].resolve([flexibleTask({ name: 'First' })]));
    await fireEvent.press(screen.getByRole('button', { name: 'Refresh' }));
    expect(calls).toHaveLength(2);
    expect(calls[1].query).toEqual(calls[0].query);
    await act(async () => calls[1].resolve([flexibleTask({ name: 'Added on another visit' })]));
    expect(screen.getByText('1.  Added on another visit')).toBeOnTheScreen();
  });
});
