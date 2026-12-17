// Quick add: the hint lines under the name and above Save are removed (owner, 17 Dec).
import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import React from 'react';
import { AddTaskScreen } from '../../src/screens/AddTaskScreen';
import { ServiceProvider } from '../../src/services/ServiceContext';
import { createFakeServices } from '../mocks/fakeServices';

describe('AddTaskScreen', () => {
  it('ADD-01 shows no "Only a name is required", no example hint under the name, and no "It goes in your list" line', async () => {
    await render(
      <ServiceProvider services={createFakeServices()}>
        <AddTaskScreen today="2026-12-17" onSaved={() => undefined} onBack={() => undefined} />
      </ServiceProvider>,
    );
    expect(screen.getByLabelText('Activity name')).toBeOnTheScreen();
    expect(screen.queryByText(/For example: Read chapter 3/, { includeHiddenElements: true })).toBeNull();
    expect(screen.queryByText('Only a name is required', { includeHiddenElements: true })).toBeNull();
    expect(screen.queryByText(/It goes in your list/, { includeHiddenElements: true })).toBeNull();
  });
});
