// M1b FR-03…FR-07: the Create an account screen, against the test fake.
import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import React from 'react';
import { API_MESSAGES } from '../../src/apiErrors';
import { PASSWORD_HINT } from '../../src/auth/passwordRules';
import { RegisterScreen } from '../../src/screens/RegisterScreen';
import { ServiceProvider } from '../../src/services/ServiceContext';
import { EXISTING_ACCOUNT } from '../fixtures/auth';
import { createFakeAuthService, type FakeAuthService } from '../mocks/fakeAuthService';
import { createFakeServices } from '../mocks/fakeServices';

async function setup(): Promise<{ auth: FakeAuthService; onDone: jest.Mock; onSignIn: jest.Mock; onBack: jest.Mock }> {
  const auth = createFakeAuthService();
  await auth.restore();
  const onDone = jest.fn(); const onSignIn = jest.fn(); const onBack = jest.fn();
  await render(
    <ServiceProvider services={{ ...createFakeServices(), auth }}>
      <RegisterScreen onDone={onDone} onSignIn={onSignIn} onBack={onBack} />
    </ServiceProvider>,
  );
  return { auth, onDone, onSignIn, onBack };
}

const type = async (label: string, text: string) => fireEvent.changeText(screen.getByLabelText(label), text);

describe('Create an account screen', () => {
  it('T-REG-01 labels, the password hint, new-password autofill, one password field', async () => {
    await setup();
    expect(screen.getByRole('header', { name: 'Create an account' })).toBeOnTheScreen();
    expect(screen.getByText(PASSWORD_HINT)).toBeOnTheScreen();
    expect(screen.getByLabelText('Password').props.autoComplete).toBe('new-password');
    expect(screen.getAllByLabelText(/Password/)).toHaveLength(1); // no confirm field (D-D)
  });

  it('T-REG-02 errors under the fields say how to fix them; nothing sent', async () => {
    const { auth } = await setup();
    await type('Email', 'student');
    await type('Password', 'short');
    await fireEvent.press(screen.getByRole('button', { name: 'Create account' }));
    expect(screen.getByText('Enter an email address like name@example.com.')).toBeOnTheScreen();
    expect(screen.getByText('Use at least 8 characters. You have 5.')).toBeOnTheScreen();
    expect(auth.calls.register).toBe(0);
  });

  it('T-REG-03 email taken: plain message and Sign in instead, with the email kept', async () => {
    const { onSignIn } = await setup();
    await type('Email', EXISTING_ACCOUNT.email);
    await type('Password', 'a brand new one');
    await fireEvent.press(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText(API_MESSAGES.accountExists)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'I already have an account' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Sign in instead' }));
    expect(onSignIn).toHaveBeenCalledWith(EXISTING_ACCOUNT.email);
  });

  it('T-REG-04 success signs in (any 8 characters, spaces too)', async () => {
    const { auth, onDone } = await setup();
    await type('Email', 'new.one@example.test');
    await type('Password', 'aaaa aaa');
    await fireEvent.press(screen.getByRole('button', { name: 'Create account' }));
    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    expect(auth.getState()).toMatchObject({ status: 'authenticated', account: { email: 'new.one@example.test' } });
  });

  it('T-REG-05 I already have an account and Back', async () => {
    const { onSignIn, onBack } = await setup();
    await type('Email', 'typed@example.test');
    await fireEvent.press(screen.getByRole('button', { name: 'I already have an account' }));
    expect(onSignIn).toHaveBeenCalledWith('typed@example.test');
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(onBack).toHaveBeenCalled();
  });

  it('T-REG-06 while creating: busy label and disabled', async () => {
    const { auth, onDone } = await setup();
    await type('Email', 'new.two@example.test');
    await type('Password', '12345678');
    auth.holdNext();
    await fireEvent.press(screen.getByRole('button', { name: 'Create account' }));
    expect(screen.getByRole('button', { name: 'Creating your account…' })).toBeDisabled();
    auth.releaseNext();
    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
  });
});
