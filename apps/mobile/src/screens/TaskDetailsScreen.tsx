// M8 (Figma 08.1 · View task details, 08.3 · Reopen a completed task): one task, its time and
// priority, and Mark done / Reopen activity. The task comes from the Today list (the API has no
// "get one task" route); after a change the screen shows the task exactly as the API sent it back.
// "Edit activity" (08.2) is not in the MVP. Delete asks first (M9), then hands over to the Today
// flow, which keeps Undo open until the student leaves the Today screen.
import React, { useRef, useState } from 'react';
import { addMinutes, endTimeProblem, isTime, minutesBetween } from '../dateTimeInput';
import { ScrollView, Text, View } from 'react-native';
import { describeActivity } from '../activityText';
import { ApiRequestError } from '../apiErrors';
import { changeErrorMessage } from '../changeErrors';
import { ConfirmationDialog } from '../components/ConfirmationDialog';
import { DateField, TimeField } from '../components/DateTimeField';
import { BackButton, TextField } from '../components/FormFields';
import { ScopeChooser } from '../components/ScopeChooser';
import { timesProblem } from '../seriesForm';
import { InfoBanner, InlineError, PrimaryButton } from '../components/UI';
import { ReminderField } from '../components/ReminderField';
import { dayLabel } from '../dates';
import { useServices } from '../services/ServiceContext';
import { S } from '../theme';
import type { Activity, SeriesScope } from '../types';

/** Props of TaskDetailsScreen. */
export interface TaskDetailsScreenProps {
  /** The task as the Today list last showed it. */
  task: Activity;
  /** Today's date (YYYY-MM-DD). */
  today: string;
  /** Back / Return to Today. */
  onBack: () => void;
  /** Called after the student confirmed Delete. The flow does the deleting (with Undo). */
  onDelete: (task: Activity) => void;
  /**
   * Track B: given when series are on. A series session then gets the edit-scope chooser, and
   * after a series edit or delete this is called with a sentence saying what changed.
   */
  onSeriesChanged?: (message: string) => void;
  /** Opens a series session straight on its delete-scope choice (Delete from the activity list). */
  startDeleting?: boolean;
  /** Track F: opens the focus timer on this task's rounds. Given only when focusEnabled is on. */
  onFocus?: () => void;
}

/** What the series part of the screen is doing. */
type SeriesMode = 'idle' | 'edit' | 'delete';

/** Words for how many sessions a scope touched, for the message after a change. */
function scopeWords(scope: SeriesScope): string {
  if (scope === 'one') return 'this session';
  if (scope === 'future') return 'this and later sessions';
  return 'the whole series';
}

/**
 * The task details screen.
 * @param props - See TaskDetailsScreenProps.
 * @returns The screen.
 */
export function TaskDetailsScreen({
  task: given, today, onBack, onDelete, onSeriesChanged, startDeleting = false, onFocus,
}: TaskDetailsScreenProps): React.JSX.Element {
  const { activities, series } = useServices();
  const [mode, setMode] = useState<SeriesMode>(startDeleting && given.seriesId ? 'delete' : 'idle');
  const [scope, setScope] = useState<SeriesScope>('one');
  const [newStart, setNewStart] = useState(given.startTime);
  const [newEnd, setNewEnd] = useState(given.endTime);
  const [timesError, setTimesError] = useState<string | null>(null);
  const [task, setTask] = useState(given);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [gone, setGone] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const busy = useRef(false);

  async function setCompleted(completed: boolean): Promise<void> {
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    setError(null);
    try {
      setTask(await activities.setCompleted(task.id, completed));
    } catch (e) {
      if (e instanceof ApiRequestError && e.kind === 'not-found') setGone(true);
      else setError(changeErrorMessage(completed ? 'mark it done' : 'reopen it', e));
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  /** Track C: turns this task's reminder on, off or to another time. */
  async function changeReminder(minutes: number | null): Promise<void> {
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    setError(null);
    try {
      setTask(await activities.update(task.id, { reminderMinutes: minutes }));
    } catch (e) {
      if (e instanceof ApiRequestError && e.kind === 'not-found') setGone(true);
      else setError(changeErrorMessage('change the reminder', e));
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  if (gone) {
    return (
      <ScrollView contentContainerStyle={S.scroll}>
        <BackButton onPress={onBack} />
        <Text accessibilityRole="header" style={S.h1}>{task.name}</Text>
        <InlineError>This activity isn’t on your list any more. It may have been deleted on another screen.</InlineError>
        <PrimaryButton title="Return to Today" onPress={onBack} />
      </ScrollView>
    );
  }

  const inSeries = task.seriesId !== undefined;
  const seriesTools = inSeries && series !== undefined && onSeriesChanged !== undefined;

  /** Runs one series change, then hands back to the Today flow. */
  async function changeSeries(run: () => Promise<unknown>, message: string): Promise<void> {
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    setError(null);
    try {
      await run();
      onSeriesChanged?.(message);
    } catch (e) {
      setError(e instanceof ApiRequestError && e.kind === 'conflict' ? e.message : changeErrorMessage('change the class', e));
      busy.current = false;
      setSaving(false);
    }
  }

  function saveTimes(): void {
    const problem = timesProblem(newStart, newEnd);
    setTimesError(problem);
    if (problem || !series || !task.seriesId) return;
    const id = task.seriesId;
    void changeSeries(
      () => series.update(id, scope, task.id, { startTime: newStart.trim(), endTime: newEnd.trim() }),
      `Changed the time for ${scopeWords(scope)} of “${task.name}”.`,
    );
  }

  function confirmDelete(): void {
    if (!series || !task.seriesId) return;
    const id = task.seriesId;
    void changeSeries(() => series.remove(id, scope, task.id), `Deleted ${scopeWords(scope)} of “${task.name}”.`);
  }

  const seriesActionLabel = mode === 'edit' ? 'Save the new time' : `Delete ${scopeWords(scope)}`;

  if (seriesTools && mode !== 'idle') {
    return (
      <ScrollView contentContainerStyle={S.scroll} keyboardShouldPersistTaps="handled">
        <BackButton onPress={() => { setMode('idle'); setError(null); }} label="Back to the class" />
        <Text accessibilityRole="header" style={S.h1}>{mode === 'edit' ? 'Change the time' : 'Delete class'}</Text>
        <Text style={S.h3}>{task.name}</Text>
        {mode === 'edit' && (
          <>
            <TimeField label="Start time" value={newStart} disabled={saving} onChange={(t) => {
              setNewStart(t);
              if (!isTime(t) || !isTime(newEnd)) return;
              const end = addMinutes(t, Math.max(minutesBetween(newStart, newEnd) || 60, 15));
              setNewEnd(end);
              setTimesError(endTimeProblem(t, end));
            }} />
            <TimeField label="End time" value={newEnd} error={timesError} disabled={saving}
              errorFix={isTime(newStart) && endTimeProblem(newStart, newEnd)
                ? { label: `Use ${addMinutes(newStart, 60)}`, onPress: () => { setNewEnd(addMinutes(newStart, 60)); setTimesError(null); } }
                : undefined}
              onChange={(t) => {
              setNewEnd(t);
              setTimesError(endTimeProblem(newStart, t));
            }} />
          </>
        )}
        <ScopeChooser question={mode === 'edit' ? 'Change which sessions?' : 'Delete which sessions?'}
          value={scope} onChange={setScope} disabled={saving} />
        {mode === 'edit' && scope !== 'one' && (
          <Text style={S.muted}>Sessions you changed on their own keep their own time.</Text>
        )}
        {mode === 'delete' && <Text style={S.muted}>This can’t be undone.</Text>}
        {error && <InlineError>{error}</InlineError>}
        <PrimaryButton
          title={saving ? 'Saving…' : seriesActionLabel}
          onPress={mode === 'edit' ? saveTimes : confirmDelete}
          disabled={saving}
        />
      </ScrollView>
    );
  }

  const done = task.completed;
  return (
    <ScrollView contentContainerStyle={S.scroll}>
      <BackButton onPress={onBack} />
      <Text accessibilityRole="header" style={S.h1}>{done ? 'Activity complete' : task.name}</Text>
      {done && <Text style={S.h3}>{task.name}</Text>}
      {inSeries && (
        // A word and an icon, not colour alone.
        <Text style={S.body} accessibilityLabel={`Part of a weekly series${task.seriesOverride ? '. This session was changed on its own' : ''}`}>
          {`🔁 Part of a weekly series${task.seriesOverride ? ' · changed on its own' : ''}`}
        </Text>
      )}

      <View style={S.card} accessible accessibilityLabel={`${dayLabel(task.date, today)}. ${describeActivity(task, { today, showDay: false })}`}>
        <Text style={S.h3}>{dayLabel(task.date, today)}</Text>
        <Text style={S.muted}>{describeActivity(task, { today, showDay: false })}</Text>
      </View>

      {done ? (
        <InfoBanner tone="info">You finished this activity. Reopen it to put it back on your list.</InfoBanner>
      ) : (
        <Text style={S.body}>Status: to do</Text>
      )}

      {!done && (
        <ReminderField value={task.reminderMinutes ?? null} disabled={saving}
          onChange={(minutes) => { void changeReminder(minutes); }} />
      )}

      {error && <InlineError>{error}</InlineError>}

      {done ? (
        <>
          <PrimaryButton title="Return to Today" onPress={onBack} />
          <PrimaryButton title={saving ? 'Reopening…' : 'Reopen activity'} variant="outline"
            onPress={() => { void setCompleted(false); }} disabled={saving} />
        </>
      ) : (
        <PrimaryButton title={saving ? 'Saving…' : 'Mark done'} onPress={() => { void setCompleted(true); }} disabled={saving} />
      )}
      {!done && onFocus && task.plannedStart && task.durationMin !== undefined && (
        <PrimaryButton title="Start focus rounds" variant="outline" onPress={onFocus} disabled={saving} />
      )}
      {seriesTools ? (
        <>
          <PrimaryButton title="Change the time" variant="outline" onPress={() => setMode('edit')} disabled={saving} />
          <PrimaryButton title="Delete class" variant="outline" onPress={() => setMode('delete')} disabled={saving} />
        </>
      ) : (
        <PrimaryButton title="Delete activity" variant="outline" onPress={() => setConfirming(true)} disabled={saving} />
      )}

      <ConfirmationDialog
        visible={confirming}
        title={`Delete “${task.name}”?`}
        message="Only this activity will be removed. You can undo it until you leave the Today screen."
        confirmLabel="Delete activity"
        onCancel={() => setConfirming(false)}
        onConfirm={() => { setConfirming(false); onDelete(task); }}
      />
    </ScrollView>
  );
}
