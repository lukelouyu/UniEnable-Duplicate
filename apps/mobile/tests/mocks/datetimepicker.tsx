// Test stand-in for @react-native-community/datetimepicker, plus helpers that "pick" a value the
// way the native dialog would: open the field, then answer the picker with type 'set'.
import { act, fireEvent, screen } from '@testing-library/react-native';
import React from 'react';
import { View } from 'react-native';

/** The mocked picker: a View that keeps its props, so a test can call its onChange. */
export function MockPicker(props: { testID?: string }): React.JSX.Element {
  return <View {...props} />;
}

async function answer(label: string, date: Date): Promise<void> {
  await fireEvent.press(screen.getByRole('button', { name: new RegExp(`^${label}: (?!Today$|Tomorrow$)`) }));
  const picker = screen.getByTestId(`${label} picker`);
  await act(async () => { picker.props.onChange({ type: 'set' }, date); });
}

/** Picks a 24-hour time ("HH:MM") in the TimeField with this label. */
export async function pickTime(label: string, time: string): Promise<void> {
  const [h, m] = time.split(':').map(Number);
  await answer(label, new Date(2000, 0, 1, h, m));
}

/** Picks a date ("YYYY-MM-DD") in the DateField with this label. */
export async function pickDate(label: string, iso: string): Promise<void> {
  const [y, mo, d] = iso.split('-').map(Number);
  await answer(label, new Date(y, mo - 1, d));
}
