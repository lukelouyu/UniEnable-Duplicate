// DateField / TimeField: spoken names, Today / Tomorrow shortcuts, and picking from the native picker.
import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { DateField, TimeField } from '../../src/components/DateTimeFields';
import { pickDate, pickTime } from '../mocks/datetimepicker';

describe('DateField', () => {
  it('reads the date in words and offers Today / Tomorrow', async () => {
    const onChange = jest.fn();
    await render(<DateField label="Date" value="2026-12-18" today="2026-12-18" onChange={onChange} />);
    expect(screen.getByRole('button', { name: 'Date: Friday 18 December 2026' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Date: Tomorrow' }));
    expect(onChange).toHaveBeenCalledWith('2026-12-19');
  });

  it('takes a date from the calendar', async () => {
    const onChange = jest.fn();
    await render(<DateField label="Date" value="2026-12-18" today="2026-12-18" onChange={onChange} />);
    await pickDate('Date', '2027-01-11');
    expect(onChange).toHaveBeenCalledWith('2027-01-11');
  });
});

describe('TimeField', () => {
  it('reads the time with no colon and takes a time from the picker', async () => {
    const onChange = jest.fn();
    await render(<TimeField label="Start time" value="14:00" onChange={onChange} />);
    expect(screen.getByRole('button', { name: 'Start time: 2 PM' })).toBeOnTheScreen();
    await pickTime('Start time', '09:30');
    expect(onChange).toHaveBeenCalledWith('09:30');
  });

  it('shows an error as an alert', async () => {
    await render(<TimeField label="End time" value="13:00" error="The end time must be after the start time (2 PM)."
      onChange={() => undefined} />);
    expect(screen.getByRole('alert')).toHaveTextContent('The end time must be after the start time (2 PM).');
  });
});
