// Conversation (M5, Figma "Talk · shared conversation"): a typed Me / Them chat on one phone.
// Pick who is writing, type, Send. Clear asks first. Kept in memory only (ChatService).
// Track E (voiceEnabled): a microphone button turns speech into text in the message box, as a
// draft the student checks and edits before Send. Without a microphone the chat works as before.
import React, { useEffect, useRef, useState } from 'react';
import {
  Keyboard, KeyboardAvoidingView, ScrollView, Text, TextInput, View,
} from 'react-native';
import { BackButton } from '../components/FormFields';
import { Chip, InfoBanner, InlineError, PrimaryButton } from '../components/UI';
import type { ChatMessage, Speaker } from '../services/contracts';
import { CHAT_MESSAGE_MAX } from '../services/memoryChatService';
import { useServices } from '../services/ServiceContext';
import { MIC_DENIED } from '../services/speechRecognitionService';
import { useSpokenHint } from '../voice/spokenHints';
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
  const { chat, voice, speech } = useServices();
  const hint = useSpokenHint(voice?.preferences, speech);
  // Track E: 'off' after "Continue without a mic" (or when this phone can't listen).
  const [mic, setMic] = useState<'idle' | 'listening' | 'denied' | 'off'>(voice?.recognition.isAvailable ? 'idle' : 'off');
  const [heard, setHeard] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const draftBase = useRef('');
  useEffect(() => () => { if (voice) voice.recognition.stop(); }, [voice]);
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

  async function listen(): Promise<void> {
    if (!voice) return;
    setMicError(null);
    if (await voice.recognition.requestPermission() !== 'granted') { setMic('denied'); return; }
    setSpeaker('me'); // what the student says is their own message
    draftBase.current = draft.trim();
    setHeard(false);
    setMic('listening');
    hint('Listening');
    try {
      await voice.recognition.start({
        onText: (text) => {
          const base = draftBase.current;
          setDraft(base && text ? `${base} ${text}` : base || text);
          if (text) setHeard(true);
        },
        onError: (message) => {
          if (message === MIC_DENIED) setMic('denied');
          setMicError(message === MIC_DENIED ? null : message);
        },
        onEnd: () => {
          setMic((m) => (m === 'listening' ? 'idle' : m));
          hint('Stopped listening');
        },
      });
    } catch (e) {
      setMic('idle');
      setMicError(e instanceof Error ? e.message : 'Listening couldn’t start. Try again, or type instead.');
    }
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
        {voice?.recognition.isAvailable && (
          <Text style={S.muted}>
            Speak to type turns your words into text on this phone. UniEnable doesn’t record or save what you say.
            Ask before you listen to another person.
          </Text>
        )}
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
        {mic === 'listening' && (
          <Text style={S.body} accessibilityLiveRegion="polite">Listening… speak now, then press Stop listening.</Text>
        )}
        {mic === 'idle' && heard && (
          <Text style={S.muted} accessibilityLiveRegion="polite">Check the words, then press Send. You can edit them first.</Text>
        )}
        {micError && <InlineError>{micError}</InlineError>}
        {mic === 'denied' && (
          <View accessibilityRole="alert" style={[S.card, { gap: 12 }]}>
            <Text style={S.h3}>Microphone unavailable</Text>
            <Text style={S.body}>{MIC_DENIED}</Text>
            <PrimaryButton title="Continue without a mic" variant="outline" onPress={() => setMic('off')} />
          </View>
        )}
        <PrimaryButton title="Send" onPress={send} disabled={!canSend} />
        {(mic === 'idle' || mic === 'listening') && (
          <PrimaryButton
            title={mic === 'listening' ? 'Stop listening' : 'Speak to type'}
            label={mic === 'listening' ? 'Stop listening' : 'Speak to type my message'}
            variant="quiet"
            onPress={() => { if (mic === 'listening') voice?.recognition.stop(); else void listen(); }}
          />
        )}
      </View>
    </KeyboardAvoidingView>
  );
}
