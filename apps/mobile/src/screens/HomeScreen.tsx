// Home: the screen UniEnable opens on (Figma "01 · Home", 390 × 844).
// Positions below are the Figma ones, as gaps between boxes so large text pushes things down
// instead of overlapping. Saved data comes only from the activity service (never the phone).
import React, { useCallback, useEffect, useState } from 'react';
import {
  AppState, Pressable, ScrollView, Text, useWindowDimensions, View,
} from 'react-native';
import { CalendarBlankIcon } from 'phosphor-react-native/src/icons/CalendarBlank';
import { ChatsCircleIcon } from 'phosphor-react-native/src/icons/ChatsCircle';
import { CompassIcon } from 'phosphor-react-native/src/icons/Compass';
import { MapPinIcon } from 'phosphor-react-native/src/icons/MapPin';
import { MicrophoneIcon } from 'phosphor-react-native/src/icons/Microphone';
import { HomeTile } from '../components/HomeTile';
import { Logo } from '../components/Logo';
import { UpNextCard, type UpNextCardProps } from '../components/UpNextCard';
import { campusTime, toIsoDate } from '../dates';
import { useServices } from '../services/ServiceContext';
import { C, F, S } from '../theme';
import type { Activity } from '../types';
import { nextActivity } from '../upNext';
import { loadErrorMessage } from './TodayScreen';

/** Props of HomeScreen. Each action is handled by the app frame. */
export interface HomeScreenProps {
  onNavigate: () => void;
  onFindFacilities: () => void;
  onAudioHelp: () => void;
  onPlan: () => void;
  onCommunicate: () => void;
  onVoice: () => void;
  /** Details on the "Up next today" card: the task as Home loaded it. */
  onDetails: (task: Activity) => void;
  /** The time now (tests and the visual check fix it). Default: the phone's clock. */
  now?: Date;
  /** The room for a task, when one is known. The API has none, so the app passes nothing. */
  venueOf?: (task: Activity) => string | undefined;
  /** Tasks being deleted elsewhere (their DELETE hasn't answered yet): never shown. */
  hiddenIds?: readonly string[];
  /** Changes when tasks changed elsewhere (a delete finished): Home reads them again. */
  refreshKey?: number;
}

/** How often "up next" is worked out again while Home stays open. */
const RECHECK_MS = 60 * 1000;

/**
 * From this text size the tiles go one per row: at two per row "Communicate" no longer fits and
 * would break (seen on the emulator at Android's largest text, 17 Dec 2026).
 */
const ONE_TILE_PER_ROW_FROM = 1.3;

type CardState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'done'; items: readonly Activity[]; date: string };

/**
 * Puts the tiles in rows (reading order stays Navigate, Find facilities, Plan, Communicate).
 * @param perRow - Tiles per row: 2 as in Figma, 1 at large text.
 * @param tiles - The tiles in order.
 * @returns The rows.
 */
function tileRows(perRow: number, tiles: React.JSX.Element[]): React.JSX.Element[] {
  const rows: React.JSX.Element[] = [];
  for (let i = 0; i < tiles.length; i += perRow) {
    rows.push(
      <View key={i} testID="home-tile-row" style={{ flexDirection: 'row', gap: 20 }}>
        {tiles.slice(i, i + perRow)}
      </View>,
    );
  }
  return rows;
}

/**
 * The Home dashboard.
 * @param props - Action handlers, and optionally the time now and a venue lookup.
 * @returns The screen.
 */
export function HomeScreen({
  onNavigate, onFindFacilities, onAudioHelp, onPlan, onCommunicate, onVoice, onDetails, now, venueOf,
  hiddenIds = [], refreshKey = 0,
}: HomeScreenProps): React.JSX.Element {
  const { activities } = useServices();
  const { fontScale } = useWindowDimensions();
  const [card, setCard] = useState<CardState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  /** Bumped each minute and when the app comes back, so "up next" follows the clock. */
  const [, setTick] = useState(0);
  const at = now ?? new Date();
  const today = toIsoDate(at);

  useEffect(() => {
    // Ignore a late response for yesterday after the campus day changes.
    let active = true;
    activities.list({ from: today, to: today }).then(
      (items) => {
        if (!active) return;
        setCard({ status: 'done', items, date: today });
      },
      (error: unknown) => { if (active) setCard({ status: 'error', message: loadErrorMessage(error) }); },
    );
    return () => { active = false; };
  }, [activities, attempt, refreshKey, today]);

  // With the phone's clock: work "up next" out again each minute and when the app comes back to
  // the front; after midnight, read the new day's tasks. A fixed `now` (tests) needs none of this.
  useEffect(() => {
    if (now) return undefined;
    let timer: ReturnType<typeof setTimeout>;
    const recheck = () => {
      clearTimeout(timer);
      setTick((n) => n + 1);
      timer = setTimeout(recheck, RECHECK_MS - (Date.now() % RECHECK_MS));
    };
    timer = setTimeout(recheck, RECHECK_MS - (Date.now() % RECHECK_MS));
    const subscription = AppState.addEventListener('change', (state) => { if (state === 'active') recheck(); });
    return () => { clearTimeout(timer); subscription.remove(); };
  }, [now]);

  // The card starts as "loading"; Try again sets it back before the next read.
  const retry = useCallback(() => { setCard({ status: 'loading' }); setAttempt((n) => n + 1); }, []);

  const next = card.status === 'done'
    ? nextActivity(card.items.filter((t) => !hiddenIds.includes(t.id)), campusTime(at))
    : null;
  let cardProps: UpNextCardProps;
  if (card.status === 'loading' || (card.status === 'done' && card.date !== today)) cardProps = { state: 'loading' };
  else if (card.status === 'error') cardProps = { state: 'error', message: card.message, onRetry: retry };
  else if (!next) cardProps = { state: 'empty' };
  else {
    const { task, start, end } = next;
    cardProps = {
      state: 'ready', title: task.name, start, end, venue: venueOf?.(task), onDetails: () => onDetails(task),
    };
  }

  return (
    <ScrollView testID="home-scroll" style={S.screen} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 23 }}>
      <View style={{
        flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', rowGap: 8,
      }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginLeft: -2 }}>
          <Logo size={42} />
          <Text style={{ fontFamily: F.bold, fontSize: 23, lineHeight: 29, color: C.primary }}>UniEnable</Text>
        </View>
        <Pressable
          onPress={onAudioHelp}
          accessibilityRole="button"
          accessibilityLabel="Audio help"
          style={({ pressed }) => ({
            minHeight: 48, minWidth: 134, paddingHorizontal: 18, borderRadius: 24, backgroundColor: C.paper,
            alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1,
          })}
        >
          <Text style={{ fontFamily: F.bold, fontSize: 19, lineHeight: 24, color: C.primary }}>Audio help</Text>
        </Pressable>
      </View>

      <Text accessibilityRole="header" style={{ marginTop: 18, fontFamily: F.bold, fontSize: 28, lineHeight: 35, color: C.ink }}>
        What do you need to do?
      </Text>

      {/* Narrower tiles with wider gaps around and between them (owner, 17 Dec). */}
      <View testID="home-tiles" style={{ marginTop: 21, marginHorizontal: 12, gap: 20 }}>
        {tileRows(fontScale >= ONE_TILE_PER_ROW_FROM ? 1 : 2, [
          <HomeTile key="navigate" label="Navigate" Icon={CompassIcon} onPress={onNavigate} />,
          <HomeTile key="find" label="Find facilities" Icon={MapPinIcon} onPress={onFindFacilities} />,
          <HomeTile key="plan" label="Plan" Icon={CalendarBlankIcon} onPress={onPlan} />,
          <HomeTile key="communicate" label="Communicate" Icon={ChatsCircleIcon} onPress={onCommunicate} />,
        ])}
      </View>

      <Pressable
        onPress={onVoice}
        accessibilityRole="button"
        accessibilityLabel="Voice conversation"
        style={({ pressed }) => ({
          marginTop: 23, minHeight: 60, borderRadius: 20, backgroundColor: C.primary, paddingHorizontal: 16, paddingVertical: 8,
          flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', alignContent: 'center', justifyContent: 'center', gap: 10, opacity: pressed ? 0.8 : 1,
        })}
      >
        <View accessible={false} importantForAccessibility="no-hide-descendants">
          <MicrophoneIcon size={28} color={C.paper} weight="duotone" />
        </View>
        <Text style={{ fontFamily: F.bold, fontSize: 21, lineHeight: 26, color: C.paper, textAlign: 'center' }}>Voice conversation</Text>
      </Pressable>

      <UpNextCard {...cardProps} />
    </ScrollView>
  );
}
