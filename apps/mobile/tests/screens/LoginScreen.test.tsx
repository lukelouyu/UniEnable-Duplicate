// M1b FR-02, FR-04, FR-06…FR-10: the Sign in screen, against the test fake.
import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import React from 'react';
import { API_MESSAGES, ApiUnavailableError } from '../../src/apiErrors';
import { LoginScreen } from '../../src/screens/LoginScreen';
import { ServiceProvider } from '../../src/services/ServiceContext';
import { VALID_CREDENTIALS } from '../fixtures/auth';
import { createFakeAuthService, type FakeAuthService } from '../mocks/fakeAuthService';
import { createFakeServices } from '../mocks/fakeServices';

async function setup(initialEmail?: string): Promise<{ auth: FakeAuthService; onDone: jest.Mock; onRegister: jest.Mock; onBack: jest.Mock }> {
  const auth = createFakeAuthService();
  await auth.restore();
  const onDone = jest.fn(); const onRegister = jest.fn(); const onBack = jest.fn();
  await render(
    <ServiceProvider services={{ ...createFakeServices(), auth }}>
      <LoginScreen initialEmail={initialEmail} onDone={onDone} onRegister={onRegister} onBack={onBack} />
    </ServiceProvider>,
  );
  return { auth, onDone, onRegister, onBack };
}

const type = async (label: string, text: string) => fireEvent.changeText(screen.getByLabelText(label), text);

describe('Sign in screen', () => {
  it('T-LOGIN-01 visible labels, autofill hints, password hidden, optional-account line', async () => {
    await setup();
    expect(screen.getByRole('header', { name: 'Sign in' })).toBeOnTheScreen();
    expect(screen.getByText('Email')).toBeOnTheScreen();
    expect(screen.getByText('Password')).toBeOnTheScreen();
    expect(screen.getByLabelText('Email').props.autoComplete).toBe('email');
    expect(screen.getByLabelText('Password').props.autoComplete).toBe('current-password');
    expect(screen.getByLabelText('Password').props.secureTextEntry).toBe(true);
    expect(screen.getByText(/An account is optional/)).toBeOnTheScreen();
  });

  it('T-LOGIN-02 Show password / Hide password', async () => {
    await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Show password' }));
    expect(screen.getByLabelText('Password').props.secureTextEntry).toBe(false);
    await fireEvent.press(screen.getByRole('button', { name: 'Hide password' }));
    expect(screen.getByLabelText('Password').props.secureTextEntry).toBe(true);
  });

  it('T-LOGIN-03 blank fields: errors under each field, nothing sent', async () => {
    const { auth } = await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
    expect(screen.getByText('Enter your email address.')).toBeOnTheScreen();
    expect(screen.getByText('Enter your password.')).toBeOnTheScreen();
    expect(auth.calls.signIn).toBe(0);
  });

  it('T-LOGIN-04 wrong password: the one non-revealing message; can try again', async () => {
    const { auth, onDone } = await setup();
    await type('Email', VALID_CREDENTIALS.email);
    await type('Password', 'not the password');
    await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText(API_MESSAGES.signInFailed)).toBeOnTheScreen();
    expect(onDone).not.toHaveBeenCalled();
    await type('Password', VALID_CREDENTIALS.password);
    await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    expect(auth.getState().status).toBe('authenticated');
  });

  it('T-LOGIN-05 offline / unexpected errors in plain words', async () => {
    const { auth } = await setup();
    await type('Email', VALID_CREDENTIALS.email);
    await type('Password', VALID_CREDENTIALS.password);
    auth.failNext(new ApiUnavailableError('network', API_MESSAGES.network));
    await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText(API_MESSAGES.network)).toBeOnTheScreen();
    auth.failNext(new Error('boom'));
    await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Something went wrong. Please try again.')).toBeOnTheScreen();
  });

  it('T-LOGIN-06 while signing in: busy label, button disabled, sent once', async () => {
    const { auth, onDone } = await setup();
    await type('Email', VALID_CREDENTIALS.email);
    await type('Password', VALID_CREDENTIALS.password);
    auth.holdNext();
    await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
    const busy = screen.getByRole('button', { name: 'Signing in…' });
    expect(busy).toBeDisabled();
    await fireEvent.press(busy);
    auth.releaseNext();
    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    expect(auth.calls.signIn).toBe(1);
  });

  it('T-LOGIN-07 Create an account instead keeps the email; Back works', async () => {
    const { onRegister, onBack } = await setup('kept@example.test');
    expect(screen.getByLabelText('Email').props.value).toBe('kept@example.test');
    await fireEvent.press(screen.getByRole('button', { name: 'Create an account instead' }));
    expect(onRegister).toHaveBeenCalledWith('kept@example.test');
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(onBack).toHaveBeenCalled();
  });
});
