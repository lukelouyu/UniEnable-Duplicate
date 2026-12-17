// M12 accessibility pass, automated part: visits every MVP screen of the real app (fake server,
// no network) and checks, on each one, the rules from AGENTS.md:
// - every button and tab has a role and a non-empty name (what a screen reader says);
// - every button and tab is at least 48 tall (minHeight, so it can grow with large text; a touch margin counts);
// - every text box has a visible-label name.
// This can't hear a screen reader or measure a real phone: see DEVELOPMENT_PROGRESS.md M12 for
// what was checked by hand and what still needs a device.
import {
  describe, expect, it, jest,
} from '@jest/globals';
import {
  fireEvent, render, screen, waitFor as settle,
} from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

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
import { toIsoDate } from '../../src/dates';
// eslint-disable-next-line import/first
import { createAppServices } from '../../src/services/appServices';
// eslint-disable-next-line import/first
import { createFakeSpeechService } from '../mocks/fakeServices';
// eslint-disable-next-line import/first
import { createFakeServer } from '../mocks/fakeServer';

/** A node of the rendered tree, as screen.toJSON() gives it. */
interface JsonNode { type: string; props: Record<string, unknown>; children: (JsonNode | string)[] | null; }

/** Every TextInput in a rendered tree. */
function textInputs(tree: unknown): JsonNode[] {
  if (!tree || typeof tree !== 'object') return [];
  if (Array.isArray(tree)) return tree.flatMap(textInputs);
  const node = tree as JsonNode;
  return [...(node.type === 'TextInput' ? [node] : []), ...(node.children ?? []).flatMap(textInputs)];
}

/** Problems found on one screen, as readable lines. */
function auditScreen(where: string): string[] {
  const problems: string[] = [];
  const controls = [...screen.queryAllByRole('button'), ...screen.queryAllByRole('tab')];
  expect(controls.length).toBeGreaterThan(0);
  for (const node of controls) {
    const name = String(node.props.accessibilityLabel ?? node.props['aria-label'] ?? '').trim();
    const style = StyleSheet.flatten(node.props.style) ?? {};
    // A control drawn smaller (e.g. the round "+") counts its invisible touch margin (hitSlop).
    const slop = node.props.hitSlop ?? {};
    const extra = typeof slop === 'number' ? 2 * slop : Number(slop.top ?? 0) + Number(slop.bottom ?? 0);
    const tall = Math.max(Number(style.minHeight ?? 0), Number(style.height ?? 0)) + extra;
    if (!name) problems.push(`${where}: a ${node.props.accessibilityRole ?? node.props.role} has no name`);
    if (tall < 48) problems.push(`${where}: "${name}" is ${tall} tall (needs 48)`);
  }
  for (const input of textInputs(screen.toJSON())) {
    if (!String(input.props.accessibilityLabel ?? '').trim()) problems.push(`${where}: a text box has no name`);
  }
  return problems;
}

const press = async (name: string | RegExp) => fireEvent.press(await screen.findByRole('button', { name }));

describe('M12 accessibility audit: every MVP screen', () => {
  it('T-A11Y-01 every button and tab has a name and is at least 48 tall; every text box is named', async () => {
    const server = createFakeServer();
    const today = toIsoDate();
    server.seed('phone-aaaa-1111', {
      name: 'Study session', date: today, durationMin: 30, importance: 3, urgency: 3, commitment: 3,
    });
    server.seed('phone-aaaa-1111', { name: 'Lecture', date: today, startTime: '10:00', endTime: '11:00' });
    const client = createApiClient({ baseUrl: 'http://127.0.0.1:9', getDeviceId: async () => 'phone-aaaa-1111', fetch: server.fetch });
    await render(<AppRoot services={{ ...createAppServices(client), speech: createFakeSpeechService() }} />);
    const problems: string[] = [];
    const visit = async (where: string, waitFor: () => Promise<unknown>) => { await waitFor(); problems.push(...auditScreen(where)); };

    // Home update (17 Dec 2026): the app opens on Home; its unbuilt actions open "not available yet".
    await visit('Home', async () => {
      await screen.findByRole('header', { name: 'What do you need to do?' });
      await settle(() => expect(screen.queryByText('Checking what’s next…')).toBeNull());
    });
    await press('Navigate');
    await visit('Not available yet', () => screen.findByRole('header', { name: 'Navigate' }));
    await press('Back');
    await press('Voice conversation');
    await visit('Chat from Home', () => screen.findByLabelText('My message'));
    await press(/Back/);
    await fireEvent.press(await screen.findByRole('tab', { name: 'Plan' }));

    await visit('Today', () => screen.findByRole('button', { name: /Study session/ }));
    await press('Add activity');
    await visit('Quick add', () => screen.findByRole('header', { name: 'Quick add' }));
    await press(/Back/);
    await press(/Study session/);
    await visit('Task details', () => screen.findByRole('button', { name: 'Mark done' }));
    await press('Delete activity');
    await visit('Delete dialog', () => screen.findByRole('button', { name: 'Cancel' }));
    await press('Cancel');
    await press('Mark done');
    await visit('Activity complete', () => screen.findByRole('header', { name: 'Activity complete' }));
    await press('Reopen activity');
    await press(/Back/);
    await press('Plan my day');
    await visit('Plan my day', () => screen.findByRole('button', { name: 'Use this plan' }));
    await press('Use this plan');
    await visit('Plan saved', () => screen.findByRole('header', { name: 'Plan saved' }));
    await press('Return to Today');

    await fireEvent.press(screen.getByRole('tab', { name: 'Communicate' }));
    await visit('Talk', () => screen.findByRole('button', { name: 'I need a break.' }));
    await press('I need a break.');
    await visit('Show phrase', () => screen.findByRole('button', { name: 'Speak' }));
    await press(/Back/);
    await press('+ My phrase');
    await visit('My phrase', () => screen.findByLabelText('My phrase'));
    await press(/Back/);
    await press('Open chat');
    await visit('Chat', () => screen.findByLabelText('My message'));
    await fireEvent.press(await screen.findByRole('tab', { name: /^Account/ }));
    await visit('Account', () => screen.findByRole('header', { name: /Account/ }));
    await press('Sign in');
    await visit('Sign in', () => screen.findByLabelText('Email'));
    await press(/Create an account/);
    await visit('Create an account', () => screen.findByLabelText('Email'));

    expect(problems).toEqual([]);
  });
});
