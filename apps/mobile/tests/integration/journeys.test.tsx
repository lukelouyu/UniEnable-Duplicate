// M11 cross-interface journeys: the whole app (AppRoot, tabs, every screen) with the app's real
// services and a real api.ts client whose fetch is the in-memory fake server. So each journey
// checks what the student sees AND what reached the "server", across screens.
// Guest mode only: signed-in journeys wait for the auth API (M1c is BLOCKED).
import {
  describe, expect, it, jest,
} from '@jest/globals';
import {
  act, fireEvent, render, screen, waitFor,
} from '@testing-library/react-native';
import React from 'react';

jest.mock('@expo-google-fonts/atkinson-hyperlegible', () => ({
  useFonts: () => [true, null],
  AtkinsonHyperlegible_400Regular: 1,
  AtkinsonHyperlegible_700Bold: 2,
}));

// eslint-disable-next-line import/first
import { AppRoot } from '../../App';
// eslint-disable-next-line import/first
import { createApiClient } from '../../src/api';
// eslint-disable-next-line import/first
import { API_MESSAGES } from '../../src/apiErrors';
// eslint-disable-next-line import/first
import { toIsoDate } from '../../src/dates';
// eslint-disable-next-line import/first
import { createAppServices } from '../../src/services/appServices';
// eslint-disable-next-line import/first
import { createFakeSpeechService } from '../mocks/fakeServices';
// eslint-disable-next-line import/first
import { createFakeServer, type FakeServer } from '../mocks/fakeServer';

const PHONE_A = 'phone-aaaa-1111';
const PHONE_B = 'phone-bbbb-2222';
const today = toIsoDate();

/**
 * Renders the real app for one phone.
 * @param server - The fake server.
 * @param deviceId - This phone's device ID.
 * @param timeoutMs - api.ts timeout (short, so timeout journeys are quick).
 */
async function openApp(server: FakeServer, deviceId = PHONE_A, timeoutMs = 200) {
  const client = createApiClient({
    baseUrl: 'http://127.0.0.1:9', getDeviceId: async () => deviceId, fetch: server.fetch, timeoutMs,
  });
  const speech = createFakeSpeechService();
  const services = { ...createAppServices(client), speech };
  const view = await render(<AppRoot services={services} />);
  // Home update (17 Dec 2026): the app opens on Home, which reads today's tasks once. These journeys
  // were written from Today, so they wait for that read and then open the Plan tab (the Today flow).
  expect(screen.getByRole('header', { name: 'What do you need to do?' })).toBeOnTheScreen();
  await waitFor(() => expect(screen.queryByText('Checking what’s next…')).toBeNull());
  await fireEvent.press(screen.getByRole('tab', { name: 'Plan' }));
  return { view, speech };
}

const press = async (name: string | RegExp) => fireEvent.press(await screen.findByRole('button', { name }));
/** The task card on Today, whatever number it has. */
const card = (name: string) => screen.findByRole('button', { name: new RegExp(`^(\\d\\.\\s+)?${name}\\.`) });
/** Presses the dialog's own "Delete activity" (the last one on screen). */
async function confirmDelete(): Promise<void> {
  const buttons = screen.getAllByRole('button', { name: 'Delete activity' });
  await fireEvent.press(buttons[buttons.length - 1]);
}
const flexible = (name: string, extra: object = {}) => ({
  name, date: today, durationMin: 30, importance: 3, urgency: 3, commitment: 3, ...extra,
});

describe('M11 journeys: Today', () => {
  it('T-INT-01 launch as a guest: Home, Today and Talk work with no sign-in; scoped reads for Home and Today, one public read', async () => {
    const server = createFakeServer();
    server.seed(PHONE_A, flexible('Study session'));
    await openApp(server);
    expect(await card('Study session')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('tab', { name: 'Communicate' }));
    expect(await screen.findByRole('button', { name: 'I need a break.' })).toBeOnTheScreen();
    expect(server.requests.map((r) => [r.method, r.path.split('?')[0], r.deviceId])).toEqual([
      ['GET', '/api/activities', PHONE_A], // Home: today only
      ['GET', '/api/activities', PHONE_A], // Today
      ['GET', '/api/phrases', null],
    ]);
  });

  it('T-INT-02 Today → Add → Save → Today: shown only after the API confirms; one POST, stored once', async () => {
    const server = createFakeServer();
    await openApp(server);
    await press('+ Add activity');
    await fireEvent.changeText(screen.getByLabelText('Activity name'), 'Read chapter 3');
    await press('Save activity');
    expect(await screen.findByText('Added “Read chapter 3” for Today.')).toBeOnTheScreen();
    expect(await card('Read chapter 3')).toBeOnTheScreen();
    expect(server.count('POST', '/api/activities')).toBe(1);
    expect(server.tasksOf(PHONE_A).map((t) => t.name)).toEqual(['Read chapter 3']);
  });

  it('T-INT-03 Details → Mark done → Today shows it under Done; Reopen → back in Do next (server agrees)', async () => {
    const server = createFakeServer();
    const task = server.seed(PHONE_A, flexible('Study session'));
    await openApp(server);
    await fireEvent.press(await card('Study session'));
    await press('Mark done');
    expect(await screen.findByRole('header', { name: 'Activity complete' })).toBeOnTheScreen();
    expect(server.tasksOf(PHONE_A)[0].completed).toBe(true);
    await press('Return to Today');
    expect(await screen.findByRole('header', { name: 'Done' })).toBeOnTheScreen();
    await fireEvent.press(await card('Study session'));
    await press('Reopen activity');
    await press(/Back/);
    expect(await screen.findByRole('button', { name: /^1\.\s+Study session/ })).toBeOnTheScreen();
    expect(screen.queryByRole('header', { name: 'Done' })).toBeNull();
    const patches = server.requests.filter((r) => r.method === 'PATCH');
    expect(patches.map((r) => [r.path, r.body])).toEqual([
      [`/api/activities/${task.id}`, { completed: true }],
      [`/api/activities/${task.id}`, { completed: false }],
    ]);
  });

  it('T-INT-04 Delete → Cancel → Confirm → Undo: nothing sent and the task is back; Done sends one DELETE', async () => {
    const server = createFakeServer();
    server.seed(PHONE_A, flexible('Study session'));
    await openApp(server);
    await fireEvent.press(await card('Study session'));
    await press('Delete activity');
    await press('Cancel');
    await press('Delete activity');
    await confirmDelete();
    expect(await screen.findByText('“Study session” deleted')).toBeOnTheScreen();
    await press('Undo');
    expect(await card('Study session')).toBeOnTheScreen();
    expect(server.count('DELETE', '/api/activities')).toBe(0);

    await fireEvent.press(await card('Study session'));
    await press('Delete activity');
    await confirmDelete();
    await press('Done');
    await waitFor(() => expect(server.tasksOf(PHONE_A)).toEqual([]));
    expect(await screen.findByText('Nothing planned for today.')).toBeOnTheScreen();
    expect(server.count('DELETE', '/api/activities')).toBe(1);
  });

  it('T-INT-05 deleting, then switching to Talk, sends the waiting DELETE; Today no longer has the task', async () => {
    const server = createFakeServer();
    server.seed(PHONE_A, flexible('Old task'));
    server.seed(PHONE_A, flexible('Keep me'));
    await openApp(server);
    await fireEvent.press(await card('Old task'));
    await press('Delete activity');
    await confirmDelete();
    await fireEvent.press(screen.getByRole('tab', { name: 'Communicate' }));
    await waitFor(() => expect(server.tasksOf(PHONE_A).map((t) => t.name)).toEqual(['Keep me']));
    await fireEvent.press(screen.getByRole('tab', { name: 'Plan' }));
    expect(await card('Keep me')).toBeOnTheScreen();
    expect(screen.queryByText(/Old task/)).toBeNull();
  });

  it('T-INT-06 Plan my day → Use this plan → Return to Today: the list shows the planned times', async () => {
    const server = createFakeServer();
    server.seed(PHONE_A, flexible('Essay draft', { importance: 5 }));
    server.seed(PHONE_A, flexible('Read notes'));
    await openApp(server);
    await card('Essay draft');
    await press('Plan my day');
    expect(await screen.findByLabelText(/09:00 – 09:30 · Why: Priority/)).toBeOnTheScreen();
    expect(server.tasksOf(PHONE_A).every((t) => t.plannedStart === undefined)).toBe(true); // a plan saves nothing
    await press('Use this plan');
    expect(await screen.findByRole('header', { name: 'Plan saved' })).toBeOnTheScreen();
    await press('Return to Today');
    expect(await screen.findByLabelText(/Essay draft\..*Planned 09:00 – 09:30/)).toBeOnTheScreen();
    expect(await screen.findByLabelText(/Read notes\..*Planned 09:30 – 10:00/)).toBeOnTheScreen();
  });

  it('T-INT-07 plan made, then the tasks change elsewhere → Use this plan is refused (409) → Make a new plan → saved', async () => {
    const server = createFakeServer();
    server.seed(PHONE_A, flexible('Essay draft'));
    await openApp(server);
    await card('Essay draft');
    await press('Plan my day');
    await screen.findByLabelText(/09:00 – 09:30/);
    server.seed(PHONE_A, flexible('Added on the laptop')); // changes the day after the plan was made
    await press('Use this plan');
    expect(await screen.findByText(/Your tasks changed since this plan was made/)).toBeOnTheScreen();
    await press('Make a new plan');
    expect(await screen.findByLabelText(/Added on the laptop.*09:30 – 10:00/)).toBeOnTheScreen();
    await press('Use this plan');
    expect(await screen.findByRole('header', { name: 'Plan saved' })).toBeOnTheScreen();
    expect(server.tasksOf(PHONE_A).every((t) => t.plannedStart !== undefined)).toBe(true);
  });
});

describe('M11 journeys: failure, retry and recovery', () => {
  it('T-INT-08 offline at launch: the no-internet message, then Try again recovers', async () => {
    const server = createFakeServer();
    server.seed(PHONE_A, flexible('Study session'));
    server.offline = true;
    await openApp(server);
    expect(await screen.findByRole('alert')).toHaveTextContent(`Couldn’t load your tasks. ${API_MESSAGES.network}`);
    expect(API_MESSAGES.network).toBe('Can’t reach UniEnabler. Check your connection and try again.');
    server.offline = false;
    await press('Try again');
    expect(await card('Study session')).toBeOnTheScreen();
  });

  it('T-INT-09 a save that fails keeps the typed name, is not resent by itself, and works when pressed again', async () => {
    const server = createFakeServer();
    await openApp(server);
    await press('+ Add activity');
    await fireEvent.changeText(screen.getByLabelText('Activity name'), 'Lab report');
    server.offline = true;
    await press('Save activity');
    expect(await screen.findByText(/Couldn’t save the activity\. Can’t reach UniEnabler\./)).toBeOnTheScreen();
    expect(screen.getByLabelText('Activity name').props.value).toBe('Lab report');
    expect(server.count('POST', '/api/activities')).toBe(1); // tried once, never retried by itself
    server.offline = false;
    await press('Save activity');
    expect(await card('Lab report')).toBeOnTheScreen();
    expect(server.tasksOf(PHONE_A)).toHaveLength(1);
  });

  it('T-INT-10 a timeout on Mark done says it may still have worked; the task screen stays usable', async () => {
    const server = createFakeServer();
    server.seed(PHONE_A, flexible('Study session'));
    await openApp(server);
    await fireEvent.press(await card('Study session'));
    server.failNext('hang');
    await press('Mark done');
    expect(await screen.findByText(/Couldn’t mark it done\..*It may still have worked: check your list/)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Mark done' })).toBeEnabled();
    expect(server.count('PATCH', '/api/activities')).toBe(1);
  });

  it('T-INT-11 a 500 or an unreadable answer on Talk: plain words and Try again, no crash', async () => {
    const server = createFakeServer();
    await openApp(server);
    await screen.findByText('Nothing planned for today.');
    server.failNext({
      ok: false, status: 502, headers: { get: () => null }, text: async () => '<html>Bad gateway</html>',
    });
    await fireEvent.press(screen.getByRole('tab', { name: 'Communicate' }));
    expect(await screen.findByText(`The phrase cards could not be loaded. ${API_MESSAGES.server}`)).toBeOnTheScreen();
    await press('Try again');
    expect(await screen.findByRole('button', { name: 'I need a break.' })).toBeOnTheScreen();
  });
});

describe('M11 journeys: rapid presses and isolation', () => {
  it('T-INT-12 pressing Save, Mark done and Use this plan twice quickly sends each change once', async () => {
    const server = createFakeServer();
    server.seed(PHONE_A, flexible('Study session'));
    await openApp(server);
    await card('Study session');

    await press('+ Add activity');
    await fireEvent.changeText(screen.getByLabelText('Activity name'), 'Quick one');
    const save = screen.getByRole('button', { name: 'Save activity' });
    await act(async () => { fireEvent.press(save); fireEvent.press(save); });
    await card('Quick one');
    expect(server.count('POST', '/api/activities')).toBe(1);

    await fireEvent.press(await card('Study session'));
    const done = screen.getByRole('button', { name: 'Mark done' });
    await act(async () => { fireEvent.press(done); fireEvent.press(done); });
    await screen.findByRole('header', { name: 'Activity complete' });
    expect(server.count('PATCH', '/api/activities')).toBe(1);
    await press('Return to Today');

    await press('Plan my day');
    const use = await screen.findByRole('button', { name: 'Use this plan' });
    await act(async () => { fireEvent.press(use); fireEvent.press(use); });
    await screen.findByRole('header', { name: 'Plan saved' });
    expect(server.count('POST', '/api/plan/adopt')).toBe(1);
  });

  it('T-INT-13 two phones: phone B never sees or changes phone A’s tasks', async () => {
    const server = createFakeServer();
    server.seed(PHONE_A, flexible('A’s private task'));
    const a = await openApp(server, PHONE_A);
    expect(await card('A’s private task')).toBeOnTheScreen();
    await a.view.unmount();

    await openApp(server, PHONE_B);
    await waitFor(() => expect(server.requests.at(-1)?.deviceId).toBe(PHONE_B));
    expect(await screen.findByText('Nothing planned for today.')).toBeOnTheScreen();
    expect(screen.queryByText(/A’s private task/)).toBeNull();
    expect(server.tasksOf(PHONE_A)).toHaveLength(1);
  });
});

describe('M11 journeys: Talk (no saving)', () => {
  it('T-INT-14 Talk → card → Show → Speak → Stop → Flip → Back: right text, speech stops, back on the grid', async () => {
    const server = createFakeServer();
    const { speech } = await openApp(server);
    await fireEvent.press(screen.getByRole('tab', { name: 'Communicate' }));
    await press('I need a break.');
    expect(screen.getByRole('header', { name: 'I need a break.' })).toBeOnTheScreen();
    await press('Speak');
    expect(speech.spoken).toEqual(['I need a break.']);
    await press('Stop');
    expect(speech.getStatus()).toBe('idle');
    await press('Flip to show them');
    await press('Flip back');
    await press(/Back/);
    expect(await screen.findByRole('button', { name: 'I need a break.' })).toBeOnTheScreen();
  });

  it('T-INT-16 offline: the cards say so, but My phrase, Speak and the chat still work (no server needed)', async () => {
    const server = createFakeServer();
    server.offline = true;
    const { speech } = await openApp(server);
    await fireEvent.press(screen.getByRole('tab', { name: 'Communicate' }));
    expect(await screen.findByText(`The phrase cards could not be loaded. ${API_MESSAGES.network}`)).toBeOnTheScreen();
    await press('+ My phrase');
    await fireEvent.changeText(screen.getByLabelText('My phrase'), 'I use a wheelchair.');
    await press('Save and show');
    await press('Speak');
    expect(speech.spoken).toEqual(['I use a wheelchair.']);
    await press(/Back/);
    await press('Open chat');
    await fireEvent.changeText(await screen.findByLabelText('My message'), 'Hi');
    await press('Send');
    expect(screen.getByLabelText('Me: Hi')).toBeOnTheScreen();
  });

  it('T-INT-15 My phrase and chat: work fully and send no changes (reads only)', async () => {
    const server = createFakeServer();
    await openApp(server);
    await fireEvent.press(screen.getByRole('tab', { name: 'Communicate' }));
    await press('+ My phrase');
    await fireEvent.changeText(screen.getByLabelText('My phrase'), 'Please speak slowly.');
    await press('Save and show');
    expect(screen.getByRole('header', { name: 'Please speak slowly.' })).toBeOnTheScreen();
    await press(/Back/);
    await press('Open chat');
    await fireEvent.changeText(await screen.findByLabelText('My message'), 'Hello');
    await press('Send');
    expect(screen.getByLabelText('Me: Hello')).toBeOnTheScreen();
    // Nothing is saved anywhere: only reads. (The grid reads the cards again each time it opens:
    // finding M11-L1, harmless.)
    expect(server.requests.every((r) => r.method === 'GET')).toBe(true);
    expect(new Set(server.requests.map((r) => r.path.split('?')[0]))).toEqual(new Set(['/api/activities', '/api/phrases']));
  });
});
