// Track B: the Fixed / Flexible tabs, the set-time/series form, the scope chooser and series session details.
import {
  describe, expect, it, jest,
} from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { ApiError } from '../../src/apiErrors';
import { ScopeChooser } from '../../src/components/ScopeChooser';
import { AddTaskScreen } from '../../src/screens/AddTaskScreen';
import { FixedTaskScreen } from '../../src/screens/FixedTaskScreen';
import { TaskDetailsScreen } from '../../src/screens/TaskDetailsScreen';
import type { SeriesService } from '../../src/services/contracts';
import { ServiceProvider } from '../../src/services/ServiceContext';
import type { Activity, Series } from '../../src/types';
import { fixedEvent } from '../fixtures/activities';
import { createFakeServices } from '../mocks/fakeServices';

const TODAY = '2026-12-17';
const session: Activity = { ...fixedEvent, seriesId: '7', occurrenceIndex: 2 };
const made: Series = {
  id: '7', name: 'Lecture', startTime: '14:00', endTime: '16:00', recurrence: 'WEEKLY', firstDate: TODAY, lastDate: TODAY,
  demand: 'MEDIUM', importance: 3, urgency: 3, commitment: 3, sessions: [session],
};

function fakeSeries(overrides: Partial<SeriesService> = {}): SeriesService {
  return {
    create: jest.fn(async () => made),
    get: jest.fn(async () => made),
    update: jest.fn(async () => made),
    remove: jest.fn(async () => undefined),
    ...overrides,
  };
}

const press = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));

describe('AddTaskScreen Fixed / Flexible tabs', () => {
  it('are hidden when series are off', async () => {
    await render(
      <ServiceProvider services={createFakeServices()}>
        <AddTaskScreen today={TODAY} onSaved={() => undefined} onBack={() => undefined} />
      </ServiceProvider>,
    );
    expect(screen.queryByRole('tab')).toBeNull();
    expect(screen.getByRole('header', { name: 'Quick add' })).toBeOnTheScreen();
  });

  it('starts on Flexible and switches to Fixed', async () => {
    const onAddFixed = jest.fn();
    await render(
      <ServiceProvider services={createFakeServices()}>
        <AddTaskScreen today={TODAY} onSaved={() => undefined} onBack={() => undefined} onAddFixed={onAddFixed} onAddFlexible={() => undefined} />
      </ServiceProvider>,
    );
    expect(screen.queryByRole('button', { name: 'More options' })).toBeNull();
    const flexible = screen.getByRole('tab', { name: /^Flexible/ });
    expect(flexible.props.accessibilityState).toMatchObject({ selected: true });
    await fireEvent.press(screen.getByRole('tab', { name: /^Fixed/ }));
    expect(onAddFixed).toHaveBeenCalled();
  });
});

describe('ScopeChooser', () => {
  it('is a radio group with the current choice checked', async () => {
    const onChange = jest.fn();
    await render(<ScopeChooser question="Delete which sessions?" value="future" onChange={onChange} />);
    expect(screen.getByRole('radio', { name: 'This and later sessions' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Only this session' })).not.toBeChecked();
    await fireEvent.press(screen.getByRole('radio', { name: 'Whole series' }));
    expect(onChange).toHaveBeenCalledWith('all');
  });
});

describe('FixedTaskScreen', () => {
  async function fill() {
    await fireEvent.changeText(screen.getByLabelText('Class name'), 'Lecture');
    await fireEvent.changeText(screen.getByLabelText('Start time'), '14:00');
    await fireEvent.changeText(screen.getByLabelText('End time'), '16:00');
  }

  it('a one-off class is saved with no duration', async () => {
    const services = createFakeServices({ series: fakeSeries() });
    const create = jest.spyOn(services.activities, 'create');
    const onSaved = jest.fn();
    await render(<ServiceProvider services={services}><FixedTaskScreen today={TODAY} onSaved={onSaved} onBack={() => undefined} /></ServiceProvider>);
    await fill();
    await press('Save class');
    expect(create.mock.calls[0][0]).not.toHaveProperty('durationMin');
    expect(onSaved).toHaveBeenCalled();
  });

  it('a weekly class shows the weeks with recess skipped, then saves the series', async () => {
    const series = fakeSeries();
    const onSaved = jest.fn();
    await render(<ServiceProvider services={createFakeServices({ series })}><FixedTaskScreen today={TODAY} onSaved={onSaved} onBack={() => undefined} /></ServiceProvider>);
    await fill();
    await press('Repeats: every week');
    await press('Next: check the weeks');
    expect(screen.getByText('13 classes. 1 date skipped.')).toBeOnTheScreen();
    expect(screen.getByRole('checkbox', { name: /Week 7.*Recess week/ })).not.toBeChecked();
    await fireEvent.press(screen.getByRole('checkbox', { name: /^Week 2,/ }));
    expect(screen.getByText('12 classes. 2 dates skipped.')).toBeOnTheScreen();
    await press('Save 12 classes');
    expect((series.create as jest.Mock).mock.calls[0][0]).toMatchObject({ skipDates: ['2026-12-24', '2027-01-28'] });
    expect(onSaved).toHaveBeenCalledWith(session, 1);
  });

  it('a clash is shown on the same screen with its message', async () => {
    const series = fakeSeries({ create: jest.fn(async () => { throw new ApiError('conflict', 'This clashes with "Lab".', { status: 409 }); }) });
    await render(<ServiceProvider services={createFakeServices({ series })}><FixedTaskScreen today={TODAY} onSaved={() => undefined} onBack={() => undefined} /></ServiceProvider>);
    await fill();
    await press('Repeats: every week');
    await press('Next: check the weeks');
    await press('Save 13 classes');
    expect(screen.getByText('This clashes with "Lab".')).toBeOnTheScreen();
  });

  it('without the series service there is no repeat choice', async () => {
    await render(<ServiceProvider services={createFakeServices()}><FixedTaskScreen today={TODAY} onSaved={() => undefined} onBack={() => undefined} /></ServiceProvider>);
    expect(screen.queryByRole('button', { name: 'Repeats: every week' })).toBeNull();
  });
});

describe('TaskDetailsScreen for a series session', () => {
  it('says it is part of a series and deletes with the chosen scope', async () => {
    const series = fakeSeries();
    const onSeriesChanged = jest.fn();
    await render(
      <ServiceProvider services={createFakeServices({ series })}>
        <TaskDetailsScreen task={session} today={TODAY} onBack={() => undefined} onDelete={() => undefined} onSeriesChanged={onSeriesChanged} />
      </ServiceProvider>,
    );
    expect(screen.getByText(/Part of a weekly series/)).toBeOnTheScreen();
    await press('Delete class');
    await fireEvent.press(screen.getByRole('radio', { name: 'This and later sessions' }));
    await press('Delete this and later sessions');
    expect(series.remove).toHaveBeenCalledWith('7', 'future', session.id);
    expect(onSeriesChanged).toHaveBeenCalledWith(expect.stringContaining('this and later sessions'));
  });

  it('changes the time for the whole series', async () => {
    const series = fakeSeries();
    await render(
      <ServiceProvider services={createFakeServices({ series })}>
        <TaskDetailsScreen task={session} today={TODAY} onBack={() => undefined} onDelete={() => undefined} onSeriesChanged={() => undefined} />
      </ServiceProvider>,
    );
    await press('Change the time');
    await fireEvent.changeText(screen.getByLabelText('Start time'), '15:00');
    await fireEvent.changeText(screen.getByLabelText('End time'), '17:00');
    await fireEvent.press(screen.getByRole('radio', { name: 'Whole series' }));
    await press('Save the new time');
    expect(series.update).toHaveBeenCalledWith('7', 'all', session.id, { startTime: '15:00', endTime: '17:00' });
  });

  it('a one-off task keeps the v0.1.0 delete', async () => {
    await render(
      <ServiceProvider services={createFakeServices({ series: fakeSeries() })}>
        <TaskDetailsScreen task={fixedEvent} today={TODAY} onBack={() => undefined} onDelete={() => undefined} onSeriesChanged={() => undefined} />
      </ServiceProvider>,
    );
    expect(screen.getByRole('button', { name: 'Delete activity' })).toBeOnTheScreen();
    expect(screen.queryByText(/Part of a weekly series/)).toBeNull();
  });
});
