// Track D (Figma 16–20): import a NUSMods timetable.
// - paste: the student pastes the share link (the server reads NUSMods, nothing is saved yet);
// - review: every class and exam, with counts, holidays and clashes; the student chooses, then imports;
// - manage: the saved imports, each with "Check for changes" and "Remove" (with Undo);
// - changes: what a re-import would add, change and remove, applied only when the student confirms.
// Behind nusmodsEnabled: the screens that open this flow only offer it when the flag is on.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Pressable, ScrollView, Text, View,
} from 'react-native';
import { changeErrorMessage } from '../changeErrors';
import { BackButton, TextField } from '../components/FormFields';
import { NusmodsButton } from '../components/NusmodsButtons';
import { InfoBanner, InlineError, PrimaryButton } from '../components/UI';
import { useServices } from '../services/ServiceContext';
import { C, S } from '../theme';
import type {
  NusmodsDiff, NusmodsEntry, NusmodsImport, NusmodsPreview,
} from '../types';

type View_ =
  | { name: 'paste'; batch?: NusmodsImport }
  | { name: 'review'; preview: NusmodsPreview }
  | { name: 'manage' }
  | { name: 'changes'; batch: NusmodsImport; link: string; diff: NusmodsDiff };

/** Props of NusmodsFlow. */
export interface NusmodsFlowProps {
  /** 'paste' from Add a task; 'manage' from Account. */
  start: 'paste' | 'manage';
  /** Leaves the flow with nothing changed. */
  onBack: () => void;
  /** Leaves the flow after saving, with what to tell the student. */
  onDone: (message: string) => void;
}

const SHORT_DAY: Record<string, string> = {
  Monday: 'Mon', Tuesday: 'Tue', Wednesday: 'Wed', Thursday: 'Thu', Friday: 'Fri', Saturday: 'Sat', Sunday: 'Sun',
};

/** "12 Aug" from "2026-08-12". */
export function shortDate(iso: string): string {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${Number(iso.slice(8, 10))} ${months[Number(iso.slice(5, 7)) - 1]}`;
}

/** "CS2113 Tutorial 5" or "CS2113 Exam". */
export function entryTitle(e: NusmodsEntry): string {
  return e.kind === 'exam' ? `${e.moduleCode} Exam` : `${e.moduleCode} ${e.lessonType} ${e.classNo}`;
}

/** "Thu 10:00–11:00 · 10 weeks" or "Wed 25 Nov 09:00–11:00". */
export function entryWhen(e: NusmodsEntry): string {
  const time = `${e.startTime}–${e.endTime}`;
  if (e.kind === 'exam') return `${SHORT_DAY[e.day] ?? e.day} ${shortDate(e.dates[0])} ${time}`;
  const n = e.dates.length;
  return `${SHORT_DAY[e.day] ?? e.day} ${time} · ${n} ${n === 1 ? 'week' : 'weeks'}`;
}

function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** "2 classes, 1 exam (23 sessions)". */
export function countsText(c: { classes: number; exams: number; sessions: number }): string {
  return `${plural(c.classes, 'class', 'classes')}, ${plural(c.exams, 'exam')} (${plural(c.sessions, 'session')})`;
}

/**
 * The NUSMods import flow.
 * @param props - See NusmodsFlowProps.
 */
export function NusmodsFlow({ start, onBack, onDone }: NusmodsFlowProps): React.JSX.Element {
  const [view, setView] = useState<View_>(start === 'manage' ? { name: 'manage' } : { name: 'paste' });

  if (view.name === 'paste') {
    return (
      <PasteScreen
        batch={view.batch}
        onBack={view.batch ? () => setView({ name: 'manage' }) : onBack}
        onPreview={(preview) => setView({ name: 'review', preview })}
        onCompared={(batch, link, diff) => setView({ name: 'changes', batch, link, diff })}
      />
    );
  }
  if (view.name === 'review') {
    return <ReviewScreen preview={view.preview} onBack={() => setView({ name: 'paste' })} onDone={onDone} />;
  }
  if (view.name === 'changes') {
    return (
      <ChangesScreen
        batch={view.batch}
        link={view.link}
        diff={view.diff}
        onBack={() => setView({ name: 'paste', batch: view.batch })}
        onDone={onDone}
      />
    );
  }
  return (
    <ManageScreen
      onBack={onBack}
      onImportNew={() => setView({ name: 'paste' })}
      onCheck={(batch) => setView({ name: 'paste', batch })}
    />
  );
}

// ---------- Paste a link ----------

function PasteScreen({
  batch, onBack, onPreview, onCompared,
}: {
  batch?: NusmodsImport;
  onBack: () => void;
  onPreview: (p: NusmodsPreview) => void;
  onCompared: (batch: NusmodsImport, link: string, diff: NusmodsDiff) => void;
}): React.JSX.Element {
  const { nusmods } = useServices();
  const [link, setLink] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function check(): Promise<void> {
    if (!nusmods || busy) return;
    const trimmed = link.trim();
    if (!trimmed) {
      setError('Paste the share link from NUSMods first.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      if (batch) {
        const result = await nusmods.compare(batch.id, trimmed);
        onCompared(batch, trimmed, result.diff);
      } else {
        onPreview(await nusmods.preview(trimmed));
      }
    } catch (e) {
      setError(changeErrorMessage('read this timetable', e));
      setBusy(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={S.scroll} keyboardShouldPersistTaps="handled">
      <BackButton onPress={onBack} />
      <Text accessibilityRole="header" style={S.h1}>{batch ? 'Check for changes' : 'Import from NUSMods'}</Text>
      <Text style={S.body}>
        {batch
          ? `Paste your new ${batch.semesterName} link. You'll see what changes before anything is saved.`
          : "In NUSMods, open your timetable, tap Share/Sync, then Copy. Paste the link here. You'll check every class before anything is saved."}
      </Text>
      <TextField label="NUSMods share link" value={link} onChangeText={setLink} error={error}
        autoComplete="off" keyboardType="url" editable={!busy} />
      <PrimaryButton title={busy ? 'Reading NUSMods…' : 'Check timetable'} onPress={() => { void check(); }} disabled={busy} />
      {busy && <ActivityIndicator accessibilityLabel="Reading NUSMods" color={C.primary} />}
    </ScrollView>
  );
}

// ---------- Review before saving ----------

function EntryRow({ entry, checked, onToggle }: { entry: NusmodsEntry; checked: boolean; onToggle: () => void }): React.JSX.Element {
  const clash = entry.conflict;
  const spoken = [
    entryTitle(entry), entryWhen(entry), entry.venue,
    clash ? `Clashes with ${clash.name} on ${shortDate(clash.date)}` : '',
  ].filter(Boolean).join(', ');
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={spoken}
      accessibilityState={{ checked }}
      onPress={onToggle}
      style={[S.card, { flexDirection: 'row', gap: 12, alignItems: 'center', minHeight: 64 }]}
    >
      <Text style={[S.h3, { width: 28 }]} importantForAccessibility="no">{checked ? '☑' : '☐'}</Text>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={S.h3}>{entryTitle(entry)}</Text>
        <Text style={S.muted}>{entryWhen(entry)}{entry.venue ? ` · ${entry.venue}` : ''}</Text>
        {clash && (
          <Text style={[S.muted, { color: C.danger }]}>⚠ Clash: {clash.name}, {shortDate(clash.date)} {clash.startTime}–{clash.endTime}</Text>
        )}
      </View>
    </Pressable>
  );
}

function ReviewScreen({ preview, onBack, onDone }: {
  preview: NusmodsPreview; onBack: () => void; onDone: (message: string) => void;
}): React.JSX.Element {
  const { nusmods } = useServices();
  // Entries that clash start unticked, so importing never fails on a clash the student didn't choose.
  const [chosen, setChosen] = useState<ReadonlySet<string>>(
    () => new Set(preview.entries.filter((e) => !e.conflict).map((e) => e.id)),
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const picked = preview.entries.filter((e) => chosen.has(e.id));
  const counts = {
    classes: picked.filter((e) => e.kind === 'class').length,
    exams: picked.filter((e) => e.kind === 'exam').length,
    sessions: picked.reduce((n, e) => n + e.dates.length, 0),
  };
  const toggle = (id: string) => setChosen((set) => {
    const next = new Set(set);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  let importTitle = picked.length ? `Import ${plural(picked.length, 'item')}` : 'Choose at least one';
  if (saving) importTitle = 'Importing…';

  async function save(): Promise<void> {
    if (!nusmods || busy.current || picked.length === 0) return;
    busy.current = true;
    setSaving(true);
    setError(null);
    try {
      const saved = await nusmods.importEntries(preview.link, picked.map((e) => e.id));
      onDone(`Imported ${countsText(saved.counts)} from NUSMods.`);
    } catch (e) {
      setError(changeErrorMessage('import this timetable', e));
      busy.current = false;
      setSaving(false);
    }
  }

  const classes = preview.entries.filter((e) => e.kind === 'class');
  const exams = preview.entries.filter((e) => e.kind === 'exam');
  return (
    <ScrollView contentContainerStyle={S.scroll}>
      <BackButton onPress={onBack} />
      <Text accessibilityRole="header" style={S.h1}>Check your timetable</Text>
      <Text style={S.body}>{preview.semester.name}, {preview.semester.year.replace('/', '–')}. Nothing is saved until you tap Import.</Text>
      {preview.entries.some((e) => e.conflict) && (
        <InfoBanner>Some classes clash with your set-time tasks, so they aren’t ticked. Tick them only if you want both.</InfoBanner>
      )}

      {classes.length > 0 && <Text accessibilityRole="header" style={S.section}>Classes</Text>}
      <View accessibilityRole="list" style={{ gap: 8 }}>
        {classes.map((e) => <EntryRow key={e.id} entry={e} checked={chosen.has(e.id)} onToggle={() => toggle(e.id)} />)}
      </View>
      {exams.length > 0 && <Text accessibilityRole="header" style={S.section}>Exams</Text>}
      <View accessibilityRole="list" style={{ gap: 8 }}>
        {exams.map((e) => <EntryRow key={e.id} entry={e} checked={chosen.has(e.id)} onToggle={() => toggle(e.id)} />)}
      </View>

      {preview.nonTeachingDates.length > 0 && (
        <>
          <Text accessibilityRole="header" style={S.section}>No classes on these days</Text>
          <View accessibilityRole="list" style={{ gap: 4 }}>
            {preview.nonTeachingDates.map((d) => (
              <Text key={`${d.start}-${d.label}`} style={S.body}>
                • {d.label}: {d.start === d.end ? shortDate(d.start) : `${shortDate(d.start)} – ${shortDate(d.end)}`}
              </Text>
            ))}
          </View>
        </>
      )}

      <Text style={S.body} accessibilityLiveRegion="polite">Chosen: {countsText(counts)}</Text>
      {error && <InlineError>{error}</InlineError>}
      <PrimaryButton
        title={importTitle}
        onPress={() => { void save(); }}
        disabled={saving || picked.length === 0}
      />
    </ScrollView>
  );
}

// ---------- What a re-import changes ----------

function ChangeLine({ icon, word, text }: { icon: string; word: string; text: string }): React.JSX.Element {
  return (
    <View accessible accessibilityLabel={`${word}: ${text}`} style={[S.card, { flexDirection: 'row', gap: 10, minHeight: 48 }]}>
      <Text style={S.h3} importantForAccessibility="no">{icon}</Text>
      <Text style={[S.body, { flex: 1 }]}><Text style={{ fontWeight: '700' }}>{word}: </Text>{text}</Text>
    </View>
  );
}

function ChangesScreen({
  batch, link, diff, onBack, onDone,
}: {
  batch: NusmodsImport; link: string; diff: NusmodsDiff; onBack: () => void; onDone: (message: string) => void;
}): React.JSX.Element {
  const { nusmods } = useServices();
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const nothing = diff.added.length + diff.changed.length + diff.removed.length === 0;
  const edited = [...diff.removed, ...diff.changed.flatMap((c) => c.before)]
    .reduce((n, e) => n + (e.editedSessions ?? 0), 0);

  async function apply(): Promise<void> {
    if (!nusmods || busy.current) return;
    busy.current = true;
    setSaving(true);
    setError(null);
    try {
      const result = await nusmods.applyReimport(batch.id, link);
      const kept = result.sessionsKept ? ` ${plural(result.sessionsKept, 'session')} you changed yourself ${result.sessionsKept === 1 ? 'was' : 'were'} kept.` : '';
      onDone(`Timetable updated.${kept}`);
    } catch (e) {
      setError(changeErrorMessage('update the timetable', e));
      busy.current = false;
      setSaving(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={S.scroll}>
      <BackButton onPress={onBack} />
      <Text accessibilityRole="header" style={S.h1}>What will change</Text>
      {nothing ? (
        <Text style={S.body}>Nothing has changed. Your {batch.semesterName} timetable is up to date.</Text>
      ) : (
        <Text style={S.body}>Nothing is saved until you tap Apply changes.</Text>
      )}
      <View accessibilityRole="list" style={{ gap: 8 }}>
        {diff.added.map((e) => <ChangeLine key={`a-${e.id}`} icon="＋" word="Added" text={`${entryTitle(e)}, ${entryWhen(e)}`} />)}
        {diff.changed.map((c) => (
          <ChangeLine key={`c-${c.group}`} icon="↻" word="Changed"
            text={`${c.before.map(entryTitle).join(', ')} → ${c.after.map((e) => `${entryTitle(e)}, ${entryWhen(e)}`).join('; ')}`} />
        ))}
        {diff.removed.map((e) => <ChangeLine key={`r-${e.id}`} icon="−" word="Removed" text={`${entryTitle(e)}, ${entryWhen(e)}`} />)}
      </View>
      {diff.unchanged > 0 && <Text style={S.muted}>{plural(diff.unchanged, 'item')} stay the same.</Text>}
      {edited > 0 && (
        <InfoBanner tone="info">
          {`You changed ${plural(edited, 'session')} yourself. ${edited === 1 ? 'It' : 'They'} will be kept as your own ${edited === 1 ? 'task' : 'tasks'}, not overwritten.`}
        </InfoBanner>
      )}
      {error && <InlineError>{error}</InlineError>}
      {nothing ? (
        <PrimaryButton title="Done" onPress={onBack} />
      ) : (
        <PrimaryButton title={saving ? 'Applying…' : 'Apply changes'} onPress={() => { void apply(); }} disabled={saving} />
      )}
    </ScrollView>
  );
}

// ---------- Manage imports ----------

const UNDO_MS = 8000;

function ManageScreen({
  onBack, onImportNew, onCheck,
}: {
  onBack: () => void; onImportNew: () => void; onCheck: (b: NusmodsImport) => void;
}): React.JSX.Element {
  const { nusmods } = useServices();
  const [items, setItems] = useState<NusmodsImport[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  /** The import waiting to be removed (Undo still possible). */
  const [pending, setPending] = useState<NusmodsImport | null>(null);
  const pendingRef = useRef<NusmodsImport | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /** Reads the imports. Answers that arrive after a newer read (or after leaving) are dropped. */
  const latest = useRef(0);
  const read = useCallback(() => {
    if (!nusmods) return;
    latest.current += 1;
    const mine = latest.current;
    nusmods.list().then(
      (list) => { if (latest.current === mine) { setItems(list); setError(null); } },
      (e: unknown) => { if (latest.current === mine) setError(changeErrorMessage('load your imports', e)); },
    );
  }, [nusmods]);
  const load = useCallback(() => { setError(null); read(); }, [read]);

  useEffect(() => {
    read();
    return () => { latest.current += 1; };
  }, [read]);

  const commit = useCallback(async () => {
    const batch = pendingRef.current;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (!batch || !nusmods) return;
    pendingRef.current = null;
    setPending(null);
    try {
      await nusmods.remove(batch.id);
      setItems((now) => now && now.filter((b) => b.id !== batch.id)); // gone now, not after the re-read
      setNotice(`Removed the ${batch.semesterName} import. Your own tasks were not touched.`);
    } catch (e) {
      setNotice(changeErrorMessage('remove this import', e));
    }
    load();
  }, [nusmods, load]);

  // Leaving the screen ends Undo: send the waiting removal.
  useEffect(() => () => {
    const batch = pendingRef.current;
    if (timer.current) clearTimeout(timer.current);
    if (batch && nusmods) void nusmods.remove(batch.id).catch(() => undefined);
  }, [nusmods]);

  function remove(batch: NusmodsImport): void {
    void commit(); // one Undo at a time
    pendingRef.current = batch;
    setPending(batch);
    setNotice(null);
    timer.current = setTimeout(() => { void commit(); }, UNDO_MS);
  }

  function undo(): void {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    pendingRef.current = null;
    setPending(null);
    setNotice('Kept. Nothing was removed.');
  }

  const shown = (items ?? []).filter((b) => b.id !== pending?.id);
  return (
    <ScrollView contentContainerStyle={S.scroll}>
      <BackButton onPress={() => { void commit(); onBack(); }} />
      <Text accessibilityRole="header" style={S.h1}>NUSMods imports</Text>
      {pending && (
        <View style={[S.card, { gap: 10 }]} accessibilityLiveRegion="polite">
          <Text style={S.body}>Removing the {pending.semesterName} import ({countsText(pending.counts)}).</Text>
          <PrimaryButton title="Undo" label={`Undo removing the ${pending.semesterName} import`} variant="outline" onPress={undo} />
        </View>
      )}
      {notice && <Text style={S.body} accessibilityLiveRegion="polite">{notice}</Text>}
      {error && <InlineError>{error}</InlineError>}
      {error && <PrimaryButton title="Try again" variant="outline" onPress={load} />}
      {items === null && !error && <ActivityIndicator accessibilityLabel="Loading your imports" color={C.primary} />}
      {items !== null && shown.length === 0 && !pending && (
        <Text style={S.body}>You haven’t imported a timetable yet.</Text>
      )}
      <View accessibilityRole="list" style={{ gap: 12 }}>
        {shown.map((b) => (
          <View key={b.id} style={[S.card, { gap: 10 }]}>
            <Text style={S.h3}>{b.semesterName}</Text>
            <Text style={S.muted}>{countsText(b.counts)}</Text>
            <ScrollView horizontal accessibilityLabel={`Link: ${b.link}`}>
              <Text style={S.small} selectable>{b.link}</Text>
            </ScrollView>
            <PrimaryButton title="Check for changes" label={`Check the ${b.semesterName} import for changes`} variant="quiet" onPress={() => onCheck(b)} />
            <PrimaryButton title="Remove" label={`Remove the ${b.semesterName} import`} variant="outline" onPress={() => remove(b)} />
          </View>
        ))}
      </View>
      <NusmodsButton title="Import a timetable" onPress={() => { void commit(); onImportNew(); }} />
    </ScrollView>
  );
}
