// The Plan tab (bottom bar): every activity in a time range, a search box, and Edit / Delete on
// each one. Edit opens the task details screen (change the time, a series' scope). A series
// session's Delete also opens details, where the student picks this session, later ones or the
// whole series. Today's Plan (Do next, Plan my day) is still reached from Home's Plan card.
import React, { useEffect, useRef, useState } from 'react';
import { ApiRequestError } from '../apiErrors';
import { changeErrorMessage } from '../changeErrors';
import { describeActivity } from '../activityText';
import { ManageList } from '../components/ManageList';
import { dayLabel } from '../dates';
import { isEnabled } from '../featureFlags';
import { ACTIVITY_FILTERS, activityRange, matchesSearch, type ActivityFilter } from '../lists/listFilters';
import { useServices } from '../services/ServiceContext';
import type { Activity } from '../types';
import { TaskDetailsScreen } from './TaskDetailsScreen';

/** Props of ActivityListScreen. */
export interface ActivityListScreenProps {
  /** Today's campus date (YYYY-MM-DD). */
  today: string;
}

type Load = { key: string; items: Activity[] | null; error: string | null };

/**
 * The activity list with its details screen.
 * @param props - Today's date.
 */
export function ActivityListScreen({ today }: ActivityListScreenProps): React.JSX.Element {
  const { activities, series } = useServices();
  const [filter, setFilter] = useState<ActivityFilter>('week');
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState<{ task: Activity; deleting: boolean } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const { from, to } = activityRange(filter, today);
  const key = `${from}|${to}|${reload}`;
  const [load, setLoad] = useState<Load | null>(null);
  const latest = useRef(key);

  useEffect(() => {
    latest.current = key;
    activities.list({ from, to }).then(
      (items) => { if (latest.current === key) setLoad({ key, items, error: null }); },
      (error: unknown) => {
        if (latest.current === key) {
          const why = error instanceof ApiRequestError ? ` ${error.message}` : ' Check your connection, then try again.';
          setLoad({ key, items: null, error: `Couldn’t load your activities.${why}` });
        }
      },
    );
  }, [activities, from, to, key]);

  const current = load?.key === key ? load : null;
  const shown = current?.items?.filter((a) => matchesSearch(search, a.name)) ?? null;

  async function remove(task: Activity): Promise<void> {
    if (task.seriesId) { setOpen({ task, deleting: true }); return; }
    try {
      await activities.remove(task.id);
      setNotice(`“${task.name}” deleted.`);
    } catch (error) {
      if (!(error instanceof ApiRequestError && error.kind === 'not-found')) {
        setNotice(changeErrorMessage(`delete “${task.name}”`, error));
      }
    }
    setReload((n) => n + 1);
  }

  if (open) {
    const back = () => { setOpen(null); setReload((n) => n + 1); };
    return (
      <TaskDetailsScreen
        task={open.task}
        today={today}
        onBack={back}
        onDelete={(task) => { setOpen(null); void remove({ ...task, seriesId: undefined }); }}
        startDeleting={open.deleting}
        onSeriesChanged={isEnabled('seriesEnabled') && series ? (text) => { setNotice(text); back(); } : undefined}
      />
    );
  }

  return (
    <ManageList
      title="My activities"
      filters={ACTIVITY_FILTERS}
      filter={filter}
      onFilter={(f) => { setFilter(f); setNotice(null); }}
      search={search}
      onSearch={setSearch}
      searchLabel="Search activities"
      items={shown?.map((a) => ({
        id: a.id,
        title: a.name,
        detail: describeActivity(a, { today, showDay: true }) || dayLabel(a.date, today),
      })) ?? null}
      error={current?.error}
      onRetry={() => setReload((n) => n + 1)}
      empty={search.trim() ? 'No activities match your search.' : 'No activities in this time.'}
      onEdit={(id) => {
        const task = current?.items?.find((a) => a.id === id);
        if (task) { setNotice(null); setOpen({ task, deleting: false }); }
      }}
      onDelete={(id) => {
        const task = current?.items?.find((a) => a.id === id);
        if (task) void remove(task);
      }}
      deleteLabel="Delete activity"
      notice={notice}
    />
  );
}
