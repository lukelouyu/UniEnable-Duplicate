// M1b-FR09, NFR01, NFR02: the task card on its own, before it is used in Today.
import {
  describe, expect, it, jest,
} from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { TaskCard } from '../../src/components/TaskCard';

describe('TaskCard', () => {
  it('T-CARD-01 with onPress: a button that reads title and detail together, with a hint', async () => {
    await render(<TaskCard title="1.  Study session" detail="Priority 225 · 120 min" onPress={() => undefined} />);
    const card = screen.getByRole('button', { name: '1.  Study session. Priority 225 · 120 min' });
    expect(card).toHaveAccessibilityValue({});
    expect(card.props.accessibilityHint).toBe('Opens the task details');
    expect(screen.getByTestId('phosphor-react-native-caret-right-bold', { includeHiddenElements: true })).toBeOnTheScreen();
  });

  it('T-CARD-02 pressing calls onPress once', async () => {
    const onPress = jest.fn();
    await render(<TaskCard title="Study" detail="d" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('T-CARD-03 without onPress: not a button, no ›, still read as one item', async () => {
    await render(<TaskCard title="CS2113 Tutorial" detail="10:00 – 11:00 · Set time" />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByTestId('phosphor-react-native-caret-right-bold', { includeHiddenElements: true })).toBeNull();
    expect(screen.getByLabelText('CS2113 Tutorial. 10:00 – 11:00 · Set time')).toBeOnTheScreen();
  });

  it('T-CARD-04 long names are shown in full (no line limit), at the 1 and 120 character boundaries', async () => {
    const long = 'A'.repeat(120);
    await render(<TaskCard title={long} detail="Priority 2" />);
    expect(screen.getByText(long).props.numberOfLines).toBeUndefined();
    await render(<TaskCard title="B" detail="Priority 2" />);
    expect(screen.getByText('B')).toBeOnTheScreen();
  });

  it('T-CARD-05 done shows a tick icon; not done shows none', async () => {
    await render(<TaskCard title="Walk" detail="Done" done />);
    expect(screen.getByTestId('phosphor-react-native-check-circle-fill', { includeHiddenElements: true })).toBeOnTheScreen();
    await render(<TaskCard title="Walk" detail="x" />);
    expect(screen.queryByTestId('phosphor-react-native-check-circle-fill', { includeHiddenElements: true })).toBeNull();
  });
});
