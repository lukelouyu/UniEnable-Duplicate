// M1b FR-07, FR-12, FR-13: the in-memory sign-in mock the app runs with until M1c.
import { describe, expect, it, jest } from '@jest/globals';
import { API_MESSAGES, ApiError } from '../../src/apiErrors';
import { createAppServices } from '../../src/services/appServices';
import { fakeApiClient } from '../mocks/fakeApiClient';
import { createMockAuthService } from '../../src/services/mockAuthService';
import { ServiceNotReadyError } from '../../src/services/notReady';

const NEW = { email: 'New.Student@Example.test ', password: 'my own words' };

describe('mock sign-in service', () => {
  it('T-MAUTH-01 starts initialising; restore() makes it guest once', async () => {
    const auth = createMockAuthService();
    const listener = jest.fn();
    const stop = auth.subscribe(listener);
    expect(auth.getState()).toEqual({ status: 'initialising' });
    await expect(auth.restore()).resolves.toEqual({ status: 'guest' });
    await auth.restore();
    expect(listener).toHaveBeenCalledTimes(1);
    stop();
    await auth.signOut();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('T-MAUTH-02 register makes an account (email tidied) and signs in', async () => {
    const auth = createMockAuthService();
    await auth.restore();
    const result = await auth.register(NEW);
    expect(result).toEqual({ account: { id: 'mock-1', email: 'new.student@example.test' }, signedIn: true });
    expect(auth.getState()).toEqual({ status: 'authenticated', account: result.account });
  });

  it('T-MAUTH-03 a taken email gives account-exists and back to guest', async () => {
    const auth = createMockAuthService();
    await auth.register(NEW);
    await auth.signOut();
    await expect(auth.register({ ...NEW, email: 'new.student@example.test' }))
      .rejects.toMatchObject({ kind: 'account-exists', message: API_MESSAGES.accountExists });
    expect(auth.getState()).toEqual({ status: 'guest' });
  });

  it('T-MAUTH-04 sign in works; wrong password and unknown email get the SAME message', async () => {
    const auth = createMockAuthService();
    await auth.register(NEW);
    await auth.signOut();
    const wrong = auth.signIn({ email: NEW.email, password: 'nope nope' }).catch((e: ApiError) => e);
    const unknown = auth.signIn({ email: 'who@example.test', password: NEW.password }).catch((e: ApiError) => e);
    const [a, b] = await Promise.all([wrong, unknown]);
    expect(a).toBe(b); // the second call joined the first: nothing sent twice
    expect(a).toMatchObject({ kind: 'unauthorized', message: API_MESSAGES.signInFailed });
    const unknown2 = await auth.signIn({ email: 'who@example.test', password: NEW.password }).catch((e: ApiError) => e);
    expect(unknown2).toMatchObject({ kind: 'unauthorized', message: API_MESSAGES.signInFailed });
    await expect(auth.signIn({ email: ' NEW.student@example.test', password: NEW.password }))
      .resolves.toEqual({ id: 'mock-1', email: 'new.student@example.test' });
    expect(auth.getState().status).toBe('authenticated');
  });

  it('T-MAUTH-05 refresh works only while signed in', async () => {
    const auth = createMockAuthService();
    await expect(auth.refresh()).rejects.toMatchObject({ kind: 'unauthorized' });
    await auth.register(NEW);
    await expect(auth.refresh()).resolves.toBeUndefined();
  });

  it('T-MAUTH-06 sign out goes to guest and never claims a server sign-out', async () => {
    const auth = createMockAuthService();
    await auth.register(NEW);
    await expect(auth.signOut()).resolves.toEqual({ revoked: false });
    expect(auth.getState()).toEqual({ status: 'guest' });
  });

  it('T-MAUTH-07 no password or token in state; nothing saved (a new service knows no accounts)', async () => {
    const auth = createMockAuthService();
    await auth.register(NEW);
    expect(JSON.stringify(auth.getState())).not.toContain(NEW.password);
    const after = createMockAuthService();
    await expect(after.signIn(NEW)).rejects.toBeInstanceOf(ApiError);
  });

  it('T-MAUTH-08 app services: mock sign-in, API tasks and phrases; the rest are honest not-ready stand-ins', async () => {
    const s = createAppServices(fakeApiClient());
    expect(s.auth.getState().status).toBe('initialising');
    expect(await s.activities.list()).toEqual([]); // from the (fake) API since M6
    await expect(s.activities.create({} as never)).rejects.toBeInstanceOf(ServiceNotReadyError); // M7
    expect(await s.phrases.list()).toEqual([]); // from the (fake) API since M4
    expect(s.speech.getStatus()).toBe('idle');
    expect(s.chat.list()).toEqual([]);
    expect(s.notifications.list()).toEqual([]);
    expect(() => s.notifications.show({ tone: 'info', message: 'x', persistent: false })).toThrow(ServiceNotReadyError);
    expect(() => s.notifications.dismiss('x')).toThrow(ServiceNotReadyError);
    expect(s.notifications.subscribe(() => undefined)()).toBeUndefined();
    expect(s.planning.mode).toBe('local-preview');
    await expect(s.planning.generate({} as never)).rejects.toBeInstanceOf(ServiceNotReadyError);
    await expect(s.planning.adopt({} as never)).rejects.toBeInstanceOf(ServiceNotReadyError);
  });
});
