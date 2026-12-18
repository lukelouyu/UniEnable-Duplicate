// The one shared date and time input (docs/v0.2.0_DATETIME_PICKER.md).
//
// Why no native picker: iOS puts a calendar or wheel under the field with no Done button, while
// Android opens a dialog with OK and Cancel. That is two ways to use it, two sets of screen-reader
// wording and two sets of bugs, and we can't test iOS here. This component uses only React Native
// views, so it looks and works the same on both phones, runs in Expo Go, and has nothing to open
// or close.
//
// Each part (day, month, year, hour, minute) is its own field:
// - Type into it. A full field moves to the next one; a whole value such as 18/12/2026 or 2pm
//   can be typed or pasted into any part.
// - Or press − and +, which are at least 48 dp.
// - With a screen reader, each part is "adjustable": swipe up or down (VoiceOver), or use the
//   volume keys (TalkBack). Double tap to type.
// After each change, the whole value is read out once. Problems are shown at once in plain
// words, often with a one-tap fix, and the field stays editable.
import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo, type AccessibilityActionEvent, Pressable, Text, TextInput, View,
} from 'react-native';
import { addDays } from '../dates';
import {
  checkDateParts, checkTimeParts, dateSpoken, type DateParts, type FieldProblem, monthFromText, monthName,
  parseDateText, parseTimeText, splitDate, splitTime, stepDate, stepTime, type TimeParts, timeSpoken,
} from '../dateTimeInput';
import { C, F, S } from '../theme';
import { Chip } from './UI';

/** What DateField and TimeField share. */
interface FieldBase {
  /** The visible label, also the start of what a screen reader says. */
  label: string;
  /** A problem from the screen (for example, end before start). Shown when the field has none of its own. */
  error?: string | null;
  /** A one-tap fix for `error`. */
  errorFix?: { label: string; onPress: () => void };
  disabled?: boolean;
}

/** Props of DateField. */
export interface DateFieldProps extends FieldBase {
  /** YYYY-MM-DD. Half-typed dates are passed up as they are, so the screen's own check also catches them. */
  value: string;
  onChange: (iso: string) => void;
  /** Today (YYYY-MM-DD): shows Today / Tomorrow and is the earliest date allowed. */
  today?: string;
}

/** Props of TimeField. */
export interface TimeFieldProps extends FieldBase {
  /** 24-hour HH:MM. */
  value: string;
  onChange: (time: string) => void;
}

type InputRef = React.ComponentRef<typeof TextInput>;

const announce = (text: string): void => { AccessibilityInfo.announceForAccessibility(text); };

function StepButton({ label, sign, onPress, disabled, testID, grow }: {
  label: string; sign: '−' | '+'; onPress: () => void; disabled?: boolean; testID: string; grow?: boolean;
}): React.JSX.Element {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} testID={testID} disabled={disabled} onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => ({
        minWidth: 48, height: 48, flex: grow ? 1 : undefined, borderRadius: 12, borderWidth: 1, borderColor: C.border, backgroundColor: C.paper,
        alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.55 : pressed ? 0.7 : 1,
      })}>
      <Text style={{ fontFamily: F.bold, fontSize: 24, color: disabled ? C.muted : C.primary }}>{sign}</Text>
    </Pressable>
  );
}

/** One part of a date or time: label, − , the typed value, +. */
function Segment({
  name, spokenName, text, spokenValue, onChangeText, onBlur, onStep, inputRef, testID, disabled, invalid, letters, onNext, inline,
}: {
  name: string; spokenName: string; text: string; spokenValue: string; onChangeText: (t: string) => void;
  onBlur: () => void; onStep: (delta: number) => void; inputRef: React.RefObject<InputRef | null>;
  testID: string; disabled?: boolean; invalid?: boolean; letters?: boolean;
  /** Moves to the next part when the keyboard's Next is pressed; the last part shows Done. */
  onNext?: () => void;
  /** One line, [ value ] [−] [+], with the box filling the width (Number of weeks). Otherwise − and + sit under the box. */
  inline?: boolean;
}): React.JSX.Element {
  const action = (e: AccessibilityActionEvent) => {
    if (disabled) return;
    if (e.nativeEvent.actionName === 'increment') onStep(1);
    if (e.nativeEvent.actionName === 'decrement') onStep(-1);
    if (e.nativeEvent.actionName === 'activate') inputRef.current?.focus();
  };
  return (
    // The whole part is one adjustable control for screen readers; − and + are for touch.
    <View accessible accessibilityRole="adjustable" accessibilityLabel={spokenName}
      accessibilityValue={{ text: spokenValue || 'empty' }}
      accessibilityHint="Swipe up or down to change. Double tap to type."
      accessibilityState={{ disabled }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }, { name: 'activate' }]}
      onAccessibilityAction={action}
      style={{ gap: 4, alignSelf: 'stretch', ...(inline ? null : { flex: 1, minWidth: 90 }) }}>
      <Text style={S.muted}>{name}</Text>
      {/* inline: [ value ] [−] [+] on one line. Otherwise − and + sit under the box, so Day, Month and Year fit one row. */}
      <View style={inline ? { flexDirection: 'row', alignItems: 'center', gap: 8 } : { gap: 4 }}>
      <TextInput ref={inputRef} testID={testID} value={text} onChangeText={onChangeText} onBlur={onBlur}
        editable={!disabled} selectTextOnFocus keyboardType={letters ? 'default' : 'number-pad'}
        autoCorrect={false} autoComplete="off" returnKeyType={onNext ? 'next' : 'done'}
        submitBehavior={onNext ? 'submit' : 'blurAndSubmit'} onSubmitEditing={onNext}
        style={[S.field, {
          minHeight: 48, paddingHorizontal: 4, textAlign: 'center', ...(inline ? { flex: 1 } : null),
          borderColor: invalid ? C.danger : C.border, borderWidth: invalid ? 2 : 1,
        }]} />
      <View style={{ flexDirection: 'row', gap: inline ? 8 : 4 }}>
        <StepButton label={`${spokenName} down`} sign="−" onPress={() => onStep(-1)} disabled={disabled}
          testID={`${testID} down`} grow={!inline} />
        <StepButton label={`${spokenName} up`} sign="+" onPress={() => onStep(1)} disabled={disabled}
          testID={`${testID} up`} grow={!inline} />
      </View>
      </View>
    </View>
  );
}

/** Label on top, then the content, then hint, then any problem with its fix. */
function Shell({ label, hint, problem, fix, children }: {
  label: string; hint?: string; problem?: string | null; fix?: { label: string; onPress: () => void };
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <View style={{ gap: 8 }}>
      <Text accessibilityRole="header" style={S.label}>{label}</Text>
      {children}
      {hint && <Text style={S.muted}>{hint}</Text>}
      {problem && (
        <View style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {/* The sign is a second, non-colour cue; screen readers hear the words only. */}
            <Text accessibilityElementsHidden importantForAccessibility="no" style={[S.body, { color: C.danger }]}>⚠</Text>
            <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[S.body, { color: C.danger, flex: 1 }]}>
              {problem}
            </Text>
          </View>
          {fix && (
            <Pressable accessibilityRole="button" accessibilityLabel={fix.label} onPress={fix.onPress}
              style={({ pressed }) => [S.textButton, { alignSelf: 'flex-start', minHeight: 48, opacity: pressed ? 0.7 : 1 }]}>
              <Text style={{ fontFamily: F.bold, fontSize: 18, color: C.primary }}>{fix.label}</Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}


/**
 * A date as Day / Month / Year fields, with Today and Tomorrow chips.
 * @param props - See DateFieldProps.
 */
export function DateField({ label, value, onChange, today, error, errorFix, disabled }: DateFieldProps): React.JSX.Element {
  const [parts, setPartsState] = useState<DateParts>(() => splitDate(value));
  // Handlers read the latest fields from here: keys typed quickly, and the blur that follows a
  // move to the next part, can arrive before React has drawn the last change.
  const latest = useRef(parts);
  const setParts = (next: DateParts) => { latest.current = next; setPartsState(next); };
  const [problem, setProblem] = useState<FieldProblem<string> | null>(null);
  const dayRef = useRef<InputRef>(null);
  const monthRef = useRef<InputRef>(null);
  const yearRef = useRef<InputRef>(null);
  const last = useRef(value);

  // A new value from outside (a chip, a fix, the screen) replaces what the fields show.
  useEffect(() => {
    if (value !== last.current) {
      last.current = value;
      setParts(splitDate(value));
      setProblem(null);
    }
  }, [value]);

  function send(iso: string): void {
    last.current = iso;
    onChange(iso);
  }

  /** Checks the fields; a good date is sent up and read out, a bad one shows its problem. */
  function commit(next: DateParts): void {
    setParts(next);
    const result = checkDateParts(next, today);
    if ('iso' in result) {
      setProblem(null);
      setParts(splitDate(result.iso));
      send(result.iso);
      announce(`${label}, ${dateSpoken(result.iso)}`);
    } else {
      setProblem(result.problem);
      send(`${next.year}-${next.month}-${next.day}`);
      announce(result.problem.text);
    }
  }

  // Typing only fills the box. The box is checked when you leave it or press Next, never
  // mid-typing: moving focus by itself while keys arrive raced with Android's text box and put
  // digits in the wrong part.
  function typed(field: keyof DateParts, text: string): void {
    setParts({ ...latest.current, [field]: text });
  }

  /** Leaving a box: a whole date typed into it is spread over the parts, then everything is checked. */
  function left(field: keyof DateParts): void {
    const now = latest.current;
    const whole = now[field].length > (field === 'year' ? 4 : 2) ? parseDateText(now[field]) : null;
    commit(whole ?? now);
  }

  function refFor(field: keyof DateParts) {
    if (field === 'day') return dayRef;
    return field === 'month' ? monthRef : yearRef;
  }

  function step(field: keyof DateParts, delta: number): void {
    const current = checkDateParts(latest.current);
    const base = 'iso' in current ? current.iso : (today ?? value);
    commit(splitDate(stepDate(base, field, delta)));
  }

  const tomorrow = today ? addDays(today, 1) : undefined;
  const month = monthFromText(parts.month);
  const fix = problem?.fix
    ? { label: problem.fix.label, onPress: () => commit(splitDate(problem.fix?.value ?? value)) }
    : errorFix;
  return (
    <Shell label={label} problem={problem?.text ?? error} fix={fix}
      hint="Type the numbers, or use − and +. Month can be 12 or Dec.">
      {today && tomorrow && (
        <View style={S.wrap}>
          <Chip title={value === today ? '✓ Today' : 'Today'} label={`${label}: Today`} selected={value === today}
            onPress={() => commit(splitDate(today))} disabled={disabled} />
          <Chip title={value === tomorrow ? '✓ Tomorrow' : 'Tomorrow'} label={`${label}: Tomorrow`}
            selected={value === tomorrow} onPress={() => commit(splitDate(tomorrow))} disabled={disabled} />
        </View>
      )}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Segment name="Day" spokenName={`${label} day`} text={parts.day} spokenValue={parts.day}
          onChangeText={(t) => typed('day', t)} onBlur={() => left('day')} onStep={(d) => step('day', d)} onNext={() => refFor('month').current?.focus()}
          inputRef={dayRef} testID={`${label} day`} disabled={disabled} invalid={!!problem} />
        <Segment name="Month" spokenName={`${label} month`} text={parts.month}
          spokenValue={month ? monthName(month) : parts.month} letters
          onChangeText={(t) => typed('month', t)} onBlur={() => left('month')} onStep={(d) => step('month', d)} onNext={() => refFor('year').current?.focus()}
          inputRef={monthRef} testID={`${label} month`} disabled={disabled} invalid={!!problem} />
        <Segment name="Year" spokenName={`${label} year`} text={parts.year} spokenValue={parts.year}
          onChangeText={(t) => typed('year', t)} onBlur={() => left('year')} onStep={(d) => step('year', d)}
          inputRef={yearRef} testID={`${label} year`} disabled={disabled} invalid={!!problem} />
      </View>
      {'iso' in checkDateParts(parts) && (
        <Text style={S.body} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {dateSpoken(`${parts.year}-${parts.month.padStart(2, '0')}-${parts.day.padStart(2, '0')}`)}
        </Text>
      )}
    </Shell>
  );
}

/**
 * A 24-hour time as Hour : Minute fields.
 * @param props - See TimeFieldProps.
 */
export function TimeField({ label, value, onChange, error, errorFix, disabled }: TimeFieldProps): React.JSX.Element {
  const [parts, setPartsState] = useState<TimeParts>(() => splitTime(value));
  const latest = useRef(parts);
  const setParts = (next: TimeParts) => { latest.current = next; setPartsState(next); };
  const [problem, setProblem] = useState<FieldProblem<string> | null>(null);
  const hourRef = useRef<InputRef>(null);
  const minuteRef = useRef<InputRef>(null);
  const last = useRef(value);
  // "Start time" → "Start hour" / "Start minute"; "Finish by" → "Finish by hour".
  const stem = label.replace(/\s*time$/i, '');

  useEffect(() => {
    if (value !== last.current) {
      last.current = value;
      setParts(splitTime(value));
      setProblem(null);
    }
  }, [value]);

  function send(time: string): void {
    last.current = time;
    onChange(time);
  }

  function commit(next: TimeParts): void {
    setParts(next);
    const result = checkTimeParts(next);
    if ('time' in result) {
      setProblem(null);
      setParts(splitTime(result.time));
      send(result.time);
      announce(`${label}, ${timeSpoken(result.time)}`);
    } else {
      setProblem(result.problem);
      send(`${next.hour}:${next.minute}`);
      announce(result.problem.text);
    }
  }

  function typed(field: keyof TimeParts, text: string): void {
    setParts({ ...latest.current, [field]: text });
  }

  /** Leaving a box: a whole time typed into it (2pm, 14:00, 1400) fills both parts, then it is checked. */
  function left(field: keyof TimeParts): void {
    const now = latest.current;
    const whole = now[field].length > 2 || /[:a-z]/i.test(now[field]) ? parseTimeText(now[field]) : null;
    commit(whole ? splitTime(whole) : now);
  }

  function step(field: keyof TimeParts, delta: number): void {
    const current = checkTimeParts(latest.current);
    commit(splitTime(stepTime('time' in current ? current.time : value, field, delta)));
  }

  const fix = problem?.fix
    ? { label: problem.fix.label, onPress: () => commit(splitTime(problem.fix?.value ?? value)) }
    : errorFix;
  return (
    <Shell label={label} problem={problem?.text ?? error} fix={fix}
      hint="24-hour time, like 14:00. Type it, or use − and +. You can also type 2pm.">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Segment name="Hour" spokenName={`${stem} hour`} text={parts.hour} spokenValue={parts.hour}
          onChangeText={(t) => typed('hour', t)} onBlur={() => left('hour')} onStep={(d) => step('hour', d)} onNext={() => minuteRef.current?.focus()}
          inputRef={hourRef} testID={`${label} hour`} disabled={disabled} invalid={!!problem} />
        <Text accessibilityElementsHidden importantForAccessibility="no" style={[S.h2, { alignSelf: 'center', marginTop: -40 }]}>:</Text>
        <Segment name="Minute" spokenName={`${stem} minute`} text={parts.minute} spokenValue={parts.minute}
          onChangeText={(t) => typed('minute', t)} onBlur={() => left('minute')} onStep={(d) => step('minute', d)}
          inputRef={minuteRef} testID={`${label} minute`} disabled={disabled} invalid={!!problem} />
      </View>
    </Shell>
  );
}

/** Props of NumberField. */
export interface NumberFieldProps {
  /** Visible label and screen-reader name, e.g. "Number of weeks". */
  label: string;
  value: number;
  onChange: (n: number) => void;
  min: number;
  max: number;
  /** The word after the number when read out, e.g. "weeks". */
  unit: string;
  hint?: string;
  disabled?: boolean;
}

/**
 * A whole number typed or set with − and +, the same way as a date or time part.
 * @param props - See NumberFieldProps.
 */
export function NumberField({ label, value, onChange, min, max, unit, hint, disabled }: NumberFieldProps): React.JSX.Element {
  const [text, setTextState] = useState(String(value));
  const latest = useRef(text);
  const setText = (t: string) => { latest.current = t; setTextState(t); };
  const [problem, setProblem] = useState<string | null>(null);
  const inputRef = useRef<InputRef>(null);
  const last = useRef(value);

  useEffect(() => {
    if (value !== last.current) {
      last.current = value;
      setText(String(value));
      setProblem(null);
    }
  }, [value]);

  function commit(raw: string): void {
    const n = /^\d{1,3}$/.test(raw.trim()) ? Number(raw) : NaN;
    if (Number.isNaN(n) || n < min || n > max) {
      const msg = `Enter a number from ${min} to ${max}.`;
      setProblem(msg);
      announce(msg);
      return;
    }
    setProblem(null);
    setText(String(n));
    last.current = n;
    onChange(n);
    announce(`${label}, ${n} ${unit}`);
  }

  function step(delta: number): void {
    const now = /^\d+$/.test(latest.current) ? Number(latest.current) : value;
    commit(String(Math.min(max, Math.max(min, now + delta))));
  }

  return (
    <Shell label={label} hint={hint} problem={problem}
      fix={problem ? { label: `Use ${Math.min(max, Math.max(min, value))}`, onPress: () => commit(String(value)) } : undefined}>
      <Segment name={unit[0].toUpperCase() + unit.slice(1)} spokenName={label} text={text}
        spokenValue={text ? `${text} ${unit}` : ''} onChangeText={setText} onBlur={() => commit(latest.current)}
        onStep={step} inputRef={inputRef} testID={label} inline disabled={disabled} invalid={!!problem} />
    </Shell>
  );
}
