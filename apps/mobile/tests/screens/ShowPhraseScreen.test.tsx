// M3a: Show Phrase.
import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { AccessibilityInfo } from 'react-native';
import { ShowPhraseScreen } from '../../src/screens/ShowPhraseScreen';
import { TalkFlow } from '../../src/screens/TalkFlow';
import { ServiceProvider } from '../../src/services/ServiceContext';
import { S } from '../../src/theme';
import { SEED_PHRASES } from '../fixtures/phrases';
import type { SpeechService } from '../../src/services/contracts';
import type { Phrase } from '../../src/types';
import { createFakeServices, createFakeSpeechService, type FakeSpeechService } from '../mocks/fakeServices';

async function renderShow(
  phrase: Phrase | null,
  onBack: () => void = () => undefined,
  speech: SpeechService = createFakeSpeechService(),
): Promise<void> {
  await render(
    <ServiceProvider services={{ ...createFakeServices(), speech }}>
      <ShowPhraseScreen phrase={phrase} onBack={onBack} />
    </ServiceProvider>,
  );
}

describe('Show Phrase', () => {
  it('T-SHOW-01 shows the full sentence (not the short label), big, and announces it once', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => undefined);
    await renderShow(SEED_PHRASES[0]);
    const big = screen.getByRole('header', { name: 'I need assistance.' });
    expect(big).toHaveStyle({ fontSize: S.bigMessage.fontSize, color: S.bigMessage.color });
    expect(screen.queryByText('I need help')).toBeNull();
    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith('I need assistance.');
    announce.mockRestore();
  });

  it('T-SHOW-02 a long custom phrase wraps (no line limit)', async () => {
    const long = { ...SEED_PHRASES[0], text: 'Please speak slowly and face me, I lip-read. '.repeat(4).trim() };
    await renderShow(long);
    expect(screen.getByRole('header').props.numberOfLines).toBeUndefined();
  });

  it.each([null, { ...SEED_PHRASES[0], text: '   ' }])('T-SHOW-03 missing or blank phrase: plain message, Back still works (%o)', async (phrase) => {
    const onBack = jest.fn();
    await renderShow(phrase, onBack);
    expect(screen.getByText('This phrase could not be shown. Go back and choose another.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Speak' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(onBack).toHaveBeenCalled();
  });

  it('T-SHOW-04 from the grid: card → shown big → Back returns to the grid', async () => {
    await render(
      <ServiceProvider services={createFakeServices()}>
        <TalkFlow myPhrases={[]} onAddMyPhrase={() => undefined} />
      </ServiceProvider>,
    );
    await fireEvent.press(await screen.findByRole('button', { name: 'I need a quiet space.' }));
    expect(screen.getByRole('header', { name: 'I need a quiet space.' })).toBeOnTheScreen();
    expect(screen.queryByRole('header', { name: 'Talk' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(await screen.findByRole('header', { name: 'Talk' })).toBeOnTheScreen();
  });
});

describe('Speak and Flip (M3b)', () => {
  it('T-SPK-01 Speak says the full sentence; the button becomes Stop, then Speak again when done', async () => {
    const speech = createFakeSpeechService();
    await renderShow(SEED_PHRASES[1], undefined, speech);
    await fireEvent.press(screen.getByRole('button', { name: 'Speak' }));
    expect(speech.spoken).toEqual(['Where is the accessible entrance?']);
    expect(screen.getByRole('button', { name: 'Stop' })).toBeOnTheScreen();
    speech.finish();
    expect(await screen.findByRole('button', { name: 'Speak' })).toBeOnTheScreen();
  });

  it('T-SPK-02 Stop ends speech; pressing Speak twice never overlaps', async () => {
    const speech = createFakeSpeechService();
    await renderShow(SEED_PHRASES[0], undefined, speech);
    await fireEvent.press(screen.getByRole('button', { name: 'Speak' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Stop' }));
    expect(speech.getStatus()).toBe('idle');
    expect(await screen.findByRole('button', { name: 'Speak' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Speak' }));
    expect(speech.spoken).toHaveLength(2);
    expect(speech.getStatus()).toBe('speaking');
  });

  it('T-SPK-03 no speech on this device: a plain message, the phrase is still shown', async () => {
    const speech = createFakeSpeechService(false);
    await renderShow(SEED_PHRASES[0], undefined, speech);
    await fireEvent.press(screen.getByRole('button', { name: 'Speak' }));
    expect(screen.getByText('This device can’t read phrases aloud. You can still show the phrase.')).toBeOnTheScreen();
    expect(speech.spoken).toEqual([]);
    expect(screen.getByRole('header', { name: 'I need assistance.' })).toBeOnTheScreen();
  });

  it('T-SPK-04 speaking fails: plain message, Speak comes back', async () => {
    const failing: SpeechService = {
      isAvailable: true, getStatus: () => 'idle', stop: async () => undefined,
      speak: () => Promise.reject(new Error('engine')),
    };
    await renderShow(SEED_PHRASES[0], undefined, failing);
    await fireEvent.press(screen.getByRole('button', { name: 'Speak' }));
    expect(await screen.findByText('The phrase couldn’t be read aloud. Please try again.')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Speak' })).toBeOnTheScreen();
  });

  it('T-SPK-05 leaving the screen while speaking stops speech', async () => {
    const speech: FakeSpeechService = createFakeSpeechService();
    await renderShow(SEED_PHRASES[0], undefined, speech);
    await fireEvent.press(screen.getByRole('button', { name: 'Speak' }));
    await screen.unmount();
    expect(speech.getStatus()).toBe('idle');
  });

  it('T-FLIP-01 Flip turns the sentence upside down; Flip back undoes it', async () => {
    await renderShow(SEED_PHRASES[0]);
    const text = () => screen.getByRole('header', { name: 'I need assistance.' });
    expect(text()).not.toHaveStyle({ transform: [{ rotate: '180deg' }] });
    await fireEvent.press(screen.getByRole('button', { name: 'Flip to show them' }));
    expect(text()).toHaveStyle({ transform: [{ rotate: '180deg' }] });
    await fireEvent.press(screen.getByRole('button', { name: 'Flip back' }));
    expect(text()).not.toHaveStyle({ transform: [{ rotate: '180deg' }] });
  });
});

