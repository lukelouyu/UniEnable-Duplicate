// M1a-FR01, FR04, FR05, NFR03: the whole app shell. The font loader is replaced by a controllable
// stub so loading, success and failure can each be tested.
import {
  beforeEach, describe, expect, it, jest,
} from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import React from 'react';

/** What the stubbed useFonts returns: [loaded, error]. */
let mockFontState: [boolean, Error | null] = [true, null];

jest.mock('@expo-google-fonts/atkinson-hyperlegible', () => ({
  useFonts: () => mockFontState,
  AtkinsonHyperlegible_400Regular: 1,
  AtkinsonHyperlegible_700Bold: 2,
}));

// Imported after the mock is set up (jest.mock is hoisted above imports anyway).
// eslint-disable-next-line import/first
import App, { AppRoot } from '../../App';
// eslint-disable-next-line import/first
import { createAppServices } from '../../src/services/appServices';
// eslint-disable-next-line import/first
import { SEED_PHRASES } from '../fixtures/phrases';
// eslint-disable-next-line import/first
import { fakeApiClient } from '../mocks/fakeApiClient';

/** Waits until Home's one read has answered, so no update lands after the test. */
const homeSettled = () => waitFor(() => expect(screen.queryByText('Checking what’s next…')).toBeNull());

describe('App shell', () => {
  beforeEach(() => { mockFontState = [true, null]; });

  // Home update (17 Dec 2026): the app opens on Home; Plan is the old Today tab, Communicate the old Talk tab.
  it('T-APP-01 opens on Home: Home tab selected, Home screen shown', async () => {
    await render(<App />);
    await homeSettled();
    expect(screen.getByRole('tab', { name: 'Home' })).toBeSelected();
    expect(screen.getByRole('tab', { name: 'Plan' })).not.toBeSelected();
    expect(screen.getByRole('tab', { name: 'Communicate' })).not.toBeSelected();
    expect(screen.getByRole('header', { name: 'What do you need to do?' })).toBeOnTheScreen();
  });

  it('T-APP-02 pressing Communicate shows the Talk screen and moves the selection', async () => {
    await render(<App />);
    await homeSettled();
    await fireEvent.press(screen.getByRole('tab', { name: 'Communicate' }));
    expect(screen.getByRole('header', { name: 'Talk' })).toBeOnTheScreen();
    expect(screen.queryByRole('header', { name: 'What do you need to do?' })).toBeNull();
    expect(screen.getByRole('tab', { name: 'Communicate' })).toBeSelected();
    expect(screen.getByRole('tab', { name: 'Home' })).not.toBeSelected();
  });

  it('T-APP-03 pressing Plan shows Today, and pressing Home returns to Home', async () => {
    await render(<App />);
    await homeSettled();
    await fireEvent.press(screen.getByRole('tab', { name: 'Communicate' }));
    await fireEvent.press(screen.getByRole('tab', { name: 'Plan' }));
    expect(screen.getByRole('header', { name: "Today's Plan" })).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: 'Plan' })).toBeSelected();
    await fireEvent.press(screen.getByRole('tab', { name: 'Home' }));
    await homeSettled();
    expect(screen.getByRole('header', { name: 'What do you need to do?' })).toBeOnTheScreen();
  });

  it('T-APP-04 pressing the open tab again changes nothing', async () => {
    await render(<App />);
    await homeSettled();
    await fireEvent.press(screen.getByRole('tab', { name: 'Home' }));
    await homeSettled();
    expect(screen.getAllByRole('header', { name: 'What do you need to do?' })).toHaveLength(1);
  });

  it('T-APP-05 while the font loads: a busy loading screen, no tabs', async () => {
    mockFontState = [false, null];
    await render(<App />);
    expect(screen.getByLabelText('Loading UniEnable')).toBeBusy();
    expect(screen.queryByRole('tab')).toBeNull();
  });

  it('T-APP-06 if the font fails to load, the app still opens (phone font) instead of staying blank', async () => {
    mockFontState = [false, new Error('font download failed')];
    await render(<App />);
    await homeSettled();
    expect(screen.getByRole('tab', { name: 'Home' })).toBeSelected();
    expect(screen.queryByLabelText('Loading UniEnable')).toBeNull();
  });

  it('T-APP-07 Home and Today each send one scoped GET /api/activities with a valid X-Device-Id; Talk one public GET /api/phrases without it', async () => {
    const fetchMock = globalThis.fetch as unknown as jest.Mock;
    await render(<App />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    await homeSettled();
    type Call = [string, { method: string; headers: Record<string, string> }];
    const [homeUrl, homeInit] = fetchMock.mock.calls[0] as Call;
    expect(homeUrl).toMatch(/\/api\/activities\?from=(\d{4}-\d{2}-\d{2})&to=\1$/); // today only
    expect(homeInit.method).toBe('GET');
    expect(homeInit.headers['X-Device-Id']).toMatch(/^[A-Za-z0-9-]{8,64}$/);
    await fireEvent.press(screen.getByRole('tab', { name: 'Plan' }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    const [todayUrl, todayInit] = fetchMock.mock.calls[1] as Call;
    expect(todayUrl).toMatch(/\/api\/activities\?from=\d{4}-\d{2}-\d{2}&to=\d{4}-\d{2}-\d{2}&order=priority$/);
    expect(todayInit.method).toBe('GET');
    expect(todayInit.headers['X-Device-Id']).toBe(homeInit.headers['X-Device-Id']);
    await fireEvent.press(screen.getByRole('tab', { name: 'Communicate' }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
    const [talkUrl, talkInit] = fetchMock.mock.calls[2] as Call;
    expect(talkUrl).toMatch(/\/api\/phrases$/);
    expect(Object.keys(talkInit.headers).map((h) => h.toLowerCase())).not.toContain('x-device-id');
  });

  it('T-APP-M2 Talk shows the nine cards from the API; My phrases survive switching tabs', async () => {
    const services = createAppServices(fakeApiClient({ phrases: SEED_PHRASES }));
    await render(<AppRoot services={services} />);
    await homeSettled();
    await fireEvent.press(screen.getByRole('tab', { name: 'Communicate' }));
    expect(await screen.findByRole('button', { name: 'I need a break.' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: '+ My phrase' }));
    await fireEvent.changeText(screen.getByLabelText('My phrase'), 'Please speak slowly.');
    await fireEvent.press(screen.getByRole('button', { name: 'Save and show' }));
    expect(screen.getByRole('header', { name: 'Please speak slowly.' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('tab', { name: 'Plan' }));
    await fireEvent.press(screen.getByRole('tab', { name: 'Communicate' }));
    expect(await screen.findByRole('button', { name: 'Please speak slowly.' })).toBeOnTheScreen();
  });
});
