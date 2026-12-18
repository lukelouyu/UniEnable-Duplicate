// Track C: keeps reminders in step with the tasks. Wraps the services so that every change that
// succeeds (add, edit, done, delete, Use this plan, series edits, NUSMods import/update/remove)
// is followed by one reminder refresh. Screens need no reminder code of their own for this.
// The refresh runs in the background and fails soft; it never changes what the call returns.
import type { Services } from './ServiceContext';
import type { ReminderService } from './notificationScheduler';

/** Calls fn, then (only if it worked) starts a reminder refresh. */
function after<A extends unknown[], R>(fn: (...args: A) => Promise<R>, reminders: ReminderService) {
  return async (...args: A): Promise<R> => {
    const result = await fn(...args);
    void reminders.refresh();
    return result;
  };
}

/**
 * Adds the reminder service and the refresh-after-change wiring.
 * @param services - The app's services.
 * @param reminders - The reminder service.
 * @returns New services; the originals are not changed.
 */
export function withReminders(services: Services, reminders: ReminderService): Services {
  const { activities, planning, series, nusmods } = services;
  return {
    ...services,
    reminders,
    activities: {
      ...activities,
      list: (query) => activities.list(query),
      create: after((input) => activities.create(input), reminders),
      update: after((id, changes) => activities.update(id, changes), reminders),
      setCompleted: after((id, completed) => activities.setCompleted(id, completed), reminders),
      remove: after((id) => activities.remove(id), reminders),
    },
    planning: {
      ...planning,
      generate: (request) => planning.generate(request),
      adopt: after((request) => planning.adopt(request), reminders),
    },
    series: series && {
      ...series,
      get: (id) => series.get(id),
      create: after((input) => series.create(input), reminders),
      update: after((id, scope, sessionId, changes) => series.update(id, scope, sessionId, changes), reminders),
      remove: after((id, scope, sessionId) => series.remove(id, scope, sessionId), reminders),
    },
    nusmods: nusmods && {
      ...nusmods,
      preview: (link) => nusmods.preview(link),
      compare: (batchId, link) => nusmods.compare(batchId, link),
      list: () => nusmods.list(),
      importEntries: after((link, ids) => nusmods.importEntries(link, ids), reminders),
      applyReimport: after((batchId, link) => nusmods.applyReimport(batchId, link), reminders),
      remove: after((batchId) => nusmods.remove(batchId), reminders),
    },
  };
}
