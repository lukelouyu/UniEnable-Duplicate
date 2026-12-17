// M2: the Talk grid, against fake phrase services.
import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { API_MESSAGES, ApiUnavailableError } from '../../src/apiErrors';
import { PhraseCard } from '../../src/components/PhraseCard';
import { TalkScreen, type TalkScreenProps } from '../../src/screens/TalkScreen';
import { ServiceProvider } from '../../src/services/ServiceContext';
import type { PhraseService } from '../../src/services/contracts';
import type { Phrase } from '../../src/types';
import { SEED_PHRASES } from '../fixtures/phrases';
import { createFakePhraseService, createFakeServices } from '../mocks/fakeServices';

async function show(props: TalkScreenProps = {}, phrases: PhraseService = createFakePhraseService()) {
  await render(
    <ServiceProvider services={{ ...createFakeServices(), phrases }}>
      <TalkScreen {...props} />
    </ServiceProvider>,
  );
}

const MINE: Phrase = { id: 'my-1', group: 'Talking', icon: '💬', label: 'Please speak slowly.', text: 'Please speak slowly.' };

describe('Talk grid', () => {
  it('T-TALK-01 nine cards, named by their full sentence, under three category headings', async () => {
    await show();
    for (const p of SEED_PHRASES) expect(await screen.findByRole('button', { name: p.text })).toBeOnTheScreen();
    expect(screen.getAllByRole('button', { name: /./ }).filter((b) => SEED_PHRASES.some((p) => p.text === b.props.accessibilityLabel))).toHaveLength(9);
    ['Help', 'Talking', 'Breaks'].forEach((g) => expect(screen.getByRole('header', { name: g })).toBeOnTheScreen());
    expect(screen.getByText('I need help')).toBeOnTheScreen(); // the short label is on the card
  });

  it('T-TALK-07 no "Tap a card to show it big." line (owner, 17 Dec)', async () => {
    await show();
    await screen.findByRole('button', { name: SEED_PHRASES[0].text });
    expect(screen.queryByText('Tap a card to show it big.', { includeHiddenElements: true })).toBeNull();
  });

  it('T-TALK-02 pressing a card hands exactly that phrase to onShow', async () => {
    const onShow = jest.fn();
    await show({ onShow });
    await fireEvent.press(await screen.findByRole('button', { name: 'Could you repeat that?' }));
    expect(onShow).toHaveBeenCalledWith(SEED_PHRASES[6]);
    expect(onShow).toHaveBeenCalledTimes(1);
  });

  it('T-TALK-03 loading is busy; an error says so and Try again reloads', async () => {
    await show({}, { list: () => new Promise<Phrase[]>(() => undefined) });
    expect(screen.getByLabelText('Loading phrases')).toBeBusy();
    await screen.unmount();
    const phrases = createFakePhraseService();
    phrases.failWith(new Error('offline'));
    await show({}, phrases);
    expect(await screen.findByText('The phrase cards could not be loaded.')).toBeOnTheScreen();
    expect(screen.getByText('The phrase cards could not be loaded.')).toBeOnTheScreen(); // non-API error: general words
    phrases.failWith(null);
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('button', { name: 'I need assistance.' })).toBeOnTheScreen();
  });

  it('T-TALK-07 an api.ts error adds its plain words (e.g. offline)', async () => {
    const phrases = createFakePhraseService();
    phrases.failWith(new ApiUnavailableError('network', API_MESSAGES.network));
    await show({}, phrases);
    expect(await screen.findByText(`The phrase cards could not be loaded. ${API_MESSAGES.network}`)).toBeOnTheScreen();
  });

  it('T-TALK-04 no cards at all: a plain message', async () => {
    await show({}, createFakePhraseService([]));
    expect(await screen.findByText(/There are no phrase cards yet/)).toBeOnTheScreen();
  });

  it('T-TALK-05 My phrases come first, under their own heading; + My phrase opens the form', async () => {
    const onAddPhrase = jest.fn();
    await show({ myPhrases: [MINE], onAddPhrase }, createFakePhraseService([]));
    expect(screen.getByRole('header', { name: 'My phrases' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Please speak slowly.' })).toBeOnTheScreen();
    expect(screen.queryByText(/There are no phrase cards yet/)).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: '+ My phrase' }));
    expect(onAddPhrase).toHaveBeenCalled();
  });

  it('T-TALK-06 an answer arriving after leaving the screen is ignored (no update warning)', async () => {
    let resolve: (p: Phrase[]) => void = () => undefined;
    const slow: PhraseService = { list: () => new Promise((r) => { resolve = r; }) };
    const errors = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await show({}, slow);
    await screen.unmount();
    resolve([...SEED_PHRASES]);
    await new Promise((r) => { setTimeout(r, 0); });
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });

  it('T-CARD-P1 a long phrase wraps: the card has a min height, not a fixed one', async () => {
    const long = { ...MINE, label: 'word '.repeat(40), text: 'word '.repeat(40) };
    await render(<PhraseCard phrase={long} onPress={() => undefined} />);
    const card = screen.getByRole('button');
    const style = Object.assign({}, ...[card.props.style].flat(3).filter(Boolean));
    expect(style.minHeight).toBe(188);
    expect(style.height).toBeUndefined();
    expect(screen.getByText(long.label).props.numberOfLines).toBeUndefined();
  });
});
