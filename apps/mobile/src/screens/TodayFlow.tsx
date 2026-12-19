// The Today tab's screens: the list (M1d/M6), Quick add (M7), task details (M8), delete with
// Undo (M9) and Plan my day (M10).
//
// Undo (Luke's decision, 16 Dec 2026): the API has no restore route, so the real DELETE is
// DELAYED. After "Delete activity" the task is hidden and an Undo banner shows. DELETE is sent
// only when the student presses Done, deletes another task, opens Plan my day, or leaves the
// Today tab (this component unmounts). Undo just shows the task again: nothing was sent, so it
// comes back exactly as it was (same id, done state and planned times). If the app is closed
// before the DELETE is sent, the task is simply still there (the safe side).
import React, {
  useCallback, useEffect, useRef, useState,
} from 'react';
import { AppState, Text, View } from 'react-native';
import { ApiRequestError } from '../apiErrors';
import { changeErrorMessage } from '../changeErrors';
import { InfoBanner, PrimaryButton } from '../components/UI';
import {
  addDays, dayLabel, toIsoDate, type DateRangeId,
} from '../dates';
import { useServices } from '../services/ServiceContext';
import { S } from '../theme';
import type { Activity, PlanRound } from '../types';
import { isEnabled } from '../featureFlags';
import { AddTaskScreen } from './AddTaskScreen';
import { FixedTaskScreen } from './FixedTaskScreen';
import { FlexibleTaskScreen } from './FlexibleTaskScreen';
import { NusmodsFlow } from './NusmodsFlow';
import { PlanDayScreen } from './PlanDayScreen';
import { FocusFlow } from './FocusFlow';
import { TaskDetailsScreen } from './TaskDetailsScreen';
import { TodayScreen } from './TodayScreen';

/** Which Today screen is showing. */
type FlowView =
  | { name: 'list' }
  | { name: 'add' }
  | { name: 'fixed' }
  | { name: 'flexible' }
  | { name: 'nusmods' }
  | { name: 'details'; task: Activity; fromHome?: boolean }
  | { name: 'focus'; date: string; rounds?: PlanRound[]; taskId?: string; back: FlowView }
  | { name: 'plan'; date: string };

/** Props of TodayFlow. */
export interface TodayFlowProps {
  /** Today's campus date (YYYY-MM-DD). Tests can pass a fixed one. */
  today?: string;
  /** Opens straight on this task's details (Home's "Details"). */
  initialTask?: Activity;
  /** Back from that first details screen: return where the student came from (Home). */
  onExit?: (message?: string) => void;
  /**
   * Opens straight on Add a task (the "+" on My activities). Back, or a save, then leaves the
   * flow through onExit, with what to tell the student.
   */
  startOnAdd?: boolean;
  /** Tasks being deleted elsewhere (their DELETE hasn't answered yet): hidden from the list. */
  hiddenIds?: readonly string[];
  /**
   * Leaving the flow sends a waiting DELETE without waiting for it. With this, the app is told,
   * so it can hide the task until the server has answered (otherwise a quick re-read shows it again).
   */
  onLeaveDelete?: (id: string, sent: Promise<unknown>) => void;
  /** Changes when such a DELETE answered: the list is read again. */
  refreshKey?: number;
}

/**
 * The range chip that shows a newly added task, or null when no chip covers it.
 * @param date - The task's date.
 * @param today - Today's date.
 * @returns The chip.
 */
function rangeShowing(date: string, today: string): DateRangeId | null {
  const label = dayLabel(date, today);
  if (label === 'Today') return 'today';
  if (label === 'Tomorrow') return 'tomorrow';
  return date > today && date <= addDays(today, 6) ? 'week' : null;
}


/**
 * The Today tab.
 * @param props - Optional fixed date.
 * @returns The current Today screen.
 */
export function TodayFlow({
  today: givenToday, initialTask, onExit, startOnAdd = false, hiddenIds: hiddenElsewhere = [], onLeaveDelete, refreshKey = 0,
}: TodayFlowProps = {}): React.JSX.Element {
  const [campusDay, setCampusDay] = useState(() => toIsoDate());
  const today = givenToday ?? campusDay;
  useEffect(() => {
    if (givenToday) return undefined;
    // The OS may suspend the midnight timer while the app is in the background.
    let timer: ReturnType<typeof setTimeout>;
    const recheck = () => {
      clearTimeout(timer);
      const now = new Date();
      const day = toIsoDate(now);
      setCampusDay(day);
      const midnight = Date.parse(`${addDays(day, 1)}T00:00:00+08:00`);
      timer = setTimeout(recheck, midnight - now.getTime());
    };
    recheck();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') recheck();
    });
    return () => { clearTimeout(timer); subscription.remove(); };
  }, [givenToday]);
  const { activities, series, nusmods } = useServices();
  /** Track D is on: the flag, and a NUSMods service to talk to. */
  const nusmodsOn = isEnabled('nusmodsEnabled') && nusmods !== undefined;
  /** Track B is on: the flag, and a series service to talk to. */
  const seriesOn = isEnabled('seriesEnabled') && series !== undefined;
  /** Track F is on. */
  const focusOn = isEnabled('focusEnabled');
  const [view, setView] = useState<FlowView>(
    () => {
      if (initialTask) return { name: 'details', task: initialTask, fromHome: true };
      return startOnAdd ? { name: 'add' } : { name: 'list' };
    },
  );
  const [range, setRange] = useState<DateRangeId>('today');
  const [notice, setNotice] = useState<{ tone: 'info' | 'warning'; text: string } | null>(null);
  /** The task waiting to be deleted (Undo still possible), or null. */
  const [pending, setPending] = useState<Activity | null>(null);
  /** Tasks whose DELETE is on its way: hidden until it answers. */
  const [sending, setSending] = useState<readonly string[]>([]);
  /** Bumped to make the list load again. */
  const [reload, setReload] = useState(0);
  /** The same task as `pending`, readable when the tab is left (unmount). */
  const pendingRef = useRef<Activity | null>(null);
  const setWaiting = useCallback((task: Activity | null) => {
    pendingRef.current = task;
    setPending(task);
  }, []);

  /** Sends the DELETE for a task and reports a failure in plain words. */
  const sendDelete = useCallback(async (task: Activity): Promise<void> => {
    setSending((ids) => [...ids, task.id]);
    try {
      await activities.remove(task.id);
    } catch (error) {
      // Already gone (404) is what the student wanted, so it isn't an error.
      if (!(error instanceof ApiRequestError && error.kind === 'not-found')) {
        setNotice({ tone: 'warning', text: changeErrorMessage(`delete “${task.name}”`, error) });
      }
    } finally {
      setSending((ids) => ids.filter((id) => id !== task.id));
      setReload((n) => n + 1);
    }
  }, [activities]);

  /** Sends the waiting DELETE now, if there is one. */
  const commitPending = useCallback(async (): Promise<void> => {
    const task = pendingRef.current;
    if (!task) return;
    setWaiting(null);
    await sendDelete(task);
  }, [sendDelete, setWaiting]);

  // Leaving the Today tab ends Undo: send the waiting DELETE. The answer can't be shown any
  // more; if it fails, the task is still on the list next time (nothing is lost).
  const onLeaveDeleteRef = useRef(onLeaveDelete);
  useEffect(() => { onLeaveDeleteRef.current = onLeaveDelete; });
  useEffect(() => () => {
    const task = pendingRef.current;
    if (!task) return;
    const sent = activities.remove(task.id).catch(() => undefined);
    onLeaveDeleteRef.current?.(task.id, sent);
  }, [activities]);

  function deleted(task: Activity): void {
    void commitPending(); // only one Undo at a time
    setWaiting(task);
    setNotice(null);
    setView({ name: 'list' });
  }

  /** Started on Add (from My activities): leave the flow instead of showing Today's Plan. */
  const leaveAfterAdd = startOnAdd && onExit ? onExit : null;
  /** Back from the add screens. */
  const backFromAdd = () => (leaveAfterAdd ? leaveAfterAdd() : setView({ name: 'list' }));

  function added(task: Activity): void {
    if (leaveAfterAdd) {
      leaveAfterAdd(`Added “${task.name}” for ${dayLabel(task.date, today)}.`);
      return;
    }
    const shownIn = rangeShowing(task.date, today);
    if (shownIn) setRange(shownIn);
    setNotice({
      tone: 'info',
      text: `Added “${task.name}” for ${dayLabel(task.date, today)}.${shownIn ? '' : ' It isn’t in the next 7 days, so it isn’t shown here yet.'}`,
    });
    setView({ name: 'list' });
  }

  async function openPlan(date: string): Promise<void> {
    await commitPending(); // the plan must not include a task that is about to be deleted
    setNotice(null);
    setView({ name: 'plan', date });
  }

  /** After a series change (Track B): back to the list, read again, and say what happened. */
  function seriesChanged(text: string): void {
    if (leaveAfterAdd) {
      leaveAfterAdd(text);
      return;
    }
    setNotice({ tone: 'info', text });
    setReload((n) => n + 1);
    setView({ name: 'list' });
  }

  if (view.name === 'add') {
    return (
      <AddTaskScreen
        today={today}
        onSaved={added}
        onBack={backFromAdd}
        onAddFixed={seriesOn ? () => setView({ name: 'fixed' }) : undefined}
        onAddFlexible={seriesOn ? () => setView({ name: 'flexible' }) : undefined}
        onImportNusmods={nusmodsOn ? () => setView({ name: 'nusmods' }) : undefined}
      />
    );
  }
  if (view.name === 'fixed') {
    return (
      <FixedTaskScreen
        today={today}
        onBack={backFromAdd}
        onSwitchToFlexible={() => setView({ name: 'add' })}
        onSaved={(task, count) => {
          if (count === 1) {
            added(task);
            return;
          }
          const shownIn = rangeShowing(task.date, today);
          if (shownIn) setRange(shownIn);
          seriesChanged(`Added ${count} classes of “${task.name}”, every week from ${dayLabel(task.date, today)}.`);
        }}
      />
    );
  }
  if (view.name === 'nusmods') {
    return <NusmodsFlow start="paste" onBack={() => setView({ name: 'add' })} onDone={seriesChanged} />;
  }
  if (view.name === 'flexible') {
    return <FlexibleTaskScreen today={today} onSaved={added} onBack={() => setView({ name: 'add' })} />;
  }
  if (view.name === 'details') {
    const back = view.fromHome && onExit ? onExit : () => setView({ name: 'list' });
    return (
      <TaskDetailsScreen
        task={view.task}
        today={today}
        onBack={back}
        onDelete={deleted}
        onSeriesChanged={seriesOn ? seriesChanged : undefined}
        onFocus={focusOn ? () => setView({ name: 'focus', date: view.task.date, taskId: view.task.id, back: view }) : undefined}
      />
    );
  }
  if (view.name === 'plan') {
    const planView = view;
    return (
      <PlanDayScreen date={view.date} today={today} onBack={() => setView({ name: 'list' })}
        onFocus={focusOn ? (plan) => setView({ name: 'focus', date: plan.date, rounds: plan.rounds, back: planView }) : undefined} />
    );
  }
  if (view.name === 'focus') {
    const { back } = view;
    return (
      <FocusFlow date={view.date} rounds={view.rounds} taskId={view.taskId}
        onBack={() => setView(back.name === 'plan' ? { name: 'list' } : back)}
        onNewPlan={() => setView({ name: 'plan', date: view.date })} />
    );
  }

  const hidden = [...hiddenElsewhere, ...sending, ...(pending ? [pending.id] : [])];
  return (
    <View style={S.flex}>
      {pending && (
        <View style={{ paddingHorizontal: 20, paddingTop: 12, gap: 8 }} accessibilityLiveRegion="polite">
          <View style={[S.card, { gap: 10 }]}>
            <Text accessibilityRole="alert" style={S.h3}>{`“${pending.name}” deleted`}</Text>
            <Text style={S.muted}>You can undo this until you leave the Today screen.</Text>
            <PrimaryButton title="Undo" variant="outline" onPress={() => setWaiting(null)} />
            <PrimaryButton title="Done" variant="quiet" onPress={() => { void commitPending(); }} />
          </View>
        </View>
      )}
      {!pending && notice && (
        <View style={{ paddingHorizontal: 20, paddingTop: 12 }} accessibilityLiveRegion="polite">
          <InfoBanner tone={notice.tone}>{notice.text}</InfoBanner>
        </View>
      )}
      <TodayScreen
        key={`${reload}-${refreshKey}`}
        today={today}
        range={range}
        onRangeChange={setRange}
        hiddenIds={hidden}
        onAdd={() => { setNotice(null); setView({ name: 'add' }); }}
        onOpenTask={(task) => { setNotice(null); setView({ name: 'details', task }); }}
        onPlan={(date) => { void openPlan(date); }}
      />
    </View>
  );
}
