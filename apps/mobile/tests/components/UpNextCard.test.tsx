// Home "Up next today" card (Figma "01 · Home", 350 × 162): ready, loading, empty and error states.
import {
  describe, expect, it, jest,
} from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';
import { UpNextCard } from '../../src/components/UpNextCard';

const ready = { state: 'ready' as const, title: 'CS2113 Tutorial', start: '10:00', end: '11:00' };

describe('UpNextCard', () => {
  it('T-UPN-01 ready: eyebrow, title and the time line with the venue when there is one', async () => {
    await render(<UpNextCard {...ready} venue="COM1-0208" onDetails={() => undefined} />);
    expect(screen.getByText('Up next today')).toBeOnTheScreen();
    expect(screen.getByText('CS2113 Tutorial')).toBeOnTheScreen();
    expect(screen.getByText('10:00 – 11:00   ·   COM1-0208')).toBeOnTheScreen();
  });

  it('T-UPN-02 no venue: no separator, the line is just the times', async () => {
    await render(<UpNextCard {...ready} onDetails={() => undefined} />);
    expect(screen.getByText('10:00 – 11:00')).toBeOnTheScreen();
    expect(screen.queryByText(/·/)).toBeNull();
  });

  it('T-UPN-03 Details is a button that names the task, is at least 48 tall and calls onDetails once', async () => {
    const onDetails = jest.fn();
    await render(<UpNextCard {...ready} onDetails={onDetails} />);
    const button = screen.getByRole('button', { name: 'Details, CS2113 Tutorial' });
    expect((StyleSheet.flatten(button.props.style) ?? {}).minHeight).toBeGreaterThanOrEqual(48);
    await fireEvent.press(button);
    expect(onDetails).toHaveBeenCalledTimes(1);
  });

  it('T-UPN-04 loading says so and is marked busy', async () => {
    await render(<UpNextCard state="loading" />);
    expect(screen.getByText('Checking what’s next…')).toBeOnTheScreen();
    expect(screen.getByLabelText(/Up next today/).props.accessibilityState).toMatchObject({ busy: true });
  });

  it('T-UPN-05 empty: a plain sentence and no Details', async () => {
    await render(<UpNextCard state="empty" />);
    expect(screen.getByText('Nothing else with a set time today.')).toBeOnTheScreen();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('T-UPN-06 error: the plain message and Try again, which calls onRetry', async () => {
    const onRetry = jest.fn();
    await render(<UpNextCard state="error" message="This phone could not be identified, so nothing was sent." onRetry={onRetry} />);
    expect(screen.getByText('This phone could not be identified, so nothing was sent.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
