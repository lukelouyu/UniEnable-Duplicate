// M8 (Figma 08.1 · View task details, 08.3 · Reopen a completed task): one task, its time and
// priority, and Mark done / Reopen activity. The task comes from the Today list (the API has no
// "get one task" route); after a change the screen shows the task exactly as the API sent it back.
// "Edit activity" (08.2) is not in the MVP. Delete asks first (M9), then hands over to the Today
// flow, which keeps Undo open until the student leaves the Today screen.
import React, { useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { describeActivity } from '../activityText';
import { ApiRequestError } from '../apiErrors';
import { changeErrorMessage } from '../changeErrors';
import { ConfirmationDialog } from '../components/ConfirmationDialog';
import { BackButton } from '../components/FormFields';
import { InfoBanner, InlineError, PrimaryButton } from '../components/UI';
import { dayLabel } from '../dates';
import { useServices } from '../services/ServiceContext';
import { S } from '../theme';
import type { Activity } from '../types';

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
}

/**
 * The task details screen.
 * @param props - See TaskDetailsScreenProps.
 * @returns The screen.
 */
export function TaskDetailsScreen({
  task: given, today, onBack, onDelete,
}: TaskDetailsScreenProps): React.JSX.Element {
  const { activities } = useServices();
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

  const done = task.completed;
  return (
    <ScrollView contentContainerStyle={S.scroll}>
      <BackButton onPress={onBack} />
      <Text accessibilityRole="header" style={S.h1}>{done ? 'Activity complete' : task.name}</Text>
      {done && <Text style={S.h3}>{task.name}</Text>}

      <View style={S.card} accessible accessibilityLabel={`${dayLabel(task.date, today)}. ${describeActivity(task, { today, showDay: false })}`}>
        <Text style={S.h3}>{dayLabel(task.date, today)}</Text>
        <Text style={S.muted}>{describeActivity(task, { today, showDay: false })}</Text>
      </View>

      {done ? (
        <InfoBanner tone="info">You finished this activity. Reopen it to put it back on your list.</InfoBanner>
      ) : (
        <Text style={S.body}>Status: to do</Text>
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
      <PrimaryButton title="Delete activity" variant="outline" onPress={() => setConfirming(true)} disabled={saving} />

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
