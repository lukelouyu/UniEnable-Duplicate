// Home dashboard (Figma "01 · Home"), checks HOME-02…HOME-05, HOME-08…HOME-12, HOME-19, HOME-21…HOME-23.
// Synthetic data only. "Now" is Wed 27 Jan 2027 07:30, as in docs/REAL_USER_E2E.md.
import {
  afterEach, describe, expect, it, jest,
} from '@jest/globals';
import {
  act, fireEvent, render, screen, waitFor,
} from '@testing-library/react-native';
import React from 'react';
import { Dimensions, StyleSheet } from 'react-native';
import { API_MESSAGES, ApiIdentityError } from '../../src/apiErrors';
import { HomeScreen, type HomeScreenProps } from '../../src/screens/HomeScreen';
import { UnavailableScreen } from '../../src/screens/UnavailableScreen';
import { ServiceProvider } from '../../src/services/ServiceContext';
import type { Activity } from '../../src/types';
import { fixedEvent } from '../fixtures/activities';
import { createFakeActivityService, createFakeServices, type FakeActivityService } from '../mocks/fakeServices';

const NOW = new Date('2027-01-27T07:30:00+08:00');
const tutorial: Activity = {
  ...fixedEvent, id: 'home-1', name: 'CS2113 Tutorial', date: '2027-01-27', startTime: '10:00', endTime: '11:00',
};

function handlers(): Omit<HomeScreenProps, 'now' | 'venueOf'> {
  return {
    onNavigate: jest.fn(),
    onFindFacilities: jest.fn(),
    onAudioHelp: jest.fn(),
    onPlan: jest.fn(),
    onCommunicate: jest.fn(),
    onVoice: jest.fn(),
    onDetails: jest.fn(),
  };
}

async function renderHome(activities: FakeActivityService, extra: Partial<HomeScreenProps> = {}) {
  const props = { ...handlers(), now: NOW, ...extra };
  await render(
    <ServiceProvider services={createFakeServices({ activities })}>
      <HomeScreen {...props} />
    </ServiceProvider>,
  );
  // Let the card's one load finish, so no update lands after the test.
  await waitFor(() => expect(screen.queryByText('Checking what’s next…')).toBeNull());
  return props;
}

describe('HomeScreen', () => {
  it('HOME-02 shows the UniEnable name; the logo is decoration', async () => {
    await renderHome(createFakeActivityService());
    expect(screen.getByText('UniEnable')).toBeOnTheScreen();
    expect(screen.queryAllByRole('image')).toHaveLength(0);
  });

  it('HOME-03 Audio help is a button and calls its handler', async () => {
    const props = await renderHome(createFakeActivityService());
    await fireEvent.press(screen.getByRole('button', { name: 'Audio help' }));
    expect(props.onAudioHelp).toHaveBeenCalledTimes(1);
  });

  it('HOME-04 the heading reads "What do you need to do?"', async () => {
    await renderHome(createFakeActivityService());
    expect(screen.getByRole('header', { name: 'What do you need to do?' })).toBeOnTheScreen();
  });

  it('HOME-05 four tiles in order, each calling its own handler', async () => {
    const props = await renderHome(createFakeActivityService());
    const names = ['Navigate', 'Find facilities', 'Plan', 'Communicate'];
    const tiles = screen.getAllByRole('button').filter((b) => names.includes(b.props.accessibilityLabel));
    expect(tiles.map((t) => t.props.accessibilityLabel)).toEqual(names);
    const calls = [props.onNavigate, props.onFindFacilities, props.onPlan, props.onCommunicate];
    for (const [i, tile] of tiles.entries()) {
      await fireEvent.press(tile);
      expect(calls[i]).toHaveBeenCalledTimes(1);
    }
  });

  it('HOME-08 Voice conversation is a button and calls onVoice', async () => {
    const props = await renderHome(createFakeActivityService());
    await fireEvent.press(screen.getByRole('button', { name: 'Voice conversation' }));
    expect(props.onVoice).toHaveBeenCalledTimes(1);
  });

  it('HOME-09 the card shows the next task with its times and the venue it is given', async () => {
    await renderHome(createFakeActivityService([tutorial]), { venueOf: () => 'COM1-0208' });
    expect(await screen.findByText('CS2113 Tutorial')).toBeOnTheScreen();
    expect(screen.getByText('10:00 – 11:00   ·   COM1-0208')).toBeOnTheScreen();
  });

  it('HOME-09b loads only today, once', async () => {
    const activities = createFakeActivityService([tutorial, { ...tutorial, id: 'tmr', name: 'Tomorrow thing', date: '2027-01-28' }]);
    const list = jest.spyOn(activities, 'list');
    await renderHome(activities);
    await screen.findByText('CS2113 Tutorial');
    expect(list).toHaveBeenCalledTimes(1);
    expect(list).toHaveBeenCalledWith({ from: '2027-01-27', to: '2027-01-27' });
    expect(screen.queryByText('Tomorrow thing')).toBeNull();
  });

  it('HOME-10 Details passes that task to onDetails', async () => {
    const props = await renderHome(createFakeActivityService([tutorial]));
    await fireEvent.press(await screen.findByRole('button', { name: 'Details, CS2113 Tutorial' }));
    expect(props.onDetails).toHaveBeenCalledWith(expect.objectContaining({ id: 'home-1', name: 'CS2113 Tutorial' }));
  });

  it('HOME-11 with nothing timed left today, the card says so', async () => {
    await renderHome(createFakeActivityService([{ ...tutorial, completed: true }]));
    expect(await screen.findByText('Nothing else with a set time today.')).toBeOnTheScreen();
  });

  it('HOME-12 a failed load shows plain words and Try again; every other action still works', async () => {
    const activities = createFakeActivityService([tutorial]);
    activities.failNext(new ApiIdentityError('identity-unavailable', API_MESSAGES.identity));
    const props = await renderHome(activities);
    expect(await screen.findByText(/Couldn’t load your tasks\. This phone could not be identified/)).toBeOnTheScreen();
    for (const name of ['Audio help', 'Navigate', 'Find facilities', 'Plan', 'Communicate', 'Voice conversation']) {
      await fireEvent.press(screen.getByRole('button', { name }));
    }
    expect(props.onPlan).toHaveBeenCalledTimes(1);
    expect(props.onVoice).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('CS2113 Tutorial')).toBeOnTheScreen();
  });

  it('HOME-19 every button has a name, at least 48 tall, never a fixed height', async () => {
    await renderHome(createFakeActivityService([tutorial]));
    await screen.findByText('CS2113 Tutorial');
    for (const button of screen.getAllByRole('button')) {
      expect(button.props.accessibilityLabel).toBeTruthy();
      const style = StyleSheet.flatten(button.props.style) ?? {};
      expect(style.minHeight).toBeGreaterThanOrEqual(48);
      expect(style.height).toBeUndefined();
    }
  });

  it('HOME-23 the page scrolls, so large text never pushes actions out of reach', async () => {
    await renderHome(createFakeActivityService());
    const page = screen.getByTestId('home-scroll');
    expect(page.type).toBe('RCTScrollView');
    expect(StyleSheet.flatten(page.props.style)?.height).toBeUndefined();
  });
});

describe('HomeScreen over time (review I3)', () => {
  afterEach(() => { jest.useRealTimers(); });

  it('DEF-003 loads the next campus day and uses campus time to keep the morning tutorial visible', async () => {
    jest.useFakeTimers({ now: new Date('2027-01-26T15:59:45Z') });
    const activities = createFakeActivityService([tutorial]);
    const list = jest.spyOn(activities, 'list');
    await renderHome(activities, { now: undefined });
    expect(list).toHaveBeenLastCalledWith({ from: '2027-01-26', to: '2027-01-26' });
    await act(async () => { jest.advanceTimersByTime(15_000); });
    expect(list).toHaveBeenLastCalledWith({ from: '2027-01-27', to: '2027-01-27' });
    expect(screen.getByText('CS2113 Tutorial')).toBeOnTheScreen();
  });

  it('HOME-09c with Home left open, a task that has ended stops being "up next" without reopening', async () => {
    jest.useFakeTimers({ now: new Date('2027-01-27T09:30:00+08:00') });
    const props = { ...handlers() };
    await render(
      <ServiceProvider services={createFakeServices({ activities: createFakeActivityService([tutorial]) })}>
        <HomeScreen {...props} />
      </ServiceProvider>,
    );
    expect(await screen.findByText('CS2113 Tutorial')).toBeOnTheScreen();
    await act(async () => { jest.advanceTimersByTime(95 * 60 * 1000); }); // 11:05
    expect(screen.queryByText('CS2113 Tutorial')).toBeNull();
    expect(screen.getByText('Nothing else with a set time today.')).toBeOnTheScreen();
  });
});

describe('HomeScreen at large text', () => {
  /** Makes the phone report this text size (1 = default, 2 = Android's largest). */
  function fontScale(scale: number) {
    const { window, screen: whole } = { window: Dimensions.get('window'), screen: Dimensions.get('screen') };
    Dimensions.set({ window: { ...window, fontScale: scale }, screen: { ...whole, fontScale: scale } });
  }
  const original = Dimensions.get('window').fontScale;
  afterEach(() => fontScale(original));

  it('HOME-23b at default text the tiles are two per row; at large text one per row, so words are not broken', async () => {
    fontScale(1);
    await renderHome(createFakeActivityService());
    expect(screen.getAllByTestId('home-tile-row')).toHaveLength(2);
    fontScale(1.3);
    await renderHome(createFakeActivityService());
    expect(screen.getAllByTestId('home-tile-row')).toHaveLength(4);
  });

  it('HOME-24 the tiles are narrower, with wider gaps around and between them (owner, 17 Dec)', async () => {
    fontScale(1);
    await renderHome(createFakeActivityService());
    const grid = StyleSheet.flatten(screen.getByTestId('home-tiles').props.style);
    expect(grid.marginHorizontal).toBeGreaterThanOrEqual(12);
    expect(grid.gap).toBeGreaterThanOrEqual(20);
    for (const row of screen.getAllByTestId('home-tile-row')) {
      expect(StyleSheet.flatten(row.props.style).gap).toBeGreaterThanOrEqual(20);
    }
  });

  it('HOME-23c a tile label that must break is hyphenated, not cut anywhere', async () => {
    await renderHome(createFakeActivityService());
    expect(screen.getByText('Communicate').props.android_hyphenationFrequency).toBe('normal');
  });
});

describe('UnavailableScreen', () => {
  it('HOME-21/22 names the feature, says it is not available yet, and Back calls onBack', async () => {
    const onBack = jest.fn();
    await render(<UnavailableScreen feature="Find facilities" onBack={onBack} />);
    expect(screen.getByRole('header', { name: 'Find facilities' })).toBeOnTheScreen();
    expect(screen.getByText(/isn’t available yet/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    await waitFor(() => expect(onBack).toHaveBeenCalledTimes(1));
  });
});
