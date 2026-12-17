// M5: the Me / Them conversation.
import { describe, expect, it, jest } from '@jest/globals';
import {
  fireEvent, render, screen, within,
} from '@testing-library/react-native';
import React from 'react';
import { Keyboard, ScrollView } from 'react-native';
import { ChatScreen } from '../../src/screens/ChatScreen';
import { TalkFlow } from '../../src/screens/TalkFlow';
import type { ChatService } from '../../src/services/contracts';
import { createMemoryChatService } from '../../src/services/memoryChatService';
import { ServiceProvider } from '../../src/services/ServiceContext';
import { createFakeServices } from '../mocks/fakeServices';

async function open(chat: ChatService = createMemoryChatService(), onBack = jest.fn()) {
  await render(
    <ServiceProvider services={{ ...createFakeServices(), chat }}>
      <ChatScreen onBack={onBack} />
    </ServiceProvider>,
  );
  return { chat, onBack };
}

const type = async (label: string, text: string) => fireEvent.changeText(screen.getByLabelText(label), text);

describe('Conversation', () => {
  it('DEF-002 dismisses the keyboard when going back from a draft', async () => {
    const dismiss = jest.spyOn(Keyboard, 'dismiss');
    try {
      const { onBack } = await open();
      await type('My message', 'Which room?');
      await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
      expect(dismiss).toHaveBeenCalled();
      expect(onBack).toHaveBeenCalledTimes(1);
    } finally {
      dismiss.mockRestore();
    }
  });

  it('OBS-03 the message box and Send stay below the scrolling messages, above the keyboard', async () => {
    const chat = createMemoryChatService();
    for (let i = 0; i < 12; i += 1) chat.send(i % 2 ? 'them' : 'me', `Message ${i}`);
    await open(chat);
    const messages = screen.getByTestId('chat-messages');
    const composer = screen.getByTestId('chat-composer');
    expect(within(messages).queryByRole('button', { name: 'Send' })).toBeNull();
    expect(within(messages).queryByLabelText('My message')).toBeNull();
    expect(within(composer).getByRole('button', { name: 'Send' })).toBeTruthy();
    expect(within(composer).getByLabelText('My message')).toBeTruthy();
    expect(within(messages).getByText('Message 11')).toBeTruthy();
  });

  it('OBS-03 the messages scroll to the newest one when the list grows, so what was just sent is in view', async () => {
    const scrollToEnd = jest.spyOn(ScrollView.prototype, 'scrollToEnd').mockImplementation(() => undefined);
    try {
      await open();
      await type('My message', 'Which room?');
      await fireEvent.press(screen.getByRole('button', { name: 'Send' }));
      await fireEvent(screen.getByTestId('chat-messages'), 'contentSizeChange', 400, 2000);
      expect(scrollToEnd).toHaveBeenCalled();
    } finally {
      scrollToEnd.mockRestore();
    }
  });

  it('T-CHAT-01 empty at first; Send is disabled until there is text (spaces do not count)', async () => {
    await open();
    expect(screen.getByText(/No messages yet/)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
    await type('My message', '   ');
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
  });

  it('T-CHAT-02 Me and Them take turns, in order, each named; the box empties after Send', async () => {
    const { chat } = await open();
    await fireEvent.press(screen.getByRole('button', { name: 'Them is writing' }));
    await type('Their message', 'How can I help?');
    await fireEvent.press(screen.getByRole('button', { name: 'Send' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Me is writing' }));
    await type('My message', ' Where is the nearest lift? ');
    await fireEvent.press(screen.getByRole('button', { name: 'Send' }));
    expect(screen.getByLabelText('Them: How can I help?')).toBeOnTheScreen();
    expect(screen.getByLabelText('Me: Where is the nearest lift?')).toBeOnTheScreen();
    expect(chat.list().map((m) => m.speaker)).toEqual(['them', 'me']);
    expect(screen.getByLabelText('My message').props.value).toBe('');
  });

  it('T-CHAT-03 a long message wraps and the box limits it to 500', async () => {
    await open();
    expect(screen.getByLabelText('My message').props.maxLength).toBe(500);
    expect(screen.getByLabelText('My message').props.multiline).toBe(true);
  });

  it('T-CHAT-04 Clear asks first; Keep it keeps everything', async () => {
    const chat = createMemoryChatService();
    chat.send('me', 'Hello');
    await open(chat);
    await fireEvent.press(screen.getByRole('button', { name: 'Clear conversation' }));
    expect(screen.getByText('Clear the whole conversation? This can’t be undone.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Keep it' }));
    expect(chat.list()).toHaveLength(1);
    expect(screen.getByLabelText('Me: Hello')).toBeOnTheScreen();
  });

  it('T-CHAT-05 Yes, clear it empties the conversation', async () => {
    const chat = createMemoryChatService();
    chat.send('them', 'Hi');
    await open(chat);
    await fireEvent.press(screen.getByRole('button', { name: 'Clear conversation' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Yes, clear it' }));
    expect(chat.list()).toEqual([]);
    expect(screen.getByText(/No messages yet/)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Clear conversation' })).toBeNull();
  });

  it('T-CHAT-06 no HTTP: sending never calls fetch', async () => {
    const fetchSpy = jest.fn();
    const original = globalThis.fetch;
    globalThis.fetch = fetchSpy as never;
    await open();
    await type('My message', 'Hello');
    await fireEvent.press(screen.getByRole('button', { name: 'Send' }));
    expect(fetchSpy).not.toHaveBeenCalled();
    globalThis.fetch = original;
  });

  it('T-CHAT-07 from Talk: Open chat → Back to the grid; messages are still there next time', async () => {
    const chat = createMemoryChatService();
    await render(
      <ServiceProvider services={{ ...createFakeServices(), chat }}>
        <TalkFlow myPhrases={[]} onAddMyPhrase={() => undefined} />
      </ServiceProvider>,
    );
    await fireEvent.press(await screen.findByRole('button', { name: 'Open chat' }));
    await type('My message', 'Thank you!');
    await fireEvent.press(screen.getByRole('button', { name: 'Send' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(await screen.findByRole('header', { name: 'Talk' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Open chat' }));
    expect(screen.getByLabelText('Me: Thank you!')).toBeOnTheScreen();
  });
});
