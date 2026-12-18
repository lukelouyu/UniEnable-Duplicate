// The shared JS-only DateField / TimeField (docs/v0.2.0_DATETIME_PICKER.md §6).
import { describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React, { useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { DateField, TimeField } from '../../src/components/DateTimeField';

/** Types into a part and leaves it, as a person does. */
async function enter(testID: string, text: string): Promise<void> {
  const input = screen.getByTestId(testID);
  await fireEvent.changeText(input, text);
  await fireEvent(input, 'blur');
}

function DateHarness({ start, onChange }: { start: string; onChange: (v: string) => void }) {
  const [value, setValue] = useState(start);
  return <DateField label="Date" value={value} today="2026-12-18" onChange={(v) => { setValue(v); onChange(v); }} />;
}

function TimeHarness({ start, onChange }: { start: string; onChange: (v: string) => void }) {
  const [value, setValue] = useState(start);
  return <TimeField label="Start time" value={value} onChange={(v) => { setValue(v); onChange(v); }} />;
}

describe('DateField', () => {
  it('parses 18012027 typed into the day field', async () => {
    const onChange = jest.fn();
    await render(<DateHarness start="2026-12-18" onChange={onChange} />);
    await enter('Date day', '18012027');
    expect(onChange).toHaveBeenLastCalledWith('2027-01-18');
    expect(screen.getByTestId('Date month').props.value).toBe('01');
  });

  it('takes Dec as the month', async () => {
    const onChange = jest.fn();
    await render(<DateHarness start="2026-12-18" onChange={onChange} />);
    await enter('Date month', 'Jan');
    await enter('Date year', '2027');
    expect(onChange).toHaveBeenLastCalledWith('2027-01-18');
  });

  it('explains 31 February, keeps the field editable and offers a fix', async () => {
    const onChange = jest.fn();
    await render(<DateHarness start="2027-02-10" onChange={onChange} />);
    await enter('Date day', '31');
    expect(screen.getByRole('alert')).toHaveTextContent('February 2027 has no 31st. Did you mean 28 February?');
    expect(screen.getByTestId('Date day').props.editable).toBe(true);
    await fireEvent.press(screen.getByRole('button', { name: 'Use 28 February' }));
    expect(onChange).toHaveBeenLastCalledWith('2027-02-28');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('spreads 18/12/2026 typed into the day over all three parts', async () => {
    const onChange = jest.fn();
    await render(<DateHarness start="2027-01-05" onChange={onChange} />);
    await enter('Date day', '18/12/2026');
    expect(onChange).toHaveBeenLastCalledWith('2026-12-18');
    expect(screen.getByTestId('Date year').props.value).toBe('2026');
  });

  it('keeps each part when keys and blurs arrive before the next draw', async () => {
    await render(<DateHarness start="2026-12-18" onChange={() => undefined} />);
    const day = screen.getByTestId('Date day');
    const month = screen.getByTestId('Date month');
    const year = screen.getByTestId('Date year');
    await act(async () => {
      day.props.onChangeText('3');
      day.props.onChangeText('31');
      day.props.onBlur();
      month.props.onChangeText('02');
      month.props.onBlur();
      year.props.onChangeText('2027');
      year.props.onBlur();
    });
    expect(screen.getByRole('alert')).toHaveTextContent('February 2027 has no 31st. Did you mean 28 February?');
  });

  it('does not check a part while it is still being typed', async () => {
    const onChange = jest.fn();
    await render(<DateHarness start="2026-12-18" onChange={onChange} />);
    await fireEvent.changeText(screen.getByTestId('Date day'), '3');
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('steps from 31 December to 1 January with +', async () => {
    const onChange = jest.fn();
    await render(<DateHarness start="2026-12-31" onChange={onChange} />);
    await fireEvent.press(screen.getByTestId('Date day up'));
    expect(onChange).toHaveBeenLastCalledWith('2027-01-01');
  });

  it('changes through the increment action and reads the whole date once', async () => {
    const spoken = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    const onChange = jest.fn();
    await render(<DateHarness start="2026-12-18" onChange={onChange} />);
    const day = screen.getByRole('adjustable', { name: 'Date day' });
    expect(day.props.accessibilityValue).toEqual({ text: '18' });
    await act(async () => { day.props.onAccessibilityAction({ nativeEvent: { actionName: 'increment' } }); });
    expect(onChange).toHaveBeenLastCalledWith('2026-12-19');
    expect(spoken).toHaveBeenLastCalledWith('Date, Saturday 19 December 2026');
  });

  it('reads the month as a word', async () => {
    await render(<DateHarness start="2026-12-18" onChange={() => undefined} />);
    expect(screen.getByRole('adjustable', { name: 'Date month' }).props.accessibilityValue).toEqual({ text: 'December' });
  });

  it('sets tomorrow with one tap', async () => {
    const onChange = jest.fn();
    await render(<DateHarness start="2026-12-18" onChange={onChange} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Date: Tomorrow' }));
    expect(onChange).toHaveBeenLastCalledWith('2026-12-19');
  });
});

describe('TimeField', () => {
  it('parses 2pm typed into the hour field', async () => {
    const onChange = jest.fn();
    await render(<TimeHarness start="10:00" onChange={onChange} />);
    await enter('Start time hour', '2pm');
    expect(onChange).toHaveBeenLastCalledWith('14:00');
  });

  it('parses 14:00 typed into the hour field', async () => {
    const onChange = jest.fn();
    await render(<TimeHarness start="10:00" onChange={onChange} />);
    await enter('Start time hour', '14:00');
    expect(onChange).toHaveBeenLastCalledWith('14:00');
  });

  it('takes 1430 typed straight into the hour', async () => {
    const onChange = jest.fn();
    await render(<TimeHarness start="10:00" onChange={onChange} />);
    await enter('Start time hour', '1430');
    expect(onChange).toHaveBeenLastCalledWith('14:30');
  });

  it('shows 14:07 as it is and steps it by 5', async () => {
    const onChange = jest.fn();
    await render(<TimeHarness start="14:07" onChange={onChange} />);
    expect(screen.getByTestId('Start time minute').props.value).toBe('07');
    await fireEvent.press(screen.getByTestId('Start time minute up'));
    expect(onChange).toHaveBeenLastCalledWith('14:12');
  });

  it('names its parts Start hour and Start minute', async () => {
    await render(<TimeHarness start="10:00" onChange={() => undefined} />);
    expect(screen.getByRole('adjustable', { name: 'Start hour' })).toBeOnTheScreen();
    expect(screen.getByRole('adjustable', { name: 'Start minute' })).toBeOnTheScreen();
  });

  it('shows the screen’s end-before-start problem with its fix', async () => {
    const fix = jest.fn();
    await render(<TimeField label="End time" value="13:00" onChange={() => undefined}
      error="The end time must be after the start time (2 PM)." errorFix={{ label: 'Use 15:00', onPress: fix }} />);
    expect(screen.getByRole('alert')).toHaveTextContent('The end time must be after the start time (2 PM).');
    await fireEvent.press(screen.getByRole('button', { name: 'Use 15:00' }));
    expect(fix).toHaveBeenCalled();
  });

  it('never cuts its labels short at large text', async () => {
    await render(<TimeHarness start="10:00" onChange={() => undefined} />);
    for (const t of screen.getAllByText(/Start time|Hour|Minute/)) expect(t.props.numberOfLines).toBeUndefined();
  });
});
