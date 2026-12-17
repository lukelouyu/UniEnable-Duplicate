// Conversation (M5, Figma "Talk · shared conversation"): a typed Me / Them chat on one phone.
// Pick who is writing, type, Send. Clear asks first. Kept in memory only (ChatService).
// Voice (listen, record, play) is not part of M5.
import React, { useRef, useState } from 'react';
import {
  Keyboard, KeyboardAvoidingView, ScrollView, Text, TextInput, View,
} from 'react-native';
import { BackButton } from '../components/FormFields';
import { Chip, InfoBanner, PrimaryButton } from '../components/UI';
import type { ChatMessage, Speaker } from '../services/contracts';
import { CHAT_MESSAGE_MAX } from '../services/memoryChatService';
import { useServices } from '../services/ServiceContext';
import { C, S, SIZE } from '../theme';

/** Who is shown as the writer of a message (glossary: Me / Them). */
const SPEAKER_NAME: Record<Speaker, string> = { me: 'Me', them: 'Them' };

/** Props of ChatScreen. */
export interface ChatScreenProps {
  onBack: () => void;
  /** A note shown under the heading (Home's Voice conversation explains listening isn't ready). */
  note?: string;
}

/**
 * One chat bubble: Me on the right, Them on the left, each with its name above.
 * @param props - The message.
 * @returns The bubble.
 */
function Bubble({ message }: { message: ChatMessage }): React.JSX.Element {
  const mine = message.speaker === 'me';
  return (
    <View
      accessible
      accessibilityLabel={`${SPEAKER_NAME[message.speaker]}: ${message.text}`}
      style={{ alignItems: mine ? 'flex-end' : 'flex-start', gap: 4 }}
    >
      <Text style={S.small}>{SPEAKER_NAME[message.speaker]}</Text>
      <View style={{
        maxWidth: '85%', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10,
        backgroundColor: mine ? C.primaryLight : C.paper,
      }}
      >
        <Text style={S.body}>{message.text}</Text>
      </View>
    </View>
  );
}

/**
 * The Conversation screen.
 * @param props - What Back does.
 * @returns The screen.
 */
export function ChatScreen({ onBack, note }: ChatScreenProps): React.JSX.Element {
  const { chat } = useServices();
  const [messages, setMessages] = useState<readonly ChatMessage[]>(() => chat.list());
  const [speaker, setSpeaker] = useState<Speaker>('me');
  const [draft, setDraft] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  // How many messages were on screen at the last scroll, so only a new message scrolls the list.
  const shownCount = useRef(messages.length);

  /** Brings the newest message into view after one is added (OBS-03). */
  function onContentSizeChange(): void {
    if (messages.length > shownCount.current) scrollRef.current?.scrollToEnd({ animated: true });
    shownCount.current = messages.length;
  }

  function send(): void {
    if (chat.send(speaker, draft)) {
      setDraft('');
      setMessages(chat.list());
    }
  }

  function clear(): void {
    chat.clear();
    setMessages(chat.list());
    setConfirmClear(false);
  }

  const canSend = draft.trim() !== '';

  return (
    // The message box and Send sit below the scrolling messages and move up with the keyboard,
    // so Send is always reachable while typing (OBS-03).
    <KeyboardAvoidingView style={S.flex} behavior="padding">
      <ScrollView
        ref={scrollRef}
        testID="chat-messages"
        onContentSizeChange={onContentSizeChange} contentContainerStyle={S.scroll} keyboardShouldPersistTaps="handled">
        <BackButton onPress={() => { Keyboard.dismiss(); onBack(); }} />
        <Text accessibilityRole="header" style={S.h1}>Conversation</Text>
        {note ? <InfoBanner tone="info">{note}</InfoBanner> : null}
        <View style={S.wrap} accessibilityLabel="Who is writing">
          <Chip title="Me (typing)" label="Me is writing" selected={speaker === 'me'} onPress={() => setSpeaker('me')} />
          <Chip title="Them (writing)" label="Them is writing" selected={speaker === 'them'} onPress={() => setSpeaker('them')} />
        </View>

        {messages.length === 0
          ? <Text style={S.muted}>No messages yet. Type below and press Send.</Text>
          : messages.map((m) => <Bubble key={m.id} message={m} />)}

        {messages.length > 0 && !confirmClear && (
          <PrimaryButton title="Clear conversation" variant="outline" onPress={() => setConfirmClear(true)} />
        )}
        {confirmClear && (
          <View accessibilityRole="alert" style={[S.card, { gap: 12 }]}>
            <Text style={S.body}>Clear the whole conversation? This can’t be undone.</Text>
            <PrimaryButton title="Yes, clear it" onPress={clear} />
            <PrimaryButton title="Keep it" variant="outline" onPress={() => setConfirmClear(false)} />
          </View>
        )}
        <Text style={S.muted}>This conversation stays on this phone and is gone when you close the app.</Text>
      </ScrollView>
      <View
        testID="chat-composer"
        style={{
        gap: 8, paddingHorizontal: SIZE.screenPadding, paddingVertical: 8, borderTopWidth: 1, borderTopColor: C.border,
      }}
      >
        <Text style={S.label}>{speaker === 'me' ? 'My message' : 'Their message'}</Text>
        <TextInput
          accessibilityLabel={speaker === 'me' ? 'My message' : 'Their message'}
          value={draft}
          onChangeText={setDraft}
          placeholder="Type a message…"
          placeholderTextColor={C.muted}
          multiline
          maxLength={CHAT_MESSAGE_MAX}
          style={S.field}
        />
        <PrimaryButton title="Send" onPress={send} disabled={!canSend} />
      </View>
    </KeyboardAvoidingView>
  );
}
