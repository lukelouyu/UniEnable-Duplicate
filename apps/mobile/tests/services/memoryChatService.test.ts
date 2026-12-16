// M5: the in-memory chat.
import { describe, expect, it } from '@jest/globals';
import { CHAT_MESSAGE_MAX, createMemoryChatService } from '../../src/services/memoryChatService';

describe('memory chat', () => {
  it('T-CHATS-01 keeps Me / Them in order; trims; blank text adds nothing', () => {
    const chat = createMemoryChatService();
    expect(chat.send('me', '   ')).toBeNull();
    chat.send('them', ' How can I help? ');
    chat.send('me', 'Where is the nearest lift?');
    expect(chat.list().map((m) => [m.speaker, m.text])).toEqual([['them', 'How can I help?'], ['me', 'Where is the nearest lift?']]);
    expect(new Set(chat.list().map((m) => m.id)).size).toBe(2);
  });

  it('T-CHATS-02 500 characters kept; longer is cut at 500 (BVA)', () => {
    const chat = createMemoryChatService();
    expect(chat.send('me', 'a'.repeat(500))?.text).toHaveLength(500);
    expect(chat.send('me', 'b'.repeat(501))?.text).toHaveLength(CHAT_MESSAGE_MAX);
  });

  it('T-CHATS-03 clear empties it; each chat is separate', () => {
    const a = createMemoryChatService();
    const b = createMemoryChatService();
    a.send('me', 'Hi');
    expect(b.list()).toEqual([]);
    a.clear();
    expect(a.list()).toEqual([]);
  });
});
