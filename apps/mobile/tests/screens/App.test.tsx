// M1a-FR01, FR04, FR05, NFR03: the whole app shell. The font loader is replaced by a controllable
// stub so loading, success and failure can each be tested.
import {
  beforeEach, describe, expect, it, jest,
} from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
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
import App from '../../App';

describe('App shell', () => {
  beforeEach(() => { mockFontState = [true, null]; });

  it('T-APP-01 opens on Today: Today tab selected, Today screen shown', async () => {
    await render(<App />);
    expect(screen.getByRole('tab', { name: 'Today' })).toBeSelected();
    expect(screen.getByRole('tab', { name: 'Talk' })).not.toBeSelected();
    expect(screen.getByRole('header', { name: "Today's Plan" })).toBeOnTheScreen();
  });

  it('T-APP-02 pressing Talk shows the Talk screen and moves the selection', async () => {
    await render(<App />);
    await fireEvent.press(screen.getByRole('tab', { name: 'Talk' }));
    expect(screen.getByRole('header', { name: 'Talk' })).toBeOnTheScreen();
    expect(screen.queryByRole('header', { name: "Today's Plan" })).toBeNull();
    expect(screen.getByRole('tab', { name: 'Talk' })).toBeSelected();
    expect(screen.getByRole('tab', { name: 'Today' })).not.toBeSelected();
  });

  it('T-APP-03 pressing Today again returns to Today', async () => {
    await render(<App />);
    await fireEvent.press(screen.getByRole('tab', { name: 'Talk' }));
    await fireEvent.press(screen.getByRole('tab', { name: 'Today' }));
    expect(screen.getByRole('header', { name: "Today's Plan" })).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: 'Today' })).toBeSelected();
  });

  it('T-APP-04 pressing the open tab again changes nothing', async () => {
    await render(<App />);
    await fireEvent.press(screen.getByRole('tab', { name: 'Today' }));
    expect(screen.getByRole('header', { name: "Today's Plan" })).toBeOnTheScreen();
    expect(screen.getAllByRole('header', { name: "Today's Plan" })).toHaveLength(1);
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
    expect(screen.getByRole('tab', { name: 'Today' })).toBeSelected();
    expect(screen.queryByLabelText('Loading UniEnable')).toBeNull();
  });

  it('T-APP-07 the shell makes no network requests', async () => {
    await render(<App />);
    await fireEvent.press(screen.getByRole('tab', { name: 'Talk' }));
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });
});
