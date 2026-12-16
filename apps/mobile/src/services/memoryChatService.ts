// The ChatService the app runs with (M5): the Me / Them conversation, kept in memory only.
// Never uploaded, never saved on the phone; it is gone when the app closes (or on Clear).
import type { ChatMessage, ChatService, Speaker } from './contracts';

/** Most characters in one message, so a message stays readable on one screen. */
export const CHAT_MESSAGE_MAX = 500;

/**
 * Makes the in-memory chat.
 * @returns A new, empty chat.
 */
export function createMemoryChatService(): ChatService {
  let messages: readonly ChatMessage[] = [];
  let nextId = 1;
  return {
    list: () => messages,
    send(speaker: Speaker, text: string) {
      const trimmed = text.trim();
      if (!trimmed) return null;
      const message: ChatMessage = { id: `message-${nextId}`, speaker, text: trimmed.slice(0, CHAT_MESSAGE_MAX) };
      nextId += 1;
      messages = [...messages, message];
      return message;
    },
    clear() { messages = []; },
  };
}
