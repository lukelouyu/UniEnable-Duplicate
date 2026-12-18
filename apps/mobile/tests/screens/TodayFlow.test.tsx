// M7–M10 journeys through the Today tab, with the in-memory fake services (no network).
import {
  describe, expect, it, jest,
} from '@jest/globals';
import {
  act, fireEvent, render, screen,
} from '@testing-library/react-native';
import React from 'react';
import { API_MESSAGES, ApiError, ApiUnavailableError } from '../../src/apiErrors';
import { TodayFlow } from '../../src/screens/TodayFlow';
import type { ActivityService, PlanningService } from '../../src/services/contracts';
import { ServiceProvider } from '../../src/services/ServiceContext';
import { flexibleTask, TODAY } from '../fixtures/taskBuilder';
import { createFakeActivityService, createFakeServices, type FakeActivityService } from '../mocks/fakeServices';

async function renderFlow(activities: ActivityService, planning?: PlanningService) {
  const services = createFakeServices({ activities, ...(planning ? { planning } : {}) });
  return render(<ServiceProvider services={services}><TodayFlow today={TODAY} /></ServiceProvider>);
}

const press = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));

describe('Today flow', () => {
  it('DEF-003 refreshes an open Plan at campus midnight and adds to the new day', async () => {
    jest.useFakeTimers({ now: new Date('2027-01-26T15:59:00Z') });
    try {
      const activities = createFakeActivityService();
      const list = jest.spyOn(activities, 'list');
      const create = jest.spyOn(activities, 'create');
      await render(<ServiceProvider services={createFakeServices({ activities })}><TodayFlow /></ServiceProvider>);
      expect(list).toHaveBeenLastCalledWith({ from: '2027-01-26', to: '2027-01-26', order: 'priority' });
      await act(async () => { jest.advanceTimersByTime(60_000); });
      expect(list).toHaveBeenLastCalledWith({ from: '2027-01-27', to: '2027-01-27', order: 'priority' });
      await press('Add activity');
      await fireEvent.changeText(screen.getByLabelText('Activity name'), 'Read chapter 3');
      await press('Save activity');
      expect(create).toHaveBeenCalledWith(expect.objectContaining({ date: '2027-01-27' }));
    } finally {
      jest.useRealTimers();
    }
  });

  it('T-FLOW-01 M7 Add: name only → saved with the agreed defaults → shown on Today with a notice', async () => {
    const activities = createFakeActivityService();
    const create = jest.spyOn(activities, 'create');
    await renderFlow(activities);
    await press('Add activity');
    await fireEvent.changeText(screen.getByLabelText('Activity name'), '  Read chapter 3  ');
    await press('Save activity');
    expect(create).toHaveBeenCalledWith({
      name: 'Read chapter 3', date: TODAY, startTime: '08:00', endTime: '22:00', demand: 'MEDIUM', durationMin: 30, importance: 3, urgency: 5, commitment: 3,
    });
    expect(await screen.findByText('Added “Read chapter 3” for Today.')).toBeOnTheScreen();
    expect(await screen.findByText('1.  Read chapter 3')).toBeOnTheScreen();
  });

  it('T-FLOW-02 M7 blank name: plain error, nothing sent; a failed save keeps what was typed', async () => {
    const activities = createFakeActivityService();
    const create = jest.spyOn(activities, 'create');
    await renderFlow(activities);
    await press('Add activity');
    await press('Save activity');
    expect(screen.getByText('Type a name for the activity.')).toBeOnTheScreen();
    expect(create).not.toHaveBeenCalled();
    activities.failNext(new ApiUnavailableError('timeout', API_MESSAGES.timeout));
    await fireEvent.changeText(screen.getByLabelText('Activity name'), 'Essay');
    await press('When: Tomorrow');
    await press('Save activity');
    expect(await screen.findByText(/Couldn’t save the activity\. UniEnabler took too long to answer\. Check your connection and try again\. It may still have worked/)).toBeOnTheScreen();
    expect(screen.getByLabelText('Activity name').props.value).toBe('Essay');
    expect(create).toHaveBeenCalledTimes(1);
  });

  it('T-FLOW-03 M8 Mark done → Activity complete → Reopen activity: PATCH as a set each time', async () => {
    const activities = createFakeActivityService([flexibleTask({ id: 'a1', name: 'Study session' })]);
    const setCompleted = jest.spyOn(activities, 'setCompleted');
    await renderFlow(activities);
    await fireEvent.press(await screen.findByRole('button', { name: /^1\.\s+Study session/ }));
    await press('Mark done');
    expect(await screen.findByRole('header', { name: 'Activity complete' })).toBeOnTheScreen();
    await press('Reopen activity');
    expect(await screen.findByRole('header', { name: 'Study session' })).toBeOnTheScreen();
    expect(setCompleted.mock.calls).toEqual([['a1', true], ['a1', false]]);
  });

  it('T-FLOW-04 M9 Delete: Cancel sends nothing; confirm hides it; Undo brings it back with nothing sent', async () => {
    const activities: FakeActivityService = createFakeActivityService([flexibleTask({ id: 'a1', name: 'Study session' })]);
    const remove = jest.spyOn(activities, 'remove');
    await renderFlow(activities);
    await fireEvent.press(await screen.findByRole('button', { name: /^1\.\s+Study session/ }));
    await press('Delete activity');
    await press('Cancel');
    await press('Delete activity');
    const dialogButtons = screen.getAllByRole('button', { name: 'Delete activity' });
    await fireEvent.press(dialogButtons[dialogButtons.length - 1]);
    expect(await screen.findByText('“Study session” deleted')).toBeOnTheScreen();
    expect(screen.queryByText('1.  Study session')).toBeNull();
    await press('Undo');
    expect(await screen.findByText('1.  Study session')).toBeOnTheScreen();
    expect(remove).not.toHaveBeenCalled();
  });

  it('T-FLOW-05 M9 the DELETE is sent on Done, and when the Today tab is left', async () => {
    const activities = createFakeActivityService([flexibleTask({ id: 'a1', name: 'One' }), flexibleTask({ id: 'a2', name: 'Two' })]);
    const remove = jest.spyOn(activities, 'remove');
    const view = await renderFlow(activities);
    for (const name of ['One', 'Two']) {
      await fireEvent.press(await screen.findByRole('button', { name: new RegExp(`\\d\\.\\s+${name}\\.`) }));
      await press('Delete activity');
      const buttons = screen.getAllByRole('button', { name: 'Delete activity' });
      await fireEvent.press(buttons[buttons.length - 1]);
      await screen.findByText(`“${name}” deleted`);
    }
    expect(remove.mock.calls).toEqual([['a1']]); // the first was sent when the second was deleted
    await view.unmount();
    expect(remove.mock.calls).toEqual([['a1'], ['a2']]);
  });

  it('T-FLOW-06 M10 Plan my day: reasons shown; Use this plan → Plan saved; 409 → Make a new plan', async () => {
    const plan = {
      date: TODAY, energyBudget: 15, energy: 3, overBudget: false, sensoryClose: false,
      items: [{ id: 'a1', name: 'Study session', start: '09:00', end: '09:30', reason: 'Priority 54 · Peak hours' }], missed: [], rounds: [],
    };
    const adopt = jest.fn<PlanningService['adopt']>()
      .mockRejectedValueOnce(new ApiError('conflict', 'Your tasks changed since this plan was made. Please make a new plan.', { status: 409 }))
      .mockResolvedValueOnce({ persisted: true, items: [] });
    const planning: PlanningService = { mode: 'remote', generate: async () => plan, adopt };
    await renderFlow(createFakeActivityService([flexibleTask({ id: 'a1', name: 'Study session' })]), planning);
    await press('Plan my day');
    expect(await screen.findByLabelText(/09:00 – 09:30 · Why: Priority 54 · Peak hours/)).toBeOnTheScreen();
    await press('Use this plan');
    expect(await screen.findByText(/Your tasks changed since this plan was made/)).toBeOnTheScreen();
    await press('Make a new plan');
    await fireEvent.press(await screen.findByRole('button', { name: 'Use this plan' }));
    expect(await screen.findByRole('header', { name: 'Plan saved' })).toBeOnTheScreen();
    expect(adopt).toHaveBeenLastCalledWith({ date: TODAY, preferences: { energyBudget: 15 }, items: [{ id: 'a1', start: '09:00', end: '09:30' }] });
  });
});

describe('Today flow opened on Add (My activities "+")', () => {
  async function renderOnAdd(onExit: (message?: string) => void) {
    const activities = createFakeActivityService();
    await render(
      <ServiceProvider services={createFakeServices({ activities })}>
        <TodayFlow today={TODAY} startOnAdd onExit={onExit} />
      </ServiceProvider>,
    );
  }

  it('opens on Add; Back leaves the flow', async () => {
    const onExit = jest.fn();
    await renderOnAdd(onExit);
    expect(screen.getByLabelText('Activity name')).toBeOnTheScreen();
    await press('Back');
    expect(onExit).toHaveBeenCalledWith();
  });

  it('a save leaves the flow and says what was added', async () => {
    const onExit = jest.fn();
    await renderOnAdd(onExit);
    await fireEvent.changeText(screen.getByLabelText('Activity name'), 'Read chapter 3');
    await press('Save activity');
    expect(onExit).toHaveBeenCalledWith('Added “Read chapter 3” for Today.');
  });
});
