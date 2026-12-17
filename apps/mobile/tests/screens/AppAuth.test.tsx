// M1a auth addendum: guest by default, header Account button, Account placeholder, and every tab
// stays usable in every sign-in state. Home update (17 Dec 2026): the app opens on Home, which has
// no header; the Account button is on Plan (the old Today tab) and Communicate (the old Talk tab).
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';
import { headerStatus } from '../../src/components/AppHeader';
import { C, SIZE } from '../../src/theme';
import { describeAuthState } from '../../src/screens/AccountScreen';
import { EXISTING_ACCOUNT, FAKE_TOKENS } from '../fixtures/auth';
import { createFakeAuthService } from '../mocks/fakeAuthService';
import { createFakeServices } from '../mocks/fakeServices';

jest.mock('@expo-google-fonts/atkinson-hyperlegible', () => ({
  useFonts: () => [true, null],
  AtkinsonHyperlegible_400Regular: 1,
  AtkinsonHyperlegible_700Bold: 2,
}));

// eslint-disable-next-line import/first
import App, { AppRoot } from '../../App';

jest.setTimeout(15000); // first render is slow under coverage instrumentation

/** The app opened on Home; wait for its one read, then go to Plan (where the tests used to start). */
async function openPlan(): Promise<void> {
  expect(screen.getByRole('header', { name: 'What do you need to do?' })).toBeOnTheScreen();
  await waitFor(() => expect(screen.queryByText('Checking what’s next…')).toBeNull());
  await fireEvent.press(screen.getByRole('tab', { name: 'Plan' }));
  expect(await screen.findByRole('header', { name: "Today's Plan" })).toBeOnTheScreen();
}

describe('App sign-in addendum', () => {
  beforeEach(() => { jest.clearAllMocks(); });

  it('T-AUTHUI-01 the real app opens as a guest; Plan has an Account button', async () => {
    await render(<App />);
    await openPlan();
    expect(screen.getByRole('header', { name: "Today's Plan" })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: /^Account,/ }));
    expect(screen.getByRole('header', { name: 'Account' })).toBeOnTheScreen();
    for (const name of ['Home', 'Plan', 'Communicate']) {
      expect(screen.getByRole('tab', { name })).not.toBeSelected(); // no tab claims to be open
    }
    expect(await screen.findByText('You are using UniEnable as a guest.')).toBeOnTheScreen();
    expect(screen.getByText(/You don't need an account/)).toBeOnTheScreen();
  });

  it('T-AUTHUI-02 Back and the tabs both leave the Account screen', async () => {
    await render(<App />);
    await openPlan();
    await fireEvent.press(screen.getByRole('button', { name: /^Account,/ }));
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('header', { name: "Today's Plan" })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: /^Account,/ }));
    await fireEvent.press(screen.getByRole('tab', { name: 'Communicate' }));
    expect(screen.getByRole('header', { name: 'Talk' })).toBeOnTheScreen();
    expect(screen.queryByRole('header', { name: 'Account' })).toBeNull();
  });

  it.each(['guest', 'session', 'storage-error'] as const)(
    'T-AUTHUI-03 restore() is called once and Home, Plan and Communicate open (start: %s)',
    async (startWith) => {
      const auth = createFakeAuthService({ startWith });
      const restore = jest.spyOn(auth, 'restore');
      await render(<AppRoot services={{ ...createFakeServices(), auth }} />);
      await openPlan();
      expect(restore).toHaveBeenCalledTimes(1);
      expect(screen.getByRole('header', { name: "Today's Plan" })).toBeOnTheScreen();
      await fireEvent.press(screen.getByRole('tab', { name: 'Communicate' }));
      expect(screen.getByRole('header', { name: 'Talk' })).toBeOnTheScreen();
    },
  );

  it('T-AUTHUI-04 a startup error is shown in plain words and the app keeps working', async () => {
    const auth = createFakeAuthService({ startWith: 'storage-error' });
    await render(<AppRoot services={{ ...createFakeServices(), auth }} />);
    await openPlan();
    await fireEvent.press(screen.getByRole('button', { name: /^Account,/ }));
    expect(await screen.findByText(/carry on as a guest/)).toBeOnTheScreen();
  });

  it('T-AUTHUI-05 signed in: shows the email, never a token', async () => {
    const auth = createFakeAuthService({ startWith: 'session' });
    await render(<AppRoot services={{ ...createFakeServices(), auth }} />);
    await openPlan();
    await fireEvent.press(screen.getByRole('button', { name: /^Account,/ }));
    expect(await screen.findByText(`Signed in as ${EXISTING_ACCOUNT.email}.`)).toBeOnTheScreen();
    expect(screen.queryByText(new RegExp(FAKE_TOKENS.accessToken))).toBeNull();
    expect(screen.queryByText(new RegExp(FAKE_TOKENS.refreshToken))).toBeNull();
  });

  it('T-AUTHUI-06 every state has plain words', () => {
    expect(describeAuthState({ status: 'initialising' })).toBe('Checking your account…');
    expect(describeAuthState({ status: 'authenticating' })).toBe('Signing you in…');
    expect(describeAuthState({ status: 'refreshing', account: EXISTING_ACCOUNT })).toBe(`Signed in as ${EXISTING_ACCOUNT.email}.`);
  });

  it('T-ACCT-01 guest → Create an account → signed in → Sign out, all in the real app', async () => {
    await render(<App />);
    await openPlan();
    await fireEvent.press(screen.getByRole('button', { name: /^Account,/ }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Create an account' }));
    await fireEvent.changeText(screen.getByLabelText('Email'), 'flow@example.test');
    await fireEvent.changeText(screen.getByLabelText('Password'), 'eight888');
    await fireEvent.press(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText('Signed in as flow@example.test.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Sign out' }));
    expect(await screen.findByText('You have signed out on this phone.')).toBeOnTheScreen();
    expect(screen.getByText('You are using UniEnable as a guest.')).toBeOnTheScreen();
  });

  it('T-ACCT-02 the email typed is kept between Sign in and Create an account; Back returns to Account', async () => {
    await render(<App />);
    await openPlan();
    await fireEvent.press(screen.getByRole('button', { name: /^Account,/ }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Sign in' }));
    await fireEvent.changeText(screen.getByLabelText('Email'), 'keep@example.test');
    await fireEvent.press(screen.getByRole('button', { name: 'Create an account instead' }));
    expect(screen.getByLabelText('Email').props.value).toBe('keep@example.test');
    await fireEvent.press(screen.getByRole('button', { name: 'I already have an account' }));
    expect(screen.getByRole('header', { name: 'Sign in' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('header', { name: 'Account' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Create an account' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('header', { name: 'Account' })).toBeOnTheScreen();
  });

  it('T-ACCT-03 signing in from the app returns to Account; tabs still leave', async () => {
    const auth = createFakeAuthService();
    await render(<AppRoot services={{ ...createFakeServices(), auth }} />);
    await openPlan();
    await fireEvent.press(screen.getByRole('button', { name: /^Account,/ }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Sign in' }));
    await fireEvent.changeText(screen.getByLabelText('Email'), EXISTING_ACCOUNT.email);
    await fireEvent.changeText(screen.getByLabelText('Password'), 'fake-password-one');
    await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText(`Signed in as ${EXISTING_ACCOUNT.email}.`)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('tab', { name: 'Communicate' }));
    expect(screen.getByRole('header', { name: 'Talk' })).toBeOnTheScreen();
  });

  it('T-AUTHUI-07 the Account button says the status to screen readers; the header shows it', async () => {
    await render(<App />);
    await openPlan();
    expect(screen.getByRole('button', { name: /^Account,/ })).toHaveAccessibleName('Account, using as a guest');
    expect(screen.getByText('Guest', { includeHiddenElements: true })).toBeOnTheScreen();
  });

  it('T-HDR-01 signed in: header says so, label has the email; sign out from Plan in two presses', async () => {
    const auth = createFakeAuthService({ startWith: 'session' });
    await render(<AppRoot services={{ ...createFakeServices(), auth }} />);
    await openPlan();
    expect(await screen.findByText('Signed in', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: `Account, signed in as ${EXISTING_ACCOUNT.email}` })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: /^Account,/ }));
    await fireEvent.press(screen.getByRole('button', { name: 'Sign out' }));
    await fireEvent.press(screen.getByRole('tab', { name: 'Plan' }));
    expect(screen.getByRole('header', { name: "Today's Plan" })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Account, using as a guest' })).toBeOnTheScreen();
  });

  it('T-HDR-03 the header keeps a gap below the Account button, so scrolled content never touches it', async () => {
    await render(<App />);
    await openPlan();
    const header = screen.getByTestId('app-header');
    expect(StyleSheet.flatten(header.props.style).paddingBottom).toBeGreaterThanOrEqual(8);
  });

  it('T-HDR-04 the header is a quiet white bar: a thin divider, grey status, Account as a text button (no fill)', async () => {
    await render(<App />);
    await openPlan();
    const bar = StyleSheet.flatten(screen.getByTestId('app-header').props.style);
    expect(bar.backgroundColor).toBe(C.paper);
    expect(bar.borderBottomWidth).toBe(1);
    expect(bar.borderBottomColor).toBe(C.border);
    expect(StyleSheet.flatten(screen.getByText('Guest', { includeHiddenElements: true }).props.style).color).toBe(C.muted);
    const account = StyleSheet.flatten(screen.getByRole('button', { name: 'Account, using as a guest' }).props.style);
    expect(account.backgroundColor).toBeUndefined();
    expect(account.minHeight).toBeGreaterThanOrEqual(SIZE.tapMin);
    expect(StyleSheet.flatten(screen.getByText('Account').props.style).color).toBe(C.primary);
  });

  it('T-HDR-05 Account is found by its label and opens Account', async () => {
    await render(<App />);
    await openPlan();
    await fireEvent.press(screen.getByRole('button', { name: 'Account, using as a guest' }));
    expect(screen.getByRole('header', { name: 'Account' })).toBeOnTheScreen();
  });

  it('T-HDR-06 the header sits outside the screen\'s scrolling content', async () => {
    await render(<App />);
    await openPlan();
    const types: string[] = [];
    for (let node = screen.getByTestId('app-header').parent; node; node = node.parent) types.push(String(node.type));
    expect(types.length).toBeGreaterThan(0);
    expect(types.join(' ')).not.toMatch(/ScrollView/);
  });

  it('T-HDR-02 header status words for every state', () => {
    expect(headerStatus({ status: 'initialising' })).toBe('Guest');
    expect(headerStatus({ status: 'guest' })).toBe('Guest');
    expect(headerStatus({ status: 'authenticating' })).toBe('Signing in…');
    expect(headerStatus({ status: 'refreshing', account: EXISTING_ACCOUNT })).toBe('Signed in');
    expect(headerStatus({ status: 'error', message: 'x', recoverable: true })).toBe('Guest');
  });
});
