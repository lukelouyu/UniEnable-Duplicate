// Home "Up next today" card (Figma "01 · Home": 350 × 162, white, radius 20).
// Shows what it is told; HomeScreen decides the state from the task list.
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { C, F } from '../theme';

/** What the card shows. */
export type UpNextCardProps =
  | { state: 'loading' }
  | { state: 'empty' }
  | { state: 'error'; message: string; onRetry: () => void }
  | {
    state: 'ready';
    title: string;
    /** HH:mm. */
    start: string;
    /** HH:mm. */
    end: string;
    /** The room, when one is known. The API has no venue field, so the app leaves it out. */
    venue?: string;
    onDetails: () => void;
  };

const EYEBROW = 'Up next today';
// Figma: eyebrow 16 from the top and 18 from the left; Details 4 from the top and 10 from the right.
const card = {
  marginTop: 32, minHeight: 162, backgroundColor: C.paper, borderRadius: 20,
  paddingLeft: 18, paddingRight: 10, paddingTop: 4, paddingBottom: 18,
} as const;
const eyebrow = { fontFamily: F.bold, fontSize: 18, lineHeight: 22, color: C.primary } as const;
const eyebrowAlone = { ...eyebrow, marginTop: 12 } as const;
const plain = { fontFamily: F.regular, fontSize: 19, lineHeight: 26, color: C.ink, marginTop: 10, paddingRight: 8 } as const;

/**
 * The card.
 * @param props - The state to show.
 * @returns The card.
 */
export function UpNextCard(props: UpNextCardProps): React.JSX.Element {
  if (props.state === 'loading') {
    return (
      // Each state has its own key, so Android builds a new view: otherwise the loaded card keeps
      // the "busy" state (seen in the emulator's accessibility dump, 17 Dec 2026).
      <View key="loading" style={card} accessible accessibilityLabel={`${EYEBROW}. Checking what’s next…`} accessibilityState={{ busy: true }}>
        <Text style={eyebrowAlone}>{EYEBROW}</Text>
        <Text style={plain}>Checking what’s next…</Text>
      </View>
    );
  }
  if (props.state === 'empty') {
    return (
      <View key="empty" style={card}>
        <Text style={eyebrowAlone}>{EYEBROW}</Text>
        <Text style={plain}>Nothing else with a set time today.</Text>
      </View>
    );
  }
  if (props.state === 'error') {
    return (
      <View key="error" style={card}>
        <Text style={eyebrowAlone}>{EYEBROW}</Text>
        <Text style={[plain, { color: C.danger }]} accessibilityLiveRegion="polite">{props.message}</Text>
        <SmallButton title="Try again" label="Try again" onPress={props.onRetry} />
      </View>
    );
  }
  const times = `${props.start} – ${props.end}`;
  return (
    <View key="ready" style={card}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <Text style={eyebrow}>{EYEBROW}</Text>
        <SmallButton title="Details" label={`Details, ${props.title}`} onPress={props.onDetails} />
      </View>
      <Text style={{ fontFamily: F.bold, fontSize: 26, lineHeight: 32, color: C.ink, marginTop: -3, paddingRight: 8 }}>{props.title}</Text>
      <Text style={{ fontFamily: F.regular, fontSize: 19, lineHeight: 23, color: C.muted, marginTop: 13, paddingRight: 8 }}>
        {props.venue ? `${times}   ·   ${props.venue}` : times}
      </Text>
    </View>
  );
}

/** The card's small text button (Figma: 99 × 48, radius 12, Bold 19 blue). */
function SmallButton({ title, label, onPress }: { title: string; label: string; onPress: () => void }): React.JSX.Element {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => ({
        minHeight: 48, minWidth: 99, paddingHorizontal: 17, borderRadius: 12,
        alignItems: 'center', justifyContent: 'center', backgroundColor: C.paper, opacity: pressed ? 0.7 : 1,
      })}
    >
      <Text style={{ fontFamily: F.bold, fontSize: 19, lineHeight: 24, color: C.primary }}>{title}</Text>
    </Pressable>
  );
}
