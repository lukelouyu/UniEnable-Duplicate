// Track D: the NUSMods screens: paste, review (nothing saved before Import), changes, manage with Undo.
import {
  describe, expect, it, jest,
} from '@jest/globals';
import {
  act, fireEvent, render, screen,
} from '@testing-library/react-native';
import React from 'react';
import { ApiError } from '../../src/apiErrors';
import { AddTaskScreen } from '../../src/screens/AddTaskScreen';
import { NusmodsFlow } from '../../src/screens/NusmodsFlow';
import type { NusmodsService } from '../../src/services/contracts';
import { ServiceProvider } from '../../src/services/ServiceContext';
import type {
  NusmodsDiff, NusmodsEntry, NusmodsImport, NusmodsPreview,
} from '../../src/types';
import { createFakeServices } from '../mocks/fakeServices';

const LINK = 'https://nusmods.com/timetable/sem-1/share?CS2113=LEC:1,TUT:5';
const lecture: NusmodsEntry = {
  id: 'CS2113|Lecture|1|Friday|16:00', kind: 'class', moduleCode: 'CS2113', lessonType: 'Lecture', classNo: '1',
  day: 'Friday', startTime: '16:00', endTime: '18:00', venue: 'LT-FAKE-1', dates: Array.from({ length: 12 }, () => '2026-08-14'), conflict: null,
};
const tutorial: NusmodsEntry = {
  ...lecture, id: 'CS2113|Tutorial|5|Thursday|10:00', lessonType: 'Tutorial', classNo: '5', day: 'Thursday',
  startTime: '10:00', endTime: '11:00', dates: ['2026-08-27'],
  conflict: { id: 'p1', name: 'Physio', date: '2026-08-27', startTime: '10:30', endTime: '11:00' },
};
const exam: NusmodsEntry = {
  ...lecture, id: 'CS2113|Exam', kind: 'exam', lessonType: 'Exam', classNo: '', day: 'Wednesday', startTime: '09:00',
  endTime: '11:00', venue: '', dates: ['2026-11-25'], conflict: null,
};
const preview: NusmodsPreview = {
  link: LINK, semester: { id: '2026-s1', name: 'Semester 1', year: 'AY2026/2027' }, entries: [lecture, tutorial, exam],
  nonTeachingDates: [{ start: '2026-09-19', end: '2026-09-27', label: 'Recess week' }],
  counts: { classes: 2, exams: 1, sessions: 14 },
};
const saved: NusmodsImport = {
  id: '4', link: LINK, semester: '2026-s1', semesterName: 'Semester 1', status: 'imported',
  createdAt: '2026-12-18T10:00:00+00:00', updatedAt: '2026-12-18T10:00:00+00:00', counts: { classes: 1, exams: 1, sessions: 13 },
};
const diff: NusmodsDiff = {
  added: [{ ...lecture, id: 'CS2040|Laboratory|3|Tuesday|09:00', moduleCode: 'CS2040', lessonType: 'Laboratory', classNo: '3' }],
  changed: [{ group: 'CS2113|Tutorial', before: [{ ...tutorial, editedSessions: 1 }], after: [{ ...tutorial, classNo: '7' }] }],
  removed: [],
  unchanged: 2,
};

function fakeNusmods(overrides: Partial<NusmodsService> = {}): NusmodsService {
  return {
    preview: jest.fn(async () => preview),
    importEntries: jest.fn(async () => saved),
    compare: jest.fn(async () => ({ diff, applied: false })),
    applyReimport: jest.fn(async () => ({
      diff, applied: true, import: { ...saved, status: 'reimported' as const }, sessionsKept: 1,
    })),
    list: jest.fn(async () => [saved]),
    remove: jest.fn(async () => undefined),
    ...overrides,
  };
}

async function show(nusmods: NusmodsService, start: 'paste' | 'manage' = 'paste', onDone = jest.fn()) {
  await render(
    <ServiceProvider services={createFakeServices({ nusmods })}>
      <NusmodsFlow start={start} onBack={() => undefined} onDone={onDone} />
    </ServiceProvider>,
  );
  return onDone;
}

const press = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));

async function pasteAndCheck(link = LINK) {
  await fireEvent.changeText(screen.getByLabelText('NUSMods share link'), link);
  await press('Check timetable');
}

describe('AddTaskScreen', () => {
  it('shows Import from NUSMods only when the flow is offered', async () => {
    const onImport = jest.fn();
    const { rerender } = await render(
      <ServiceProvider services={createFakeServices()}>
        <AddTaskScreen today="2026-12-18" onSaved={() => undefined} onBack={() => undefined} />
      </ServiceProvider>,
    );
    expect(screen.queryByRole('button', { name: 'Import from NUSMods' })).toBeNull();
    await rerender(
      <ServiceProvider services={createFakeServices()}>
        <AddTaskScreen today="2026-12-18" onSaved={() => undefined} onBack={() => undefined} onImportNusmods={onImport} />
      </ServiceProvider>,
    );
    await press('Import from NUSMods');
    expect(onImport).toHaveBeenCalled();
  });
});

describe('paste and review', () => {
  it('an empty link gets plain words and sends nothing', async () => {
    const nusmods = fakeNusmods();
    await show(nusmods);
    await press('Check timetable');
    expect(screen.getByText('Paste the share link from NUSMods first.')).toBeOnTheScreen();
    expect(nusmods.preview).not.toHaveBeenCalled();
  });

  it('a link NUSMods rejects shows the server words', async () => {
    const nusmods = fakeNusmods({ preview: jest.fn(async () => { throw new ApiError('validation', "This isn't a NUSMods link."); }) });
    await show(nusmods);
    await pasteAndCheck('https://example.com');
    expect(screen.getByText(/This isn't a NUSMods link\./)).toBeOnTheScreen();
  });

  it('review lists classes and exams; a clash starts unticked and nothing is saved yet', async () => {
    const nusmods = fakeNusmods();
    await show(nusmods);
    await pasteAndCheck();
    expect(screen.getByRole('header', { name: 'Check your timetable' })).toBeOnTheScreen();
    const boxes = screen.getAllByRole('checkbox');
    expect(boxes).toHaveLength(3);
    expect(boxes[0].props.accessibilityState).toMatchObject({ checked: true });
    expect(boxes[1].props.accessibilityLabel).toMatch(/Clashes with Physio/);
    expect(boxes[1].props.accessibilityState).toMatchObject({ checked: false });
    expect(screen.getByText(/Recess week/)).toBeOnTheScreen();
    expect(screen.getByText('Chosen: 1 class, 1 exam (13 sessions)')).toBeOnTheScreen();
    expect(nusmods.importEntries).not.toHaveBeenCalled();
  });

  it('Import saves only the ticked entries and reports the counts', async () => {
    const nusmods = fakeNusmods();
    const onDone = await show(nusmods);
    await pasteAndCheck();
    await fireEvent.press(screen.getAllByRole('checkbox')[2]); // untick the exam
    await press('Import 1 item');
    expect(nusmods.importEntries).toHaveBeenCalledWith(LINK, [lecture.id]);
    expect(onDone).toHaveBeenCalledWith('Imported 1 class, 1 exam (13 sessions) from NUSMods.');
  });

  it('a clash on import keeps the review open with the message', async () => {
    const nusmods = fakeNusmods({
      importEntries: jest.fn(async () => { throw new ApiError('conflict', 'This clashes with "Gym".'); }),
    });
    const onDone = await show(nusmods);
    await pasteAndCheck();
    await press('Import 2 items');
    expect(screen.getByText(/This clashes with "Gym"\./)).toBeOnTheScreen();
    expect(onDone).not.toHaveBeenCalled();
  });
});

describe('manage and re-import', () => {
  it('Check for changes shows added / changed with words, flags edits, and applies only on confirm', async () => {
    const nusmods = fakeNusmods();
    const onDone = await show(nusmods, 'manage');
    await press('Check the Semester 1 import for changes');
    await pasteAndCheck();
    expect(nusmods.compare).toHaveBeenCalledWith('4', LINK);
    expect(nusmods.applyReimport).not.toHaveBeenCalled();
    expect(screen.getByLabelText(/^Added: CS2040 Laboratory 3/)).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Changed: CS2113 Tutorial 5 → CS2113 Tutorial 7/)).toBeOnTheScreen();
    expect(screen.getByText(/You changed 1 session yourself/)).toBeOnTheScreen();
    await press('Apply changes');
    expect(nusmods.applyReimport).toHaveBeenCalledWith('4', LINK);
    expect(onDone).toHaveBeenCalledWith('Timetable updated. 1 session you changed yourself was kept.');
  });

  it('Remove waits for Undo; Undo keeps the import', async () => {
    jest.useFakeTimers();
    try {
      const nusmods = fakeNusmods();
      await show(nusmods, 'manage');
      await press('Remove the Semester 1 import');
      expect(screen.getByText(/Removing the Semester 1 import/)).toBeOnTheScreen();
      await press('Undo removing the Semester 1 import');
      await act(async () => { jest.advanceTimersByTime(10000); });
      expect(nusmods.remove).not.toHaveBeenCalled();
      expect(screen.getByText('Kept. Nothing was removed.')).toBeOnTheScreen();
    } finally {
      jest.useRealTimers();
    }
  });

  it('Remove is sent after the Undo time', async () => {
    jest.useFakeTimers();
    try {
      const nusmods = fakeNusmods();
      await show(nusmods, 'manage');
      await press('Remove the Semester 1 import');
      await act(async () => { jest.advanceTimersByTime(9000); });
      expect(nusmods.remove).toHaveBeenCalledWith('4');
    } finally {
      jest.useRealTimers();
    }
  });

  it('no imports yet', async () => {
    await show(fakeNusmods({ list: jest.fn(async () => []) }), 'manage');
    expect(await screen.findByText('You haven’t imported a timetable yet.')).toBeOnTheScreen();
  });
});
