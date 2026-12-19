// Track E: the microphone in Voice conversation, "Continue without a mic", and Audio help.
import { describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { AccessibilityInfo } from 'react-native';
import { AudioHelpScreen } from '../../src/screens/AudioHelpScreen';
import { ChatScreen } from '../../src/screens/ChatScreen';
import type {
  MicPermission, SpeechRecognitionHandlers, SpeechRecognitionService,
} from '../../src/services/contracts';
import { createMemoryChatService } from '../../src/services/memoryChatService';
import { ServiceProvider } from '../../src/services/ServiceContext';
import { MIC_DENIED, NOTHING_HEARD } from '../../src/services/speechRecognitionService';
import { createAudioPreferences } from '../../src/voice/spokenHints';
import { createFakeServices, createFakeSpeechService } from '../mocks/fakeServices';

function fakeRecognition(permission: MicPermission = 'granted', isAvailable = true) {
  let handlers: SpeechRecognitionHandlers | null = null;
  const service: SpeechRecognitionService = {
    isAvailable,
    requestPermission: jest.fn(async () => permission),
    start: jest.fn(async (h: SpeechRecognitionHandlers) => { handlers = h; }),
    stop: jest.fn(() => { handlers?.onEnd(); }),
  };
  return {
    service,
    hear: (text: string, final = false) => act(() => { handlers?.onText(text, final); }),
    end: () => act(() => { handlers?.onEnd(); }),
    fail: (message: string) => act(() => { handlers?.onError(message); handlers?.onEnd(); }),
  };
}

async function open(recognition?: SpeechRecognitionService, hintsOn = false) {
  const chat = createMemoryChatService();
  const speech = createFakeSpeechService();
  const preferences = createAudioPreferences();
  preferences.setSpokenHints(hintsOn);
  const services = createFakeServices({
    chat, speech, ...(recognition ? { voice: { recognition, preferences } } : {}),
  });
  await render(<ServiceProvider services={services}><ChatScreen onBack={jest.fn()} /></ServiceProvider>);
  return { chat, speech };
}

const micButton = () => screen.getByRole('button', { name: 'Speak to type my message' });

describe('Voice conversation (voiceEnabled)', () => {
  it('T-VOI-10 without the voice service (flag off) there is no microphone and no permission prompt', async () => {
    await open();
    expect(screen.queryByRole('button', { name: 'Speak to type my message' })).toBeNull();
  });

  it('T-VOI-11 on a phone that cannot listen, the chat stays typed only', async () => {
    const r = fakeRecognition('granted', false);
    await open(r.service);
    expect(screen.queryByRole('button', { name: 'Speak to type my message' })).toBeNull();
    expect(r.service.requestPermission).not.toHaveBeenCalled();
  });

  it('T-VOI-12 recognised words become an editable Me draft; nothing is sent until Send', async () => {
    const r = fakeRecognition();
    const { chat } = await open(r.service);
    await fireEvent.press(screen.getByRole('button', { name: 'Them is writing' }));
    await fireEvent.press(micButton());
    expect(r.service.requestPermission).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Listening… speak now, then press Stop listening.')).toBeOnTheScreen();
    await r.hear('where is');
    await r.hear('where is the lift', true);
    await fireEvent.press(screen.getByRole('button', { name: 'Stop listening' }));
    const box = screen.getByLabelText('My message');
    expect(box.props.value).toBe('where is the lift');
    expect(chat.list()).toHaveLength(0);
    expect(screen.getByText('Check the words, then press Send. You can edit them first.')).toBeOnTheScreen();
    await fireEvent.changeText(box, 'Where is the nearest lift?');
    await fireEvent.press(screen.getByRole('button', { name: 'Send' }));
    expect(chat.list()).toEqual([expect.objectContaining({ speaker: 'me', text: 'Where is the nearest lift?' })]);
  });

  it('T-VOI-13 permission denied: a plain message and Continue without a mic; typing still works', async () => {
    const r = fakeRecognition('denied');
    const { chat } = await open(r.service);
    await fireEvent.press(micButton());
    expect(screen.getByText(MIC_DENIED)).toBeOnTheScreen();
    expect(r.service.start).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Continue without a mic' }));
    expect(screen.queryByText(MIC_DENIED)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Speak to type my message' })).toBeNull();
    await fireEvent.changeText(screen.getByLabelText('My message'), 'Thank you');
    await fireEvent.press(screen.getByRole('button', { name: 'Send' }));
    expect(chat.list()).toHaveLength(1);
  });

  it('T-VOI-14 a recognition error is shown in plain words and the mic can be tried again', async () => {
    const r = fakeRecognition();
    await open(r.service);
    await fireEvent.press(micButton());
    await r.fail(NOTHING_HEARD);
    expect(screen.getByText(NOTHING_HEARD)).toBeOnTheScreen();
    expect(micButton()).toBeOnTheScreen();
  });

  it('T-VOI-15 spoken hints: said when on, never while a screen reader runs', async () => {
    const r = fakeRecognition();
    const { speech } = await open(r.service, true);
    await fireEvent.press(micButton());
    expect(speech.spoken).toContain('Listening');

    const reader = jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(true);
    try {
      const r2 = fakeRecognition();
      const second = await open(r2.service, true);
      await act(async () => { await Promise.resolve(); });
      await fireEvent.press(screen.getAllByRole('button', { name: 'Speak to type my message' }).at(-1) as never);
      expect(second.speech.spoken).not.toContain('Listening');
    } finally {
      reader.mockRestore();
    }
  });
});

describe('Audio help (voiceEnabled)', () => {
  it('T-VOI-20 explains the screen reader, then lets the student choose spoken hints (off by default)', async () => {
    const preferences = createAudioPreferences();
    const onDone = jest.fn();
    await render(<AudioHelpScreen preferences={preferences} onDone={onDone} />);
    expect(screen.getByRole('header', { name: 'Audio help' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Audio preferences' }));
    expect(screen.getByText('Spoken hints are off.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Turn on spoken hints' }));
    expect(preferences.spokenHints()).toBe(true);
    expect(screen.getByText('Spoken hints are on.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Keep hints off' }));
    expect(preferences.spokenHints()).toBe(false);
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Done' }));
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});
