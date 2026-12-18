// Track B (Figma 11, 13, 14): add a set-time class. One-off, or repeating every week.
// Step 1 asks for the class. If it repeats, step 2 lists every week with recess already skipped,
// so the student can turn off holidays before anything is saved. A clash with another set-time
// task is shown on the same screen, with what to change.
import React, { useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { ApiRequestError } from '../apiErrors';
import { changeErrorMessage } from '../changeErrors';
import { DateField, NumberField, TimeField } from '../components/DateTimeField';
import { TabSwitch } from '../components/TabSwitch';
import { SEMESTER_PARTS, semesterDates, semesterLabel, upcomingSemesters, type SemesterPart } from '../academicCalendar';
import { AddTypeTabs } from '../components/AddTypeTabs';
import { BackButton, TextField } from '../components/FormFields';
import { Chip, InlineError, PrimaryButton } from '../components/UI';
import { dayLabel } from '../dates';
import { addDays } from '../dates';
import { addMinutes, dateShort, isTime, defaultTimes, endTimeProblem, minutesBetween, previousTimes, rememberTimes, timeShort } from '../dateTimeInput';
import { taskNameProblem, withReminder } from '../newTask';
import { ReminderField } from '../components/ReminderField';
import {
  buildFixedTask, buildSeries, dateProblem, DEFAULT_RATING, reviewSummary, teachingDates, timesProblem,
  CUSTOM_LENGTHS, DEFAULT_WEEKS, MAX_WEEKS, REPEAT_LENGTHS, repeatKey, untilProblem, weekdayName, weeksUntil, type ReviewDate,
} from '../seriesForm';
import { useServices } from '../services/ServiceContext';
import { C, S } from '../theme';
import type { Activity } from '../types';

/** Props of FixedTaskScreen. */
export interface FixedTaskScreenProps {
  today: string;
  /** Called once with the first saved session (or the one-off task). */
  onSaved: (task: Activity, sessions: number) => void;
  onBack: () => void;
  /** Switches to the Flexible tab. The Fixed / Flexible tabs show only when given. */
  onSwitchToFlexible?: () => void;
}

const IMPORTANCE = [
  { value: 5, label: 'Must do' },
  { value: DEFAULT_RATING, label: 'Should do' },
  { value: 1, label: 'Nice to do' },
];

/**
 * The set-time class form and its weekly review.
 * @param props - See FixedTaskScreenProps.
 */
export function FixedTaskScreen({ today, onSaved, onBack, onSwitchToFlexible }: FixedTaskScreenProps): React.JSX.Element {
  const { activities, series } = useServices();
  const [name, setName] = useState('');
  const [date, setDate] = useState(today);
  // Never blank: the last class's times, else the next hour for an hour (SC 3.3.7).
  const [startTime, setStartTime] = useState(() => defaultTimes().start);
  const [endTime, setEndTime] = useState(() => defaultTimes().end);
  const [importance, setImportance] = useState(DEFAULT_RATING);
  const [repeats, setRepeats] = useState(false);
  const [reminder, setReminder] = useState<number | null>(null);
  // Custom (any weekly event) is the default; School semester is the shortcut for a term timetable.
  const [plan, setPlan] = useState<'custom' | 'semester'>('custom');
  const [length, setLength] = useState(repeatKey(CUSTOM_LENGTHS[0]));
  const [weekCount, setWeekCount] = useState(DEFAULT_WEEKS);
  const semesters = upcomingSemesters(today);
  const [semesterId, setSemesterId] = useState(semesters[0]?.id ?? '');
  const [part, setPart] = useState<SemesterPart>('whole');
  const [semesterError, setSemesterError] = useState<string | null>(null);
  const [lastDate, setLastDate] = useState(() => addDays(today, 7 * 7));
  const [untilError, setUntilError] = useState<string | null>(null);
  const [review, setReview] = useState<ReviewDate[] | null>(null);
  const [errors, setErrors] = useState<{ name?: string | null; date?: string | null; times?: string | null }>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);

  const answers = () => ({
    name, date, startTime, endTime, importance,
  });

  /** Checks step 1. Gives true when it is fine. */
  function check(): boolean {
    const next = { name: taskNameProblem(name), date: dateProblem(date), times: timesProblem(startTime, endTime) };
    setErrors(next);
    return !next.name && !next.date && !next.times;
  }

  async function save(send: () => Promise<{ first: Activity; count: number }>): Promise<void> {
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    setSaveError(null);
    try {
      const { first, count } = await send();
      rememberTimes(startTime, endTime);
      onSaved(first, count);
    } catch (e) {
      // A clash (409) comes with a message naming the other class: show it as it is.
      setSaveError(e instanceof ApiRequestError && e.kind === 'conflict' ? e.message : changeErrorMessage('save the class', e));
      busy.current = false;
      setSaving(false);
    }
  }

  function next(): void {
    setSaveError(null);
    if (!check()) return;
    if (!repeats) {
      void save(async () => ({ first: await activities.create(withReminder(buildFixedTask(answers()), reminder)), count: 1 }));
      return;
    }
    if (plan === 'semester') {
      const sem = semesters.find((x) => x.id === semesterId);
      const dates = sem ? semesterDates(sem, part, date.trim(), today) : [];
      if (!dates.length) { setSemesterError('No teaching weeks are left in that part. Pick another.'); return; }
      setReview(dates);
      return;
    }
    const choice = REPEAT_LENGTHS.find((r) => repeatKey(r) === length) ?? CUSTOM_LENGTHS[0];
    if (choice.id === 'weeks') {
      setReview(teachingDates(date.trim(), weekCount));
      return;
    }
    if (choice.id === 'until') {
      const problem = untilProblem(date.trim(), lastDate);
      setUntilError(problem);
      if (problem) return;
      setReview(teachingDates(date.trim(), weeksUntil(date.trim(), lastDate)));
    }
  }

  function toggle(index: number): void {
    setReview((r) => r && r.map((d, i) => (i === index ? { ...d, skipped: !d.skipped } : d)));
  }

  let saveLabel = repeats ? 'Next: check the weeks' : 'Save class';
  if (saving) saveLabel = 'Saving…';

  if (review && series) {
    const on = review.filter((d) => !d.skipped).length;
    return (
      <ScrollView key="review" contentContainerStyle={S.scroll}>
        <BackButton onPress={() => setReview(null)} label="Back to the class" />
        <Text accessibilityRole="header" style={S.h1}>Check the weeks</Text>
        <Text style={S.h3} accessibilityLiveRegion="polite">{reviewSummary(review)}</Text>
        <View style={{ gap: 8 }}>
          {review.map((d, i) => (
            <Pressable
              key={d.date}
              accessibilityRole="checkbox"
              accessibilityLabel={`${d.week ? `Week ${d.week}` : 'Recess'}, ${dayLabel(d.date, today)}${d.reason ? `, ${d.reason}` : ''}`}
              accessibilityState={{ checked: !d.skipped, disabled: saving }}
              disabled={saving}
              onPress={() => toggle(i)}
              style={[S.card, {
                minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12, opacity: d.skipped ? 0.75 : 1,
              }]}
            >
              <Text style={S.h3}>{d.skipped ? '☐' : '☑'}</Text>
              <View style={{ flex: 1 }}>
                <Text style={S.body}>{`${d.week ? `Week ${d.week}` : 'Recess'} · ${dayLabel(d.date, today)}`}</Text>
                {d.reason && <Text style={S.muted}>{d.reason}</Text>}
              </View>
              <Text style={[S.muted, { color: d.skipped ? C.ink : C.primary }]}>{d.skipped ? 'Skipped' : 'Class on'}</Text>
            </Pressable>
          ))}
        </View>
        {saveError && <InlineError>{saveError}</InlineError>}
        <PrimaryButton
          title={saving ? 'Saving…' : `Save ${on} ${on === 1 ? 'class' : 'classes'}`}
          disabled={saving || on === 0}
          onPress={() => {
            void save(async () => {
              const made = await series.create(buildSeries(answers(), review));
              return { first: made.sessions[0], count: made.sessions.length };
            });
          }}
        />
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={S.scroll} keyboardShouldPersistTaps="handled">
      <BackButton onPress={onBack} />
      <Text accessibilityRole="header" style={S.h1}>{onSwitchToFlexible ? 'Add a task' : 'Add a set-time class'}</Text>
      {onSwitchToFlexible && <AddTypeTabs value="fixed" onChange={onSwitchToFlexible} />}
      <Text style={S.muted}>A class keeps its time. Plan my day never puts other work over it.</Text>
      <TextField label="Class name" value={name} onChangeText={setName} error={errors.name}
        autoComplete="off" autoCapitalize="sentences" editable={!saving} />
      <DateField label={repeats ? 'First class date' : 'Date'} value={date} onChange={setDate} today={today}
        error={errors.date} disabled={saving} />
      <TimeField label="Start time" value={startTime} disabled={saving} onChange={(t) => {
        // Moving the start keeps the class the same length.
        setStartTime(t);
        if (!isTime(t) || !isTime(endTime)) return;
        const length = Math.max(minutesBetween(startTime, endTime) || 60, 15);
        const end = addMinutes(t, length);
        setEndTime(end);
        setErrors((e) => ({ ...e, times: endTimeProblem(t, end) }));
      }} />
      <TimeField label="End time" value={endTime} error={errors.times} disabled={saving}
        errorFix={isTime(startTime) && endTimeProblem(startTime, endTime)
          ? { label: `Use ${addMinutes(startTime, 60)}`, onPress: () => { setEndTime(addMinutes(startTime, 60)); setErrors((e) => ({ ...e, times: null })); } }
          : undefined}
        onChange={(t) => {
        setEndTime(t);
        setErrors((e) => ({ ...e, times: endTimeProblem(startTime, t) }));
      }} />
      {previousTimes() && (previousTimes()?.start !== startTime || previousTimes()?.end !== endTime) && (
        <PrimaryButton variant="quiet" disabled={saving}
          title={`Same time as last class (${timeShort(previousTimes()?.start ?? startTime)})`}
          onPress={() => { const p = previousTimes(); if (p) { setStartTime(p.start); setEndTime(p.end); setErrors((e) => ({ ...e, times: null })); } }} />
      )}

      <View style={{ gap: 8 }}>
        <Text accessibilityRole="header" style={S.section}>Importance</Text>
        <View style={S.wrap}>
          {IMPORTANCE.map((o) => (
            <Chip key={o.value} title={o.value === importance ? `✓ ${o.label}` : o.label} label={`Importance: ${o.label}`}
              selected={o.value === importance} onPress={() => setImportance(o.value)} disabled={saving} />
          ))}
        </View>
      </View>

      {series && (
        <View style={{ gap: 8 }}>
          <Text accessibilityRole="header" style={S.section}>Repeats</Text>
          <View style={S.wrap}>
            <Chip title={repeats ? 'Once' : '✓ Once'} label="Repeats: once" selected={!repeats}
              onPress={() => setRepeats(false)} disabled={saving} />
            <Chip title={repeats ? '✓ Every week' : 'Every week'} label="Repeats: every week" selected={repeats}
              onPress={() => setRepeats(true)} disabled={saving} />
          </View>
          {repeats && (
            <>
              <Text accessibilityRole="header" style={S.section}>For how long</Text>
              <TabSwitch disabled={saving} value={plan} options={[
                { id: 'custom', label: 'Custom', hint: 'a number of weeks, or until a date' },
                { id: 'semester', label: 'School semester', hint: 'teaching weeks, with recess week skipped' },
              ]} onChange={(next) => {
                setPlan(next);
                setUntilError(null);
                setSemesterError(null);
              }} />
              {plan === 'semester' && (
                <>
                  {semesters.length === 0 && <Text style={S.body}>No semester dates yet. Use Custom for now.</Text>}
                  <View style={S.wrap}>
                    {semesters.map((x) => (
                      <Chip key={x.id} title={x.id === semesterId ? `✓ ${semesterLabel(x)}` : semesterLabel(x)}
                        label={`Semester: ${semesterLabel(x)}`} selected={x.id === semesterId} disabled={saving}
                        onPress={() => { setSemesterId(x.id); setSemesterError(null); }} />
                    ))}
                  </View>
                  <View style={S.wrap}>
                    {SEMESTER_PARTS.map((o) => (
                      <Chip key={o.id} title={o.id === part ? `✓ ${o.label}` : o.label} label={`For how long: ${o.label}`}
                        selected={o.id === part} disabled={saving} onPress={() => { setPart(o.id); setSemesterError(null); }} />
                    ))}
                  </View>
                  {semesterError && <InlineError>{semesterError}</InlineError>}
                </>
              )}
              {plan === 'custom' && <View style={S.wrap}>
                {CUSTOM_LENGTHS.map((o) => {
                  const key = repeatKey(o);
                  return (
                    <Chip key={key} title={key === length ? `✓ ${o.label}` : o.label} label={`For how long: ${o.label}`}
                      selected={key === length} onPress={() => { setLength(key); setUntilError(null); }} disabled={saving} />
                  );
                })}
              </View>}
              {plan === 'custom' && length === 'weeks' && (
                <NumberField label="Number of weeks" unit="weeks" value={weekCount} onChange={setWeekCount}
                  min={1} max={MAX_WEEKS} disabled={saving} />
              )}
              {plan === 'custom' && length === 'until' && (
                <DateField label="Last date" value={lastDate} today={date} quickPicks={false} error={untilError} disabled={saving}
                  onChange={(d) => { setLastDate(d); setUntilError(null); }} />
              )}
            </>
          )}
        </View>
      )}

      {/* A weekly series has no reminder yet: it can be set on each class from its details. */}
      {!repeats && <ReminderField value={reminder} onChange={setReminder} disabled={saving} />}

      {saveError && <InlineError>{saveError}</InlineError>}
      <PrimaryButton title={saveLabel}
        onPress={next} disabled={saving} />
    </ScrollView>
  );
}
