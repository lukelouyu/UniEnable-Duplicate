// M0-FR06: runtime checks of API answers against the §2 wire contract.
// Each invalid case breaks ONE field, so one fault can't hide another.
import { describe, expect, it } from '@jest/globals';
import {
  readActivity, readDeleted, readItem, readItems, readList, readPhrase, readPlan,
} from '../../src/apiValidation';
import {
  fixedEvent, fixedEventWire, plannedFlexible, plannedFlexibleWire, unratedCompleted, unratedCompletedWire,
} from '../fixtures/activities';
import { SEED_PHRASES } from '../fixtures/phrases';
import { emptyPlanWire, plan, planWire } from '../fixtures/plans';

describe('readActivity: valid wire shapes', () => {
  it('T-VAL-01 fixed event with optional fields left out', () => {
    const result = readActivity(fixedEventWire);
    expect(result).toEqual(fixedEvent);
    expect(result).not.toHaveProperty('durationMin');
    expect(result).not.toHaveProperty('plannedStart');
  });

  it('T-VAL-02 flexible task with every optional field, including planned times', () => {
    expect(readActivity(plannedFlexibleWire)).toEqual(plannedFlexible);
  });

  it('T-VAL-03 null ratings and null priorityScore are kept as null (present)', () => {
    const result = readActivity(unratedCompletedWire);
    expect(result).toEqual(unratedCompleted);
    expect(result?.priorityScore).toBeNull();
    expect(result?.importance).toBeNull();
  });

  it('T-VAL-04 optional field sent as null is treated as left out (documented leniency)', () => {
    const result = readActivity({
      ...fixedEventWire, durationMin: null, energy: null, sensory: null, plannedStart: null, plannedEnd: null,
    });
    expect(result).toEqual(fixedEvent);
    expect(result).not.toHaveProperty('durationMin');
  });

  it('T-VAL-05 unknown extra fields are dropped, not passed on', () => {
    expect(readActivity({ ...fixedEventWire, deviceId: 'should-not-leak' })).not.toHaveProperty('deviceId');
  });

  it('T-VAL-06 the result is a new object, not the input', () => {
    expect(readActivity(fixedEventWire)).not.toBe(fixedEventWire);
  });

  it.each([
    ['rating lower bound 1', { importance: 1 }],
    ['rating upper bound 5', { urgency: 5 }],
    ['durationMin lower bound 1', { durationMin: 1 }],
    ['time 00:00', { startTime: '00:00' }],
    ['time 23:59', { endTime: '23:59' }],
  ])('T-VAL-07 boundary accepted: %s', (_name, change) => {
    expect(readActivity({ ...fixedEventWire, ...change })).not.toBeNull();
  });
});

describe('readActivity: invalid wire shapes (one fault each)', () => {
  const withField = (key: string, value: unknown) => ({ ...fixedEventWire, [key]: value });
  const without = (key: string) => Object.fromEntries(Object.entries(fixedEventWire).filter(([k]) => k !== key));

  it.each([
    ['not an object', 'task'],
    ['null', null],
    ['an array', [fixedEventWire]],
    ['missing id', without('id')],
    ['empty id', withField('id', '')],
    ['numeric id', withField('id', 7)],
    ['missing name', without('name')],
    ['date not YYYY-MM-DD', withField('date', '17/12/2026')],
    ['time 24:00', withField('startTime', '24:00')],
    ['time without leading zero', withField('startTime', '9:00')],
    ['demand lower case', withField('demand', 'medium')],
    ['demand as label', withField('demand', 'Must')],
    ['completed as string', withField('completed', 'false')],
    ['missing priorityScore', without('priorityScore')],
    ['priorityScore as string', withField('priorityScore', '175')],
    ['missing importance (must be present)', without('importance')],
    ['rating 0 (below 1)', withField('urgency', 0)],
    ['rating 6 (above 5)', withField('urgency', 6)],
    ['rating not whole', withField('urgency', 2.5)],
    ['rating boolean', withField('commitment', true)],
    ['durationMin 0', withField('durationMin', 0)],
    ['durationMin string', withField('durationMin', '30')],
    ['energy 6', withField('energy', 6)],
    ['sensory 0', withField('sensory', 0)],
    ['plannedStart without plannedEnd', withField('plannedStart', '08:00')],
    ['plannedEnd without plannedStart', withField('plannedEnd', '08:50')],
    ['plannedStart bad time', { ...fixedEventWire, plannedStart: '8am', plannedEnd: '08:50' }],
  ])('T-VAL-10 rejects %s', (_name, value) => {
    expect(readActivity(value)).toBeNull();
  });
});

describe('readPhrase and lists', () => {
  it('T-VAL-20 the nine seeded phrases are read in order', () => {
    expect(readItems({ items: SEED_PHRASES }, readPhrase)).toEqual(SEED_PHRASES);
  });

  it('T-VAL-21 an empty list is valid (no fixed count of nine)', () => {
    expect(readItems({ items: [] }, readPhrase)).toEqual([]);
  });

  it('T-VAL-22 a list with more than nine phrases is valid', () => {
    const ten = [...SEED_PHRASES, { ...SEED_PHRASES[0], id: 'extra' }];
    expect(readItems({ items: ten }, readPhrase)).toHaveLength(10);
  });

  it.each([
    ['missing text', { ...SEED_PHRASES[0], text: undefined }],
    ['empty id', { ...SEED_PHRASES[0], id: '' }],
    ['numeric label', { ...SEED_PHRASES[0], label: 1 }],
    ['no object at all', null],
  ])('T-VAL-23 rejects a phrase with %s', (_name, value) => {
    expect(readPhrase(value)).toBeNull();
  });

  it.each([
    ['no items key', {}],
    ['items not an array', { items: {} }],
    ['body is the array itself', SEED_PHRASES],
    ['body null', null],
  ])('T-VAL-24 rejects a list answer with %s', (_name, body) => {
    expect(readItems(body, readPhrase)).toBeNull();
  });

  it('T-VAL-25 one bad entry rejects the whole list', () => {
    expect(readList([fixedEventWire, { id: 'x' }], readActivity)).toBeNull();
  });

  it('T-VAL-26 readItem reads { item }', () => {
    expect(readItem({ item: fixedEventWire })).toEqual(fixedEvent);
    expect(readItem({ items: [fixedEventWire] })).toBeNull();
  });

  it.each([
    [{ deleted: true }, true],
    [{ deleted: false }, false],
    [{ deleted: 'true' }, false],
    [{}, false],
    [null, false],
  ])('T-VAL-27 readDeleted(%j) is %s', (body, expected) => {
    expect(readDeleted(body)).toBe(expected);
  });
});

describe('readPlan (unwrapped answer of POST /api/plan)', () => {
  it('T-VAL-30 reads the full plan, keeping reason, missed, rounds and flags', () => {
    expect(readPlan(planWire)).toEqual(plan);
  });

  it('T-VAL-31 an empty plan is valid', () => {
    expect(readPlan(emptyPlanWire)).toEqual(emptyPlanWire);
  });

  it('T-VAL-32 a plan wrapped in { items: [plan] } is rejected', () => {
    expect(readPlan({ items: [planWire] })).toBeNull();
  });

  it.each([
    ['missing energyBudget', { ...planWire, energyBudget: undefined }],
    ['overBudget as string', { ...planWire, overBudget: 'no' }],
    ['missing missed', { ...planWire, missed: undefined }],
    ['missing rounds', { ...planWire, rounds: undefined }],
    ['item without reason', { ...planWire, items: [{ ...planWire.items[0], reason: undefined }] }],
    ['item time 24:00', { ...planWire, items: [{ ...planWire.items[0], end: '24:00' }] }],
    ['round minutes as string', { ...planWire, rounds: [{ ...planWire.rounds[0], minutes: '25' }] }],
    ['bad date', { ...planWire, date: '2026-12-1' }],
    ['no object at all', 'plan'],
  ])('T-VAL-33 rejects a plan with %s', (_name, body) => {
    expect(readPlan(body)).toBeNull();
  });
});
