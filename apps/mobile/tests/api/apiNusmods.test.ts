// Track D: api.ts NUSMods endpoints and reading their answers.
import { describe, expect, it } from '@jest/globals';
import { createApiClient } from '../../src/api';
import { readNusmodsPreview, readNusmodsReimport } from '../../src/apiValidation';
import { createFakeFetch, jsonResponse } from '../mocks/fakeFetch';
import type { FakeReply } from '../mocks/fakeFetch';

const LINK = 'https://nusmods.com/timetable/sem-1/share?CS2113=LEC:1,TUT:5';
const lecture = {
  id: 'CS2113|Lecture|1|Friday|16:00', kind: 'class', moduleCode: 'CS2113', lessonType: 'Lecture', classNo: '1',
  day: 'Friday', startTime: '16:00', endTime: '18:00', venue: 'LT-FAKE-1', dates: ['2026-08-14', '2026-08-21'], conflict: null,
};
const exam = {
  id: 'CS2113|Exam', kind: 'exam', moduleCode: 'CS2113', lessonType: 'Exam', classNo: '', day: 'Wednesday',
  startTime: '09:00', endTime: '11:00', venue: '', dates: ['2026-11-25'],
  conflict: { id: 'x1', name: 'Physio', date: '2026-11-25', startTime: '09:30', endTime: '10:00' },
};
const previewWire = {
  link: LINK, semester: { id: '2026-s1', name: 'Semester 1', year: 'AY2026/2027' }, entries: [lecture, exam],
  nonTeachingDates: [{ start: '2026-09-19', end: '2026-09-27', label: 'Recess week' }],
  counts: { classes: 1, exams: 1, sessions: 3 },
};
const importWire = {
  id: '4', link: LINK, semester: '2026-s1', semesterName: 'Semester 1', status: 'imported',
  createdAt: '2026-12-18T10:00:00+00:00', updatedAt: '2026-12-18T10:00:00+00:00', counts: { classes: 1, exams: 1, sessions: 3 },
};
const diffWire = {
  added: [], removed: [], unchanged: 1,
  changed: [{ group: 'CS2113|Tutorial', before: [{ ...lecture, editedSessions: 1 }], after: [lecture] }],
};

function setup(replies: FakeReply[]) {
  const fake = createFakeFetch(...replies);
  const client = createApiClient({ baseUrl: 'http://127.0.0.1:3001', getDeviceId: async () => 'test-device-aaaa-0001', fetch: fake.fetch });
  return { client, calls: fake.calls };
}

describe('NUSMods endpoints', () => {
  it('nusmodsPreview posts the link with X-Device-Id and reads entries', async () => {
    const { client, calls } = setup([jsonResponse(200, previewWire)]);
    const preview = await client.nusmodsPreview(LINK);
    expect(calls[0].url).toBe('http://127.0.0.1:3001/api/nusmods/preview');
    expect(calls[0].init.method).toBe('POST');
    expect(calls[0].init.headers['X-Device-Id']).toBe('test-device-aaaa-0001');
    expect(JSON.parse(String(calls[0].init.body))).toEqual({ link: LINK });
    expect(preview.entries.map((e) => e.id)).toEqual([lecture.id, exam.id]);
    expect(preview.entries[0].conflict).toBeNull();
    expect(preview.entries[1].conflict?.name).toBe('Physio');
  });

  it('nusmodsImport sends the chosen ids', async () => {
    const { client, calls } = setup([jsonResponse(201, { import: importWire, sessions: 3 })]);
    const saved = await client.nusmodsImport(LINK, [lecture.id]);
    expect(JSON.parse(String(calls[0].init.body))).toEqual({ link: LINK, entryIds: [lecture.id] });
    expect(saved.counts.sessions).toBe(3);
  });

  it('nusmodsReimport sends confirm and reads the diff', async () => {
    const { client, calls } = setup([
      jsonResponse(200, { diff: diffWire, applied: false }),
      jsonResponse(200, { diff: diffWire, applied: true, import: { ...importWire, status: 'reimported' }, sessionsKept: 1 }),
    ]);
    const look = await client.nusmodsReimport('4', LINK, false);
    expect(look.applied).toBe(false);
    expect(look.diff.changed[0].before[0].editedSessions).toBe(1);
    const done = await client.nusmodsReimport('4', LINK, true);
    expect(JSON.parse(String(calls[1].init.body))).toEqual({ batchId: '4', link: LINK, confirm: true });
    expect(done.import?.status).toBe('reimported');
    expect(done.sessionsKept).toBe(1);
  });

  it('nusmodsImports and nusmodsRemove', async () => {
    const { client, calls } = setup([jsonResponse(200, { items: [importWire] }), jsonResponse(200, { deleted: true, sessions: 3, kept: 0 })]);
    expect((await client.nusmodsImports())[0].semesterName).toBe('Semester 1');
    await expect(client.nusmodsRemove('4')).resolves.toEqual({ deleted: true });
    expect(calls[1].url).toBe('http://127.0.0.1:3001/api/nusmods/entries/4');
    expect(calls[1].init.method).toBe('DELETE');
  });

  it('a clash is a conflict error with the server words', async () => {
    const { client } = setup([jsonResponse(409, { error: 'This clashes with "Physio" on 2026-08-14 16:30–17:00.' })]);
    await expect(client.nusmodsImport(LINK, [lecture.id])).rejects.toMatchObject({ kind: 'conflict' });
  });
});

describe('reading NUSMods answers', () => {
  it('rejects a broken entry', () => {
    expect(readNusmodsPreview({ ...previewWire, entries: [{ ...lecture, startTime: '4pm' }] })).toBeNull();
    expect(readNusmodsPreview({ ...previewWire, counts: { classes: -1, exams: 0, sessions: 0 } })).toBeNull();
  });

  it('an applied re-import needs its import', () => {
    expect(readNusmodsReimport({ diff: diffWire, applied: true })).toBeNull();
  });
});
