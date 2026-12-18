// The Plan and Communicate tab lists: filter, search, edit and delete.
import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import React, { useState } from 'react';
import { NO_CHANGES, type PhraseChanges } from '../../src/lists/phraseChanges';
import { ActivityListScreen } from '../../src/screens/ActivityListScreen';
import { PhraseListScreen } from '../../src/screens/PhraseListScreen';
import { ServiceProvider } from '../../src/services/ServiceContext';
import type { Activity, Phrase } from '../../src/types';
import { fixedEvent } from '../fixtures/activities';
import { createFakeActivityService, createFakeServices } from '../mocks/fakeServices';

const TODAY = '2026-12-17';
const lab: Activity = { ...fixedEvent, id: 'lab', name: 'Chemistry lab', date: TODAY };
const later: Activity = { ...fixedEvent, id: 'later', name: 'Essay draft', date: '2026-12-18' };

async function showActivities(list: Activity[]) {
  const activities = createFakeActivityService(list);
  await render(<ServiceProvider services={createFakeServices({ activities })}><ActivityListScreen today={TODAY} /></ServiceProvider>);
  await screen.findByText('3 shown').catch(() => undefined);
  return activities;
}

describe('ActivityListScreen', () => {
  it('shows the chosen day only', async () => {
    await showActivities([fixedEvent, lab, later]);
    expect(await screen.findByText('Chemistry lab')).toBeOnTheScreen();
    expect(screen.queryByText('Essay draft')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Day: Thursday 17 December 2026. Change day' }));
    await fireEvent.press(screen.getByTestId('Day day up'));
    await fireEvent.press(screen.getByRole('button', { name: 'Done' }));
    expect(await screen.findByText('Essay draft')).toBeOnTheScreen();
    expect(screen.queryByText('Chemistry lab')).toBeNull();
  });

  it('search narrows the list', async () => {
    await showActivities([fixedEvent, lab]);
    await screen.findByText('Chemistry lab');
    await fireEvent.changeText(screen.getByLabelText('Search activities'), 'chem');
    expect(screen.queryByText('Tutorial preparation')).toBeNull();
    expect(screen.getByText('Chemistry lab')).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByLabelText('Search activities'), 'zzz');
    expect(screen.getByText('No activities match your search.')).toBeOnTheScreen();
  });

  it('Delete asks first, then removes the activity', async () => {
    const activities = await showActivities([fixedEvent, lab]);
    await screen.findByText('Chemistry lab');
    await fireEvent.press(screen.getByRole('button', { name: 'Delete Chemistry lab' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Delete activity' }));
    expect(await screen.findByText('“Chemistry lab” deleted.')).toBeOnTheScreen();
    expect((await activities.list()).map((a) => a.id)).not.toContain('lab');
  });

  it('Edit opens the details screen', async () => {
    await showActivities([lab]);
    await fireEvent.press(await screen.findByRole('button', { name: 'Edit Chemistry lab' }));
    expect(screen.queryByLabelText('Search activities')).toBeNull();
    expect(screen.getByText('Chemistry lab')).toBeOnTheScreen();
  });
});

const BUILT_IN: Phrase = { id: 'p1', group: 'Help', icon: '🆘', label: 'Help', text: 'Please help me.' };

function PhraseHarness({ mine = [] as Phrase[], changes: start = NO_CHANGES, onAdd = jest.fn() }) {
  const [changes, setChanges] = useState<PhraseChanges>(start);
  const [myPhrases, setMine] = useState<Phrase[]>(mine);
  return (
    <ServiceProvider services={createFakeServices({ phrases: { list: async () => [BUILT_IN] } })}>
      <PhraseListScreen today={TODAY} myPhrases={myPhrases} changes={changes} onChange={setChanges}
        onAddMyPhrase={(p) => {
          onAdd(p); setMine((l) => [...l, p]);
          setChanges((c) => ({ ...c, addedOn: { ...c.addedOn, [p.id]: TODAY } }));
        }} />
    </ServiceProvider>
  );
}

describe('PhraseListScreen', () => {
  const mine: Phrase = { id: 'my-1', group: 'Talking', icon: '💬', label: 'Please speak slowly.', text: 'Please speak slowly.' };

  it('lists built-in and own phrases; Added today shows only own ones added today', async () => {
    await render(<PhraseHarness mine={[mine]} changes={{ ...NO_CHANGES, addedOn: { 'my-1': TODAY } }} />);
    expect(await screen.findByText('Please help me.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Show: Added today' }));
    expect(screen.queryByText('Please help me.')).toBeNull();
    expect(screen.getByText('Please speak slowly.')).toBeOnTheScreen();
  });

  it('edits a phrase', async () => {
    await render(<PhraseHarness />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Edit Please help me.' }));
    await fireEvent.changeText(screen.getByLabelText('My phrase'), 'Please help me find the lift.');
    await fireEvent.press(screen.getByRole('button', { name: 'Save changes' }));
    expect(screen.getByText('Please help me find the lift.')).toBeOnTheScreen();
    expect(screen.getByText('Phrase saved.')).toBeOnTheScreen();
  });

  it('deletes a phrase after asking', async () => {
    await render(<PhraseHarness />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Delete Please help me.' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Delete phrase' }));
    expect(screen.getByText('“Please help me.” deleted.')).toBeOnTheScreen();
    expect(screen.getByText('No phrases added in this time.')).toBeOnTheScreen();
  });

  it('adds a phrase', async () => {
    const onAdd = jest.fn();
    await render(<PhraseHarness onAdd={onAdd} />);
    await fireEvent.press(await screen.findByRole('button', { name: '+ Add a phrase' }));
    await fireEvent.changeText(screen.getByLabelText('My phrase'), 'Can you write it down?');
    await fireEvent.press(screen.getByRole('button', { name: 'Save phrase' }));
    expect(onAdd).toHaveBeenCalled();
    expect(screen.getByText('Can you write it down?')).toBeOnTheScreen();
  });
});

describe('My activities "+"', () => {
  it('is shown only with onAdd, and opens Add', async () => {
    const onAdd = jest.fn();
    await render(
      <ServiceProvider services={createFakeServices({ activities: createFakeActivityService([lab]) })}>
        <ActivityListScreen today={TODAY} onAdd={onAdd} initialNotice="Added “Gym” for Today." />
      </ServiceProvider>,
    );
    expect(screen.getByText('Added “Gym” for Today.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Add activity' }));
    expect(onAdd).toHaveBeenCalled();
  });

  it('has no "+" without onAdd', async () => {
    await showActivities([lab]);
    expect(screen.queryByRole('button', { name: 'Add activity' })).toBeNull();
  });
});

describe('My activities NUSMods button', () => {
  it('sits left of the "+" and opens NUSMods', async () => {
    const onNusmods = jest.fn();
    await render(
      <ServiceProvider services={createFakeServices({ activities: createFakeActivityService([lab]) })}>
        <ActivityListScreen today={TODAY} onAdd={() => undefined} onNusmods={onNusmods} />
      </ServiceProvider>,
    );
    const buttons = screen.getAllByRole('button').map((b) => b.props.accessibilityLabel as string);
    const nus = buttons.indexOf('NUSMods timetable: import, update or remove');
    expect(nus).toBeGreaterThanOrEqual(0);
    expect(buttons.indexOf('Add activity')).toBe(nus + 1);
    await fireEvent.press(screen.getByRole('button', { name: 'NUSMods timetable: import, update or remove' }));
    expect(onNusmods).toHaveBeenCalled();
  });

  it('is hidden without onNusmods (flag off)', async () => {
    await showActivities([lab]);
    expect(screen.queryByRole('button', { name: /NUSMods/ })).toBeNull();
  });
});
