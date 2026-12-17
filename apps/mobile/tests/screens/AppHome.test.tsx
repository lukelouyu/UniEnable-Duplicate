// The app with Home as its start screen: HOME-01, 06–08, 10, 13–18, 24. Fake services, synthetic data.
import {
  afterEach, beforeEach, describe, expect, it, jest,
} from '@jest/globals';
import {
  act, fireEvent, render, screen, waitFor,
} from '@testing-library/react-native';
import React from 'react';
import { BackHandler } from 'react-native';
import { createFakeAuthService } from '../mocks/fakeAuthService';
import { createFakeActivityService, createFakeServices } from '../mocks/fakeServices';
import type { Activity } from '../../src/types';
import { fixedEvent } from '../fixtures/activities';

jest.mock('@expo-google-fonts/atkinson-hyperlegible', () => ({
  useFonts: () => [true, null],
  AtkinsonHyperlegible_400Regular: 1,
  AtkinsonHyperlegible_700Bold: 2,
}));

// eslint-disable-next-line import/first
import { AppRoot, decideBack } from '../../App';

const NOW = new Date('2027-01-27T07:30:00+08:00');
const tutorial: Activity = {
  ...fixedEvent, id: 'home-1', name: 'CS2113 Tutorial', date: '2027-01-27', startTime: '10:00', endTime: '11:00',
};

/** The latest hardware-back listener the app registered. */
type BackListener = Parameters<typeof BackHandler.addEventListener>[1];
let backListener: BackListener | null = null;

beforeEach(() => {
  backListener = null;
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, handler) => {
    backListener = handler;
    return { remove: () => { if (backListener === handler) backListener = null; } };
  });
});
afterEach(() => { jest.restoreAllMocks(); });

async function renderApp(options: { tasks?: Activity[]; signedIn?: boolean; activities?: ReturnType<typeof createFakeActivityService> } = {}) {
  const services = createFakeServices({
    activities: options.activities ?? createFakeActivityService(options.tasks ?? [tutorial]),
    auth: createFakeAuthService(options.signedIn ? { startWith: 'session' } : {}),
  });
  await render(<AppRoot services={services} now={NOW} />);
  await waitFor(() => expect(screen.queryByText('Checking what’s next…')).toBeNull());
}

const homeHeading = () => screen.queryByRole('header', { name: 'What do you need to do?' });
const pressBack = async () => {
  let handled: boolean | null | undefined;
  await act(async () => { handled = backListener?.({} as Parameters<BackListener>[0]); });
  return handled;
};

describe('App with Home', () => {
  it('HOME-01/13 a fresh start opens Home with the Home tab selected and no Account header', async () => {
    await renderApp();
    expect(homeHeading()).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: 'Home' })).toBeSelected();
    expect(screen.getByRole('tab', { name: 'Plan' })).not.toBeSelected();
    expect(screen.getByRole('tab', { name: 'Communicate' })).not.toBeSelected();
    expect(screen.queryByRole('button', { name: /^Account/ })).toBeNull();
  });

  it('HOME-06 the Plan tile opens the Today flow on the Plan tab', async () => {
    await renderApp();
    await fireEvent.press(screen.getByRole('button', { name: 'Plan' }));
    expect(await screen.findByRole('header', { name: "Today's Plan" })).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: 'Plan' })).toBeSelected();
  });

  it('HOME-07 the Communicate tile opens the Talk flow on the Communicate tab', async () => {
    await renderApp();
    await fireEvent.press(screen.getByRole('button', { name: 'Communicate' }));
    expect(await screen.findByRole('header', { name: 'Talk' })).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: 'Communicate' })).toBeSelected();
  });

  it('HOME-08 Voice conversation opens the chat with the listening note; its Back returns to Home', async () => {
    await renderApp();
    await fireEvent.press(screen.getByRole('button', { name: 'Voice conversation' }));
    expect(await screen.findByRole('header', { name: 'Conversation' })).toBeOnTheScreen();
    expect(screen.getByText('Listening isn’t available yet. Type, or use Speak on a phrase.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(homeHeading()).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: 'Home' })).toBeSelected();
  });

  it('HOME-08b the chat opened inside Communicate has no note and its Back stays in Communicate', async () => {
    await renderApp();
    await fireEvent.press(screen.getByRole('tab', { name: 'Communicate' }));
    await fireEvent.press(await screen.findByRole('button', { name: /open chat|conversation/i }));
    expect(await screen.findByRole('header', { name: 'Conversation' })).toBeOnTheScreen();
    expect(screen.queryByText(/Listening isn’t available yet/)).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(await screen.findByRole('header', { name: 'Talk' })).toBeOnTheScreen();
  });

  it('HOME-10 Details opens that task’s details; its Back returns to Home; the Plan tab then opens its list', async () => {
    await renderApp();
    await fireEvent.press(await screen.findByRole('button', { name: 'Details, CS2113 Tutorial' }));
    expect(await screen.findByRole('header', { name: 'CS2113 Tutorial' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(homeHeading()).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('tab', { name: 'Plan' }));
    expect(await screen.findByRole('header', { name: "Today's Plan" })).toBeOnTheScreen();
  });

  it('HOME-14/15 every tab opens its screen, and Home brings Home back', async () => {
    await renderApp();
    await fireEvent.press(screen.getByRole('tab', { name: 'Plan' }));
    expect(await screen.findByRole('header', { name: "Today's Plan" })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('tab', { name: 'Communicate' }));
    expect(await screen.findByRole('header', { name: 'Talk' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('tab', { name: 'Home' }));
    expect(homeHeading()).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: 'Home' })).toBeSelected();
  });

  it('HOME-16 a guest can use Home', async () => {
    await renderApp();
    expect(homeHeading()).toBeOnTheScreen();
    expect(await screen.findByText('CS2113 Tutorial')).toBeOnTheScreen();
  });

  it('HOME-17 a signed-in student can use Home', async () => {
    await renderApp({ signedIn: true });
    expect(homeHeading()).toBeOnTheScreen();
    expect(await screen.findByText('CS2113 Tutorial')).toBeOnTheScreen();
  });

  it('HOME-18 Account is reachable from every tab, through the Account tab (G4)', async () => {
    await renderApp();
    for (const tab of ['Home', 'Plan', 'Communicate']) {
      await fireEvent.press(screen.getByRole('tab', { name: tab }));
      await fireEvent.press(await screen.findByRole('tab', { name: /^Account/ }));
      expect(await screen.findByRole('header', { name: 'Account' })).toBeOnTheScreen();
      await fireEvent.press(screen.getByRole('tab', { name: 'Home' }));
    }
  });

  it('HOME-21/22 Navigate and Find facilities open "not available yet"; Back returns to Home', async () => {
    await renderApp();
    for (const feature of ['Navigate', 'Find facilities', 'Audio help']) {
      await fireEvent.press(screen.getByRole('button', { name: feature }));
      expect(await screen.findByRole('header', { name: feature })).toBeOnTheScreen();
      expect(screen.getByText(/isn’t available yet/)).toBeOnTheScreen();
      await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
      expect(homeHeading()).toBeOnTheScreen();
    }
  });
});

describe('Delete from a Home shortcut (review I1)', () => {
  it('HOME-10b a task deleted from Details opened on Home stays gone while and after its DELETE is sent', async () => {
    const activities = createFakeActivityService([tutorial]);
    const realRemove = activities.remove.bind(activities);
    let release: () => void = () => undefined;
    activities.remove = (id) => new Promise<void>((resolve) => { release = resolve; }).then(() => realRemove(id));
    await renderApp({ activities });
    await fireEvent.press(await screen.findByRole('button', { name: 'Details, CS2113 Tutorial' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Delete activity' }));
    const buttons = screen.getAllByRole('button', { name: 'Delete activity' });
    await fireEvent.press(buttons[buttons.length - 1]);
    expect(await screen.findByText('“CS2113 Tutorial” deleted')).toBeOnTheScreen();
    // Leave the shortcut's flow: its waiting DELETE is sent, but the server hasn't answered yet.
    await fireEvent.press(screen.getByRole('tab', { name: 'Plan' }));
    expect(await screen.findByRole('header', { name: "Today's Plan" })).toBeOnTheScreen();
    await waitFor(() => expect(screen.queryByText('Loading your tasks…')).toBeNull());
    expect(screen.queryByText(/CS2113 Tutorial/)).toBeNull();
    await fireEvent.press(screen.getByRole('tab', { name: 'Home' }));
    await waitFor(() => expect(screen.queryByText('Checking what’s next…')).toBeNull());
    expect(screen.queryByText('CS2113 Tutorial')).toBeNull();
    await act(async () => { release(); });
    await waitFor(() => expect(screen.getByText('Nothing else with a set time today.')).toBeOnTheScreen());
  });

  it('HOME-10c staying on the Plan list while that DELETE answers: the task does not come back', async () => {
    const activities = createFakeActivityService([tutorial]);
    const realRemove = activities.remove.bind(activities);
    let release: () => void = () => undefined;
    activities.remove = (id) => new Promise<void>((resolve) => { release = resolve; }).then(() => realRemove(id));
    await renderApp({ activities });
    await fireEvent.press(await screen.findByRole('button', { name: 'Details, CS2113 Tutorial' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Delete activity' }));
    const buttons = screen.getAllByRole('button', { name: 'Delete activity' });
    await fireEvent.press(buttons[buttons.length - 1]);
    await fireEvent.press(screen.getByRole('tab', { name: 'Plan' }));
    expect(await screen.findByRole('header', { name: "Today's Plan" })).toBeOnTheScreen();
    await act(async () => { release(); });
    await waitFor(() => expect(screen.getByText('Nothing planned for today.')).toBeOnTheScreen());
    expect(screen.queryByText(/CS2113 Tutorial/)).toBeNull();
  });
});

describe('Android Back', () => {
  it('HOME-24a decideBack: overlay closes, a shortcut or another tab goes Home, Home exits', () => {
    expect(decideBack({ overlay: true, tab: 'home', shortcut: false })).toBe('close-overlay');
    expect(decideBack({ overlay: false, tab: 'plan', shortcut: false })).toBe('home');
    expect(decideBack({ overlay: false, tab: 'communicate', shortcut: true })).toBe('home');
    expect(decideBack({ overlay: false, tab: 'home', shortcut: false })).toBe('exit');
  });

  it('HOME-24b the hardware Back on Plan returns to Home and is handled; on Home it is left to Android', async () => {
    await renderApp();
    await fireEvent.press(screen.getByRole('tab', { name: 'Plan' }));
    await screen.findByRole('header', { name: "Today's Plan" });
    expect(await pressBack()).toBe(true);
    expect(homeHeading()).toBeOnTheScreen();
    expect(await pressBack()).toBe(false);
  });

  it('HOME-24c the hardware Back on a "not available yet" screen returns to Home', async () => {
    await renderApp();
    await fireEvent.press(screen.getByRole('button', { name: 'Navigate' }));
    await screen.findByRole('header', { name: 'Navigate' });
    expect(await pressBack()).toBe(true);
    expect(homeHeading()).toBeOnTheScreen();
  });
});
