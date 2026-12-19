// Track F (Figma 23–26, deck slides 26–29): the focus timer screens, behind focusEnabled. One main
// action each: method intro (with the optional break prompt) → round → (pause: interruption) → break →
// ready for the next round → … → cycle complete. The next round never starts by itself.
// The timer lives in memory only (like chat); nothing is saved or sent.
import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo, ScrollView, StyleSheet, Switch, Text, View,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { BackButton } from '../components/FormFields';
import { InlineError, PrimaryButton } from '../components/UI';
import {
  clock, isStale, pause, remainingMs, resume, roundsForDay, skipBreak, start, startFocus, tick, timeLeftWords,
  type FocusState,
} from '../focus/focusTimer';
import { useServices } from '../services/ServiceContext';
import { C, F, S } from '../theme';
import type { PlanRound } from '../types';

/** Props of FocusFlow. */
export interface FocusFlowProps {
  /** The day the rounds are planned on. */
  date: string;
  /** The plan's rounds (from Plan my day). Left out: worked out from the day's adopted plan. */
  rounds?: readonly PlanRound[];
  /** Only this task's rounds (from a task's details). */
  taskId?: string;
  onBack: () => void;
  /** Opens Plan my day for `date`, when the planned times have passed. */
  onNewPlan: () => void;
  /** For tests: the clock. */
  now?: () => number;
}

/** Shown when the planned time of the round has gone. */
export const STALE_MESSAGE = 'The planned time for this round has passed. Make a new plan so your rounds fit the time you have left.';

/**
 * The focus timer.
 * @param props - See FocusFlowProps.
 */
export function FocusFlow({
  date, rounds: given, taskId, onBack, onNewPlan, now = Date.now,
}: FocusFlowProps): React.JSX.Element {
  const { activities, reminders } = useServices();
  const [state, setState] = useState<FocusState | null>(given ? startFocus(only(given, taskId), date) : null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [introDone, setIntroDone] = useState(false);
  const [breakPrompts, setBreakPrompts] = useState(false);
  const [, setTick] = useState(0);
  const lastStatus = useRef<string | null>(null);

  useEffect(() => {
    if (given) return undefined;
    let live = true;
    activities.list({ from: date, to: date }).then(
      (tasks) => { if (live) setState(startFocus(only(roundsForDay(tasks), taskId), date)); },
      () => { if (live) setLoadError('Couldn’t load your plan. Check your connection and try again.'); },
    );
    return () => { live = false; };
  }, [activities, date, given, taskId]);

  // While a round or break runs, move the clock on every second.
  const ticking = state?.status === 'running' || state?.status === 'on-break';
  useEffect(() => {
    if (!ticking) return undefined;
    const id = setInterval(() => {
      setState((s) => (s ? tick(s, now()) : s));
      setTick((n) => n + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [ticking, now]);

  // The optional break prompt: set when a break starts, cancelled when it is skipped or left.
  useEffect(() => {
    if (!state || !reminders) return;
    const was = lastStatus.current;
    lastStatus.current = state.status;
    if (state.status === 'on-break' && was !== 'on-break' && breakPrompts) {
      void reminders.notifyBreakOver(new Date(state.endsAt), state.rounds[state.index].name);
    }
    if (was === 'on-break' && state.status !== 'on-break') void reminders.cancelBreakOver();
  }, [state, reminders, breakPrompts]);
  useEffect(() => () => { void reminders?.cancelBreakOver(); }, [reminders]);

  if (loadError) {
    return (
      <ScrollView contentContainerStyle={S.scroll}>
        <BackButton onPress={onBack} />
        <Text accessibilityRole="header" style={S.h1}>Focus</Text>
        <InlineError>{loadError}</InlineError>
        <PrimaryButton title="Return to Today" onPress={onBack} />
      </ScrollView>
    );
  }
  if (!state) {
    return <ScrollView contentContainerStyle={S.scroll}><Text style={S.body}>Loading your rounds…</Text></ScrollView>;
  }

  const total = state.rounds.length;
  const t = now();

  if (state.status === 'finished') {
    return (
      <Prompt tag={total ? 'All rounds complete' : 'Nothing planned'}
        title={total ? 'Cycle complete' : 'No focus rounds'} onBack={onBack}>
        <Text style={S.muted} accessibilityLiveRegion="polite">
          {total
            ? `Well done. You finished ${total} ${total === 1 ? 'round' : 'rounds'}.`
            : 'Use Plan my day first: focus rounds come from a saved plan with flexible work in it.'}
        </Text>
        <PrimaryButton title="Return to Today" onPress={onBack} />
      </Prompt>
    );
  }

  const r = state.rounds[state.index];
  const which = `Round ${state.index + 1} of ${total}`;

  if (!introDone && state.status === 'idle' && state.index === 0) {
    return (
      <Prompt tag={`${total} ${total === 1 ? 'round' : 'rounds'} planned, first at ${r.start}`} title="Focus rounds" onBack={onBack}>
        <Text style={S.muted}>
          Work for 25 minutes, then take a 5-minute break. After every fourth round, take a 15-minute break.
          You start each round yourself, and you can pause at any time.
        </Text>
        {reminders && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }}>
            <Text style={[S.body, { flex: 1 }]}>Tell me when a break is over</Text>
            <Switch accessibilityRole="switch" accessibilityLabel="Tell me when a break is over"
              accessibilityState={{ checked: breakPrompts }} value={breakPrompts} trackColor={{ true: C.primary }}
              onValueChange={setBreakPrompts} />
          </View>
        )}
        <PrimaryButton title="Continue" onPress={() => setIntroDone(true)} />
      </Prompt>
    );
  }

  if (state.status === 'idle' || (state.status === 'paused' && state.stale)) {
    const stale = state.stale || isStale(state, t);
    if (stale) {
      return (
        <Prompt tag="Plan out of date" tone="warning" title="Time for a new plan" onBack={onBack}>
          <Text style={S.muted} accessibilityLiveRegion="polite">{STALE_MESSAGE}</Text>
          <PrimaryButton title="Make a new plan" onPress={onNewPlan} />
          <PrimaryButton title="Return to Today" variant="quiet" onPress={onBack} />
        </Prompt>
      );
    }
    const breakOver = state.status === 'idle' && state.breakOver;
    return (
      <Prompt tag={breakOver ? 'Rest complete' : which} tone={breakOver ? 'warning' : 'info'}
        title={`Ready for round ${state.index + 1}`} onBack={onBack}>
        {breakOver && (
          <Text style={S.muted} accessibilityLiveRegion="polite">Your break is over. Start when you’re ready.</Text>
        )}
        <Text style={S.label}>{r.name}</Text>
        <Text style={S.muted}>{`${r.minutes} minutes, planned at ${r.start}`}</Text>
        <PrimaryButton title={`Start round ${state.index + 1}`} onPress={() => setState(start(state, now()))} />
        <PrimaryButton title="Return to Today" variant="quiet" onPress={onBack} />
      </Prompt>
    );
  }

  const left = remainingMs(state, t);
  const announce = () => AccessibilityInfo.announceForAccessibility(`${timeLeftWords(left)} left`);

  if (state.status === 'paused') {
    return (
      <Prompt tag="Timer paused" title="Paused" onBack={onBack}>
        <Text style={S.muted} accessibilityLiveRegion="polite">{`${which} · ${r.name}. The clock has stopped.`}</Text>
        <Clock ms={left} />
        <PrimaryButton title="Resume" label={`Resume round ${state.index + 1}`} onPress={() => setState(resume(state, now()))} />
        <PrimaryButton title="End focus" variant="quiet" onPress={onBack} />
      </Prompt>
    );
  }

  if (state.status === 'on-break') {
    const long = r.breakMinutes > 5;
    return (
      <Screen title={long ? 'Long break' : 'Break'} onBack={onBack}>
        <Clock ms={left} />
        <Text style={[S.muted, styles.caption]} accessibilityLiveRegion="polite">
          {`Round ${state.index + 1} done. Take a ${r.breakMinutes}-minute break.`}
        </Text>
        <Ring ms={left} totalMs={r.breakMinutes * 60000} label="Break time gone" />
        <PrimaryButton title="End break now" onPress={() => setState(skipBreak(state))} />
        <PrimaryButton title="Time left" variant="outline" label="Say the break time left" onPress={announce} />
      </Screen>
    );
  }

  return (
    <Screen title={r.name} onBack={onBack}>
      <Clock ms={left} />
      <Text style={[S.muted, styles.caption]} accessibilityLiveRegion="polite">{`Focus · ${which}`}</Text>
      <Ring ms={left} totalMs={r.minutes * 60000} label="Time gone" />
      <PrimaryButton title="Pause" label={`Pause round ${state.index + 1}`} onPress={() => setState(pause(state, now()))} />
      <PrimaryButton title="Time left" variant="outline" label="Say the time left" onPress={announce} />
    </Screen>
  );
}

function only(rounds: readonly PlanRound[], taskId?: string): PlanRound[] {
  return taskId ? rounds.filter((r) => r.id === taskId) : [...rounds];
}

/** A plain focus screen (slides 26, 27, 29): tomato, centred title, then the rest. */
function Screen({ title, onBack, children }: { title: string; onBack: () => void; children: React.ReactNode }) {
  return (
    <ScrollView contentContainerStyle={S.scroll}>
      <BackButton onPress={onBack} />
      <Tomato />
      <Text accessibilityRole="header" style={[S.h2, styles.center]}>{title}</Text>
      {children}
    </ScrollView>
  );
}

/** A prompt (slides 26–29): a white card with a coloured tag, a title, a message and its buttons. */
function Prompt({
  tag, tone = 'info', title, onBack, children,
}: { tag: string; tone?: 'info' | 'warning'; title: string; onBack: () => void; children: React.ReactNode }) {
  return (
    <ScrollView contentContainerStyle={S.scroll}>
      <BackButton onPress={onBack} />
      <Tomato />
      <View style={styles.card}>
        <Text style={[styles.tag, tone === 'warning' ? styles.tagWarning : styles.tagInfo]}>{tag}</Text>
        <Text accessibilityRole="header" style={S.h3}>{title}</Text>
        {children}
      </View>
    </ScrollView>
  );
}

/** Decorative: hidden from screen readers. */
function Tomato() {
  return (
    <Text style={styles.tomato} accessible={false} importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden>{'\u{1F345}'}</Text>
  );
}

/** The big clock, as wide as the screen. Read out as words, not "12:05". */
function Clock({ ms }: { ms: number }) {
  return (
    <Text accessibilityLabel={`${timeLeftWords(ms)} left`} style={styles.clock}
      numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.3}>{clock(ms)}</Text>
  );
}

const RING = 170;
const STROKE = 12;

/** Below the big clock: a ring that fills as the time runs, with the time gone inside. Decorative. */
function Ring({ ms, totalMs, label }: { ms: number; totalMs: number; label: string }) {
  const rad = (RING - STROKE) / 2;
  const len = 2 * Math.PI * rad;
  const done = totalMs > 0 ? Math.min(1, Math.max(0, 1 - ms / totalMs)) : 0;
  return (
    <View style={styles.ring} accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Svg width={RING} height={RING}>
        <Circle cx={RING / 2} cy={RING / 2} r={rad} stroke={C.primaryLight} strokeWidth={STROKE} fill={C.paper} />
        <Circle cx={RING / 2} cy={RING / 2} r={rad} stroke={C.primary} strokeWidth={STROKE} fill="none"
          strokeLinecap="round" strokeDasharray={`${len * done} ${len}`}
          transform={`rotate(-90 ${RING / 2} ${RING / 2})`} />
      </Svg>
      <View style={styles.ringInside}>
        <Text style={styles.ringTime}>{clock(Math.max(0, totalMs - ms))}</Text>
        <Text style={styles.ringLabel}>{label.toUpperCase()}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
  tomato: { fontSize: 44, lineHeight: 52, textAlign: 'center' },
  clock: {
    fontFamily: F.bold, fontSize: 140, lineHeight: 150, width: '100%', color: C.ink, textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  caption: { textAlign: 'center' },
  ring: { alignSelf: 'center', width: RING, height: RING },
  ringInside: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 28,
  },
  ringTime: { fontFamily: F.bold, fontSize: 32, lineHeight: 40, color: C.ink, fontVariant: ['tabular-nums'] },
  ringLabel: { fontFamily: F.bold, fontSize: 12, lineHeight: 16, color: C.muted, textAlign: 'center' },
  card: { backgroundColor: C.paper, borderRadius: 20, padding: 16, gap: 14 },
  tag: {
    alignSelf: 'stretch', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6,
    fontFamily: F.bold, fontSize: 15, lineHeight: 20,
  },
  tagInfo: { backgroundColor: C.primaryLight, color: C.primary },
  tagWarning: { backgroundColor: C.warningLight, color: C.warning },
});
