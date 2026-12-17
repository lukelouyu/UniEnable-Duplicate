// The Today screen (Figma "06 · What to do next"): range chips, Do next, Schedule and Done,
// "+ Add activity" (M7) and "Plan my day" (M10). Tasks come from useServices().activities (the
// API since M6). This screen never fetches by itself. Plan my day plans one day, so it is offered
// on Today and Tomorrow, not on 7 days. Rules for the sections: docs/M1B_REQUIREMENTS_AND_TESTS.md (D1–D8).
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Pressable, ScrollView, Text, View,
} from 'react-native';
import { todaySections } from '../activityOrder';
import { describeActivity } from '../activityText';
import { ApiRequestError } from '../apiErrors';
import { TaskCard } from '../components/TaskCard';
import { Chip, InlineError, PrimaryButton } from '../components/UI';
import { rangeFor, toIsoDate, type DateRangeId } from '../dates';
import { useServices } from '../services/ServiceContext';
import {
  C, F, S, SIZE,
} from '../theme';
import type { Activity } from '../types';

/** One range chip: its id, its word, the screen title, and the empty-state message. */
interface RangeDefinition {
  id: DateRangeId;
  label: string;
  title: string;
  empty: string;
}

/**
 * The round "+" (UI plan B7). Drawn as tall as the title (S.h1 line height, owner 17 Dec);
 * an invisible touch margin (ADD_SLOP) keeps the area you can press at least SIZE.tapMin.
 */
const ADD_SIZE = S.h1.lineHeight;
const ADD_SLOP = Math.ceil((SIZE.tapMin - ADD_SIZE) / 2);
const ADD_BUTTON = {
  width: ADD_SIZE, height: ADD_SIZE, borderRadius: ADD_SIZE / 2,
  alignItems: 'center', justifyContent: 'center', backgroundColor: C.primaryLight,
  borderWidth: 1.5, borderColor: C.border,
} as const;
// The "+" is a symbol, not words: capped so it stays inside the circle at the largest text.
const ADD_PLUS = { fontFamily: F.bold, fontSize: 26, lineHeight: 30, color: C.primary } as const;

const RANGES: readonly RangeDefinition[] = [
  {
    id: 'today', label: 'Today', title: "Today's Plan", empty: 'Nothing planned for today.',
  },
  {
    id: 'tomorrow', label: 'Tomorrow', title: "Tomorrow's Plan", empty: 'Nothing planned for tomorrow.',
  },
  {
    id: 'week', label: '7 days', title: 'Next 7 days', empty: 'Nothing planned for the next 7 days.',
  },
];

/** What the screen knows about its tasks right now. */
type LoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; items: Activity[] };

/** Props of TodayScreen. */
export interface TodayScreenProps {
  /** Today's campus date ('YYYY-MM-DD'). Tests can pass a fixed one. */
  today?: string;
  /** What pressing a task does. Without it, cards can't be pressed. */
  onOpenTask?: (task: Activity) => void;
  /** The chip to show. Give it with onRangeChange to keep the chip when the screen is reopened. */
  range?: DateRangeId;
  onRangeChange?: (range: DateRangeId) => void;
  /** "+ Add activity" (M7). Without it, the button isn't shown. */
  onAdd?: () => void;
  /** "Plan my day" (M10), with the day to plan. Without it, the button isn't shown. */
  onPlan?: (date: string) => void;
  /** Tasks not to show, e.g. one waiting to be deleted (Undo is still possible). */
  hiddenIds?: readonly string[];
}

/**
 * Plain words for a failed load. api.ts errors add what happened (offline, too slow, too many
 * requests, phone not identified); anything else gets the general advice.
 * @param error - What list() rejected with.
 * @returns The sentence.
 */
export function loadErrorMessage(error: unknown): string {
  const base = 'Couldn’t load your tasks.';
  return error instanceof ApiRequestError ? `${base} ${error.message}` : `${base} Check your connection, then try again.`;
}

/**
 * Loads the tasks for a date range from the activity service. If the range changes while a
 * load is running, the older answer is ignored (D8).
 * @param from - First day.
 * @param to - Last day.
 * @returns The load state, and `retry` to load again after an error.
 */
function useActivities(from: string, to: string): { state: LoadState; retry: () => void } {
  const { activities } = useServices();
  const [attempt, setAttempt] = useState(0);
  // The answer and which request it belongs to. Anything else on screen is 'loading', so a
  // stale answer (an older range or attempt) is never shown and no state is set in the effect.
  const [answer, setAnswer] = useState<{ key: string; state: LoadState } | null>(null);
  const key = `${from}|${to}|${attempt}`;
  const latest = useRef(key);

  useEffect(() => {
    latest.current = key;
    activities.list({ from, to, order: 'priority' }).then(
      (items) => { if (latest.current === key) setAnswer({ key, state: { status: 'ready', items } }); },
      (error: unknown) => {
        if (latest.current === key) setAnswer({ key, state: { status: 'error', message: loadErrorMessage(error) } });
      },
    );
  }, [activities, from, to, key]);

  const state: LoadState = answer?.key === key ? answer.state : { status: 'loading' };
  return { state, retry: () => setAttempt((n) => n + 1) };
}

/**
 * The Today screen.
 * @param props - Optional fixed date and task press handler.
 * @returns The screen.
 */
export function TodayScreen({
  today: givenToday, onOpenTask, range: givenRange, onRangeChange, onAdd, onPlan, hiddenIds = [],
}: TodayScreenProps = {}): React.JSX.Element {
  const today = givenToday ?? toIsoDate();
  const [ownRange, setOwnRange] = useState<DateRangeId>('today');
  const rangeId = givenRange ?? ownRange;
  const setRangeId = (next: DateRangeId) => { setOwnRange(next); onRangeChange?.(next); };
  const range = RANGES.find((r) => r.id === rangeId) ?? RANGES[0];
  const { from, to } = rangeFor(rangeId, today);
  const { state, retry } = useActivities(from, to);
  const describe = (task: Activity) => describeActivity(task, { today, showDay: rangeId === 'week' });
  const open = (task: Activity) => (onOpenTask ? () => onOpenTask(task) : undefined);
  const visible = state.status === 'ready' ? state.items.filter((t) => !hiddenIds.includes(t.id)) : [];

  return (
    <ScrollView contentContainerStyle={S.scroll}>
      {/* UI plan B7: a round light-blue "+" on the title row, so Plan my day stays the only solid button. */}
      <View testID="today-title-row" style={[S.row, { justifyContent: 'space-between', gap: 12 }]}>
        <Text accessibilityRole="header" style={[S.h1, { flexShrink: 1 }]}>{range.title}</Text>
        {onAdd && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add activity"
            onPress={onAdd}
            hitSlop={{
              top: ADD_SLOP, bottom: ADD_SLOP, left: ADD_SLOP, right: ADD_SLOP,
            }}
            style={({ pressed }) => [ADD_BUTTON, { opacity: pressed ? 0.7 : 1 }]}
          >
            <Text style={ADD_PLUS} maxFontSizeMultiplier={1.2}>+</Text>
          </Pressable>
        )}
      </View>

      <View style={S.wrap}>
        {RANGES.map((r) => (
          <Chip
            key={r.id}
            title={r.id === rangeId ? `✓ ${r.label}` : r.label}
            label={r.label}
            selected={r.id === rangeId}
            onPress={() => setRangeId(r.id)}
          />
        ))}
      </View>

      {state.status === 'loading' && (
        <View accessible accessibilityLabel="Loading tasks" accessibilityState={{ busy: true }} style={{ paddingVertical: 24 }}>
          <ActivityIndicator color={C.primary} size="large" />
        </View>
      )}

      {state.status === 'error' && (
        <View style={{ gap: 12 }}>
          <InlineError>{state.message}</InlineError>
          <PrimaryButton title="Try again" variant="outline" onPress={retry} />
        </View>
      )}

      {state.status === 'ready' && (
        <PrimaryButton title="Refresh" variant="quiet" onPress={retry} />
      )}

      {visible.length === 0 && state.status === 'ready' && <Text style={S.body}>{range.empty}</Text>}

      {visible.length > 0 && (() => {
        const { doNext, moreToDo, schedule, done } = todaySections(visible);
        return (
          <>
            <Text accessibilityRole="header" style={S.h2}>Do next</Text>
            {doNext.length === 0 && <Text style={S.muted}>No tasks left to do here.</Text>}
            {doNext.map((task, index) => (
              <TaskCard key={task.id} title={`${index + 1}.  ${task.name}`} detail={describe(task)} onPress={open(task)} />
            ))}
            {moreToDo > 0 && <Text style={S.muted}>{`${moreToDo} more ${moreToDo === 1 ? 'task' : 'tasks'} to do.`}</Text>}

            {schedule.length > 0 && <Text accessibilityRole="header" style={S.h2}>Schedule</Text>}
            {schedule.map((task) => (
              <TaskCard key={task.id} title={task.name} detail={describe(task)} done={task.completed} onPress={open(task)} />
            ))}

            {done.length > 0 && <Text accessibilityRole="header" style={S.h2}>Done</Text>}
            {done.map((task) => (
              <TaskCard key={task.id} title={task.name} detail={describe(task)} done onPress={open(task)} />
            ))}
          </>
        );
      })()}

      {onPlan && state.status === 'ready' && rangeId !== 'week' && (
        <PrimaryButton title="Plan my day" onPress={() => onPlan(from)} />
      )}
    </ScrollView>
  );
}
